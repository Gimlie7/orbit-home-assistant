"""Einrichten: Kopplungscode aus der Orbit-App (seit 0.5.0) oder Zugangsschlüssel (Einstellungen → Verbindungen & Geräte → Home Assistant)."""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

import voluptuous as vol

from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.core import callback
from homeassistant.helpers import selector
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .api import OrbitAuthError, OrbitClient, OrbitConnectionError, OrbitError, pair
from .const import (
    CONF_API_KEY,
    CONF_AWAY,
    CONF_CREATE_DASHBOARD,
    CONF_NIGHT,
    CONF_NIGHT_END,
    CONF_NIGHT_START,
    CONF_PEOPLE,
    CONF_PRESENCE_SYNC,
    CONF_SLOW_MINUTES,
    CONF_URL,
    CONF_VOICE,
    DEFAULT_AWAY,
    DEFAULT_NIGHT,
    DEFAULT_NIGHT_END,
    DEFAULT_NIGHT_START,
    DEFAULT_PRESENCE_SYNC,
    DEFAULT_SLOW_MINUTES,
    DEFAULT_URL,
    DEFAULT_VOICE,
    DOMAIN,
)


# Zugangsschlüssel nur als Passwortfeld (verdeckt) abfragen.
_PASSWORD = selector.TextSelector(selector.TextSelectorConfig(type=selector.TextSelectorType.PASSWORD))


class OrbitConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return OrbitOptionsFlow()

    async def _check(self, url: str, key: str) -> tuple[dict[str, Any] | None, str | None]:
        client = OrbitClient(async_get_clientsession(self.hass), url, key)
        try:
            return await client.ping(), None
        except OrbitAuthError:
            return None, "invalid_auth"
        except OrbitError:
            return None, "cannot_connect"

    async def _finish(self, info: dict[str, Any], url: str, key: str, dashboard: bool = False) -> ConfigFlowResult:
        await self.async_set_unique_id(f"{info['family']['id']}_{info['me']['id']}")
        self._abort_if_unique_id_configured(updates={CONF_API_KEY: key, CONF_URL: url})
        return self.async_create_entry(
            title=f"{info['family']['name']} ({info['me']['name']})",
            # Das Dashboard „Familie“ legt die Karte nur an, wenn hier ausdrücklich angehakt (Standard: aus).
            data={CONF_API_KEY: key, CONF_URL: url, CONF_CREATE_DASHBOARD: dashboard},
        )

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Wie verbinden? Code aus der App (einfach) oder Schlüssel (wie bisher)."""
        return self.async_show_menu(step_id="user", menu_options=["pair", "key"])

    async def async_step_pair(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Kopplungscode: in der App unter Einstellungen → Verbindungen & Geräte → Home Assistant → „Mit Code verbinden“."""
        errors: dict[str, str] = {}
        placeholders = {"error": ""}
        if user_input is not None:
            url = (user_input.get(CONF_URL) or DEFAULT_URL).strip().rstrip("/")
            try:
                paired = await pair(
                    async_get_clientsession(self.hass), url, user_input["code"], user_input.get("name") or "Home Assistant"
                )
            except OrbitAuthError as err:
                errors["base"] = "invalid_code"
                placeholders["error"] = str(err)
            except OrbitConnectionError:
                errors["base"] = "cannot_connect"
            except OrbitError as err:
                errors["base"] = "pair_failed"
                placeholders["error"] = str(err)
            else:
                return await self._finish(
                    paired, paired.get("url") or url, paired["key"], bool(user_input.get(CONF_CREATE_DASHBOARD))
                )
        fields: dict[Any, Any] = {
            vol.Required("code", default=(user_input or {}).get("code", "")): str,
            vol.Optional("name", default=(user_input or {}).get("name", "Home Assistant")): str,
            vol.Optional(
                CONF_CREATE_DASHBOARD, default=(user_input or {}).get(CONF_CREATE_DASHBOARD, False)
            ): selector.BooleanSelector(),
        }
        if self.show_advanced_options:
            fields[vol.Optional(CONF_URL, default=(user_input or {}).get(CONF_URL, DEFAULT_URL))] = str
        return self.async_show_form(
            step_id="pair", data_schema=vol.Schema(fields), errors=errors, description_placeholders=placeholders
        )

    async def async_step_key(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            url = user_input[CONF_URL].strip().rstrip("/")
            key = user_input[CONF_API_KEY].strip()
            info, error = await self._check(url, key)
            if error:
                errors["base"] = error
            else:
                return await self._finish(info, url, key, bool(user_input.get(CONF_CREATE_DASHBOARD)))
        schema = vol.Schema(
            {
                # Als Passwortfeld: Der Schlüssel steht nie im Klartext auf dem Bildschirm.
                vol.Required(CONF_API_KEY): _PASSWORD,
                vol.Required(CONF_URL, default=(user_input or {}).get(CONF_URL, DEFAULT_URL)): str,
                vol.Optional(
                    CONF_CREATE_DASHBOARD, default=(user_input or {}).get(CONF_CREATE_DASHBOARD, False)
                ): selector.BooleanSelector(),
            }
        )
        return self.async_show_form(step_id="key", data_schema=schema, errors=errors)

    async def async_step_reauth(self, entry_data: Mapping[str, Any]) -> ConfigFlowResult:
        return await self.async_step_reauth_confirm()

    async def async_step_reauth_confirm(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        entry = self._get_reauth_entry()
        if user_input is not None:
            key = user_input[CONF_API_KEY].strip()
            info, error = await self._check(entry.data[CONF_URL], key)
            if error:
                errors["base"] = error
            elif f"{info['family']['id']}_{info['me']['id']}" != entry.unique_id:
                errors["base"] = "wrong_family"
            else:
                return self.async_update_reload_and_abort(entry, data_updates={CONF_API_KEY: key})
        return self.async_show_form(
            step_id="reauth_confirm",
            data_schema=vol.Schema({vol.Required(CONF_API_KEY): _PASSWORD}),
            errors=errors,
        )


def _hours() -> selector.NumberSelector:
    return selector.NumberSelector(selector.NumberSelectorConfig(min=0, max=23, step=1, mode=selector.NumberSelectorMode.BOX))


class OrbitOptionsFlow(OptionsFlow):
    """Konfigurieren: wie oft Home Assistant nachsieht, Sprache, Ortung — und welche Person wer ist."""

    def __init__(self) -> None:
        self._data: dict[str, Any] = {}

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            self._data = {
                **user_input,
                CONF_NIGHT_START: int(user_input[CONF_NIGHT_START]),
                CONF_NIGHT_END: int(user_input[CONF_NIGHT_END]),
                CONF_SLOW_MINUTES: int(user_input[CONF_SLOW_MINUTES]),
            }
            if self._members():
                return await self.async_step_people()
            return self.async_create_entry(data={**self._data, CONF_PEOPLE: self.config_entry.options.get(CONF_PEOPLE, {})})
        o = self.config_entry.options
        minutes = selector.NumberSelector(
            selector.NumberSelectorConfig(
                min=1, max=30, step=1, unit_of_measurement="min", mode=selector.NumberSelectorMode.BOX
            )
        )
        schema = vol.Schema(
            {
                vol.Required(CONF_NIGHT, default=o.get(CONF_NIGHT, DEFAULT_NIGHT)): bool,
                vol.Required(CONF_NIGHT_START, default=o.get(CONF_NIGHT_START, DEFAULT_NIGHT_START)): _hours(),
                vol.Required(CONF_NIGHT_END, default=o.get(CONF_NIGHT_END, DEFAULT_NIGHT_END)): _hours(),
                vol.Required(CONF_AWAY, default=o.get(CONF_AWAY, DEFAULT_AWAY)): bool,
                vol.Required(CONF_SLOW_MINUTES, default=o.get(CONF_SLOW_MINUTES, DEFAULT_SLOW_MINUTES)): minutes,
                vol.Required(CONF_VOICE, default=o.get(CONF_VOICE, DEFAULT_VOICE)): bool,
                vol.Required(CONF_PRESENCE_SYNC, default=o.get(CONF_PRESENCE_SYNC, DEFAULT_PRESENCE_SYNC)): bool,
            }
        )
        return self.async_show_form(step_id="init", data_schema=schema)

    def _members(self) -> list[dict[str, Any]]:
        coordinator = getattr(self.config_entry, "runtime_data", None)
        return list(((coordinator.data if coordinator else None) or {}).get("members") or [])

    @staticmethod
    def _field(member: dict[str, Any], taken: set[str]) -> str:
        """Feldname = Name des Mitglieds (Home Assistant zeigt ihn so an), bei Gleichnamigen mit Zusatz."""
        name = (member.get("name") or "?").strip() or "?"
        field, n = name, 2
        while field in taken:
            field, n = f"{name} ({n})", n + 1
        taken.add(field)
        return field

    async def async_step_people(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Personen: Wer in Orbit ist wer in Home Assistant? (Vorschlag über den Vornamen.)"""
        coordinator = self.config_entry.runtime_data
        taken: set[str] = set()
        fields = [(self._field(m, taken), m) for m in self._members()]
        if user_input is not None:
            people = {m["id"]: (user_input.get(field) or "") for field, m in fields}
            return self.async_create_entry(data={**self._data, CONF_PEOPLE: people})
        person = selector.EntitySelector(selector.EntitySelectorConfig(domain="person"))
        schema: dict[Any, Any] = {}
        for field, m in fields:
            current = coordinator.person_for(m["id"])
            schema[vol.Optional(field, description={"suggested_value": current} if current else None)] = person
        return self.async_show_form(step_id="people", data_schema=vol.Schema(schema))
