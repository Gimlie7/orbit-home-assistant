"""Tätigkeiten (alle und je Person) und Einkaufslisten als Home-Assistant-Listen.

Abhaken einer Tätigkeit läuft wie in der App: Punkte, nächste Wiederholung, Verlauf. In der Liste einer Person
zählt das Abhaken für diese Person („erledigt von“) — praktisch am Küchen-Tablet.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Any

from homeassistant.components.todo import TodoItem, TodoItemStatus, TodoListEntity, TodoListEntityFeature
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from .api import OrbitError
from .const import TASK_LOOKAHEAD_DAYS
from .coordinator import OrbitConfigEntry, OrbitCoordinator, OrbitEntity, parse_due


async def async_setup_entry(
    hass: HomeAssistant, entry: OrbitConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    coordinator = entry.runtime_data
    known: set[str] = set()

    @callback
    def add_new() -> None:
        data = coordinator.data or {}
        new: list[TodoListEntity] = []
        if "tasks" not in known:
            known.add("tasks")
            new.append(OrbitTaskList(coordinator, None))
        for member in data.get("members") or []:
            key = f"member:{member['id']}"
            if key not in known:
                known.add(key)
                new.append(OrbitTaskList(coordinator, member["id"]))
        for lst in data.get("lists") or []:
            key = f"list:{lst['id']}"
            if key not in known:
                known.add(key)
                new.append(OrbitShoppingList(coordinator, lst["id"]))
        if new:
            async_add_entities(new)

    add_new()
    entry.async_on_unload(coordinator.async_add_listener(add_new))


def _due_payload(due: date | datetime | None) -> str | None:
    if due is None:
        return None
    return due.isoformat()


class OrbitTaskList(OrbitEntity, TodoListEntity):
    """Offene Tätigkeiten (fällig bis eine Woche voraus oder ohne Datum) plus die in den letzten 24 Stunden
    erledigten."""

    _attr_supported_features = (
        TodoListEntityFeature.CREATE_TODO_ITEM
        | TodoListEntityFeature.UPDATE_TODO_ITEM
        | TodoListEntityFeature.SET_DUE_DATE_ON_ITEM
        | TodoListEntityFeature.SET_DUE_DATETIME_ON_ITEM
    )

    def __init__(self, coordinator: OrbitCoordinator, member_id: str | None) -> None:
        super().__init__(coordinator, "tasks" if member_id is None else f"tasks_{member_id}")
        self._member_id = member_id
        if member_id is None:
            self._attr_translation_key = "tasks"
        else:
            self._attr_translation_key = "member_tasks"
            self._attr_translation_placeholders = {"member": coordinator.member_name(member_id) or "?"}

    @property
    def available(self) -> bool:
        if not super().available:
            return False
        if self._member_id is None:
            return True
        return any(m["id"] == self._member_id for m in (self.coordinator.data or {}).get("members") or [])

    def _tasks(self) -> list[dict[str, Any]]:
        # Am Küchen-Bildschirm zählt das Nahe: was offen ist und höchstens eine Woche voraus fällig wird.
        horizon = (dt_util.now().date() + timedelta(days=TASK_LOOKAHEAD_DAYS)).isoformat()
        out = []
        for t in (self.coordinator.data or {}).get("tasks") or []:
            if t.get("notYetDue") or (t.get("dueDay") and t["dueDay"] > horizon):
                continue
            if self._member_id is not None and t["assignees"] and self._member_id not in t["assignees"]:
                continue
            out.append(t)
        today = dt_util.now().date().isoformat()

        def order(t: dict[str, Any]) -> tuple:
            day = t.get("dueDay")
            if t["status"] == "done":
                group = 4
            elif day == today:
                group = 0
            elif day and day < today:
                group = 1
            elif day:
                group = 2
            else:
                group = 3
            # Überfälliges: das Jüngste zuerst; sonst nach Fälligkeit.
            parsed = dt_util.parse_datetime(t["due"]) if t.get("due") else None
            seconds = parsed.timestamp() if parsed else 0.0
            return (group, -seconds if group == 1 else seconds, t["title"])

        return sorted(out, key=order)

    def _description(self, task: dict[str, Any]) -> str | None:
        if task["status"] == "done":
            who = ", ".join(task.get("doneByNames") or []) or task.get("completedByName") or ""
            when = dt_util.parse_datetime(task["completedAt"]) if task.get("completedAt") else None
            return "Erledigt" + (f" von {who}" if who else "") + (f" um {dt_util.as_local(when):%H:%M}" if when else "")
        parts: list[str] = []
        if self._member_id is None and task.get("assigneeNames"):
            parts.append(", ".join(task["assigneeNames"]))
        if task.get("points"):
            parts.append(f"{task['points']} Punkte")
        if task.get("recurring"):
            parts.append("wiederkehrend")
        head = " · ".join(parts)
        body = task.get("description") or ""
        subs = "\n".join(f"{'☑' if x['done'] else '☐'} {x['title']}" for x in task.get("subtasks") or [])
        text = "\n".join(p for p in (head, body, subs) if p)
        return text or None

    @property
    def todo_items(self) -> list[TodoItem]:
        return [
            TodoItem(
                summary=t["title"],
                uid=t["id"],
                status=TodoItemStatus.COMPLETED if t["status"] == "done" else TodoItemStatus.NEEDS_ACTION,
                due=parse_due(t),
                description=self._description(t),
            )
            for t in self._tasks()
        ]

    async def async_create_todo_item(self, item: TodoItem) -> None:
        payload: dict[str, Any] = {"title": item.summary or "Tätigkeit"}
        if item.due is not None:
            payload["due"] = _due_payload(item.due)
        if self._member_id:
            payload["assignee"] = self._member_id
        try:
            await self.coordinator.client.create_task(payload)
        except OrbitError as err:
            raise HomeAssistantError(str(err)) from err
        await self.coordinator.refresh_now()

    async def async_update_todo_item(self, item: TodoItem) -> None:
        current = next((t for t in self._tasks() if t["id"] == item.uid), None)
        if current is None:
            raise HomeAssistantError("Tätigkeit nicht mehr vorhanden")
        client = self.coordinator.client
        try:
            changes: dict[str, Any] = {}
            if item.summary and item.summary != current["title"]:
                changes["title"] = item.summary
            if item.due != parse_due(current):
                changes["due"] = _due_payload(item.due)
            if changes:
                await client.update_task(current["id"], changes)
            was_done = current["status"] == "done"
            if item.status == TodoItemStatus.COMPLETED and not was_done:
                result = await client.complete_task(current["id"], self._member_id or await self._acting_member(current))
                if not result.get("completed"):
                    raise HomeAssistantError(result.get("reason") or "Konnte nicht abgehakt werden")
            elif item.status == TodoItemStatus.NEEDS_ACTION and was_done:
                await client.reopen_task(current["id"])
        except OrbitError as err:
            raise HomeAssistantError(str(err)) from err
        finally:
            await self.coordinator.refresh_now()


    async def _acting_member(self, task: dict[str, Any]) -> str | None:
        """Wer hakt ab? Genau eine zuständige Person bekommt die Punkte; sonst die in Home Assistant angemeldete
        Person, wenn sie in Orbit gleich heißt (am Familien-Tablet ohne eigene Anmeldung: der Schlüssel)."""
        if len(task.get("assignees") or []) == 1:
            return task["assignees"][0]
        user_id = self._context.user_id if self._context else None
        if user_id:
            user = await self.hass.auth.async_get_user(user_id)
            if user and user.name:
                return self.coordinator.member_id(user.name.split()[0]) or self.coordinator.member_id(user.name)
        return None


class OrbitShoppingList(OrbitEntity, TodoListEntity):
    """Eine Orbit-Liste (Einkauf, Packliste …): offene Artikel plus die in den letzten 24 Stunden abgehakten.
    Die Menge steht in der Beschreibung."""

    _attr_supported_features = (
        TodoListEntityFeature.CREATE_TODO_ITEM
        | TodoListEntityFeature.UPDATE_TODO_ITEM
        | TodoListEntityFeature.DELETE_TODO_ITEM
        | TodoListEntityFeature.SET_DESCRIPTION_ON_ITEM
    )

    def __init__(self, coordinator: OrbitCoordinator, list_id: str) -> None:
        super().__init__(coordinator, f"list_{list_id}")
        self._list_id = list_id

    def _list(self) -> dict[str, Any] | None:
        for lst in (self.coordinator.data or {}).get("lists") or []:
            if lst["id"] == self._list_id:
                return lst
        return None

    @property
    def name(self) -> str | None:
        lst = self._list()
        return lst["name"] if lst else None

    async def async_added_to_hass(self) -> None:
        """Sprach-Alias: Assist findet die Liste unter ihrem Orbit-Namen („Füge Milch zu Wocheneinkauf hinzu“).
        Nur wenn noch kein Alias gesetzt ist — eigene Aliase bleiben unangetastet."""
        await super().async_added_to_hass()
        lst = self._list()
        if not lst or not self.registry_entry or self.registry_entry.aliases:
            return
        aliases = {lst["name"]}
        # Die erste Einkaufsliste heißt für die Sprache außerdem „Einkaufsliste“ / „Shopping list“.
        shopping = [x for x in (self.coordinator.data or {}).get("lists") or [] if x.get("kind") == "shopping"]
        taken = {
            (st.attributes.get("friendly_name") or "").strip().lower()
            for st in self.hass.states.async_all("todo")
            if st.entity_id != self.entity_id
        }
        if shopping and shopping[0]["id"] == self._list_id:
            aliases |= {n for n in ("Einkaufsliste", "Shopping list") if n.lower() not in taken}
        er.async_get(self.hass).async_update_entity(self.entity_id, aliases=aliases)

    @property
    def available(self) -> bool:
        return super().available and self._list() is not None

    @property
    def todo_items(self) -> list[TodoItem]:
        lst = self._list() or {}
        return [
            TodoItem(
                summary=i["name"],
                uid=i["id"],
                status=TodoItemStatus.COMPLETED if i["checked"] else TodoItemStatus.NEEDS_ACTION,
                description=i.get("quantity"),
            )
            for i in lst.get("items") or []
        ]

    async def async_create_todo_item(self, item: TodoItem) -> None:
        try:
            await self.coordinator.client.add_item(self._list_id, item.summary or "", item.description)
        except OrbitError as err:
            raise HomeAssistantError(str(err)) from err
        await self.coordinator.refresh_now()

    async def async_update_todo_item(self, item: TodoItem) -> None:
        current = next((i for i in (self._list() or {}).get("items") or [] if i["id"] == item.uid), None)
        if current is None:
            raise HomeAssistantError("Artikel nicht mehr vorhanden")
        payload: dict[str, Any] = {}
        checked = item.status == TodoItemStatus.COMPLETED
        if checked != current["checked"]:
            payload["checked"] = checked
        if item.summary and item.summary != current["name"]:
            payload["name"] = item.summary
        if (item.description or None) != (current.get("quantity") or None):
            payload["quantity"] = item.description or None
        if not payload:
            return
        try:
            await self.coordinator.client.update_item(self._list_id, current["id"], payload)
        except OrbitError as err:
            raise HomeAssistantError(str(err)) from err
        await self.coordinator.refresh_now()

    async def async_delete_todo_items(self, uids: list[str]) -> None:
        try:
            for uid in uids:
                await self.coordinator.client.delete_item(self._list_id, uid)
        except OrbitError as err:
            raise HomeAssistantError(str(err)) from err
        finally:
            await self.coordinator.refresh_now()
