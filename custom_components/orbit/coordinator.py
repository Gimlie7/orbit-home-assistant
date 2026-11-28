"""Holt den Orbit-Stand: alle 30 s nur den Stempel, den ganzen Stand nur bei Änderungen.

Nachts (Standard 0–5 Uhr) und wenn niemand zu Hause ist, wird nur alle paar Minuten gefragt. „Niemand zu Hause“
heißt: Es gibt Personen mit Ortung (Home-Assistant-App, Router …) und keine davon ist zu Hause. Ohne Ortung bleibt
es beim normalen Takt. Kommt jemand heim oder endet die Nacht, wird sofort nachgesehen.
"""

from __future__ import annotations

import logging
import time
from datetime import date, datetime, timedelta
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_STATE_CHANGED, STATE_HOME
from homeassistant.core import CALLBACK_TYPE, Event, HomeAssistant, callback
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.update_coordinator import CoordinatorEntity, DataUpdateCoordinator, UpdateFailed
from homeassistant.util import dt as dt_util

from .api import OrbitAuthError, OrbitClient, OrbitError
from .const import (
    CONF_AWAY,
    CONF_NIGHT,
    CONF_NIGHT_END,
    CONF_NIGHT_START,
    CONF_SLOW_MINUTES,
    DEFAULT_AWAY,
    DEFAULT_NIGHT,
    DEFAULT_NIGHT_END,
    DEFAULT_NIGHT_START,
    DEFAULT_SLOW_MINUTES,
    DOMAIN,
    FULL_REFRESH_SECONDS,
    POLL_INTERVAL,
)

_LOGGER = logging.getLogger(__name__)

type OrbitConfigEntry = ConfigEntry[OrbitCoordinator]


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
        known = [s for s in tracked if s.state not in ("unknown", "unavailable")]
        return bool(known) and all(s.state != STATE_HOME for s in known)

    def _pick_interval(self) -> None:
        reason = "night" if self.is_night() else "away" if self.nobody_home() else None
        self.quiet_reason = reason
        minutes = max(1, int(self._option(CONF_SLOW_MINUTES, DEFAULT_SLOW_MINUTES)))
        self.update_interval = timedelta(minutes=minutes) if reason else POLL_INTERVAL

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
            if self.quiet_reason == "away" and came_home:
                self.hass.async_create_task(self.async_request_refresh())
            elif self.quiet_reason is None and self.nobody_home():
                self._pick_interval()

        @callback
        def hour_changed(now: datetime) -> None:
            was_quiet = self.quiet_reason is not None
            self._pick_interval()
            if was_quiet and self.quiet_reason is None:
                self.hass.async_create_task(self.async_request_refresh())

        self._unsubs.append(self.hass.bus.async_listen(EVENT_STATE_CHANGED, person_changed))
        self._unsubs.append(async_track_time_change(self.hass, hour_changed, minute=0, second=5))

    @callback
    def async_stop_watching(self) -> None:
        while self._unsubs:
            self._unsubs.pop()()

    async def _async_update_data(self) -> dict[str, Any]:
        self._pick_interval()
        try:
            now = time.monotonic()
            if (
                self.data is not None
                and not self._force
                and now - self._full_at < FULL_REFRESH_SECONDS
                and self.data.get("today") == dt_util.now().date().isoformat()
            ):
                if await self.client.stamp() == self._stamp:
                    return self.data
            self._force = False
            state = await self.client.state()
            stamp = int(state.get("stamp") or 0)
            if self._stamp is not None and stamp != self._stamp:
                self.recipe_cache.pop("list", None)
            self._stamp = stamp
            self._full_at = now
            return state
        except OrbitAuthError as err:
            raise ConfigEntryAuthFailed(str(err)) from err
        except OrbitError as err:
            raise UpdateFailed(str(err)) from err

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
        """Mitglied über Kennung oder Namen (ohne Groß/Klein) finden."""
        wanted = (name_or_id or "").strip().lower()
        for m in (self.data or {}).get("members") or []:
            if m.get("id") == name_or_id or (m.get("name") or "").strip().lower() == wanted:
                return m.get("id")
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
