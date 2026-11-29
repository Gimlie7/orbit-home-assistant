"""Konstanten der Orbit-Integration."""

from datetime import timedelta

DOMAIN = "orbit"

CONF_API_KEY = "api_key"
CONF_URL = "url"

# Die Orbit-Schnittstelle (functions/src/home_api.js). Für Tests gegen Int die Adresse im Einrichten ändern.
DEFAULT_URL = "https://europe-west1-orbit-52477.cloudfunctions.net/homeApi"

# Alle 30 Sekunden nur den Stempel fragen (billig); den ganzen Stand nur bei einer Änderung, zum neuen Tag und
# sicherheitshalber alle 6 Stunden (seit 1.4.0 meldet der Stempel alles, was im Stand steht).
POLL_INTERVAL = timedelta(seconds=30)
FULL_REFRESH_SECONDS = 6 * 60 * 60

# Ruhiger Takt: nachts und wenn niemand zu Hause ist (Einstellungen der Integration → „Konfigurieren“).
CONF_NIGHT = "night_slow"
CONF_NIGHT_START = "night_start"
CONF_NIGHT_END = "night_end"
CONF_AWAY = "away_slow"
CONF_SLOW_MINUTES = "slow_minutes"
DEFAULT_NIGHT = True
DEFAULT_NIGHT_START = 0
DEFAULT_NIGHT_END = 5
DEFAULT_AWAY = True
DEFAULT_SLOW_MINUTES = 5

# Sprachbefehle für Assist (voice.py) — Standard an.
CONF_VOICE = "voice"
DEFAULT_VOICE = True

# Tätigkeiten-Listen zeigen, was höchstens so viele Tage voraus fällig ist.
TASK_LOOKAHEAD_DAYS = 7

# Höchstens so viele Einträge in den Attributen eines Sensors (Home Assistant begrenzt die Größe).
MAX_ATTR_ITEMS = 30

SERVICE_ADD_TASK = "add_task"
SERVICE_COMPLETE_TASK = "complete_task"
SERVICE_ADD_EVENT = "add_event"
SERVICE_REFRESH = "refresh"
SERVICE_START_TIMER = "start_timer"
