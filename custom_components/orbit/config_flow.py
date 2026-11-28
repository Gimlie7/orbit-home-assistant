"""Einrichten: Zugangsschlüssel aus der Orbit-App (Einstellungen → Familie → Erweitert → Home Assistant)."""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

import voluptuous as vol

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .api import OrbitAuthError, OrbitClient, OrbitError
from .const import CONF_API_KEY, CONF_URL, DEFAULT_URL, DOMAIN


class OrbitConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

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
