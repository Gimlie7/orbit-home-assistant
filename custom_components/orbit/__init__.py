"""Orbit — Familien-Organizer in Home Assistant.

Kalender, Tätigkeiten (gesamt und je Person), Einkaufslisten, Punkte und Müllabfuhr einer Orbit-Gruppe.
Abhaken und Eintragen laufen über die Orbit-Schnittstelle genau wie in der App (Punkte, Wiederholungen, Verlauf).
"""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Any

import voluptuous as vol

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, ServiceCall, SupportsResponse
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration

from . import websocket
from .api import OrbitClient, OrbitError
from .const import (
    CONF_API_KEY,
    CONF_URL,
    DOMAIN,
    SERVICE_ADD_EVENT,
    SERVICE_ADD_TASK,
    SERVICE_COMPLETE_TASK,
    SERVICE_REFRESH,
    SERVICE_START_TIMER,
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
    return True


async def async_setup_entry(hass: HomeAssistant, entry: OrbitConfigEntry) -> bool:
    client = OrbitClient(async_get_clientsession(hass), entry.data[CONF_URL], entry.data[CONF_API_KEY])
    coordinator = OrbitCoordinator(hass, entry, client)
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
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
