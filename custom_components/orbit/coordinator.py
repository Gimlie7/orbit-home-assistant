"""Holt den Orbit-Stand: alle 30 s nur den Stempel, den ganzen Stand nur bei Änderungen."""

from __future__ import annotations

import logging
import time
from datetime import date, datetime
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.update_coordinator import CoordinatorEntity, DataUpdateCoordinator, UpdateFailed
from homeassistant.util import dt as dt_util

from .api import OrbitAuthError, OrbitClient, OrbitError
from .const import DOMAIN, FULL_REFRESH_SECONDS, POLL_INTERVAL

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
        # Rezepte für die Familienkarte (websocket.py): Liste 10 Minuten, einzelne Rezepte bis zum Neustart.
        self.recipe_cache: dict[str, Any] = {}

    async def _async_update_data(self) -> dict[str, Any]:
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
            self._stamp = int(state.get("stamp") or 0)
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
