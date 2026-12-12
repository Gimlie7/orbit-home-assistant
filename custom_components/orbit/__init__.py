"""Orbit — Familien-Organizer in Home Assistant.

Kalender, Tätigkeiten (gesamt und je Person), Einkaufslisten, Punkte und Müllabfuhr einer Orbit-Gruppe.
Abhaken und Eintragen laufen über die Orbit-Schnittstelle genau wie in der App (Punkte, Wiederholungen, Verlauf).
"""

from __future__ import annotations

import logging
from datetime import timedelta
from pathlib import Path
from typing import Any

import voluptuous as vol

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, ServiceCall, SupportsResponse
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.start import async_at_started
from homeassistant.util import dt as dt_util
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration

from . import websocket
from .actions import run_action
from .api import OrbitClient, OrbitConnectionError, OrbitError
from .const import (
    CONF_API_KEY,
    CONF_URL,
    DOMAIN,
    SERVICE_ADD_EVENT,
    SERVICE_ADD_TASK,
    SERVICE_COMPLETE_TASK,
    SERVICE_REFRESH,
    SERVICE_START_TIMER,
    SERVICE_GET_TASKS,
    SERVICE_BRIEFING,
    SERVICE_SET_STATUS,
    SERVICE_ADJUST_STOCK,
    SERVICE_ADD_METER_READING,
    SERVICE_STOCK_TO_LIST,
    CONF_VOICE,
    DEFAULT_VOICE,
)
from .coordinator import OrbitConfigEntry, OrbitCoordinator

_LOGGER = logging.getLogger(__name__)

PLATFORMS = [Platform.CALENDAR, Platform.SENSOR, Platform.TODO]

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

ATTR_ENTRY = "config_entry_id"

ADD_TASK_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_ENTRY): cv.string,
        vol.Required("title"): cv.string,
        vol.Optional("assignee"): cv.string,
        vol.Optional("due"): cv.string,
        vol.Optional("points"): vol.All(vol.Coerce(int), vol.Range(min=0, max=1000)),
        vol.Optional("description"): cv.string,
    }
)
COMPLETE_TASK_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_ENTRY): cv.string,
        vol.Required("task"): cv.string,
        vol.Optional("by"): cv.string,
    }
)
ADD_EVENT_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_ENTRY): cv.string,
        vol.Required("title"): cv.string,
        vol.Required("start"): cv.string,
        vol.Optional("end"): cv.string,
        vol.Optional("all_day"): cv.boolean,
        vol.Optional("location"): cv.string,
        vol.Optional("description"): cv.string,
    }
)
REFRESH_SCHEMA = vol.Schema({vol.Optional(ATTR_ENTRY): cv.string})
GET_TASKS_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_ENTRY): cv.string,
        vol.Optional("person"): cv.string,
        vol.Optional("day", default="today"): vol.In(["today", "tomorrow", "overdue", "today_and_overdue", "all"]),
    }
)
BRIEFING_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_ENTRY): cv.string,
        vol.Optional("day", default="today"): vol.In(["today", "tomorrow"]),
        vol.Optional("language"): vol.In(["de", "en"]),
    }
)
SET_STATUS_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_ENTRY): cv.string,
        vol.Required("person"): cv.string,
        vol.Required("status"): vol.In(["home", "away", "late", "none"]),
    }
)
# Vorrat (0.6): „−1 Spülmaschinentab“ — von der Karte, aus Automationen (Spülmaschine fertig) oder per Sprache.
ADJUST_STOCK_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_ENTRY): cv.string,
        vol.Required("item"): cv.string,
        vol.Optional("amount", default=-1): vol.All(vol.Coerce(int), vol.Range(min=-9999, max=9999)),
        vol.Optional("set"): vol.All(vol.Coerce(int), vol.Range(min=0, max=999999)),
        vol.Optional("threshold"): vol.All(vol.Coerce(int), vol.Range(min=0, max=999999)),
        vol.Optional("to_list", default="ask"): vol.In(["ask", "auto", "never"]),
        vol.Optional("list"): cv.string,
    }
)
ADD_METER_READING_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_ENTRY): cv.string,
        vol.Required("meter"): cv.string,
        vol.Required("value"): vol.All(vol.Coerce(float), vol.Range(min=0, max=1e9)),
        vol.Optional("at"): cv.datetime,
    }
)
STOCK_TO_LIST_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_ENTRY): cv.string,
        vol.Required("item"): cv.string,
        vol.Optional("list"): cv.string,
    }
)
START_TIMER_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_ENTRY): cv.string,
        vol.Required("minutes"): vol.All(vol.Coerce(float), vol.Range(min=0.1, max=1440)),
        vol.Optional("label"): cv.string,
        vol.Optional("emoji"): cv.string,
        vol.Optional("notify"): vol.All(cv.ensure_list, [cv.string]),
    }
)


CARD_URL = "/orbit_static/orbit-family-card.js"


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Dienste, Familienkarte und ihren Draht einmal anmelden (gelten für alle Orbit-Gruppen)."""
    # Die Familienkarte (www/orbit-family-card.js) liefert Home Assistant selbst aus und lädt sie auf jeder
    # Seite — im Dashboard reicht dann `type: custom:orbit-family-card`.
    version = (await async_get_integration(hass, DOMAIN)).version
    await hass.http.async_register_static_paths(
        [StaticPathConfig("/orbit_static", str(Path(__file__).parent / "www"), cache_headers=False)]
    )
    add_extra_js_url(hass, f"{CARD_URL}?v={version}")
    websocket.async_register(hass)

    def coordinator_for(call: ServiceCall) -> OrbitCoordinator:
        entries = [e for e in hass.config_entries.async_loaded_entries(DOMAIN)]
        wanted = call.data.get(ATTR_ENTRY)
        if wanted:
            entries = [e for e in entries if e.entry_id == wanted]
        if not entries:
            raise ServiceValidationError("Keine eingerichtete Orbit-Gruppe gefunden")
        if len(entries) > 1:
            raise ServiceValidationError("Mehrere Orbit-Gruppen — bitte config_entry_id angeben")
        return entries[0].runtime_data

    def member(coordinator: OrbitCoordinator, value: str | None) -> str | None:
        if not value:
            return None
        found = coordinator.member_id(value)
        if not found:
            raise ServiceValidationError(f"Unbekanntes Mitglied: {value}")
        return found

    async def add_task(call: ServiceCall) -> dict[str, Any]:
        coordinator = coordinator_for(call)
        payload: dict[str, Any] = {"title": call.data["title"]}
        if assignee := member(coordinator, call.data.get("assignee")):
            payload["assignee"] = assignee
        for key in ("due", "points", "description"):
            if call.data.get(key) is not None:
                payload[key] = call.data[key]
        try:
            result = await coordinator.client.create_task(payload)
        except OrbitError as err:
            raise HomeAssistantError(str(err)) from err
        await coordinator.refresh_now()
        return {"id": result.get("id")}

    async def complete_task(call: ServiceCall) -> dict[str, Any]:
        coordinator = coordinator_for(call)
        wanted = call.data["task"].strip()
        tasks = (coordinator.data or {}).get("tasks") or []
        task = next((t for t in tasks if t["id"] == wanted), None) or next(
            (t for t in tasks if t["status"] != "done" and t["title"].strip().lower() == wanted.lower()),
            None,
        )
        if task is None:
            raise ServiceValidationError(f"Keine offene Tätigkeit „{wanted}“")
        try:
            result = await coordinator.client.complete_task(task["id"], member(coordinator, call.data.get("by")))
        except OrbitError as err:
            raise HomeAssistantError(str(err)) from err
        await coordinator.refresh_now()
        return {"completed": bool(result.get("completed")), "reason": result.get("reason")}

    async def add_event(call: ServiceCall) -> dict[str, Any]:
        coordinator = coordinator_for(call)
        payload: dict[str, Any] = {"title": call.data["title"], "start": call.data["start"]}
        if call.data.get("end"):
            payload["end"] = call.data["end"]
        if "all_day" in call.data:
            payload["allDay"] = call.data["all_day"]
        for key in ("location", "description"):
            if call.data.get(key):
                payload[key] = call.data[key]
        try:
            result = await coordinator.client.create_event(payload)
        except OrbitError as err:
            raise HomeAssistantError(str(err)) from err
        await coordinator.refresh_now()
        return {"id": result.get("id")}

    async def refresh(call: ServiceCall) -> None:
        await coordinator_for(call).refresh_now()

    async def start_timer(call: ServiceCall) -> dict[str, Any]:
        """Küchen-Timer — auch für Sprachbefehle („Starte Nudel-Timer 10 Minuten“, siehe Blueprint)."""
        coordinator = coordinator_for(call)
        label = (call.data.get("label") or "").strip()
        # Wörter wie „Nudel-Timer“ oder „den Nudeltimer“ aus dem Sprachbefehl aufräumen.
        for cut in ("-timer", " timer", "timer"):
            if label.lower().endswith(cut):
                label = label[: -len(cut)].strip()
        for lead in ("den ", "einen ", "the ", "a "):
            if label.lower().startswith(lead):
                label = label[len(lead):].strip()
        label = label[:1].upper() + label[1:]
        notify = [m for m in (member(coordinator, n) for n in call.data.get("notify") or []) if m]
        try:
            result = await coordinator.client.start_timer(
                round(float(call.data["minutes"]) * 60), label, call.data.get("emoji") or "⏲️", notify
            )
        except OrbitError as err:
            raise HomeAssistantError(str(err)) from err
        await coordinator.refresh_now()
        return {"id": result.get("id"), "ends_at": result.get("endsAt")}

    hass.services.async_register(
        DOMAIN, SERVICE_ADD_TASK, add_task, schema=ADD_TASK_SCHEMA, supports_response=SupportsResponse.OPTIONAL
    )
    hass.services.async_register(
        DOMAIN,
        SERVICE_COMPLETE_TASK,
        complete_task,
        schema=COMPLETE_TASK_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_ADD_EVENT, add_event, schema=ADD_EVENT_SCHEMA, supports_response=SupportsResponse.OPTIONAL
    )
    hass.services.async_register(DOMAIN, SERVICE_REFRESH, refresh, schema=REFRESH_SCHEMA)
    hass.services.async_register(
        DOMAIN, SERVICE_START_TIMER, start_timer, schema=START_TIMER_SCHEMA, supports_response=SupportsResponse.OPTIONAL
    )

    async def get_tasks(call: ServiceCall) -> dict[str, Any]:
        """Offene Aufgaben (für Benachrichtigungen mit „Erledigt“-Knopf, Ansagen, Vorlagen)."""
        coordinator = coordinator_for(call)
        who = member(coordinator, call.data.get("person"))
        today = dt_util.now().date()
        tomorrow = (today + timedelta(days=1)).isoformat()
        day = call.data.get("day", "today")
        out = []
        for t in (coordinator.data or {}).get("tasks") or []:
            if t.get("status") == "done" or t.get("notYetDue"):
                continue
            if who and t.get("assignees") and who not in t["assignees"]:
                continue
            due = t.get("dueDay")
            keep = {
                "today": due == today.isoformat(),
                "tomorrow": due == tomorrow,
                "overdue": bool(due) and due < today.isoformat(),
                "today_and_overdue": bool(due) and due <= today.isoformat(),
                "all": True,
            }[day]
            if keep:
                out.append({
                    "id": t["id"], "title": t.get("title") or "", "due": due, "points": t.get("points") or 0,
                    "assignees": list(t.get("assigneeNames") or []), "overdue": bool(due) and due < today.isoformat(),
                })
        out.sort(key=lambda t: (t["due"] or "9999", t["title"]))
        return {"tasks": out, "count": len(out), "titles": [t["title"] for t in out]}

    async def briefing(call: ServiceCall) -> dict[str, Any]:
        """Der Tag als Satz — für eine Morgen-Ansage über Piper („Heute: 3 Aufgaben … Zu essen gibt es …“)."""
        from .voice import OrbitVoice

        coordinator = coordinator_for(call)
        lang = call.data.get("language") or ("de" if str(hass.config.language).startswith("de") else "en")
        word = {"today": ("heute", "today"), "tomorrow": ("morgen", "tomorrow")}[call.data.get("day", "today")]
        text = await OrbitVoice(hass, coordinator)._a_day(word[0] if lang == "de" else word[1], lang)
        return {"text": text}

    async def set_status(call: ServiceCall) -> dict[str, Any]:
        coordinator = coordinator_for(call)
        who = member(coordinator, call.data["person"])
        status = None if call.data["status"] == "none" else call.data["status"]
        try:
            result = await coordinator.client.set_status(who, status)
        except OrbitError as err:
            raise HomeAssistantError(str(err)) from err
        await coordinator.refresh_now()
        return {"changed": bool(result.get("changed"))}

    def pantry_item(coordinator: OrbitCoordinator, value: str) -> dict[str, Any]:
        found = coordinator.pantry_item(value)
        if not found:
            raise ServiceValidationError(f"Nicht im Vorrat: {value}")
        return found

    def list_id(coordinator: OrbitCoordinator, value: str | None) -> str | None:
        if not value:
            return None
        found = coordinator.list_by_name(value)
        if not found:
            raise ServiceValidationError(f"Unbekannte Liste: {value}")
        return found["id"]

    async def adjust_stock(call: ServiceCall) -> dict[str, Any]:
        """Vorrat zählen. Antwort `ask`: unter die Schwelle gefallen — jetzt fragen, ob es auf die Liste soll
        (z. B. Handy-Nachricht mit Knopf, siehe Vorlage „Gerät verbraucht Vorrat“)."""
        coordinator = coordinator_for(call)
        item = pantry_item(coordinator, call.data["item"])
        # Im Verlauf steht dann „Home Assistant · Automation“ (an der Karte nur „Home Assistant“).
        data: dict[str, Any] = {"item_id": item["id"], "source": "automation"}
        if call.data.get("set") is not None:
            data["set"] = call.data["set"]
        else:
            if not call.data["amount"]:
                raise ServiceValidationError("amount darf nicht 0 sein")
            data["delta"] = call.data["amount"]
        if call.data.get("threshold"):  # 0 = Mindestbestand aus der App
            data["threshold"] = call.data["threshold"]
        if call.data["to_list"] == "auto":
            data["to_list"] = "auto"
            if lid := list_id(coordinator, call.data.get("list")):
                data["list_id"] = lid
        try:
            result = await run_action(coordinator.client, "adjust_pantry", data)
        except OrbitConnectionError:
            # Internet weg: merken und später nachschicken (wie an der Karte).
            await coordinator.queue("adjust_pantry", data)
            return {"item": item.get("name"), "queued": True, "ask": False}
        except OrbitError as err:
            raise HomeAssistantError(str(err)) from err
        await coordinator.refresh_now()
        return {
            "item": result.get("name") or item.get("name"),
            "item_id": item["id"],
            "quantity": result.get("quantity"),
            "count": result.get("count"),
            "low": bool(result.get("low")),
            "ask": bool(result.get("ask")) and call.data["to_list"] == "ask",
            "on_list": bool(result.get("onList")),
            "added_to_list": result.get("addedToList"),
        }

    async def stock_to_list(call: ServiceCall) -> dict[str, Any]:
        coordinator = coordinator_for(call)
        item = pantry_item(coordinator, call.data["item"])
        try:
            result = await coordinator.client.pantry_to_list(item["id"], list_id(coordinator, call.data.get("list")))
        except OrbitError as err:
            raise HomeAssistantError(str(err)) from err
        await coordinator.refresh_now()
        return {"item": item.get("name"), "added": bool(result.get("added")), "list": result.get("listName")}

    async def add_meter_reading(call: ServiceCall) -> dict[str, Any]:
        """Zählerstand nach Orbit (seit 0.10) — z. B. einmal im Monat aus dem Strom-Sensor. Am selben Tag ersetzt
        der neue Wert den vorigen; kleiner als die letzte Ablesung lehnt Orbit ab."""
        coordinator = coordinator_for(call)
        found = coordinator.meter(call.data["meter"])
        if not found:
            raise ServiceValidationError(f"Unbekannter Zähler: {call.data['meter']}")
        at = call.data.get("at")
        when = dt_util.as_utc(at if at.tzinfo else at.replace(tzinfo=dt_util.get_default_time_zone())).isoformat() if at else None
        try:
            result = await coordinator.client.add_meter_reading(found["id"], call.data["value"], when)
        except OrbitError as err:
            raise HomeAssistantError(str(err)) from err
        await coordinator.refresh_now()
        return {
            "meter": result.get("name") or found.get("name"),
            "value": result.get("value"),
            "unit": result.get("unit"),
            "per_year": result.get("yearly"),
        }

    hass.services.async_register(
        DOMAIN, SERVICE_ADD_METER_READING, add_meter_reading, schema=ADD_METER_READING_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_ADJUST_STOCK, adjust_stock, schema=ADJUST_STOCK_SCHEMA, supports_response=SupportsResponse.OPTIONAL
    )
    hass.services.async_register(
        DOMAIN, SERVICE_STOCK_TO_LIST, stock_to_list, schema=STOCK_TO_LIST_SCHEMA, supports_response=SupportsResponse.OPTIONAL
    )
    hass.services.async_register(
        DOMAIN, SERVICE_GET_TASKS, get_tasks, schema=GET_TASKS_SCHEMA, supports_response=SupportsResponse.ONLY
    )
    hass.services.async_register(
        DOMAIN, SERVICE_BRIEFING, briefing, schema=BRIEFING_SCHEMA, supports_response=SupportsResponse.ONLY
    )
    hass.services.async_register(
        DOMAIN, SERVICE_SET_STATUS, set_status, schema=SET_STATUS_SCHEMA, supports_response=SupportsResponse.OPTIONAL
    )
    async_at_started(hass, _check_old_blueprint)
    return True


async def _check_old_blueprint(hass: HomeAssistant) -> None:
    """Die Timer-Vorlage aus 0.3 ist seit 0.4 überflüssig (die Integration versteht Timer selbst) — sonst laufen
    zwei Timer. Hinweis unter „Reparaturen“, solange noch eine Automation daraus besteht."""
    try:
        from homeassistant.components.automation import automations_with_blueprint

        found = automations_with_blueprint(hass, "orbit/voice_timer.yaml")
    except Exception:  # noqa: BLE001 — ohne Automationen kein Hinweis
        found = []
    if found:
        ir.async_create_issue(
            hass,
            DOMAIN,
            "old_timer_blueprint",
            is_fixable=False,
            severity=ir.IssueSeverity.WARNING,
            translation_key="old_timer_blueprint",
            translation_placeholders={"automations": ", ".join(found)},
        )
    else:
        ir.async_delete_issue(hass, DOMAIN, "old_timer_blueprint")


async def async_setup_entry(hass: HomeAssistant, entry: OrbitConfigEntry) -> bool:
    client = OrbitClient(async_get_clientsession(hass), entry.data[CONF_URL], entry.data[CONF_API_KEY])
    coordinator = OrbitCoordinator(hass, entry, client)
    await coordinator.async_load_pending()
    await coordinator.async_config_entry_first_refresh()
    entry.runtime_data = coordinator
    coordinator.async_start_watching()
    entry.async_on_unload(coordinator.async_stop_watching)
    _start_voice(hass, entry, coordinator)
    entry.async_on_unload(entry.add_update_listener(_options_changed))
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def _options_changed(hass: HomeAssistant, entry: OrbitConfigEntry) -> None:
    """Neue Einstellungen (Konfigurieren): Takt gleich anwenden, Sprachbefehle an- oder abmelden."""
    await hass.config_entries.async_reload(entry.entry_id)


def _start_voice(hass: HomeAssistant, entry: OrbitConfigEntry, coordinator: OrbitCoordinator) -> None:
    """Sprachbefehle für Assist — nur für eine Orbit-Gruppe (sonst antworteten zwei auf denselben Satz)."""
    if not entry.options.get(CONF_VOICE, DEFAULT_VOICE) or "conversation" not in hass.config.components:
        return
    owners: dict[str, Any] = hass.data.setdefault(DOMAIN, {}).setdefault("voice", {})
    if owners and entry.entry_id not in owners:
        return
    from .voice import OrbitVoice

    voice = OrbitVoice(hass, coordinator)
    try:
        voice.start()
    except Exception:  # noqa: BLE001 — Sprache ist eine Zugabe; die Integration läuft auch ohne
        _LOGGER.exception("Orbit: Sprachbefehle konnten nicht angemeldet werden")
        return
    owners[entry.entry_id] = voice

    def stop() -> None:
        voice.stop()
        owners.pop(entry.entry_id, None)

    entry.async_on_unload(stop)


async def async_unload_entry(hass: HomeAssistant, entry: OrbitConfigEntry) -> bool:
    ir.async_delete_issue(hass, DOMAIN, f"unreachable_{entry.entry_id}")
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
