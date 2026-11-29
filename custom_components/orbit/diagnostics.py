"""Diagnose zum Herunterladen (Geräte → Orbit → ⋮ → Diagnose herunterladen) — ohne Schlüssel, Namen und Inhalte."""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant

from .const import DOMAIN
from .coordinator import OrbitConfigEntry


async def async_get_config_entry_diagnostics(hass: HomeAssistant, entry: OrbitConfigEntry) -> dict[str, Any]:
    c = entry.runtime_data
    data = c.data or {}
    voice = (hass.data.get(DOMAIN) or {}).get("voice", {}).get(entry.entry_id)
    return {
        "options": {k: v for k, v in (entry.options or {}).items() if k != "people"},
        "people_mapped": len([v for v in ((entry.options or {}).get("people") or {}).values() if v]),
        "url": entry.data.get("url"),
        "last_update_success": c.last_update_success,
        "last_success": c.last_success.isoformat() if c.last_success else None,
        "last_error": str(c.last_exception) if c.last_exception else None,
        "quiet_reason": c.quiet_reason,
        "update_interval_seconds": c.update_interval.total_seconds() if c.update_interval else None,
        "stamp": data.get("stamp"),
        "pending_changes": len(c.pending),
        "vocabulary_words": len(c.vocabulary),
        "voice_sentences": len(voice.sentence_kinds) if voice else 0,
        "counts": {
            "members": len(data.get("members") or []),
            "tasks": len(data.get("tasks") or []),
            "events": len(data.get("events") or []),
            "lists": len(data.get("lists") or []),
            "items": sum(len(lst.get("items") or []) for lst in data.get("lists") or []),
            "timers": len(data.get("timers") or []),
            "meals": len(data.get("meals") or []),
            "waste": len(data.get("waste") or []),
        },
    }
