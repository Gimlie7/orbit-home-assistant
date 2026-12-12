"""Holt den Orbit-Stand: alle 30 s nur den Stempel, den ganzen Stand nur bei Änderungen.

Nachts (Standard 0–5 Uhr) und wenn niemand zu Hause ist, wird nur alle paar Minuten gefragt. „Niemand zu Hause“
heißt: Es gibt Personen mit Ortung (Home-Assistant-App, Router …) und keine davon ist zu Hause. Ohne Ortung bleibt
es beim normalen Takt. Kommt jemand heim oder endet die Nacht, wird sofort nachgesehen.

Seit 0.5.0 außerdem:
- Ereignisse für Automationen (events.py): Was sich zwischen zwei Ständen geändert hat, plus „Timer abgelaufen“.
- Warteschlange (actions.py): Abhaken und Eintragen ohne Internet werden nachgeschickt.
- Personen: Orbit-Mitglied ↔ Person in Home Assistant, auf Wunsch Orbit-Status aus der Ortung.
- Hinweis unter „Reparaturen“, wenn Orbit länger nicht erreichbar ist.
- Wortschatz (Artikel der Familie) für Einkauf per Sprache, einmal am Tag.
"""

from __future__ import annotations

import logging
import time
from datetime import date, datetime, timedelta
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_STATE_CHANGED, STATE_HOME, STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import CALLBACK_TYPE, Event, HomeAssistant, callback
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.event import async_track_point_in_utc_time, async_track_time_change
from homeassistant.helpers.storage import Store
from homeassistant.helpers.update_coordinator import CoordinatorEntity, DataUpdateCoordinator, UpdateFailed
from homeassistant.util import dt as dt_util

from .actions import PENDING_MAX, PENDING_MAX_AGE, apply_offline, run_action
from .api import OrbitAuthError, OrbitClient, OrbitConnectionError, OrbitError
from .const import (
    CONF_AWAY,
    CONF_NIGHT,
    CONF_NIGHT_END,
    CONF_NIGHT_START,
    CONF_PEOPLE,
    CONF_PRESENCE_SYNC,
    CONF_SLOW_MINUTES,
    CONF_VOICE,
    DEFAULT_AWAY,
    DEFAULT_NIGHT,
    DEFAULT_NIGHT_END,
    DEFAULT_NIGHT_START,
    DEFAULT_PRESENCE_SYNC,
    DEFAULT_SLOW_MINUTES,
    DEFAULT_VOICE,
    DOMAIN,
    FULL_REFRESH_SECONDS,
    POLL_INTERVAL,
    UNREACHABLE_MINUTES,
    VOCABULARY_SECONDS,
)
from .events import EVENT_ORBIT, TIMER_FINISHED, diff_states, running_timers

_LOGGER = logging.getLogger(__name__)

type OrbitConfigEntry = ConfigEntry[OrbitCoordinator]


def _norm(text: str) -> str:
    return " ".join((text or "").lower().replace("-", " ").replace("_", " ").split())


class OrbitCoordinator(DataUpdateCoordinator[dict[str, Any]]):
    """Der Stand einer Orbit-Gruppe (Antwort von `/v1/state`)."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry, client: OrbitClient) -> None:
        super().__init__(
            hass,
            _LOGGER,
            config_entry=entry,
            name=DOMAIN,
            update_interval=POLL_INTERVAL,
            always_update=False,
        )
        self.client = client
        self._stamp: int | None = None
        self._full_at = 0.0
        self._force = False
        # Rezepte für die Familienkarte (websocket.py): Liste 10 Minuten, einzelne Rezepte bis zum Neustart;
        # bei einem neuen Stempel ist die Liste weg (dann hat sich vielleicht ein Rezept geändert).
        self.recipe_cache: dict[str, Any] = {}
        # Warum gerade ruhig gefragt wird: None, "night" oder "away".
        self.quiet_reason: str | None = None
        self._unsubs: list[CALLBACK_TYPE] = []
        # 0.5.0
        self.vocabulary: list[str] = []
        self._vocab_at = 0.0
        self.pending: list[dict[str, Any]] = []
        self._store: Store[dict[str, Any]] = Store(hass, 1, f"{DOMAIN}.pending.{entry.entry_id}")
        self.last_success: datetime | None = None
        self._fail_since: float | None = None
        self._seen: dict[str, Any] | None = None
        self._timer_unsubs: dict[str, CALLBACK_TYPE] = {}

    # ---------------------------------------------------------------- Takt

    def _option(self, key: str, default: Any) -> Any:
        return (self.config_entry.options or {}).get(key, default)

    def is_night(self, hour: int | None = None) -> bool:
        if not self._option(CONF_NIGHT, DEFAULT_NIGHT):
            return False
        start = int(self._option(CONF_NIGHT_START, DEFAULT_NIGHT_START))
        end = int(self._option(CONF_NIGHT_END, DEFAULT_NIGHT_END))
        hour = dt_util.now().hour if hour is None else hour
        if start == end:
            return False
        return start <= hour < end if start < end else hour >= start or hour < end

    def nobody_home(self) -> bool:
        """True, wenn es Personen mit Ortung gibt und keine davon zu Hause ist."""
        if not self._option(CONF_AWAY, DEFAULT_AWAY):
            return False
        tracked = [
            s
            for s in self.hass.states.async_all("person")
            if s.attributes.get("device_trackers") or s.attributes.get("source")
        ]
        known = [s for s in tracked if s.state not in (STATE_UNKNOWN, STATE_UNAVAILABLE)]
        return bool(known) and all(s.state != STATE_HOME for s in known)

    def _pick_interval(self) -> None:
        reason = "night" if self.is_night() else "away" if self.nobody_home() else None
        self.quiet_reason = reason
        minutes = max(1, int(self._option(CONF_SLOW_MINUTES, DEFAULT_SLOW_MINUTES)))
        self.update_interval = timedelta(minutes=minutes) if reason else POLL_INTERVAL

    # ---------------------------------------------------------------- Personen

    def person_for(self, member_id: str) -> str | None:
        """Die Person in Home Assistant zu einem Mitglied: eingestellt (Konfigurieren) oder über den Vornamen."""
        people = self._option(CONF_PEOPLE, None) or {}
        if member_id in people:
            return people[member_id] or None
        member = next((m for m in (self.data or {}).get("members") or [] if m.get("id") == member_id), None)
        if not member:
            return None
        first = _norm((member.get("name") or "").split(" ")[0])
        if not first:
            return None
        for st in self.hass.states.async_all("person"):
            names = {_norm(st.entity_id.split(".", 1)[1]), _norm(str(st.attributes.get("friendly_name") or ""))}
            names |= {n.split(" ")[0] for n in names if n}
            if first in names:
                return st.entity_id
        return None

    def people(self) -> dict[str, str]:
        """Mitglied → Person (nur zugeordnete)."""
        out = {}
        for m in (self.data or {}).get("members") or []:
            if entity := self.person_for(m["id"]):
                out[m["id"]] = entity
        return out

    def presence_of(self, member_id: str) -> str | None:
        """„home“/„away“ laut Ortung in Home Assistant, sonst None."""
        entity = self.person_for(member_id)
        st = self.hass.states.get(entity) if entity else None
        if st is None or st.state in (STATE_UNKNOWN, STATE_UNAVAILABLE):
            return None
        return "home" if st.state == STATE_HOME else "away"

    async def _sync_presence(self, entity_id: str, came_home: bool) -> None:
        member_id = next((mid for mid, ent in self.people().items() if ent == entity_id), None)
        if not member_id:
            return
        try:
            await self.client.set_status(member_id, "home" if came_home else "away")
            await self.refresh_now()
        except OrbitError as err:
            _LOGGER.info("Orbit: Status aus der Ortung nicht gesetzt: %s", err)

    # ---------------------------------------------------------------- Beobachten

    @callback
    def async_start_watching(self) -> None:
        """Heimkommen und Ende der Nacht: sofort nachsehen und zurück zum schnellen Takt."""

        @callback
        def person_changed(event: Event) -> None:
            entity_id = event.data.get("entity_id") or ""
            if not entity_id.startswith("person."):
                return
            new = event.data.get("new_state")
            old = event.data.get("old_state")
            came_home = new is not None and new.state == STATE_HOME and (old is None or old.state != STATE_HOME)
            left = (
                old is not None and old.state == STATE_HOME and new is not None
                and new.state not in (STATE_HOME, STATE_UNKNOWN, STATE_UNAVAILABLE)
            )
            if self._option(CONF_PRESENCE_SYNC, DEFAULT_PRESENCE_SYNC) and (came_home or left):
                self.hass.async_create_task(self._sync_presence(entity_id, came_home))
            if self.quiet_reason == "away" and came_home:
                self.hass.async_create_task(self.async_request_refresh())
            elif self.quiet_reason is None and self.nobody_home():
                self._pick_interval()
            # Die Karte zeigt die Ortung — neu zeichnen.
            if entity_id in self.people().values():
                self.async_update_listeners()

        @callback
        def hour_changed(now: datetime) -> None:
            was_quiet = self.quiet_reason is not None
            self._pick_interval()
            if was_quiet and self.quiet_reason is None:
                self.hass.async_create_task(self.async_request_refresh())

        self._unsubs.append(self.hass.bus.async_listen(EVENT_STATE_CHANGED, person_changed))
        self._unsubs.append(async_track_time_change(self.hass, hour_changed, minute=0, second=5))
        self._unsubs.append(self.async_add_listener(self._on_update))

    @callback
    def async_stop_watching(self) -> None:
        while self._unsubs:
            self._unsubs.pop()()
        for unsub in self._timer_unsubs.values():
            unsub()
        self._timer_unsubs.clear()

    # ---------------------------------------------------------------- Ereignisse

    @property
    def device_id(self) -> str | None:
        entry = self.config_entry
        wanted = (DOMAIN, entry.unique_id or entry.entry_id)
        # Über die Geräte der Integration (gibt es in allen Versionen; async_get_device ist ab 2026.12 veraltet).
        for device in dr.async_entries_for_config_entry(dr.async_get(self.hass), entry.entry_id):
            if wanted in device.identifiers:
                return device.id
        return None

    @callback
    def fire(self, kind: str, data: dict[str, Any]) -> None:
        self.hass.bus.async_fire(
            EVENT_ORBIT,
            {"type": kind, "device_id": self.device_id, "entry_id": self.config_entry.entry_id, **data},
        )

    @callback
    def _on_update(self) -> None:
        state = self.data
        if state is None or state is self._seen:
            return
        for kind, data in diff_states(self._seen, state):
            self.fire(kind, data)
        self._seen = state
        self._schedule_timers(state)

    @callback
    def _schedule_timers(self, state: dict[str, Any]) -> None:
        running = running_timers(state)
        for key in [k for k in self._timer_unsubs if k not in running]:
            self._timer_unsubs.pop(key)()
        now = dt_util.utcnow()
        for key, tm in running.items():
            if key in self._timer_unsubs:
                continue
            ends = dt_util.parse_datetime(tm["endsAt"])
            if ends is None or ends <= now - timedelta(seconds=5):
                continue

            @callback
            def finished(_now: datetime, tm: dict[str, Any] = tm, key: str = key) -> None:
                self._timer_unsubs.pop(key, None)
                names = {m["id"]: m.get("name") or "" for m in (self.data or {}).get("members") or []}
                self.fire(TIMER_FINISHED, {
                    "timer_id": tm["id"], "label": tm.get("label") or "", "emoji": tm.get("emoji") or "",
                    "minutes": round((tm.get("durationSeconds") or 0) / 60, 1),
                    "notify": [names.get(i, "") for i in tm.get("notifyUserIds") or [] if names.get(i)],
                })

            self._timer_unsubs[key] = async_track_point_in_utc_time(self.hass, finished, max(ends, now))

    # ---------------------------------------------------------------- Warteschlange

    async def async_load_pending(self) -> None:
        stored = await self._store.async_load() or {}
        self.pending = [p for p in stored.get("items") or [] if time.time() - p.get("at", 0) < PENDING_MAX_AGE]

    async def queue(self, action: str, data: dict[str, Any]) -> None:
        """Ohne Verbindung: merken, gleich am Tablet zeigen, später nachschicken."""
        self.pending = [*self.pending, {"action": action, "data": data, "at": time.time()}][-PENDING_MAX:]
        await self._store.async_save({"items": self.pending})
        if (shown := apply_offline(self.data, action, data)) is not None:
            self.async_set_updated_data(shown)
        else:
            self.async_update_listeners()

    async def _flush_pending(self) -> None:
        """Wartende Änderungen nachschicken. Ohne Verbindung: abbrechen (OrbitConnectionError)."""
        while self.pending:
            item = self.pending[0]
            if time.time() - item.get("at", 0) < PENDING_MAX_AGE:
                try:
                    await run_action(self.client, item["action"], item["data"])
                except OrbitConnectionError:
                    raise
                except (OrbitError, KeyError) as err:
                    # Z. B. die Aufgabe gibt es nicht mehr — dann nicht ewig wiederholen.
                    _LOGGER.info("Orbit: wartende Änderung verworfen (%s): %s", item["action"], err)
            self.pending = self.pending[1:]
            await self._store.async_save({"items": self.pending})
            self._force = True

    # ---------------------------------------------------------------- Reparaturen

    def _issue_id(self) -> str:
        return f"unreachable_{self.config_entry.entry_id}"

    def _failed(self) -> None:
        now = time.monotonic()
        if self._fail_since is None:
            self._fail_since = now
        if now - self._fail_since >= UNREACHABLE_MINUTES * 60:
            ir.async_create_issue(
                self.hass,
                DOMAIN,
                self._issue_id(),
                is_fixable=False,
                severity=ir.IssueSeverity.WARNING,
                translation_key="unreachable",
                translation_placeholders={
                    "name": self.config_entry.title,
                    "since": self.last_success.strftime("%H:%M") if self.last_success else "?",
                },
            )

    def _succeeded(self) -> None:
        if self._fail_since is not None:
            self._fail_since = None
            ir.async_delete_issue(self.hass, DOMAIN, self._issue_id())
        self.last_success = dt_util.now()

    # ---------------------------------------------------------------- Holen

    async def _async_update_data(self) -> dict[str, Any]:
        self._pick_interval()
        try:
            if self.pending:
                await self._flush_pending()
            now = time.monotonic()
            if (
                self.data is not None
                and not self._force
                and now - self._full_at < FULL_REFRESH_SECONDS
                and self.data.get("today") == dt_util.now().date().isoformat()
            ):
                if await self.client.stamp() == self._stamp:
                    self._succeeded()
                    return self.data
            self._force = False
            state = await self.client.state()
            stamp = int(state.get("stamp") or 0)
            if self._stamp is not None and stamp != self._stamp:
                self.recipe_cache.pop("list", None)
            self._stamp = stamp
            self._full_at = now
            await self._maybe_vocabulary()
            self._succeeded()
            return state
        except OrbitAuthError as err:
            raise ConfigEntryAuthFailed(str(err)) from err
        except OrbitError as err:
            self._failed()
            raise UpdateFailed(str(err)) from err

    async def _maybe_vocabulary(self) -> None:
        if not self._option(CONF_VOICE, DEFAULT_VOICE) or time.monotonic() - self._vocab_at < VOCABULARY_SECONDS and self._vocab_at:
            return
        self._vocab_at = time.monotonic()
        try:
            self.vocabulary = await self.client.vocabulary()
        except OrbitError as err:
            # Älterer Orbit-Server ohne Wortschatz: dann eben ohne (nächster Versuch morgen).
            _LOGGER.debug("Orbit: kein Wortschatz: %s", err)

    async def refresh_now(self) -> None:
        """Nach dem Schreiben: sofort den ganzen Stand holen."""
        self._force = True
        await self.async_refresh()

    # ---------------------------------------------------------------- Hilfen für die Entitäten

    @property
    def family(self) -> dict[str, Any]:
        return (self.data or {}).get("family") or {}

    def member_name(self, member_id: str | None) -> str:
        for m in (self.data or {}).get("members") or []:
            if m.get("id") == member_id:
                return m.get("name") or ""
        return ""

    def member_id(self, name_or_id: str) -> str | None:
        """Mitglied über Kennung, Namen oder Vornamen (ohne Groß/Klein) finden — oder über die Person in Home Assistant."""
        wanted = (name_or_id or "").strip().lower()
        members = (self.data or {}).get("members") or []
        for m in members:
            if m.get("id") == name_or_id or (m.get("name") or "").strip().lower() == wanted:
                return m.get("id")
        for m in members:
            if (m.get("name") or "").strip().lower().split(" ")[0] == wanted:
                return m.get("id")
        if wanted.startswith("person."):
            for mid, entity in self.people().items():
                if entity == wanted:
                    return mid
        return None

    def meter(self, name_or_id: str) -> dict[str, Any] | None:
        """Zähler über Kennung oder Namen (seit 0.10): gleich, sonst Anfang, sonst enthalten (ohne Groß/Klein)."""
        wanted = " ".join((name_or_id or "").lower().split())
        meters = (self.data or {}).get("meters") or []
        if not wanted:
            return None
        for test in (
            lambda n, m: m.get("id") == name_or_id,
            lambda n, m: n == wanted,
            lambda n, m: n.startswith(wanted),
            lambda n, m: wanted in n,
        ):
            for m in meters:
                if test(" ".join((m.get("name") or "").lower().split()), m):
                    return m
        return None

    def pantry_item(self, name_or_id: str) -> dict[str, Any] | None:
        """Vorratsartikel über Kennung oder Namen: gleich, sonst Anfang, sonst enthalten (ohne Groß/Klein)."""
        wanted = " ".join((name_or_id or "").lower().split())
        items = (self.data or {}).get("pantry") or []
        if not wanted:
            return None
        names = [(" ".join((p.get("name") or "").lower().split()), p) for p in items]
        for test in (
            lambda n, p: p.get("id") == name_or_id,
            lambda n, p: n == wanted,
            lambda n, p: n.startswith(wanted),
            lambda n, p: wanted in n,
        ):
            for n, p in names:
                if test(n, p):
                    return p
        return None

    def list_by_name(self, name_or_id: str) -> dict[str, Any] | None:
        wanted = (name_or_id or "").strip().lower()
        for lst in (self.data or {}).get("lists") or []:
            if lst.get("id") == name_or_id or (lst.get("name") or "").strip().lower() == wanted:
                return lst
        return None


def parse_due(task: dict[str, Any]) -> date | datetime | None:
    """Fälligkeit für Home Assistant: mit Uhrzeit als Zeitpunkt, sonst als Tag."""
    if not task.get("due"):
        return None
    if task.get("dueHasTime"):
        parsed = dt_util.parse_datetime(task["due"])
        return dt_util.as_local(parsed) if parsed else None
    return date.fromisoformat(task["dueDay"])


class OrbitEntity(CoordinatorEntity[OrbitCoordinator]):
    """Grundlage aller Orbit-Entitäten: ein Gerät je Gruppe."""

    _attr_has_entity_name = True

    def __init__(self, coordinator: OrbitCoordinator, key: str) -> None:
        super().__init__(coordinator)
        entry = coordinator.config_entry
        self._attr_unique_id = f"{entry.unique_id}_{key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.unique_id or entry.entry_id)},
            name=coordinator.family.get("name") or "Orbit",
            manufacturer="Orbit",
            model="Familien-Organizer",
            entry_type=DeviceEntryType.SERVICE,
            configuration_url="https://meinorbit.web.app",
        )
