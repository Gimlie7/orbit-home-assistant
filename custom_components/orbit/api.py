"""Kleiner Client für die Orbit-Schnittstelle (Bearer-Schlüssel, JSON)."""

from __future__ import annotations

import asyncio
from typing import Any

import aiohttp


class OrbitError(Exception):
    """Die Schnittstelle hat einen Fehler gemeldet."""


class OrbitAuthError(OrbitError):
    """Schlüssel ungültig oder widerrufen."""


class OrbitConnectionError(OrbitError):
    """Orbit nicht erreichbar."""


class OrbitClient:
    """Spricht mit `homeApi` (functions/src/home_api.js)."""

    def __init__(self, session: aiohttp.ClientSession, url: str, api_key: str) -> None:
        self._session = session
        self._url = url.rstrip("/")
        self._key = api_key.strip()

    async def _request(
        self,
        method: str,
        path: str,
        *,
        json: dict[str, Any] | None = None,
        params: dict[str, str] | None = None,
    ) -> dict[str, Any]:
        try:
            async with self._session.request(
                method,
                f"{self._url}{path}",
                json=json,
                params=params,
                headers={"Authorization": f"Bearer {self._key}"},
                timeout=aiohttp.ClientTimeout(total=30),
            ) as resp:
                if resp.status == 401:
                    raise OrbitAuthError("Zugangsschlüssel ungültig oder widerrufen")
                try:
                    data = await resp.json(content_type=None)
                except (aiohttp.ContentTypeError, ValueError):
                    data = None
                if resp.status >= 400:
                    message = data.get("error") if isinstance(data, dict) else None
                    raise OrbitError(message or f"HTTP {resp.status}")
                if not isinstance(data, dict):
                    raise OrbitError("Unerwartete Antwort")
                return data
        except (aiohttp.ClientError, asyncio.TimeoutError) as err:
            raise OrbitConnectionError(str(err) or "Orbit nicht erreichbar") from err

    # ---------------------------------------------------------------- lesen

    async def ping(self) -> dict[str, Any]:
        return await self._request("GET", "/v1/ping")

    async def stamp(self) -> int:
        return int((await self._request("GET", "/v1/stamp")).get("stamp") or 0)

    async def state(self) -> dict[str, Any]:
        return await self._request("GET", "/v1/state")

    async def events(self, start: str, end: str) -> list[dict[str, Any]]:
        data = await self._request("GET", "/v1/events", params={"start": start, "end": end})
        return list(data.get("events") or [])

    # ---------------------------------------------------------------- schreiben

    async def create_task(self, payload: dict[str, Any]) -> dict[str, Any]:
        return await self._request("POST", "/v1/tasks", json=payload)

    async def update_task(self, task_id: str, payload: dict[str, Any]) -> dict[str, Any]:
        return await self._request("PATCH", f"/v1/tasks/{task_id}", json=payload)

    async def complete_task(self, task_id: str, by: str | None = None) -> dict[str, Any]:
        return await self._request("POST", f"/v1/tasks/{task_id}/complete", json={"by": by} if by else {})

    async def reopen_task(self, task_id: str) -> dict[str, Any]:
        return await self._request("POST", f"/v1/tasks/{task_id}/reopen", json={})

    async def create_event(self, payload: dict[str, Any]) -> dict[str, Any]:
        return await self._request("POST", "/v1/events", json=payload)

    async def add_item(self, list_id: str, name: str, quantity: str | None = None) -> dict[str, Any]:
        return await self._request("POST", f"/v1/lists/{list_id}/items", json={"name": name, "quantity": quantity})

    async def update_item(self, list_id: str, item_id: str, payload: dict[str, Any]) -> dict[str, Any]:
        return await self._request("PATCH", f"/v1/lists/{list_id}/items/{item_id}", json=payload)

    async def delete_item(self, list_id: str, item_id: str) -> dict[str, Any]:
        return await self._request("DELETE", f"/v1/lists/{list_id}/items/{item_id}")

    # ---------------------------------------------------------------- Familien-Karte (v2)

    async def toggle_subtask(self, task_id: str, subtask_id: str, done: bool) -> dict[str, Any]:
        return await self._request("POST", f"/v1/tasks/{task_id}/subtasks/{subtask_id}", json={"done": done})

    async def start_timer(
        self, seconds: int, label: str = "", emoji: str = "⏲️", notify: list[str] | None = None
    ) -> dict[str, Any]:
        """Timer starten. [notify]: wer die Nachricht bekommt (Mitglieds-Kennungen; leer = alle)."""
        body: dict[str, Any] = {"seconds": seconds, "label": label, "emoji": emoji}
        if notify:
            body["notify"] = notify
        return await self._request("POST", "/v1/timers", json=body)

    async def extend_timer(self, timer_id: str, seconds: int = 60) -> dict[str, Any]:
        return await self._request("POST", f"/v1/timers/{timer_id}/extend", json={"seconds": seconds})

    async def delete_timer(self, timer_id: str) -> dict[str, Any]:
        return await self._request("DELETE", f"/v1/timers/{timer_id}")

    async def recipes(self) -> dict[str, Any]:
        return await self._request("GET", "/v1/recipes")

    async def recipe(self, recipe_id: str) -> dict[str, Any]:
        return await self._request("GET", f"/v1/recipes/{recipe_id}")

    async def recipe_to_list(self, recipe_id: str, list_id: str, servings: int | None = None) -> dict[str, Any]:
        body: dict[str, Any] = {"listId": list_id}
        if servings:
            body["servings"] = servings
        return await self._request("POST", f"/v1/recipes/{recipe_id}/to-list", json=body)

    async def update_event(self, event_id: str, payload: dict[str, Any]) -> dict[str, Any]:
        return await self._request("PATCH", f"/v1/events/{event_id}", json=payload)

    # ---------------------------------------------------------------- 0.5.0

    async def vocabulary(self) -> list[str]:
        """Die Artikel der Familie (häufigste zuerst) — für Einkauf per Sprache."""
        return [str(x) for x in (await self._request("GET", "/v1/vocabulary")).get("items") or []]

    async def set_status(self, member_id: str, status: str | None) -> dict[str, Any]:
        """Zuhause-Status eines Mitglieds: home, away, late oder None."""
        return await self._request("POST", f"/v1/members/{member_id}/status", json={"status": status})

    # ---------------------------------------------------------------- Vorrat (0.6)

    async def adjust_pantry(self, item_id: str, payload: dict[str, Any]) -> dict[str, Any]:
        """Vorrat zählen: {delta} oder {set}, optional {threshold}, {to_list: "auto"}, {list_id}."""
        return await self._request("POST", f"/v1/pantry/{item_id}/adjust", json=payload)

    async def pantry_to_list(self, item_id: str, list_id: str | None = None) -> dict[str, Any]:
        """Vorratsartikel auf die Einkaufsliste (verknüpft — Abhaken in der App füllt wieder auf)."""
        return await self._request("POST", f"/v1/pantry/{item_id}/to-list", json={"list_id": list_id} if list_id else {})

    async def pantry_log(self, item_id: str) -> dict[str, Any]:
        """Verlauf eines Vorratsartikels (0.7): entries, perDay, daysLeft."""
        return await self._request("GET", f"/v1/pantry/{item_id}/log")

    async def med_log(self, med_id: str) -> dict[str, Any]:
        """Verlauf eines Medikaments (0.8): 14 Tage genommen/vergessen und die letzten Vorrats-Änderungen."""
        return await self._request("GET", f"/v1/meds/{med_id}/log")

    async def cleaning_done(self, duty_id: str, payload: dict[str, Any]) -> dict[str, Any]:
        """Putzplan abhaken (0.8): {day, done, by}."""
        return await self._request("POST", f"/v1/cleaning/{duty_id}/done", json=payload)

    async def water_plant(self, plant_id: str, by: str | None = None) -> dict[str, Any]:
        """Pflanze gegossen (0.8), {by}: wer gegossen hat."""
        return await self._request("POST", f"/v1/plants/{plant_id}/water", json={"by": by} if by else {})

    async def vote_poll(self, poll_id: str, option: int, by: str | None = None) -> dict[str, Any]:
        """Abstimmen (0.9): Antwort [option] für die Person [by] (ohne: wem der Schlüssel gehört)."""
        payload: dict[str, Any] = {"option": option}
        if by:
            payload["by"] = by
        return await self._request("POST", f"/v1/polls/{poll_id}/vote", json=payload)

    async def add_meter_reading(self, meter_id: str, value: float, at: str | None = None) -> dict[str, Any]:
        """Zählerstand eintragen (seit 0.10) — am selben Tag ersetzt er den vorigen."""
        payload: dict[str, Any] = {"value": value}
        if at:
            payload["at"] = at
        return await self._request("POST", f"/v1/meters/{meter_id}/reading", json=payload)

    async def refill_med(self, med_id: str, amount: float | None = None) -> dict[str, Any]:
        """Medikament nachgefüllt (0.7): ohne Menge eine Packung."""
        return await self._request("POST", f"/v1/meds/{med_id}/refill", json={"amount": amount} if amount else {})


async def pair(session: aiohttp.ClientSession, url: str, code: str, name: str) -> dict[str, Any]:
    """Kopplungscode aus der App einlösen → {key, url, family, me}. Braucht keinen Schlüssel."""
    try:
        async with session.post(
            f"{url.rstrip('/')}/v1/pair", json={"code": code, "name": name}, timeout=aiohttp.ClientTimeout(total=30)
        ) as resp:
            try:
                data = await resp.json(content_type=None)
            except (aiohttp.ContentTypeError, ValueError):
                data = None
            message = data.get("error") if isinstance(data, dict) else None
            if resp.status in (400, 401):
                raise OrbitAuthError(message or "Code unbekannt oder abgelaufen")
            if resp.status >= 400 or not isinstance(data, dict) or not data.get("key"):
                raise OrbitError(message or f"HTTP {resp.status}")
            return data
    except (aiohttp.ClientError, asyncio.TimeoutError) as err:
        raise OrbitConnectionError(str(err) or "Orbit nicht erreichbar") from err
