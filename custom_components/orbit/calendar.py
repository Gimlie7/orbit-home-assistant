"""Der Familienkalender (mit Serien, Geburtstagen und Feiertagen) — Termine lassen sich auch anlegen."""

from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Any

from homeassistant.components.calendar import CalendarEntity, CalendarEntityFeature, CalendarEvent
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from .api import OrbitError
from .coordinator import OrbitConfigEntry, OrbitCoordinator, OrbitEntity


async def async_setup_entry(
    hass: HomeAssistant, entry: OrbitConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    async_add_entities([OrbitCalendar(entry.runtime_data)])


def to_event(raw: dict[str, Any]) -> CalendarEvent:
    if raw.get("allDay"):
        start: date | datetime = date.fromisoformat(raw["start"])
        end: date | datetime = date.fromisoformat(raw["end"])
    else:
        start = dt_util.as_local(dt_util.parse_datetime(raw["start"]))
        end = dt_util.as_local(dt_util.parse_datetime(raw["end"]))
        if end <= start:
            end = start + timedelta(minutes=1)
    return CalendarEvent(
        start=start,
        end=end,
        summary=raw.get("title") or "Termin",
        description=raw.get("description"),
        location=raw.get("location"),
        uid=raw.get("uid"),
    )


class OrbitCalendar(OrbitEntity, CalendarEntity):
    _attr_translation_key = "calendar"
    _attr_supported_features = CalendarEntityFeature.CREATE_EVENT

    def __init__(self, coordinator: OrbitCoordinator) -> None:
        super().__init__(coordinator, "calendar")

    @property
    def event(self) -> CalendarEvent | None:
        """Der laufende oder nächste Termin."""
        now = dt_util.now()
        for raw in (self.coordinator.data or {}).get("events") or []:
            event = to_event(raw)
            end = event.end if isinstance(event.end, datetime) else dt_util.start_of_local_day(event.end)
            if end > now:
                return event
        return None

    async def async_get_events(self, hass: HomeAssistant, start_date: datetime, end_date: datetime) -> list[CalendarEvent]:
        try:
            raw = await self.coordinator.client.events(start_date.isoformat(), end_date.isoformat())
        except OrbitError as err:
            raise HomeAssistantError(str(err)) from err
        return [to_event(e) for e in raw]

    async def async_create_event(self, **kwargs: Any) -> None:
        start = kwargs["dtstart"]
        end = kwargs.get("dtend")
        all_day = not isinstance(start, datetime)
        payload: dict[str, Any] = {
            "title": kwargs.get("summary") or "Termin",
            "start": start.isoformat(),
            "allDay": all_day,
        }
        if end is not None:
            payload["end"] = end.isoformat()
        if kwargs.get("description"):
            payload["description"] = kwargs["description"]
        if kwargs.get("location"):
            payload["location"] = kwargs["location"]
        if kwargs.get("rrule"):
            raise HomeAssistantError("Wiederkehrende Termine bitte in der Orbit-App anlegen")
        try:
            await self.coordinator.client.create_event(payload)
        except OrbitError as err:
            raise HomeAssistantError(str(err)) from err
        await self.coordinator.refresh_now()
