"""Konstanten der Orbit-Integration."""

from datetime import timedelta

DOMAIN = "orbit"

CONF_API_KEY = "api_key"
CONF_URL = "url"

# Die Orbit-Schnittstelle (functions/src/home_api.js). Für Tests gegen Int die Adresse im Einrichten ändern.
DEFAULT_URL = "https://europe-west1-orbit-52477.cloudfunctions.net/homeApi"

# Alle 30 Sekunden nur den Stempel fragen (billig); den ganzen Stand nur bei einer Änderung und
# sicherheitshalber alle 15 Minuten.
POLL_INTERVAL = timedelta(seconds=30)
FULL_REFRESH_SECONDS = 15 * 60

# Tätigkeiten-Listen zeigen, was höchstens so viele Tage voraus fällig ist.
TASK_LOOKAHEAD_DAYS = 7

# Höchstens so viele Einträge in den Attributen eines Sensors (Home Assistant begrenzt die Größe).
MAX_ATTR_ITEMS = 30

SERVICE_ADD_TASK = "add_task"
SERVICE_COMPLETE_TASK = "complete_task"
SERVICE_ADD_EVENT = "add_event"
SERVICE_REFRESH = "refresh"
