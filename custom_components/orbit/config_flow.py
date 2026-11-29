"""Einrichten: Zugangsschlüssel aus der Orbit-App (Einstellungen → Familie → Erweitert → Home Assistant)."""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

import voluptuous as vol

from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.core import callback
from homeassistant.helpers import selector
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .api import OrbitAuthError, OrbitClient, OrbitError
from .const import (
    CONF_API_KEY,
    CONF_AWAY,
    CONF_NIGHT,
    CONF_NIGHT_END,
    CONF_NIGHT_START,
    CONF_SLOW_MINUTES,
    CONF_URL,
    CONF_VOICE,
    DEFAULT_AWAY,
    DEFAULT_NIGHT,
    DEFAULT_NIGHT_END,
    DEFAULT_NIGHT_START,
    DEFAULT_SLOW_MINUTES,
    DEFAULT_URL,
    DEFAULT_VOICE,
    DOMAIN,
)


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

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            url = user_input[CONF_URL].strip().rstrip("/")
            key = user_input[CONF_API_KEY].strip()
            info, error = await self._check(url, key)
            if error:
                errors["base"] = error
            else:
                await self.async_set_unique_id(f"{info['family']['id']}_{info['me']['id']}")
                self._abort_if_unique_id_configured(updates={CONF_API_KEY: key, CONF_URL: url})
                return self.async_create_entry(
                    title=f"{info['family']['name']} ({info['me']['name']})",
                    data={CONF_API_KEY: key, CONF_URL: url},
                )
        schema = vol.Schema(
            {
                vol.Required(CONF_API_KEY): str,
                vol.Required(CONF_URL, default=(user_input or {}).get(CONF_URL, DEFAULT_URL)): str,
            }
        )
        return self.async_show_form(step_id="user", data_schema=schema, errors=errors)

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
            data_schema=vol.Schema({vol.Required(CONF_API_KEY): str}),
            errors=errors,
        )


def _hours() -> selector.NumberSelector:
    return selector.NumberSelector(selector.NumberSelectorConfig(min=0, max=23, step=1, mode=selector.NumberSelectorMode.BOX))


class OrbitOptionsFlow(OptionsFlow):
    """Konfigurieren: wie oft Home Assistant nachsieht (nachts und wenn niemand zu Hause ist)."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is not None:
            data = {
                **user_input,
                CONF_NIGHT_START: int(user_input[CONF_NIGHT_START]),
                CONF_NIGHT_END: int(user_input[CONF_NIGHT_END]),
                CONF_SLOW_MINUTES: int(user_input[CONF_SLOW_MINUTES]),
            }
            return self.async_create_entry(data=data)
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
            }
        )
        return self.async_show_form(step_id="init", data_schema=schema)
