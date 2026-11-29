"""Sprachbefehle für Assist: „Was steht heute an?“, „Welche Termine habe ich am Freitag?“, „Was muss Mia heute machen?“ …

Die Sätze meldet die Integration selbst als Satz-Auslöser an (wie eine Automation mit „Satz“-Auslöser). Damit
kennt sie auch Speech-to-Phrase, die schnelle lokale Spracherkennung für den Raspberry Pi: Die Namen der Familie,
der Listen, der Müllabfuhr und der offenen Aufgaben stehen als feste Auswahl in den Sätzen — ohne Platzhalter, die
Speech-to-Phrase nicht versteht. Ändern sich die Namen, werden die Sätze neu angemeldet.

Alles läuft über EINEN Auslöser: Treffen mehrere Auslöser denselben Satz, liefen sonst alle (z. B. zwei Timer).
Welche Frage gemeint ist, verrät das getroffene Satzmuster.

Seit 1.7.0: Einkauf per Sprache mit den Artikeln, die die Familie kauft („Setz Milch auf den Wocheneinkauf“ — der
Wortschatz kommt einmal am Tag von Orbit, höchstens 300 Wörter, damit es auf dem Pi schnell bleibt) und Status
ansagen („Paul ist unterwegs“, „Mia kommt später“).
"""

from __future__ import annotations

import logging
import re
from collections.abc import Callable
from datetime import date, datetime, timedelta
from typing import TYPE_CHECKING, Any

from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers.event import async_call_later
from homeassistant.util import dt as dt_util

from .api import OrbitError

if TYPE_CHECKING:
    from .coordinator import OrbitCoordinator

_LOGGER = logging.getLogger(__name__)

# Wenn sich nur Aufgaben-Titel ändern, höchstens alle 5 Minuten neu anmelden (Speech-to-Phrase lernt dann neu).
REREGISTER_DELAY = 300
# So viele Artikel kommen in die Einkaufs-Sätze (die häufigsten).
MAX_VOCABULARY = 300

WEEKDAYS_DE = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"]
WEEKDAYS_EN = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
MONTHS_DE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"]
MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
TIMER_LABELS = {
    "nudel": "Nudeln", "nudeln": "Nudeln", "pasta": "Pasta", "eier": "Eier", "ei": "Eier", "egg": "Eggs", "eggs": "Eggs",
    "pizza": "Pizza", "kuchen": "Kuchen", "cake": "Cake", "tee": "Tee", "tea": "Tea", "reis": "Reis", "rice": "Rice",
    "pause": "Pause", "break": "Break", "kartoffel": "Kartoffeln", "kartoffeln": "Kartoffeln", "potato": "Potatoes",
    "potatoes": "Potatoes", "ofen": "Ofen", "oven": "Oven", "brot": "Brot", "bread": "Bread", "wäsche": "Wäsche",
    "laundry": "Laundry", "hausaufgaben": "Hausaufgaben", "homework": "Homework",
}
TIMER_EMOJI = {
    "Nudeln": "🍝", "Pasta": "🍝", "Eier": "🥚", "Eggs": "🥚", "Pizza": "🍕", "Kuchen": "🎂", "Cake": "🎂", "Tee": "🍵",
    "Tea": "🍵", "Reis": "🍚", "Rice": "🍚", "Pause": "⏸️", "Break": "⏸️", "Kartoffeln": "🥔", "Potatoes": "🥔",
    "Brot": "🍞", "Bread": "🍞", "Wäsche": "🧺", "Laundry": "🧺",
}
NUMBER_WORDS = {
    "eine": 1, "einen": 1, "ein": 1, "eins": 1, "one": 1, "a": 1, "zwei": 2, "two": 2, "drei": 3, "three": 3, "vier": 4,
    "four": 4, "fünf": 5, "five": 5, "sechs": 6, "six": 6, "sieben": 7, "seven": 7, "acht": 8, "eight": 8, "neun": 9,
    "nine": 9, "zehn": 10, "ten": 10, "elf": 11, "eleven": 11, "zwölf": 12, "twelve": 12, "fünfzehn": 15, "fifteen": 15,
    "zwanzig": 20, "twenty": 20, "fünfundzwanzig": 25, "dreißig": 30, "thirty": 30, "vierzig": 40, "forty": 40,
    "fünfundvierzig": 45, "fünfzig": 50, "fifty": 50, "sechzig": 60, "sixty": 60, "neunzig": 90, "ninety": 90,
}


# ------------------------------------------------------------------ Hilfen für Satzmuster


def clean(text: str) -> str:
    """Ein Name als Teil eines Satzmusters: ohne Sonderzeichen der Muster-Sprache und Satzzeichen."""
    text = re.sub(r"[\[\]{}()|<>^\\/\"'`´.,;:!?…“”„*+#&=%$§~@]", " ", text or "")
    return re.sub(r"\s+", " ", text).strip()


def alt(values: list[str]) -> str:
    """(a|b|c) aus nicht leeren, eindeutigen Werten — leer, wenn es keine gibt."""
    seen: list[str] = []
    for v in values:
        c = clean(v)
        if c and c.lower() not in [s.lower() for s in seen]:
            seen.append(c)
    return f"({'|'.join(seen)})" if seen else ""


def norm(text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^\wäöüß ]", " ", (text or "").lower())).strip()


def first_name(name: str) -> str:
    return (name or "").split(" ")[0]


def join_de(items: list[str], word: str = "und") -> str:
    items = [i for i in items if i]
    if len(items) <= 1:
        return "".join(items)
    return f"{', '.join(items[:-1])} {word} {items[-1]}"


def join_en(items: list[str]) -> str:
    return join_de(items, "and")


def count(n: int, one: str, many: str) -> str:
    """„1 Aufgabe“, „3 Aufgaben“."""
    return f"{n} {one if n == 1 else many}"


# Für zusammengesetzte Wörter: „Nudel-Timer“ statt „Nudeln-Timer“.
COMPOUND = {"Nudeln": "Nudel", "Kartoffeln": "Kartoffel"}


# ------------------------------------------------------------------ Satzmuster


def day_expressions(lang: str) -> list[str]:
    """Wann: heute, morgen, am Freitag, nächsten Montag, am 12. Dezember, diese Woche …"""
    days = [str(d) for d in range(1, 32)]
    if lang == "de":
        wd = alt(WEEKDAYS_DE)
        return [
            "heute", "morgen", "übermorgen", f"am {wd}", f"(nächsten|kommenden) {wd}", f"{wd}",
            "diese Woche", "(nächste|kommende) Woche", "am Wochenende", "(dieses|nächstes) Wochenende",
            f"am ({'|'.join(days)})[.] {alt(MONTHS_DE)}", f"am ({'|'.join(days)})[.]({'|'.join(str(m) for m in range(1, 13))})[.]",
        ]
    wd = alt(WEEKDAYS_EN)
    return [
        "today", "tomorrow", "the day after tomorrow", f"on {wd}", f"next {wd}", f"{wd}", "this week", "next week",
        "(this|on the) weekend", "next weekend", f"on {alt(MONTHS_EN)} ({'|'.join(days)})[st|nd|rd|th]",
        f"on the ({'|'.join(days)})[st|nd|rd|th] of {alt(MONTHS_EN)}",
    ]


def build_sentences(data: dict[str, Any], vocabulary: list[str] | None = None) -> dict[str, str]:
    """Alle Satzmuster → welche Frage. Namen aus dem Stand der Gruppe (Personen, Listen, Müll, Aufgaben) und die
    Artikel der Familie (Einkauf per Sprache)."""
    members = [first_name(m.get("name") or "") for m in data.get("members") or []]
    people = alt(members)
    lists = alt([lst.get("name") or "" for lst in data.get("lists") or []])
    titles = alt(sorted({t["title"] for t in open_tasks(data) if 0 < len(clean(t["title"]).split()) <= 6})[:80])
    labels = alt(sorted(set(TIMER_LABELS)))
    # Mit „Nudel Timer“ und „Nudeltimer“; Zahlen bis 60 sowie 90 und 120 (genug für die Küche, klein für den Pi).
    lab = f"({labels} Timer|{labels}timer)"
    numbers = "(" + "|".join([str(n) for n in range(1, 61)] + ["90", "120"] + sorted(NUMBER_WORDS)) + ")"
    out: dict[str, str] = {}

    def add(kind: str, *templates: str) -> None:
        for t in templates:
            if t and "()" not in t:
                out[t] = kind

    for when in day_expressions("de"):
        add("events", f"Welche Termine (habe ich|haben wir|gibt es|stehen an) {when}", f"Was (steht|ist) {when} im Kalender",
            f"Was (haben wir|habe ich) {when} vor", f"Termine {when}")
        add("day", f"Was steht {when} an", f"Was ist {when} los", f"Was gibt es {when}")
        add("meal", f"Was gibt es {when} zu essen", f"Was (kochen|essen) wir {when}", f"Was ist {when} im Essensplan")
    for when in day_expressions("en"):
        add("events", f"What('s| is) (on my|on the|on our) calendar {when}", f"What events (do I have|do we have|are there) {when}",
            f"What (do I|do we) have {when}")
        add("day", f"What('s| is) (on|happening) {when}", f"What's up {when}")
        add("meal", f"What('s| is) for (dinner|lunch) {when}", f"What are we (eating|cooking) {when}")
    add("day", "Was steht an", "Was ist heute los", "Wie sieht (mein|unser) Tag aus", "What's on", "How does (my|our) day look")
    add("meal", "Was gibt es zu essen", "Was kochen wir", "What's for dinner")
    add("tasks", "Was (muss ich|müssen wir) heute (machen|erledigen)", "Welche Aufgaben sind (heute|dran)", "Was ist heute (zu tun|dran)",
        "What (do I|do we) have to do today", "What tasks are (due|there) [today]")
    if people:
        add("tasks_person", f"Was muss {people} [heute] (machen|erledigen)", f"Welche Aufgaben hat {people} [heute]",
            f"Was hat {people} [heute] zu tun", f"What does {people} have to do [today]", f"What are {people}('s| s) tasks [today]")
        add("where", f"Wo ist {people}", f"Ist {people} (zu Hause|daheim)", f"Where is {people}", f"Is {people} (home|at home)")
        add("points_person", f"Wie viele Punkte hat {people}", f"How many points (does {people} have|has {people})")
    add("overdue", "Was ist überfällig", "Welche Aufgaben sind überfällig", "Was (haben wir|habe ich) vergessen",
        "What is overdue", "Which tasks are overdue")
    add("shopping", "Was steht auf der Einkaufsliste", "Was (fehlt|brauchen wir) [noch]", "Was müssen wir einkaufen",
        "What's on the shopping list", "What do we need [to buy]")
    if lists:
        add("shopping_list", f"Was steht auf [der|dem|die] {lists}", f"Was ist auf [der|dem] {lists}", f"Lies [die|den|das] {lists} vor",
            f"What's on [the] {lists}", f"Read [the] {lists}")
    add("home", "Wer ist (zu Hause|daheim|da)", "Wer ist unterwegs", "Who is (home|at home|out)")
    add("waste", "Wann kommt der Müll", "Welcher Müll kommt (heute|morgen)", "Welche Tonne muss raus", "Wann ist Müllabfuhr",
        "When is the bin collection", "Which bin goes out [today|tomorrow]", "When (are|is) the (bins|trash) collected")
    add("points", "Wer hat die meisten Punkte", "Wie ist der Punktestand", "Who has the most points", "What's the score")
    if titles:
        add("complete", f"Hake {titles} ab", f"{titles} ist erledigt", f"{titles} (hab|habe) ich gemacht", f"Erledigt {titles}",
            f"Mark {titles} [as] done", f"{titles} is done", f"Tick off {titles}")
        if people:
            add("complete", f"Hake {titles} ab das war {people}", f"{titles} ist erledigt das war {people}",
                f"{people} hat {titles} gemacht", f"{people} hat {titles} erledigt", f"Mark {titles} [as] done by {people}",
                f"{people} did {titles}")
    unit_de = "(Minute|Minuten)"
    add("timer",
        f"Starte [einen|den] {lab} (für|mit|auf) {numbers} {unit_de}",
        f"Stell[e] [einen|den] {lab} auf {numbers} {unit_de}",
        f"Starte [einen] Timer (für|mit|auf) {numbers} {unit_de} [für {labels}]",
        f"Stell[e] [einen] Timer auf {numbers} {unit_de}",
        f"{lab} {numbers} {unit_de}",
        "Starte [einen] Timer (für|auf) (eine halbe|eine|1) Stunde",
        f"Start [a|the] {labels} timer [for] {numbers} (minute|minutes)",
        f"Set [a|the] {labels} timer [for] {numbers} (minute|minutes)",
        f"(Start|Set) a timer for {numbers} (minute|minutes) [for {labels}]",
        "(Start|Set) a timer for (half an|an|one) hour")
    items = alt([v for v in (vocabulary or []) if 0 < len(clean(v).split()) <= 3][:MAX_VOCABULARY])
    if items:
        put = "(Setz|Setze|Schreib|Schreibe|Pack|Packe)"
        add("add_item", f"{put} {items} auf die Einkaufsliste", f"Füge {items} zur Einkaufsliste hinzu",
            f"Wir brauchen [noch] {items}", f"{items} ist (alle|leer|aus)",
            f"Add {items} to [the|my] shopping list", f"We need [some] {items}", f"We('re| are) out of {items}")
        if lists:
            add("add_item", f"{put} {items} auf [die|den|das] {lists}", f"Füge {items} (zur|zum|zu) [der|dem] {lists} hinzu",
                f"Add {items} to [the|my] {lists}", f"Put {items} on [the|my] {lists}")
    if people:
        add("status_home", f"{people} ist (zu Hause|daheim|da|zurück|wieder da)", f"{people} is (home|back)")
        add("status_away", f"{people} ist (unterwegs|weg|einkaufen|außer Haus|in der Schule|bei der Arbeit|beim Sport)",
            f"{people} (geht|fährt) (einkaufen|los|weg)", f"{people} is (out|away|gone|at work|at school)",
            f"{people} (is going|went) out")
        add("status_late", f"{people} kommt später [nach Hause]", f"{people} (will be|is) (back late|late|back later)")
    add("timer_status", "Wie lange (läuft|dauert) der Timer [noch]", "Wie lange noch", "Wie viel Zeit (ist|bleibt) noch",
        "How (long|much time) is left [on the timer]", "How long until the timer")
    add("timer_stop", f"Stopp[e] [den] {lab}", "Stopp[e] [den] Timer", "Stopp[e] alle Timer", "Timer (aus|stopp)",
        f"Stop [the] {labels} timer", "Stop [the|all] timer[s]", "Cancel [the|all] timer[s]")
    return out


def open_tasks(data: dict[str, Any], horizon_days: int = 7) -> list[dict[str, Any]]:
    today = dt_util.now().date()
    limit = (today + timedelta(days=horizon_days)).isoformat()
    return [
        t for t in data.get("tasks") or []
        if t.get("status") != "done" and not t.get("notYetDue") and (not t.get("dueDay") or t["dueDay"] <= limit)
    ]


# ------------------------------------------------------------------ Tage lesen


def parse_when(text: str, today: date, lang: str = "de") -> tuple[date, date, str] | None:
    """(von, bis einschließlich, Beschreibung) aus „morgen“, „am Freitag“, „am 12. Dezember“, „nächste Woche“ …"""
    t = norm(text)
    de = lang == "de"
    monday = today - timedelta(days=today.weekday())
    if "übermorgen" in t or "day after tomorrow" in t:
        d = today + timedelta(days=2)
        return d, d, "übermorgen" if de else "the day after tomorrow"
    if re.search(r"\b(morgen|tomorrow)\b", t) and "übermorgen" not in t:
        d = today + timedelta(days=1)
        return d, d, "morgen" if de else "tomorrow"
    if re.search(r"\b(heute|today)\b", t):
        return today, today, "heute" if de else "today"
    if "wochenende" in t or "weekend" in t:
        sat = monday + timedelta(days=5)
        if re.search(r"(nächstes|next)", t):
            sat += timedelta(days=7)
        return sat, sat + timedelta(days=1), "am Wochenende" if de else "at the weekend"
    if re.search(r"\b(woche|week)\b", t):
        if re.search(r"(nächste|kommende|next)", t):
            return monday + timedelta(days=7), monday + timedelta(days=13), "nächste Woche" if de else "next week"
        return today, monday + timedelta(days=6), "diese Woche" if de else "this week"
    for i, (wd_de, wd_en) in enumerate(zip(WEEKDAYS_DE_LOWER, [w.lower() for w in WEEKDAYS_EN])):
        if re.search(rf"\b({wd_de}|{wd_en})\b", t):
            ahead = (i - today.weekday()) % 7
            if re.search(r"(nächsten|kommenden|next)", t) and ahead == 0:
                ahead = 7
            d = today + timedelta(days=ahead)
            return d, d, (f"am {WEEKDAYS_DE[i]}" if de else f"on {WEEKDAYS_EN[i]}")
    # Datum: „12 dezember“, „december 12“, „12 12“
    months = {m.lower(): n + 1 for n, m in enumerate(MONTHS_DE)} | {m.lower(): n + 1 for n, m in enumerate(MONTHS_EN)}
    m = re.search(r"\b(\d{1,2})\s*(?:st|nd|rd|th)?\s+(?:of\s+)?([a-zäöü]+)\b", t)
    m2 = re.search(r"\b([a-zäöü]+)\s+(\d{1,2})\b", t)
    m3 = re.search(r"\b(\d{1,2})\s+(\d{1,2})\b", t)
    day = month = None
    if m and m.group(2) in months:
        day, month = int(m.group(1)), months[m.group(2)]
    elif m2 and m2.group(1) in months:
        day, month = int(m2.group(2)), months[m2.group(1)]
    elif m3:
        day, month = int(m3.group(1)), int(m3.group(2))
    if day and month:
        year = today.year
        try:
            d = date(year, month, day)
            if d < today - timedelta(days=1):
                d = date(year + 1, month, day)
        except ValueError:
            return None
        label = f"am {d.day}. {MONTHS_DE[d.month - 1]}" if de else f"on {MONTHS_EN[d.month - 1]} {d.day}"
        return d, d, label
    return None


WEEKDAYS_DE_LOWER = [w.lower() for w in WEEKDAYS_DE]


# ------------------------------------------------------------------ Antworten


class OrbitVoice:
    """Meldet die Sätze für eine Orbit-Gruppe an und beantwortet sie."""

    def __init__(self, hass: HomeAssistant, coordinator: OrbitCoordinator) -> None:
        self.hass = hass
        self.coordinator = coordinator
        self._unregister: CALLBACK_TYPE | None = None
        self._kinds: dict[str, str] = {}
        self._signature: tuple | None = None
        self._titles_signature: tuple | None = None
        self._pending: CALLBACK_TYPE | None = None
        self._remove_listener: Callable[[], None] | None = None

    @callback
    def start(self) -> None:
        self._refresh(force=True)
        self._remove_listener = self.coordinator.async_add_listener(self._refresh)

    @callback
    def stop(self) -> None:
        if self._remove_listener:
            self._remove_listener()
        if self._pending:
            self._pending()
            self._pending = None
        if self._unregister:
            self._unregister()
            self._unregister = None

    @callback
    def _refresh(self, force: bool = False) -> None:
        data = self.coordinator.data or {}
        if not data:
            return
        names = (
            tuple(sorted(first_name(m.get("name") or "") for m in data.get("members") or [])),
            tuple(sorted(lst.get("name") or "" for lst in data.get("lists") or [])),
            tuple(self.coordinator.vocabulary[:MAX_VOCABULARY]),
        )
        titles = tuple(sorted({t["title"] for t in open_tasks(data)}))
        if force or names != self._signature:
            self._signature, self._titles_signature = names, titles
            self._register()
        elif titles != self._titles_signature and self._pending is None:
            # Neue Aufgaben-Titel: gesammelt nach ein paar Minuten (sonst lernt Speech-to-Phrase ständig neu).
            @callback
            def later(_now: datetime) -> None:
                self._pending = None
                self._titles_signature = tuple(sorted({t["title"] for t in open_tasks(self.coordinator.data or {})}))
                self._register()

            self._pending = async_call_later(self.hass, REREGISTER_DELAY, later)

    @callback
    def _register(self) -> None:
        from homeassistant.components.conversation.agent_manager import get_agent_manager

        sentences = build_sentences(self.coordinator.data or {}, self.coordinator.vocabulary)
        if self._unregister:
            self._unregister()
        self._kinds = sentences
        self._unregister = get_agent_manager(self.hass).register_trigger(list(sentences), self._handle)
        _LOGGER.debug("Orbit: %s Satzmuster für Assist angemeldet", len(sentences))

    async def _handle(self, user_input: Any, result: Any) -> str | None:
        template = getattr(getattr(result, "intent_sentence", None), "text", None)
        kind = self._kinds.get(template or "")
        text = user_input.text or ""
        lang = "de" if str(getattr(user_input, "language", "") or "").startswith("de") else "en"
        if kind is None:
            return None
        try:
            return await getattr(self, f"_a_{kind}")(text, lang)
        except OrbitError as err:
            return f"Orbit ist gerade nicht erreichbar: {err}" if lang == "de" else f"Orbit is not reachable right now: {err}"
        except Exception:  # noqa: BLE001 — lieber eine Antwort als Stille
            _LOGGER.exception("Orbit: Sprachbefehl „%s“", text)
            return "Das hat leider nicht geklappt." if lang == "de" else "Sorry, that didn't work."

    # -------------------------------------------------------------- Daten

    @property
    def data(self) -> dict[str, Any]:
        return self.coordinator.data or {}

    @property
    def sentence_kinds(self) -> dict[str, str]:
        return self._kinds

    def _status_of(self, m: dict[str, Any]) -> str | None:
        """Orbit-Status — oder ohne Angabe, was die Ortung in Home Assistant sagt."""
        return m.get("status") or self.coordinator.presence_of(m["id"])

    def _member(self, text: str) -> dict[str, Any] | None:
        t = f" {norm(text)} "
        for m in self.data.get("members") or []:
            name = norm(first_name(m.get("name") or ""))
            if name and f" {name} " in t:
                return m
        return None

    def _fmt_time(self, iso: str) -> str:
        parsed = dt_util.parse_datetime(iso)
        return dt_util.as_local(parsed).strftime("%H:%M") if parsed else ""

    async def _events_between(self, start: date, end: date) -> list[dict[str, Any]]:
        today = dt_util.now().date()
        if start >= today and end <= today + timedelta(days=14):
            events = self.data.get("events") or []
        else:
            events = await self.coordinator.client.events(start.isoformat(), (end + timedelta(days=1)).isoformat())
        out = []
        for e in events:
            if e.get("allDay"):
                s, en = date.fromisoformat(e["start"][:10]), date.fromisoformat(e["end"][:10]) - timedelta(days=1)
            else:
                parsed = dt_util.parse_datetime(e["start"])
                if not parsed:
                    continue
                s = en = dt_util.as_local(parsed).date()
            if s <= end and en >= start:
                out.append({**e, "_day": max(s, start)})
        out.sort(key=lambda e: (e["_day"], not e.get("allDay"), e.get("start") or ""))
        return out

    def _event_phrase(self, e: dict[str, Any], lang: str, with_day: bool) -> str:
        title = re.sub(r"🎂\s*", "", e.get("title") or "").strip()
        day = ""
        if with_day:
            d: date = e["_day"]
            day = f"{WEEKDAYS_DE[d.weekday()]} " if lang == "de" else f"{WEEKDAYS_EN[d.weekday()]} "
        if e.get("birthday"):
            return f"{day}Geburtstag: {title}" if lang == "de" else f"{day}birthday: {title}"
        if e.get("allDay"):
            return f"{day}{title} (ganztägig)" if lang == "de" else f"{day}{title} (all day)"
        time = self._fmt_time(e["start"])
        return f"{day}{time} Uhr {title}" if lang == "de" else f"{day}{time} {title}"

    def _limit(self, items: list[str], lang: str, n: int = 6) -> str:
        if len(items) <= n:
            return join_de(items) if lang == "de" else join_en(items)
        rest = len(items) - n
        head = ", ".join(items[:n])
        return f"{head} und {rest} weitere" if lang == "de" else f"{head} and {rest} more"

    # -------------------------------------------------------------- Fragen

    async def _a_events(self, text: str, lang: str) -> str:
        today = dt_util.now().date()
        when = parse_when(text, today, lang) or (today, today, "heute" if lang == "de" else "today")
        start, end, label = when
        events = await self._events_between(start, end)
        if not events:
            return f"{label[:1].upper()}{label[1:]} stehen keine Termine an." if lang == "de" else f"Nothing on the calendar {label}."
        phrases = [self._event_phrase(e, lang, start != end) for e in events]
        if lang == "de":
            return f"{label[:1].upper()}{label[1:]}: {self._limit(phrases, lang, 8)}."
        return f"{label[:1].upper()}{label[1:]}: {self._limit(phrases, lang, 8)}."

    async def _a_day(self, text: str, lang: str) -> str:
        today = dt_util.now().date()
        start, end, label = parse_when(text, today, lang) or (today, today, "heute" if lang == "de" else "today")
        parts: list[str] = []
        events = await self._events_between(start, end)
        if events:
            parts.append(("Termine: " if lang == "de" else "Events: ") + self._limit([self._event_phrase(e, lang, start != end) for e in events], lang, 5))
        if start == end:
            day = start.isoformat()
            due = [t for t in open_tasks(self.data, 14) if t.get("dueDay") == day]
            if due:
                parts.append(
                    (f"{count(len(due), 'Aufgabe', 'Aufgaben')}: " if lang == "de" else f"{count(len(due), 'task', 'tasks')}: ")
                    + self._limit([t["title"] for t in due], lang, 4)
                )
            bins = [w for w in self.data.get("waste") or [] if w.get("next") == day]
            for w in bins:
                who = f" ({w['assigneeName']})" if w.get("assigneeName") else ""
                parts.append(f"{w['name']} kommt raus{who}" if lang == "de" else f"{w['name']} goes out{who}")
            meals = [m["name"] for m in self.data.get("meals") or [] if m.get("day") == day]
            if meals:
                parts.append(("Zu essen gibt es " if lang == "de" else "Dinner is ") + (join_de(meals) if lang == "de" else join_en(meals)))
            if start == today:
                overdue = [t for t in open_tasks(self.data) if t.get("dueDay") and t["dueDay"] < day]
                if overdue:
                    parts.append(f"{len(overdue)} überfällig" if lang == "de" else f"{len(overdue)} overdue")
        cap = f"{label[:1].upper()}{label[1:]}"
        if not parts:
            return f"{cap} steht nichts an." if lang == "de" else f"Nothing planned {label}."
        return f"{cap}: " + ". ".join(parts) + "."

    async def _a_meal(self, text: str, lang: str) -> str:
        today = dt_util.now().date()
        start, end, label = parse_when(text, today, lang) or (today, today, "heute" if lang == "de" else "today")
        meals = [m for m in self.data.get("meals") or [] if start.isoformat() <= m["day"] <= end.isoformat()]
        if not meals:
            return f"Für {label} ist noch nichts geplant." if lang == "de" else f"Nothing planned for {label} yet."
        if start == end:
            names = [m["name"] for m in meals]
            return f"{label[:1].upper()}{label[1:]} gibt es {join_de(names)}." if lang == "de" else f"{label[:1].upper()}{label[1:]}: {join_en(names)}."
        items = [f"{(WEEKDAYS_DE if lang == 'de' else WEEKDAYS_EN)[date.fromisoformat(m['day']).weekday()]} {m['name']}" for m in meals]
        return self._limit(items, lang, 7) + "."

    async def _a_tasks(self, text: str, lang: str) -> str:
        today = dt_util.now().date().isoformat()
        due = [t for t in open_tasks(self.data) if t.get("dueDay") == today]
        overdue = [t for t in open_tasks(self.data) if t.get("dueDay") and t["dueDay"] < today]
        if not due:
            base = "Heute ist nichts mehr zu tun." if lang == "de" else "Nothing left to do today."
        else:
            items = [f"{t['title']}" + (f" ({join_de(t.get('assigneeNames') or [])})" if t.get("assigneeNames") else "") for t in due]
            base = (f"Heute {'ist' if len(due) == 1 else 'sind'} {count(len(due), 'Aufgabe', 'Aufgaben')} dran: " if lang == "de" else f"{count(len(due), 'task', 'tasks')} today: ") + self._limit(items, lang, 6) + "."
        if overdue:
            base += f" Dazu {len(overdue)} überfällig." if lang == "de" else f" Plus {len(overdue)} overdue."
        return base

    async def _a_tasks_person(self, text: str, lang: str) -> str:
        m = self._member(text)
        if not m:
            return await self._a_tasks(text, lang)
        name = first_name(m["name"])
        today = dt_util.now().date().isoformat()
        mine = [t for t in open_tasks(self.data) if m["id"] in (t.get("assignees") or [])]
        due = [t for t in mine if t.get("dueDay") == today]
        overdue = [t for t in mine if t.get("dueDay") and t["dueDay"] < today]
        if not due and not overdue:
            return f"{name} hat heute nichts zu tun." if lang == "de" else f"{name} has nothing to do today."
        if due:
            out = (f"{name} hat heute {count(len(due), 'Aufgabe', 'Aufgaben')}: " if lang == "de" else f"{name} has {count(len(due), 'task', 'tasks')} today: ") + self._limit([t["title"] for t in due], lang) + "."
        else:
            out = f"{name} hat heute nichts Neues." if lang == "de" else f"{name} has nothing due today."
        if overdue:
            out += (f" Überfällig: " if lang == "de" else " Overdue: ") + self._limit([t["title"] for t in overdue], lang, 3) + "."
        return out.strip()

    async def _a_overdue(self, text: str, lang: str) -> str:
        today = dt_util.now().date().isoformat()
        overdue = sorted([t for t in open_tasks(self.data) if t.get("dueDay") and t["dueDay"] < today], key=lambda t: t["dueDay"], reverse=True)
        if not overdue:
            return "Nichts ist überfällig." if lang == "de" else "Nothing is overdue."
        return (f"{count(len(overdue), 'Aufgabe ist', 'Aufgaben sind')} überfällig, zum Beispiel " if lang == "de" else f"{count(len(overdue), 'task is', 'tasks are')} overdue, for example ") + self._limit([t["title"] for t in overdue[:3]], lang, 3) + "."

    def _list_phrase(self, lst: dict[str, Any], lang: str) -> str:
        items = [f"{i['quantity']} {i['name']}" if i.get("quantity") else i["name"] for i in lst.get("items") or [] if not i.get("checked")]
        if not items:
            return f"{lst['name']} ist leer." if lang == "de" else f"{lst['name']} is empty."
        return (f"Auf {lst['name']} {'steht' if len(items) == 1 else 'stehen'} {count(len(items), 'Sache', 'Sachen')}: " if lang == "de" else f"{lst['name']} has {count(len(items), 'item', 'items')}: ") + self._limit(items, lang, 8) + "."

    async def _a_shopping(self, text: str, lang: str) -> str:
        lists = [lst for lst in self.data.get("lists") or [] if lst.get("kind") == "shopping"] or (self.data.get("lists") or [])
        if not lists:
            return "Es gibt keine Einkaufsliste." if lang == "de" else "There is no shopping list."
        main = max(lists, key=lambda lst: sum(1 for i in lst.get("items") or [] if not i.get("checked")))
        return self._list_phrase(main, lang)

    async def _a_shopping_list(self, text: str, lang: str) -> str:
        t = f" {norm(text)} "
        for lst in sorted(self.data.get("lists") or [], key=lambda x: -len(x.get("name") or "")):
            if f" {norm(lst.get('name') or '')} " in t:
                return self._list_phrase(lst, lang)
        return await self._a_shopping(text, lang)

    def _status_word(self, status: str | None, lang: str) -> str:
        return {
            "home": ("zu Hause", "at home"), "away": ("unterwegs", "out"), "late": ("kommt später", "back later"),
        }.get(status or "", ("ohne Angabe", "no status"))[0 if lang == "de" else 1]

    async def _a_home(self, text: str, lang: str) -> str:
        members = self.data.get("members") or []
        groups: dict[str, list[str]] = {}
        for m in members:
            groups.setdefault(self._status_of(m) or "", []).append(first_name(m["name"]))
        parts = []
        j = join_de if lang == "de" else join_en
        if groups.get("home"):
            parts.append(("Zu Hause: " if lang == "de" else "Home: ") + j(groups["home"]))
        if groups.get("away"):
            parts.append(("Unterwegs: " if lang == "de" else "Out: ") + j(groups["away"]))
        if groups.get("late"):
            parts.append(("Kommt später: " if lang == "de" else "Back later: ") + j(groups["late"]))
        if not parts:
            return "Gerade hat niemand gesagt, wo er ist." if lang == "de" else "Nobody has set a status right now."
        return ". ".join(parts) + "."

    async def _a_where(self, text: str, lang: str) -> str:
        m = self._member(text)
        if not m:
            return await self._a_home(text, lang)
        name = first_name(m["name"])
        status = self._status_of(m)
        if not status:
            return f"{name} hat gerade nichts gesagt." if lang == "de" else f"{name} hasn't set a status."
        if status == "late":
            return f"{name} kommt später." if lang == "de" else f"{name} will be back later."
        return f"{name} ist {self._status_word(status, lang)}." if lang == "de" else f"{name} is {self._status_word(status, lang)}."

    async def _a_waste(self, text: str, lang: str) -> str:
        bins = sorted(self.data.get("waste") or [], key=lambda w: w.get("next") or "")
        if not bins:
            return "Es ist keine Müllabfuhr eingetragen." if lang == "de" else "No bin collection is set up."
        today = dt_util.now().date()
        out = []
        for w in bins[:3]:
            d = date.fromisoformat(w["next"])
            when = (
                ("heute" if lang == "de" else "today") if d == today
                else ("morgen" if lang == "de" else "tomorrow") if d == today + timedelta(days=1)
                else (f"am {WEEKDAYS_DE[d.weekday()]}" if lang == "de" else f"on {WEEKDAYS_EN[d.weekday()]}")
            )
            who = f" ({w['assigneeName']})" if w.get("assigneeName") else ""
            out.append(f"{w['name']} {when}{who}")
        return ("Als Nächstes: " if lang == "de" else "Next: ") + self._limit(out, lang, 3) + "."

    async def _a_points(self, text: str, lang: str) -> str:
        if (self.data.get("family") or {}).get("pointsEnabled") is False:
            return "Das Punktesystem ist ausgeschaltet." if lang == "de" else "Points are switched off."
        ranking = sorted(self.data.get("members") or [], key=lambda m: -(m.get("points") or 0))
        if not ranking:
            return "Noch keine Punkte." if lang == "de" else "No points yet."
        top = ranking[0]
        rest = [f"{first_name(m['name'])} {m.get('points') or 0}" for m in ranking[1:4]]
        if lang == "de":
            return f"Die meisten Punkte hat {first_name(top['name'])} mit {top.get('points') or 0}." + (f" Danach: {join_de(rest)}." if rest else "")
        return f"{first_name(top['name'])} leads with {top.get('points') or 0} points." + (f" Then {join_en(rest)}." if rest else "")

    async def _a_points_person(self, text: str, lang: str) -> str:
        m = self._member(text)
        if not m:
            return await self._a_points(text, lang)
        return f"{first_name(m['name'])} hat {m.get('points') or 0} Punkte." if lang == "de" else f"{first_name(m['name'])} has {m.get('points') or 0} points."

    async def _a_complete(self, text: str, lang: str) -> str:
        t = f" {norm(text)} "
        tasks = sorted(open_tasks(self.data), key=lambda x: (-len(x["title"]), x.get("dueDay") or "9999"))
        today = dt_util.now().date().isoformat()
        match = None
        for task in tasks:
            if f" {norm(task['title'])} " in t:
                same = [x for x in tasks if norm(x["title"]) == norm(task["title"])]
                # Mehrere gleiche (Serie, verschiedene Personen): die heute fällige bzw. die älteste offene.
                match = sorted(same, key=lambda x: (x.get("dueDay") != today, x.get("dueDay") or "9999"))[0]
                break
        if not match:
            return "Diese Aufgabe habe ich nicht gefunden." if lang == "de" else "I couldn't find that task."
        title_part = norm(match["title"])
        rest = t.replace(f" {title_part} ", " ")
        by = self._member(rest)
        assignees = match.get("assignees") or []
        if by is None and len(assignees) == 1:
            by = next((m for m in self.data.get("members") or [] if m["id"] == assignees[0]), None)
        if by is None:
            if lang == "de":
                return f"Wer hat {match['title']} gemacht? Sag zum Beispiel: {match['title']} ist erledigt, das war Paul."
            return f"Who did {match['title']}? Say for example: mark {match['title']} done by Paul."
        result = await self.coordinator.client.complete_task(match["id"], by["id"])
        await self.coordinator.refresh_now()
        if not result.get("completed"):
            reason = result.get("reason") or ""
            return f"{match['title']} ist schon erledigt. {reason}".strip() if lang == "de" else f"{match['title']} is already done."
        pts = f" Punkte für {first_name(by['name'])}." if match.get("points") and lang == "de" else (f" Points for {first_name(by['name'])}." if match.get("points") else "")
        return (f"Erledigt: {match['title']}." if lang == "de" else f"Done: {match['title']}.") + pts

    # -------------------------------------------------------------- 1.7.0: Einkauf und Status

    def _target_list(self, text: str) -> dict[str, Any] | None:
        t = f" {norm(text)} "
        lists = self.data.get("lists") or []
        for lst in sorted(lists, key=lambda x: -len(x.get("name") or "")):
            if norm(lst.get("name") or "") and f" {norm(lst.get('name') or '')} " in t:
                return lst
        shopping = [lst for lst in lists if lst.get("kind") == "shopping"] or lists
        named = [lst for lst in shopping if "einkauf" in norm(lst.get("name") or "") or "shopping" in norm(lst.get("name") or "")]
        return (named or shopping or [None])[0]

    async def _a_add_item(self, text: str, lang: str) -> str:
        t = f" {norm(text)} "
        lst = self._target_list(text)
        if lst is None:
            return "Es gibt keine Einkaufsliste." if lang == "de" else "There is no shopping list."
        rest = t.replace(f" {norm(lst.get('name') or '')} ", " ")
        item = next(
            (v for v in sorted(self.coordinator.vocabulary, key=lambda v: -len(v)) if norm(v) and f" {norm(v)} " in rest),
            None,
        )
        if not item:
            return "Was soll auf die Liste?" if lang == "de" else "What should go on the list?"
        result = await self.coordinator.client.add_item(lst["id"], item)
        await self.coordinator.refresh_now()
        if result.get("existing"):
            return f"{item} steht schon auf {lst['name']}." if lang == "de" else f"{item} is already on {lst['name']}."
        return f"{item} steht jetzt auf {lst['name']}." if lang == "de" else f"Added {item} to {lst['name']}."

    async def _set_status(self, text: str, lang: str, status: str) -> str:
        m = self._member(text)
        if not m:
            return "Wen meinst du?" if lang == "de" else "Who do you mean?"
        await self.coordinator.client.set_status(m["id"], status)
        await self.coordinator.refresh_now()
        name = first_name(m["name"])
        if status == "late":
            return f"Okay, {name} kommt später." if lang == "de" else f"Okay, {name} will be back later."
        return f"Okay, {name} ist {self._status_word(status, lang)}." if lang == "de" else f"Okay, {name} is {self._status_word(status, lang)}."

    async def _a_status_home(self, text: str, lang: str) -> str:
        return await self._set_status(text, lang, "home")

    async def _a_status_away(self, text: str, lang: str) -> str:
        return await self._set_status(text, lang, "away")

    async def _a_status_late(self, text: str, lang: str) -> str:
        return await self._set_status(text, lang, "late")

    def _minutes(self, text: str) -> float | None:
        t = norm(text)
        if re.search(r"(halbe stunde|half an hour)", t):
            return 30
        if re.search(r"\b(stunde|hour)\b", t):
            return 60
        m = re.search(r"\b(\d{1,3}(?:[.,]\d)?)\s*(minute|minuten|minutes)\b", t)
        if m:
            return float(m.group(1).replace(",", "."))
        m = re.search(r"\b([a-zäöüß]+)\s+(minute|minuten|minutes)\b", t)
        if m and m.group(1) in NUMBER_WORDS:
            return float(NUMBER_WORDS[m.group(1)])
        return None

    def _label(self, text: str) -> str:
        t = norm(text).replace("timer", " timer ")
        for word in sorted(TIMER_LABELS, key=len, reverse=True):
            if re.search(rf"\b{re.escape(word)}\b", t):
                return TIMER_LABELS[word]
        return ""

    async def _a_timer(self, text: str, lang: str) -> str:
        minutes = self._minutes(text)
        if not minutes or minutes <= 0:
            return "Wie viele Minuten?" if lang == "de" else "How many minutes?"
        label = self._label(text)
        await self.coordinator.client.start_timer(round(minutes * 60), label, TIMER_EMOJI.get(label, "⏲️"))
        await self.coordinator.refresh_now()
        n = int(minutes) if minutes == int(minutes) else minutes
        if lang == "de":
            unit = "Minute" if n == 1 else "Minuten"
            return f"{COMPOUND.get(label, label)}-Timer läuft: {n} {unit}." if label else f"Timer läuft: {n} {unit}."
        unit = "minute" if n == 1 else "minutes"
        return f"{label} timer running: {n} {unit}." if label else f"Timer running: {n} {unit}."

    def _running(self) -> list[dict[str, Any]]:
        now = dt_util.utcnow()
        out = []
        for tm in self.data.get("timers") or []:
            ends = dt_util.parse_datetime(tm.get("endsAt") or "")
            if ends and ends > now:
                out.append({**tm, "_left": (ends - now).total_seconds()})
        return sorted(out, key=lambda x: x["_left"])

    async def _a_timer_status(self, text: str, lang: str) -> str:
        running = self._running()
        if not running:
            return "Gerade läuft kein Timer." if lang == "de" else "No timer is running."

        def left(sec: float) -> str:
            m, s = divmod(int(sec), 60)
            if lang == "de":
                return f"{count(m, 'Minute', 'Minuten')} {count(s, 'Sekunde', 'Sekunden')}" if m else count(s, "Sekunde", "Sekunden")
            return f"{count(m, 'minute', 'minutes')} {count(s, 'second', 'seconds')}" if m else count(s, "second", "seconds")

        items = [f"{tm.get('label') or 'Timer'} noch {left(tm['_left'])}" if lang == "de" else f"{tm.get('label') or 'Timer'} {left(tm['_left'])} left" for tm in running]
        return self._limit(items, lang, 4) + "."

    async def _a_timer_stop(self, text: str, lang: str) -> str:
        running = self._running()
        if not running:
            return "Gerade läuft kein Timer." if lang == "de" else "No timer is running."
        label = self._label(text)
        everything = bool(re.search(r"\b(alle|all)\b", norm(text)))
        targets = running if everything else [tm for tm in running if label and (tm.get("label") or "").lower() == label.lower()] or running[:1]
        for tm in targets:
            await self.coordinator.client.delete_timer(tm["id"])
        await self.coordinator.refresh_now()
        names = [tm.get("label") or "Timer" for tm in targets]
        if lang == "de":
            return f"Gestoppt: {join_de(names)}."
        return f"Stopped: {join_en(names)}."
