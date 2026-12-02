"""Anzeigen für Dashboard und Automationen: heute fällig, überfällig, nächster Termin, Termine heute,
offene Artikel je Liste, Punkte je Person, Müllabfuhr."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from typing import Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity, SensorStateClass
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from .const import MAX_ATTR_ITEMS
from .coordinator import OrbitConfigEntry, OrbitCoordinator, OrbitEntity


def _today() -> str:
    return dt_util.now().date().isoformat()


def _open_today(data: dict[str, Any]) -> list[dict[str, Any]]:
    today = _today()
    return [
        t
        for t in data.get("tasks") or []
        # Nur heute Fälliges — Überfälliges zählt „Überfällig“ (sonst stünden hier Wochen alter Rückstand).
        if t["status"] != "done" and not t.get("notYetDue") and t.get("dueDay") == today
    ]


def _done_today(data: dict[str, Any]) -> list[dict[str, Any]]:
    today = dt_util.now().date()
    out = [
        t
        for t in data.get("tasks") or []
        if t["status"] == "done"
        and t.get("completedAt")
        and dt_util.as_local(dt_util.parse_datetime(t["completedAt"])).date() == today
    ]
    return sorted(out, key=lambda t: t["completedAt"], reverse=True)


def _task_line(t: dict[str, Any]) -> dict[str, Any]:
    return {
        "title": t["title"],
        "who": ", ".join(t.get("assigneeNames") or []) or None,
        "due": t.get("due"),
        "overdue": bool(t.get("overdue")),
        "points": t.get("points") or 0,
    }


def _event_start(e: dict[str, Any]) -> datetime:
    if e.get("allDay"):
        return dt_util.start_of_local_day(date.fromisoformat(e["start"]))
    return dt_util.as_local(dt_util.parse_datetime(e["start"]))


def _event_end(e: dict[str, Any]) -> datetime:
    if e.get("allDay"):
        return dt_util.start_of_local_day(date.fromisoformat(e["end"]))
    return dt_util.as_local(dt_util.parse_datetime(e["end"]))


def _event_line(e: dict[str, Any]) -> dict[str, Any]:
    start = _event_start(e)
    return {
        "title": e["title"],
        "time": None if e.get("allDay") else start.strftime("%H:%M"),
        "all_day": bool(e.get("allDay")),
        "start": start.isoformat(),
        "location": e.get("location"),
        "birthday": bool(e.get("birthday")),
    }


def _events_today(data: dict[str, Any]) -> list[dict[str, Any]]:
    now = dt_util.now()
    day_start = dt_util.start_of_local_day(now)
    day_end = dt_util.start_of_local_day(now.date() + timedelta(days=1))
    return [e for e in data.get("events") or [] if _event_start(e) < day_end and _event_end(e) > day_start]


def _next_event(data: dict[str, Any]) -> dict[str, Any] | None:
    now = dt_util.now()
    for e in data.get("events") or []:
        if not e.get("allDay") and _event_start(e) >= now:
            return e
    return None


@dataclass(frozen=True, kw_only=True)
class FixedSensor:
    key: str
    value: Callable[[dict[str, Any]], Any]
    attrs: Callable[[dict[str, Any]], dict[str, Any]] | None = None
    unit: str | None = None
    icon: str | None = None
    device_class: SensorDeviceClass | None = None


FIXED: tuple[FixedSensor, ...] = (
    FixedSensor(
        key="tasks_today",
        value=lambda d: len(_open_today(d)),
        attrs=lambda d: {"tasks": [_task_line(t) for t in _open_today(d)[:MAX_ATTR_ITEMS]]},
        icon="mdi:checkbox-marked-circle-outline",
    ),
    FixedSensor(
        key="tasks_overdue",
        value=lambda d: sum(1 for t in d.get("tasks") or [] if t.get("overdue")),
        attrs=lambda d: {"tasks": [_task_line(t) for t in d.get("tasks") or [] if t.get("overdue")][:MAX_ATTR_ITEMS]},
        icon="mdi:alert-circle-outline",
    ),
    FixedSensor(
        key="done_today",
        value=lambda d: len(_done_today(d)),
        attrs=lambda d: {
            "tasks": [
                {
                    "title": t["title"],
                    "who": ", ".join(t.get("doneByNames") or []) or t.get("completedByName"),
                    "time": dt_util.as_local(dt_util.parse_datetime(t["completedAt"])).strftime("%H:%M"),
                    "points": t.get("points") or 0,
                }
                for t in _done_today(d)[:MAX_ATTR_ITEMS]
            ]
        },
        icon="mdi:party-popper",
    ),
    FixedSensor(
        key="timers",
        value=lambda d: sum(1 for t in d.get("timers") or [] if t["status"] == "running"),
        attrs=lambda d: {"timers": [{k: t.get(k) for k in ("label", "emoji", "endsAt", "status")} for t in d.get("timers") or []]},
        icon="mdi:timer-outline",
    ),
    FixedSensor(
        key="stock_low",
        value=lambda d: sum(1 for p in d.get("pantry") or [] if p.get("low") or p.get("empty")),
        attrs=lambda d: {
            "items": [
                {"name": p["name"], "quantity": p.get("quantity"), "empty": bool(p.get("empty")), "on_list": bool(p.get("onList"))}
                for p in d.get("pantry") or []
                if p.get("low") or p.get("empty")
            ][:MAX_ATTR_ITEMS]
        },
        icon="mdi:package-variant",
    ),
    FixedSensor(
        key="events_today",
        value=lambda d: len(_events_today(d)),
        attrs=lambda d: {"events": [_event_line(e) for e in _events_today(d)[:MAX_ATTR_ITEMS]]},
        icon="mdi:calendar-today",
    ),
    FixedSensor(
        key="next_event",
        value=lambda d: (e := _next_event(d)) and _event_start(e),
        attrs=lambda d: {"title": e["title"], "location": e.get("location")} if (e := _next_event(d)) else {},
        device_class=SensorDeviceClass.TIMESTAMP,
        icon="mdi:calendar-clock",
    ),
    FixedSensor(
        key="next_waste",
        value=lambda d: (w := (d.get("waste") or [None])[0]) and date.fromisoformat(w["next"]),
        attrs=lambda d: {
            "bins": [
                {
                    "name": w["name"],
                    "emoji": w.get("emoji"),
                    "date": w["next"],
                    "days": (date.fromisoformat(w["next"]) - dt_util.now().date()).days,
                    "who": w.get("assigneeName"),
                }
                for w in (d.get("waste") or [])[:MAX_ATTR_ITEMS]
            ]
        },
        device_class=SensorDeviceClass.DATE,
        icon="mdi:trash-can-outline",
    ),
)


async def async_setup_entry(
    hass: HomeAssistant, entry: OrbitConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    coordinator = entry.runtime_data
    known: set[str] = set()

    @callback
    def add_new() -> None:
        data = coordinator.data or {}
        new: list[SensorEntity] = []
        for desc in FIXED:
            if desc.key not in known:
                known.add(desc.key)
                new.append(OrbitFixedSensor(coordinator, desc))
        if data.get("family", {}).get("pointsEnabled", True):
            for member in data.get("members") or []:
                key = f"points:{member['id']}"
                if key not in known:
                    known.add(key)
                    new.append(OrbitPointsSensor(coordinator, member["id"]))
        for lst in data.get("lists") or []:
            key = f"list:{lst['id']}"
            if key not in known:
                known.add(key)
                new.append(OrbitListSensor(coordinator, lst["id"]))
        if new:
            async_add_entities(new)

    add_new()
    entry.async_on_unload(coordinator.async_add_listener(add_new))


class OrbitFixedSensor(OrbitEntity, SensorEntity):
    def __init__(self, coordinator: OrbitCoordinator, desc: FixedSensor) -> None:
        super().__init__(coordinator, desc.key)
        self._desc = desc
        self._attr_translation_key = desc.key
        self._attr_icon = desc.icon
        self._attr_device_class = desc.device_class
        self._attr_native_unit_of_measurement = desc.unit
        if desc.device_class is None:
            self._attr_state_class = SensorStateClass.MEASUREMENT

    @property
    def native_value(self) -> Any:
        return self._desc.value(self.coordinator.data or {})

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        return self._desc.attrs(self.coordinator.data or {}) if self._desc.attrs else None


class OrbitPointsSensor(OrbitEntity, SensorEntity):
    _attr_translation_key = "points"
    _attr_icon = "mdi:star-circle-outline"
    _attr_state_class = SensorStateClass.TOTAL

    def __init__(self, coordinator: OrbitCoordinator, member_id: str) -> None:
        super().__init__(coordinator, f"points_{member_id}")
        self._member_id = member_id
        self._attr_translation_placeholders = {"member": coordinator.member_name(member_id) or "?"}

    def _member(self) -> dict[str, Any] | None:
        return next((m for m in (self.coordinator.data or {}).get("members") or [] if m["id"] == self._member_id), None)

    @property
    def available(self) -> bool:
        return super().available and self._member() is not None

    @property
    def native_value(self) -> int | None:
        m = self._member()
        return m["points"] if m else None

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        m = self._member()
        return {"color": m.get("color"), "name": m.get("name")} if m else None


class OrbitListSensor(OrbitEntity, SensorEntity):
    _attr_icon = "mdi:cart-outline"
    _attr_state_class = SensorStateClass.MEASUREMENT

    def __init__(self, coordinator: OrbitCoordinator, list_id: str) -> None:
        super().__init__(coordinator, f"list_open_{list_id}")
        self._list_id = list_id
        self._attr_translation_key = "list_open"

    def _list(self) -> dict[str, Any] | None:
        return next((lst for lst in (self.coordinator.data or {}).get("lists") or [] if lst["id"] == self._list_id), None)

    @property
    def translation_placeholders(self) -> dict[str, str]:
        lst = self._list()
        return {"list": lst["name"] if lst else "?"}

    @property
    def available(self) -> bool:
        return super().available and self._list() is not None

    @property
    def native_value(self) -> int | None:
        lst = self._list()
        return sum(1 for i in lst["items"] if not i["checked"]) if lst else None

    @property
    def extra_state_attributes(self) -> dict[str, Any] | None:
        lst = self._list()
        if not lst:
            return None
        return {
            "items": [
                f"{i['quantity']} {i['name']}" if i.get("quantity") else i["name"]
                for i in lst["items"]
                if not i["checked"]
            ][:MAX_ATTR_ITEMS]
        }
