"""Befehle der Familienkarte (websocket.py) — und was davon bei einem Ausfall wartet.

Ist Orbit nicht erreichbar (Internet weg), merkt sich Home Assistant Abhaken und Eintragen, zeigt sie gleich am
Tablet an und schickt sie nach, sobald Orbit wieder antwortet (coordinator.py). Alles andere (Timer, Termine …)
meldet einen Fehler — ein Timer, der erst Stunden später startet, hilft niemandem.
"""

from __future__ import annotations

import copy
import time
from typing import Any

from .api import OrbitClient

# Was warten darf: Abhaken, Unterpunkte, Artikel eintragen/abhaken, Vorrat zählen (−1 bleibt −1, auch später).
QUEUEABLE = {"complete_task", "toggle_subtask", "add_item", "update_item", "adjust_pantry", "cleaning_done", "water_plant", "vote_poll"}
# Nach einem Tag wird nichts mehr nachgeschickt (dann stimmt es meist nicht mehr).
PENDING_MAX_AGE = 24 * 60 * 60
PENDING_MAX = 100


async def run_action(client: OrbitClient, action: str, d: dict[str, Any]) -> dict[str, Any]:
    """Einen Befehl an Orbit schicken (KeyError: Angabe fehlt)."""
    if action == "complete_task":
        return await client.complete_task(d["task_id"], d.get("by"))
    if action == "reopen_task":
        return await client.reopen_task(d["task_id"])
    if action == "create_task":
        return await client.create_task({k: v for k, v in d.items() if v not in (None, "")})
    if action == "update_task":
        return await client.update_task(d["task_id"], {k: v for k, v in d.items() if k != "task_id"})
    if action == "toggle_subtask":
        return await client.toggle_subtask(d["task_id"], d["subtask_id"], bool(d.get("done", True)))
    if action == "add_item":
        return await client.add_item(d["list_id"], d["name"], d.get("quantity"))
    if action == "update_item":
        return await client.update_item(d["list_id"], d["item_id"], {k: v for k, v in d.items() if k not in ("list_id", "item_id")})
    if action == "delete_item":
        return await client.delete_item(d["list_id"], d["item_id"])
    if action == "start_timer":
        notify = [str(x) for x in d.get("notify") or [] if x]
        return await client.start_timer(int(d["seconds"]), d.get("label") or "", d.get("emoji") or "⏲️", notify)
    if action == "extend_timer":
        return await client.extend_timer(d["timer_id"], int(d.get("seconds") or 60))
    if action == "delete_timer":
        return await client.delete_timer(d["timer_id"])
    if action == "create_event":
        payload = {"title": d["title"], "start": d["start"]}
        if d.get("end"):
            payload["end"] = d["end"]
        if d.get("all_day") is not None:
            payload["allDay"] = bool(d["all_day"])
        return await client.create_event(payload)
    if action == "update_event":
        payload = {k: d[k] for k in ("title", "start", "end", "location", "description") if k in d}
        if "all_day" in d:
            payload["allDay"] = bool(d["all_day"])
        return await client.update_event(d["event_id"], payload)
    if action == "recipe_to_list":
        return await client.recipe_to_list(d["recipe_id"], d["list_id"], d.get("servings"))
    if action == "set_status":
        return await client.set_status(d["member_id"], d.get("status"))
    if action == "adjust_pantry":
        payload = {k: d[k] for k in ("delta", "set", "threshold", "to_list", "list_id", "pack_size", "source") if d.get(k) is not None}
        return await client.adjust_pantry(d["item_id"], payload)
    if action == "pantry_to_list":
        return await client.pantry_to_list(d["item_id"], d.get("list_id"))
    if action == "cleaning_done":
        return await client.cleaning_done(d["duty_id"], {k: d[k] for k in ("day", "done", "by") if d.get(k) is not None})
    if action == "water_plant":
        return await client.water_plant(d["plant_id"], d.get("by"))
    if action == "vote_poll":
        return await client.vote_poll(d["poll_id"], int(d["option"]), d.get("by"))
    if action == "add_meter_reading":
        return await client.add_meter_reading(d["meter_id"], float(d["value"]), d.get("at"))
    if action == "refill_med":
        return await client.refill_med(d["med_id"], d.get("amount"))
    if action == "refresh":
        return {}
    raise KeyError(action)


def apply_offline(state: dict[str, Any] | None, action: str, d: dict[str, Any]) -> dict[str, Any] | None:
    """Der Stand, wie er nach dem Befehl aussähe — damit das Tablet das Häkchen gleich zeigt. `None`: unverändert."""
    if not state:
        return None
    new = copy.deepcopy(state)
    now = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    if action == "complete_task":
        for t in new.get("tasks") or []:
            if t.get("id") == d.get("task_id"):
                names = [m.get("name") for m in new.get("members") or [] if m.get("id") == d.get("by")]
                t.update(status="done", completedAt=now, doneByNames=names, pending=True)
                return new
    elif action == "toggle_subtask":
        for t in new.get("tasks") or []:
            if t.get("id") == d.get("task_id"):
                for s in t.get("subtasks") or []:
                    if s.get("id") == d.get("subtask_id"):
                        s["done"] = bool(d.get("done", True))
                        return new
    elif action == "add_item":
        for lst in new.get("lists") or []:
            if lst.get("id") == d.get("list_id"):
                lst.setdefault("items", []).insert(0, {
                    "id": f"pending-{int(time.time() * 1000)}", "name": d.get("name") or "", "quantity": d.get("quantity"),
                    "checked": False, "pending": True,
                })
                return new
    elif action == "update_item" and "checked" in d:
        for lst in new.get("lists") or []:
            if lst.get("id") == d.get("list_id"):
                for i in lst.get("items") or []:
                    if i.get("id") == d.get("item_id"):
                        i["checked"] = bool(d["checked"])
                        i["pending"] = True
                        return new
    elif action == "adjust_pantry":
        for p in new.get("pantry") or []:
            if p.get("id") == d.get("item_id"):
                count = p.get("count") or 0
                count = int(d["set"]) if d.get("set") is not None else max(0, count + int(d.get("delta") or 0))
                unit = p.get("unit") or ""
                p.update(count=count, quantity=f"{count} {unit}".strip(), empty=count == 0, pending=True)
                return new
    elif action == "vote_poll":
        by = d.get("by") or (new.get("me") or {}).get("id")
        for poll in new.get("polls") or []:
            if poll.get("id") == d.get("poll_id"):
                options = poll.get("options") or []
                idx = int(d.get("option", -1))
                if not 0 <= idx < len(options) or not by:
                    return None
                for opt in options:
                    opt["voters"] = [v for v in opt.get("voters") or [] if v != by]
                options[idx]["voters"].append(by)
                poll["total"] = sum(len(o["voters"]) for o in options)
                poll["pending"] = True
                return new
    return None
