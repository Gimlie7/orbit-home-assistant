"""Draht für die Orbit-Familienkarte (www/orbit-family-card.js): Stand laufend schicken, Befehle ausführen,
Rezepte laden. Die Karte spricht nur mit Home Assistant — der Zugangsschlüssel verlässt Home Assistant nie."""

from __future__ import annotations

import time
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store

from .actions import QUEUEABLE, run_action
from .api import OrbitConnectionError, OrbitError
from .const import CONF_CREATE_DASHBOARD, CONF_PRESENCE_SYNC, DEFAULT_PRESENCE_SYNC, DOMAIN
from .coordinator import OrbitCoordinator

RECIPE_LIST_SECONDS = 10 * 60


def _coordinator(hass: HomeAssistant, entry_id: str | None) -> OrbitCoordinator:
    entries = list(hass.config_entries.async_loaded_entries(DOMAIN))
    if entry_id:
        entries = [e for e in entries if e.entry_id == entry_id]
    if not entries:
        raise OrbitError("Keine eingerichtete Orbit-Gruppe gefunden")
    return entries[0].runtime_data


@callback
def async_register(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_entries)
    websocket_api.async_register_command(hass, ws_subscribe)
    websocket_api.async_register_command(hass, ws_action)
    websocket_api.async_register_command(hass, ws_recipes)
    websocket_api.async_register_command(hass, ws_recipe)
    websocket_api.async_register_command(hass, ws_dashboard_state)
    websocket_api.async_register_command(hass, ws_events)
    websocket_api.async_register_command(hass, ws_pantry_log)
    websocket_api.async_register_command(hass, ws_med_log)


@websocket_api.websocket_command({vol.Required("type"): "orbit/entries"})
@callback
def ws_entries(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    connection.send_result(
        msg["id"],
        [
            {"entry_id": e.entry_id, "title": e.title}
            for e in hass.config_entries.async_loaded_entries(DOMAIN)
        ],
    )


@websocket_api.websocket_command({vol.Required("type"): "orbit/subscribe", vol.Optional("entry_id"): str})
@callback
def ws_subscribe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        coordinator = _coordinator(hass, msg.get("entry_id"))
    except OrbitError as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return

    @callback
    def push() -> None:
        connection.send_message(
            websocket_api.event_message(
                msg["id"],
                {
                    "entry_id": coordinator.config_entry.entry_id,
                    "state": coordinator.data,
                    "error": None if coordinator.last_update_success else str(coordinator.last_exception or ""),
                    # 0.5.0: Stand von wann, wartende Änderungen, Orbit-Mitglied → Person (für „Wer ist wo?“).
                    "updated_at": coordinator.last_success.isoformat() if coordinator.last_success else None,
                    "pending": len(coordinator.pending),
                    "people": coordinator.people(),
                    "presence_sync": bool(
                        coordinator.config_entry.options.get(CONF_PRESENCE_SYNC, DEFAULT_PRESENCE_SYNC)
                    ),
                },
            )
        )

    connection.subscriptions[msg["id"]] = coordinator.async_add_listener(push)
    connection.send_result(msg["id"])
    push()


ACTIONS = vol.In(
    [
        "complete_task",
        "reopen_task",
        "create_task",
        "update_task",
        "toggle_subtask",
        "add_item",
        "update_item",
        "delete_item",
        "start_timer",
        "extend_timer",
        "delete_timer",
        "recipe_to_list",
        "create_event",
        "update_event",
        "set_status",
        "adjust_pantry",
        "pantry_to_list",
        "refill_med",
        "add_meter_reading",
        "cleaning_done",
        "water_plant",
        "vote_poll",
        "refresh",
    ]
)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "orbit/action",
        vol.Optional("entry_id"): str,
        vol.Required("action"): ACTIONS,
        vol.Optional("data", default={}): dict,
    }
)
@websocket_api.async_response
async def ws_action(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        coordinator = _coordinator(hass, msg.get("entry_id"))
        action = msg["action"]
        try:
            result = await run_action(coordinator.client, action, msg["data"])
        except OrbitConnectionError:
            if action not in QUEUEABLE:
                raise
            # Internet weg: merken und später nachschicken — am Tablet ist es gleich abgehakt.
            await coordinator.queue(action, msg["data"])
            connection.send_result(msg["id"], {"queued": True})
            return
        await coordinator.refresh_now()
        connection.send_result(msg["id"], result)
    except KeyError as err:
        connection.send_error(msg["id"], "invalid_format", f"Angabe fehlt: {err}")
    except OrbitError as err:
        connection.send_error(msg["id"], "orbit_error", str(err))


@websocket_api.websocket_command({vol.Required("type"): "orbit/recipes", vol.Optional("entry_id"): str})
@websocket_api.async_response
async def ws_recipes(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        coordinator = _coordinator(hass, msg.get("entry_id"))
        cache = coordinator.recipe_cache
        if cache.get("list") is None or time.monotonic() - cache.get("at", 0) > RECIPE_LIST_SECONDS:
            cache["list"] = await coordinator.client.recipes()
            cache["at"] = time.monotonic()
        connection.send_result(msg["id"], cache["list"])
    except OrbitError as err:
        connection.send_error(msg["id"], "orbit_error", str(err))


@websocket_api.websocket_command(
    {vol.Required("type"): "orbit/recipe", vol.Optional("entry_id"): str, vol.Required("recipe_id"): str}
)
@websocket_api.async_response
async def ws_recipe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        coordinator = _coordinator(hass, msg.get("entry_id"))
        details = coordinator.recipe_cache.setdefault("details", {})
        if msg["recipe_id"] not in details:
            if len(details) > 60:
                details.clear()
            details[msg["recipe_id"]] = await coordinator.client.recipe(msg["recipe_id"])
        connection.send_result(msg["id"], details[msg["recipe_id"]])
    except OrbitError as err:
        connection.send_error(msg["id"], "orbit_error", str(err))


@websocket_api.websocket_command(
    {vol.Required("type"): "orbit/pantry_log", vol.Optional("entry_id"): str, vol.Required("item_id"): str}
)
@websocket_api.async_response
async def ws_pantry_log(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Verlauf eines Vorratsartikels für das Fenster an der Karte (wird nur beim Öffnen geholt)."""
    try:
        coordinator = _coordinator(hass, msg.get("entry_id"))
        connection.send_result(msg["id"], await coordinator.client.pantry_log(msg["item_id"]))
    except OrbitError as err:
        connection.send_error(msg["id"], "orbit_error", str(err))


@websocket_api.websocket_command(
    {vol.Required("type"): "orbit/med_log", vol.Optional("entry_id"): str, vol.Required("med_id"): str}
)
@websocket_api.async_response
async def ws_med_log(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Verlauf eines Medikaments für das Fenster an der Karte (beim Öffnen geholt)."""
    try:
        coordinator = _coordinator(hass, msg.get("entry_id"))
        connection.send_result(msg["id"], await coordinator.client.med_log(msg["med_id"]))
    except OrbitError as err:
        connection.send_error(msg["id"], "orbit_error", str(err))


@websocket_api.websocket_command({vol.Required("type"): "orbit/dashboard_state", vol.Optional("done"): bool})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_dashboard_state(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Hat die Familienkarte das Dashboard „Familie“ schon angelegt? (Einmal — gelöscht bleibt gelöscht.)"""
    store: Store[dict[str, Any]] = Store(hass, 1, f"{DOMAIN}.frontend")
    data = await store.async_load() or {}
    if msg.get("done"):
        data["dashboard_created"] = True
        await store.async_save(data)
    connection.send_result(
        msg["id"],
        {
            "entries": len(list(hass.config_entries.async_loaded_entries(DOMAIN))),
            # Nur wenn beim Einrichten ausdrücklich angehakt — sonst legt die Karte nichts an.
            "wanted": any(
                e.data.get(CONF_CREATE_DASHBOARD) for e in hass.config_entries.async_loaded_entries(DOMAIN)
            ),
            "done": bool(data.get("dashboard_created")),
        },
    )


@websocket_api.websocket_command(
    {vol.Required("type"): "orbit/events", vol.Optional("entry_id"): str, vol.Required("start"): str, vol.Required("end"): str}
)
@websocket_api.async_response
async def ws_events(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Termine eines Zeitraums für die Monats- und Wochenansicht (Serien aufgelöst)."""
    try:
        coordinator = _coordinator(hass, msg.get("entry_id"))
        connection.send_result(msg["id"], await coordinator.client.events(msg["start"], msg["end"]))
    except OrbitError as err:
        connection.send_error(msg["id"], "orbit_error", str(err))
