"""Was hat sich in Orbit getan? Aus zwei Ständen hintereinander werden Ereignisse für Automationen.

Home Assistant bekommt sie als Ereignis `orbit_event` (mit `type`) und als Geräte-Auslöser im Automations-Editor
(device_trigger.py): „Aufgabe erledigt“, „Etwas auf die Einkaufsliste gesetzt“, „Timer abgelaufen“ …
Reine Logik ohne Home Assistant — lässt sich so ohne Home Assistant prüfen.
"""

from __future__ import annotations

from typing import Any

EVENT_ORBIT = "orbit_event"

# Die Arten (auch die Namen der Geräte-Auslöser).
TASK_COMPLETED = "task_completed"
TASK_ADDED = "task_added"
ITEM_ADDED = "item_added"
ITEM_CHECKED = "item_checked"
TIMER_STARTED = "timer_started"
TIMER_FINISHED = "timer_finished"
STATUS_CHANGED = "status_changed"
WALL_POST = "wall_post"
STOCK_LOW = "stock_low"
TRIGGER_TYPES = [
    TASK_COMPLETED, TASK_ADDED, ITEM_ADDED, ITEM_CHECKED, TIMER_STARTED, TIMER_FINISHED, STATUS_CHANGED, WALL_POST,
    STOCK_LOW,
]

# Ein großer Import (z. B. 200 Artikel) soll keine 200 Automationen auslösen.
MAX_EVENTS = 30


def _by_id(items: list[dict[str, Any]] | None) -> dict[str, dict[str, Any]]:
    return {i["id"]: i for i in items or [] if isinstance(i, dict) and i.get("id")}


def _done_by(task: dict[str, Any]) -> str:
    names = [n for n in task.get("doneByNames") or [] if n]
    return ", ".join(names) if names else (task.get("completedByName") or "")


def diff_states(old: dict[str, Any] | None, new: dict[str, Any] | None) -> list[tuple[str, dict[str, Any]]]:
    """Ereignisse zwischen [old] und [new] (Antworten von `/v1/state`). Beim ersten Stand: keine."""
    if not old or not new:
        return []
    out: list[tuple[str, dict[str, Any]]] = []

    old_tasks, new_tasks = _by_id(old.get("tasks")), _by_id(new.get("tasks"))
    completed_titles: set[str] = set()
    for tid, t in new_tasks.items():
        before = old_tasks.get(tid)
        if before and before.get("status") != "done" and t.get("status") == "done":
            completed_titles.add(t.get("title") or "")
            out.append((TASK_COMPLETED, {
                "task_id": tid, "title": t.get("title") or "", "by": _done_by(t), "points": t.get("points") or 0,
            }))
    for tid, t in new_tasks.items():
        # Die nächste Instanz einer Serie nach dem Abhaken ist keine „neue Aufgabe“.
        if tid in old_tasks or t.get("status") == "done" or (t.get("recurring") and t.get("title") in completed_titles):
            continue
        out.append((TASK_ADDED, {
            "task_id": tid, "title": t.get("title") or "", "due": t.get("dueDay"),
            "assignees": list(t.get("assigneeNames") or []),
        }))

    old_lists, new_lists = _by_id(old.get("lists")), _by_id(new.get("lists"))
    for lid, lst in new_lists.items():
        if lid not in old_lists:
            continue
        before = _by_id(old_lists[lid].get("items"))
        for iid, item in _by_id(lst.get("items")).items():
            base = {"list": lst.get("name") or "", "list_id": lid, "item": item.get("name") or "", "quantity": item.get("quantity")}
            if iid not in before:
                if not item.get("checked"):
                    out.append((ITEM_ADDED, base))
            elif item.get("checked") and not before[iid].get("checked"):
                out.append((ITEM_CHECKED, base))

    old_timers = _by_id(old.get("timers"))
    for tid, tm in _by_id(new.get("timers")).items():
        if tid not in old_timers and tm.get("status") == "running":
            out.append((TIMER_STARTED, {
                "timer_id": tid, "label": tm.get("label") or "", "emoji": tm.get("emoji") or "",
                "minutes": round((tm.get("durationSeconds") or 0) / 60, 1), "ends_at": tm.get("endsAt"),
            }))

    old_members = _by_id(old.get("members"))
    for mid, m in _by_id(new.get("members")).items():
        before = old_members.get(mid)
        if before is not None and before.get("status") != m.get("status"):
            out.append((STATUS_CHANGED, {
                "member": m.get("name") or "", "member_id": mid, "status": m.get("status"), "old_status": before.get("status"),
            }))

    old_wall = _by_id(old.get("wall"))
    for pid, post in _by_id(new.get("wall")).items():
        if pid not in old_wall:
            out.append((WALL_POST, {"post_id": pid, "author": post.get("authorName") or "", "text": post.get("text") or ""}))

    # Vorrat (0.6): knapp geworden (Mindestbestand bzw. nur noch eins) oder aufgebraucht — egal ob in der App, an
    # der Karte oder per Automation gezählt.
    old_pantry = _by_id(old.get("pantry"))
    for pid, p in _by_id(new.get("pantry")).items():
        before = old_pantry.get(pid)
        if before is None or p.get("count") is None or before.get("count") is None:
            continue
        if p["count"] < before["count"] and ((p.get("low") and not before.get("low")) or (p.get("empty") and not before.get("empty"))):
            out.append((STOCK_LOW, {
                "item_id": pid, "item": p.get("name") or "", "count": p["count"], "quantity": p.get("quantity"),
                "min": p.get("minCount"), "empty": bool(p.get("empty")), "on_list": bool(p.get("onList")),
            }))

    return out[:MAX_EVENTS]


def running_timers(state: dict[str, Any] | None) -> dict[str, dict[str, Any]]:
    """Laufende Timer je „Kennung|Ende“ — verlängert man einen Timer, ändert sich der Schlüssel."""
    out = {}
    for tm in (state or {}).get("timers") or []:
        if tm.get("status") == "running" and tm.get("endsAt") and tm.get("id"):
            out[f"{tm['id']}|{tm['endsAt']}"] = tm
    return out
