/*
 * Orbit-Familienkarte für Home Assistant (27.11.2026).
 *
 * Ein Bildschirm für die ganze Familie (Küchen-Tablet): Heute, Aufgaben, Kalender, Einkauf, Rezepte, Timer und
 * Zuhause — gestaltet wie die Orbit-App. Nicht personengebunden: Beim Abhaken fragt die Karte, wer es gemacht hat.
 *
 * Daten kommen über den Draht der Integration (websocket.py: orbit/subscribe, orbit/action, orbit/recipes,
 * orbit/recipe) — der Zugangsschlüssel bleibt in Home Assistant.
 *
 *   type: custom:orbit-family-card
 *   entry_id: …            # nur bei mehreren Orbit-Gruppen
 *   weather: weather.home  # optional: Wetter oben
 *   home:                  # optional: Geräte im Reiter „Zuhause“
 *     - sensor.wohnzimmer_temperatur
 *     - climate.wohnzimmer
 *     - cover.kueche
 *   home_cards: []         # optional: beliebige eigene Karten für „Zuhause“
 *   tabs: [today, tasks, calendar, shopping, pantry, recipes, timer, home]   # welche Reiter, in welcher Reihenfolge
 *   start_tab: today
 *   today: [hints, daypart, people, events, tasks, …]   # Bereiche auf „Heute“
 *   look: bubble           # bubble (Standard: Leiste oben mittig, Fenster von unten, runde Kacheln) | classic
 *   nav: top               # Leiste beim Bubble-Aussehen: top (oben mittig, Standard) | bottom (schwebend unten)
 *   kids: [Mia, Emil]      # Kinder-Ansicht (große Kacheln) für diese Personen
 *   daypart: true          # morgens „Guten Morgen“, abends „Für morgen“
 *   screensaver: 5         # nach so vielen Minuten ohne Berührung: Fotos + Uhr (0 = aus)
 *   screensaver_media: media-source://media_source/local/fotos   # Ordner aus „Medien“ in Home Assistant
 *   show_header: true      # Familienname, Datum, Uhr
 *   show_clock: true
 *   title: …               # statt des Familiennamens
 *   accent: '#236b4e'      # Farbe (Standard: Orbit-Grün)
 *   show_meds: true        # Medikamente im Reiter „Vorrat“ (nur die in der App für alle freigegebenen)
 *   show_meters: true      # Zählerstände im Reiter „Zuhause“ (seit 0.10)
 *   show_goals: true       # Sparziele im Reiter „Zuhause“ (seit 0.10, nur die man sehen darf)
 *
 * Alles lässt sich auch im grafischen Editor einstellen. Einzelkarten: orbit-today-card, orbit-tasks-card,
 * orbit-calendar-card, orbit-shopping-card, orbit-pantry-card, orbit-recipes-card, orbit-timer-card. Dashboard-Vorlage:
 * `strategy: { type: custom:orbit }` (baut die Seite „Familie“ von selbst).
 */

const VERSION = '0.10.1';

const DE = {
  today: 'Heute', tasks: 'Aufgaben', calendar: 'Kalender', shopping: 'Einkauf', recipes: 'Rezepte', timer: 'Timer',
  home: 'Zuhause', loading: 'Orbit wird geladen …', todo: 'Heute zu tun', events_today: 'Termine heute',
  tomorrow: 'Morgen', nothing_today: 'Heute steht nichts an.', all_done: 'Alles erledigt 🎉', points: 'Punkte',
  done_today: 'Heute erledigt', waste: 'Müllabfuhr', who: 'Wer hat’s gemacht?', everyone: 'Alle',
  add_task: 'Neue Aufgabe …', add_item: 'Was fehlt? z. B. „2 l Milch, Eier“', in_cart: 'Abgehakt',
  clear_checked: 'Abgehakte entfernen', no_items: 'Die Liste ist leer.', overdue: 'überfällig',
  no_date: 'Ohne Datum', upcoming: 'Demnächst', subtasks: 'Unterpunkte', assigned: 'Zuständig',
  mark_done: 'Erledigt', reopen: 'Wieder öffnen', move_tomorrow: 'Auf morgen', close: 'Schließen',
  all_day: 'ganztägig', no_events: 'Keine Termine.', search_recipes: 'Rezept suchen …', servings: 'Portionen',
  ingredients: 'Zutaten', steps: 'Zubereitung', to_list: 'Zutaten auf die Liste', start_timer: 'Timer stellen',
  min: 'Min.', running: 'Läuft', finished: 'Fertig!', again: 'Nochmal', stop: 'Stopp', remove: 'Weg',
  custom: 'Eigene Zeit', label: 'Wofür?', start: 'Starten', home_hint:
    'Hier erscheinen eure Geräte. In der Karte unter „home:“ eintragen, z. B. Temperatur, Heizung, Rollos und Licht.',
  save: 'Speichern', delete: 'Löschen', name: 'Name', quantity: 'Menge', edit: 'Bearbeiten', for: 'Für',
  without_date: 'ohne Datum', added: 'Eingetragen', done_msg: 'Erledigt', error: 'Das hat nicht geklappt',
  no_recipes: 'Keine Rezepte gefunden.', all_cats: 'Alle', new_event: 'Termin eintragen', title: 'Titel',
  time: 'Uhrzeit', day: 'Tag', more: 'weitere', in: 'in', minutes_short: 'Min.', h: 'Std.', by: 'von',
  stale: 'Offline — zeigt den letzten Stand', show_all: 'Alle zeigen', no_timer: 'Gerade läuft kein Timer.',
  to_shopping: 'Auf die Einkaufsliste', month: 'Monat', week: 'Woche', new_event_btn: 'Neuer Termin',
  date: 'Tag', from: 'Von', to: 'Bis', location: 'Ort', description: 'Beschreibung', edit_in_app:
    'Diesen Termin bitte in der Orbit-App ändern (Serie, Geburtstag, Feiertag oder aus einem anderen Kalender).',
  saved: 'Gespeichert', cw: 'KW', tasks_due: 'Fällig',
  who_filter: 'Wer', when_filter: 'Wann', any_day: 'Alle Tage', later: 'Später', overdue_h: 'Überfällig',
  new_task: 'Neue Aufgabe', nothing_open: 'Hier ist nichts offen 🎉', in_app_hint:
    'Wiederholungen, Erinnerungen und Unterpunkte bitte in der Orbit-App anlegen.', all_day_h: 'Ganztägig',
  prev_day: 'Tag zurück', next_day: 'Tag vor', during_day: 'Im Lauf des Tages',
  meals: 'Essensplan', no_meals: 'Noch nichts geplant — der Essensplan wird in der Orbit-App gefüllt.',
  meals_today: 'Heute gibt es', open_recipe: 'Rezept öffnen', cooked_done: 'Gekocht – Aufgabe erledigt', step_timer: 'Timer', quick_timer: 'Timer zum Kochen', task_details: 'Aufgabe ansehen', watered_by: 'gegossen', cleaned_by: 'geputzt', notify: 'Nachricht an', status: 'Wer ist wo?',
  st_home: 'Zuhause', st_away: 'Unterwegs', st_late: 'Kommt später', st_none: 'Nichts gesagt', wall: 'Pinnwand',
  next_step: 'Schritt erledigt', all_steps_done: 'Alle Schritte erledigt 🎉', reset_cook: 'Von vorn',
  steps_done: 'Schritte', overdue_n: 'überfällig', birthday_today: 'hat heute Geburtstag', birthday_tomorrow: 'hat morgen Geburtstag',
  waste_today: 'heute raus', waste_tomorrow: 'morgen raus', night_tap: 'Antippen zum Aufwecken', next_event: 'Als Nächstes',
  people_h: 'Wer macht was?', good_morning: 'Guten Morgen', for_tomorrow: 'Für morgen', back: 'Zurück',
  set_status: 'Wo bist du?', st_clear: 'Nichts', queued: 'Gemerkt — wird nachgeschickt, sobald Orbit erreichbar ist',
  pending_n: 'Änderungen warten auf Orbit', as_of: 'Stand', great: 'Super gemacht!', by_phone: 'laut Handy',
  nothing_tomorrow: 'Morgen steht noch nichts an.', open_today: 'heute offen', today_left: 'Heute noch',
  tomorrow_tasks: 'Morgen dran', done_by_me: 'Heute geschafft', my_events: 'Termine', meal_tomorrow: 'Morgen gibt es',
  all_mine_done: 'Alles geschafft 🎉', first_today: 'Heute zuerst', tasks_n: 'Aufgaben',
  pantry: 'Vorrat', pantry_all: 'Alle', pantry_low: 'Knapp', pl_fridge: 'Kühlschrank', pl_cupboard: 'Vorratsschrank',
  pl_freezer: 'Tiefkühler', pl_household: 'Haushalt', pl_other: 'Sonstiges', search_pantry: 'Im Vorrat suchen …',
  kind_food: 'Lebensmittel', sort_created: 'Wie angelegt', sort_name: 'A–Z', sort_urgent: 'Dringendes zuerst', sort_label: 'Reihenfolge',
  no_pantry: 'Der Vorrat ist leer — Artikel legt ihr in der Orbit-App an.', no_pantry_match: 'Nichts gefunden.',
  on_list: 'auf der Liste', stock_left: 'noch', stock_ask: 'Auf die Einkaufsliste setzen?', stock_to_list: 'Auf die Liste',
  stock_later: 'Später', stock_empty: 'aufgebraucht', stock_low_n: 'im Vorrat knapp', expires_soon: 'läuft ab',
  fill_full: 'Wieder voll (100 %)', fill_less: 'Eine Stufe weniger', fill_more: 'Eine Stufe mehr',
  per_pack: 'Packung', not_countable: 'wird gewogen — in der App ändern',
  meds: 'Medikamente', add_pack: '+1 Packung', pack_of: 'Stück je Packung', pack_ask: 'Wie viele sind in einer Packung?',
  best_before: 'Haltbar bis', expired_since: 'abgelaufen', days_left_n: 'noch', days: 'Tage', day1: 'Tag',
  history: 'Verlauf', loading_history: 'Verlauf wird geladen …', no_history: 'Noch kein Verlauf — er entsteht beim Zählen.',
  per_day: 'Verbrauch', per_day_unit: 'pro Tag', lasts: 'reicht noch etwa', r_count: 'gezählt', r_bought: 'eingekauft',
  r_edit: 'geändert', r_created: 'angelegt', r_empty: 'leer gemeldet', r_cooked: 'gekocht', bought_extra: 'Packung zugekauft',
  other_amount: 'Andere Menge', add: 'Dazu', as_needed: 'bei Bedarf', not_counted: 'wird nicht gezählt', for_person: 'für',
  med_hint: 'Eingenommen wird in der Orbit-App. Hier nur eintragen, was zusätzlich gekauft wurde.',
  cleaning_h: 'Putzplan', shifts_h: 'Dienstplan', plants_h: 'Blumen gießen', all_members: 'Alle', water_done: 'gegossen',
  polls: 'Abstimmungen', poll_who: 'Wer stimmt ab?', poll_votes: 'Stimmen', poll_vote: 'Stimme', poll_ends: 'endet', poll_saved: 'Stimme gezählt', poll_tap: 'Antippen zum Abstimmen',
  who_watered: 'Wer hat gegossen?', who_cleaned: 'Wer hat es erledigt?', no_plants_due: 'Heute muss nichts gegossen werden.',
  tap_undo: 'Antippen: rückgängig', who_gets: 'Wer holt es?', nobody_gets: 'Wer gerade einkauft', gets: 'holt',
  med_history: 'Verlauf · 14 Tage', med_events: 'Nachgefüllt', moved_taken: 'genommen', moved_added: 'dazu', no_moves: 'In den letzten 14 Tagen wurde nichts genommen oder dazugekauft.', per_bottle: 'Jede Dose einzeln:',
  meters: 'Zählerstände', goals: 'Sparziele', read_meter: 'Ablesen', new_reading: 'Neuer Stand', per_year: 'im Jahr',
  read_on: 'abgelesen', not_read: 'Noch nicht abgelesen', of: 'von', days_left_n: 'noch {n} Tage', due_today: 'heute fällig',
  next_step: 'Nächster Schritt', reading_saved: 'Zählerstand eingetragen', last_reading: 'Letzte Ablesung', per_day: 'am Tag',
  open_list: 'Liste öffnen', refilled: 'eingetragen', pack_unknown: 'Packungsgröße in der App eintragen — oder Menge eingeben:',
};
const EN = {
  today: 'Today', tasks: 'Tasks', calendar: 'Calendar', shopping: 'Shopping', recipes: 'Recipes', timer: 'Timer',
  home: 'Home', loading: 'Loading Orbit …', todo: 'To do today', events_today: 'Today’s events', tomorrow: 'Tomorrow',
  nothing_today: 'Nothing planned today.', all_done: 'All done 🎉', points: 'Points', done_today: 'Done today',
  waste: 'Bin collection', who: 'Who did it?', everyone: 'Everyone', add_task: 'New task …',
  add_item: 'What’s missing? e.g. “2 l milk, eggs”', in_cart: 'Ticked off', clear_checked: 'Remove ticked items',
  no_items: 'The list is empty.', overdue: 'overdue', no_date: 'No date', upcoming: 'Coming up', subtasks: 'Subtasks',
  assigned: 'Assigned to', mark_done: 'Done', reopen: 'Reopen', move_tomorrow: 'Move to tomorrow', close: 'Close',
  all_day: 'all day', no_events: 'No events.', search_recipes: 'Search recipes …', servings: 'Servings',
  ingredients: 'Ingredients', steps: 'Method', to_list: 'Add ingredients to list', start_timer: 'Start timer',
  min: 'min', running: 'Running', finished: 'Done!', again: 'Again', stop: 'Stop', remove: 'Remove',
  custom: 'Custom time', label: 'What for?', start: 'Start', home_hint:
    'Your devices appear here. Add them under “home:” in the card, e.g. temperature, heating, blinds and lights.',
  save: 'Save', delete: 'Delete', name: 'Name', quantity: 'Amount', edit: 'Edit', for: 'For',
  without_date: 'no date', added: 'Added', done_msg: 'Done', error: 'That didn’t work', no_recipes: 'No recipes found.',
  all_cats: 'All', new_event: 'Add event', title: 'Title', time: 'Time', day: 'Day', more: 'more', in: 'in',
  minutes_short: 'min', h: 'h', by: 'by', stale: 'Offline — showing the last state', show_all: 'Show all',
  no_timer: 'No timer running.', to_shopping: 'Add to shopping list', month: 'Month', week: 'Week',
  new_event_btn: 'New event', date: 'Day', from: 'From', to: 'To', location: 'Location', description: 'Description',
  edit_in_app: 'Please change this event in the Orbit app (series, birthday, holiday or from another calendar).',
  saved: 'Saved', cw: 'CW', tasks_due: 'Due',
  who_filter: 'Who', when_filter: 'When', any_day: 'Any day', later: 'Later', overdue_h: 'Overdue',
  new_task: 'New task', nothing_open: 'Nothing open here 🎉', in_app_hint:
    'Please set up repeats, reminders and subtasks in the Orbit app.', all_day_h: 'All day',
  prev_day: 'Previous day', next_day: 'Next day', during_day: 'During the day',
  meals: 'Meal plan', no_meals: 'Nothing planned yet — the meal plan is filled in the Orbit app.',
  meals_today: 'Today’s meal', open_recipe: 'Open recipe', cooked_done: 'Cooked – mark task done', step_timer: 'Timer', quick_timer: 'Cooking timer', task_details: 'View task', watered_by: 'watered', cleaned_by: 'cleaned', notify: 'Notify', status: 'Who is where?',
  st_home: 'Home', st_away: 'Out', st_late: 'Back later', st_none: 'No status', wall: 'Pinboard',
  next_step: 'Step done', all_steps_done: 'All steps done 🎉', reset_cook: 'Start over',
  steps_done: 'steps', overdue_n: 'overdue', birthday_today: 'has a birthday today', birthday_tomorrow: 'has a birthday tomorrow',
  waste_today: 'goes out today', waste_tomorrow: 'goes out tomorrow', night_tap: 'Tap to wake', next_event: 'Next up',
  people_h: 'Who does what?', good_morning: 'Good morning', for_tomorrow: 'For tomorrow', back: 'Back',
  set_status: 'Where are you?', st_clear: 'None', queued: 'Saved — will be sent once Orbit can be reached',
  pending_n: 'changes waiting for Orbit', as_of: 'as of', great: 'Well done!', by_phone: 'by phone',
  nothing_tomorrow: 'Nothing planned for tomorrow yet.', open_today: 'open today', today_left: 'Still today',
  tomorrow_tasks: 'Tomorrow', done_by_me: 'Done today', my_events: 'Events', meal_tomorrow: 'Tomorrow’s meal',
  all_mine_done: 'All done 🎉', first_today: 'First today', tasks_n: 'tasks',
  pantry: 'Stock', pantry_all: 'All', pantry_low: 'Running low', pl_fridge: 'Fridge', pl_cupboard: 'Pantry',
  pl_freezer: 'Freezer', pl_household: 'Household', pl_other: 'Other', search_pantry: 'Search the stock …',
  kind_food: 'Food', sort_created: 'As added', sort_name: 'A–Z', sort_urgent: 'Most urgent first', sort_label: 'Order',
  no_pantry: 'The stock is empty — add items in the Orbit app.', no_pantry_match: 'Nothing found.',
  on_list: 'on the list', stock_left: 'left:', stock_ask: 'Put it on the shopping list?', stock_to_list: 'Add to list',
  stock_later: 'Later', stock_empty: 'used up', stock_low_n: 'running low', expires_soon: 'expires',
  fill_full: 'Full again (100 %)', fill_less: 'One step less', fill_more: 'One step more',
  per_pack: 'pack', not_countable: 'weighed — change it in the app',
  meds: 'Medicines', add_pack: '+1 pack', pack_of: 'pieces per pack', pack_ask: 'How many are in one pack?',
  best_before: 'Best before', expired_since: 'expired', days_left_n: '', days: 'days left', day1: 'day left',
  history: 'History', loading_history: 'Loading history …', no_history: 'No history yet — it builds up as you count.',
  per_day: 'Use', per_day_unit: 'per day', lasts: 'lasts about', r_count: 'counted', r_bought: 'bought',
  r_edit: 'changed', r_created: 'created', r_empty: 'marked empty', r_cooked: 'cooked', bought_extra: 'Bought a pack',
  other_amount: 'Other amount', add: 'Add', as_needed: 'as needed', not_counted: 'not counted', for_person: 'for',
  med_hint: 'Doses are ticked off in the Orbit app. Here you only add what was bought on top.',
  cleaning_h: 'Cleaning', shifts_h: 'Shifts', plants_h: 'Water the plants', all_members: 'Everyone', water_done: 'watered',
  polls: 'Polls', poll_who: 'Who is voting?', poll_votes: 'votes', poll_vote: 'vote', poll_ends: 'ends', poll_saved: 'Vote counted', poll_tap: 'Tap to vote',
  who_watered: 'Who watered it?', who_cleaned: 'Who did it?', no_plants_due: 'Nothing to water today.',
  tap_undo: 'Tap to undo', who_gets: 'Who gets it?', nobody_gets: 'Whoever goes shopping', gets: 'gets it',
  med_history: 'History · 14 days', med_events: 'Restocked', moved_taken: 'taken', moved_added: 'added', no_moves: 'Nothing was taken or bought in the last 14 days.', per_bottle: 'Each container:',
  meters: 'Meter readings', goals: 'Savings goals', read_meter: 'Read meter', new_reading: 'New reading', per_year: 'per year',
  read_on: 'read', not_read: 'Not read yet', of: 'of', days_left_n: '{n} days left', due_today: 'due today',
  next_step: 'Next step', reading_saved: 'Meter reading saved', last_reading: 'Last reading', per_day: 'per day',
  open_list: 'Open list', refilled: 'added', pack_unknown: 'Set the pack size in the app — or enter an amount:',
};

const PALETTE = ['#2e7d32', '#1565c0', '#c2185b', '#ef6c00', '#6a1b9a', '#00838f', '#5d4037', '#ad1457'];
const TIMER_PRESETS = [1, 3, 5, 8, 10, 12, 15, 20, 30, 45, 60];

/**
 * Minuten aus einem Rezeptschritt („10 Minuten köcheln“, „15–20 Min.“, „1 Std.“, „1,5 Stunden“, „30 sec“) —
 * bei einer Spanne die längere Zeit; mehrere Angaben: die erste. Nichts gefunden → null.
 */
function stepMinutes(text) {
  const m = /(\d+(?:[.,]\d+)?)(?:\s*(?:-|–|bis|to)\s*(\d+(?:[.,]\d+)?))?\s*(stunden|stunde|std\.?|hours?|hrs?|h\b|minuten|minute|min\.?|mins?|minutes?|sekunden|sek\.?|sec\.?|seconds?)/i.exec(String(text || ''));
  if (!m) return null;
  const n = Number((m[2] || m[1]).replace(',', '.'));
  const unit = m[3].toLowerCase();
  const min = /^(stunde|std|hour|hr|h)/.test(unit) ? n * 60 : /^(sek|sec)/.test(unit) ? n / 60 : n;
  if (!(min > 0) || min > 24 * 60) return null;
  return Math.max(1, Math.round(min * 2) / 2);
}
const TIMER_LABELS = [
  ['Nudeln', 'Pasta', '🍝'], ['Eier', 'Eggs', '🥚'], ['Pizza', 'Pizza', '🍕'], ['Kuchen', 'Cake', '🎂'],
  ['Tee', 'Tea', '🍵'], ['Reis', 'Rice', '🍚'], ['Pause', 'Break', '⏸️'],
];
const TABS = [
  ['today', 'mdi:home-heart'], ['tasks', 'mdi:checkbox-marked-circle-outline'], ['calendar', 'mdi:calendar-month'],
  ['shopping', 'mdi:cart-outline'], ['pantry', 'mdi:fridge-outline'], ['recipes', 'mdi:silverware-fork-knife'],
  ['meals', 'mdi:food-variant'],
  ['timer', 'mdi:timer-outline'], ['home', 'mdi:home-thermometer-outline'],
];

/** Bereichsfarben wie in der App (dashboard_config.dart) — mit „Bereichsfarben“ im Editor (Standard an). */
const AREA_COLORS = {
  today: null, tasks: '#3BA776', calendar: '#3F7CD8', shopping: '#EF8A2F', pantry: '#8D6E63', recipes: '#E2574C', meals: '#C77D3A',
  timer: '#E0864A', home: '#1FA39A',
};

/** Motive der Listen in der App → Symbol (falls der Server noch den Schlüssel schickt, z. B. „basket“). */
const LIST_EMOJI = {
  basket: '🛒', food: '🍎', drugstore: '🧴', pharmacy: '💊', furniture: '🛋️', car: '🚗', tools: '🔧', garden: '🌱',
  gift: '🎁', pets: '🐾', baby: '🍼', party: '🎉', clothes: '👕', tech: '💻', office: '✏️', travel: '✈️',
};
const listEmoji = (l) => {
  const icon = l && l.icon ? String(l.icon) : '';
  if (LIST_EMOJI[icon]) return LIST_EMOJI[icon];
  if (icon && !/^[a-z_]+$/i.test(icon)) return icon;
  return l && l.kind && l.kind !== 'shopping' ? '📝' : '🛒';
};
const FONT_ZOOM = { normal: 1, large: 1.15, xlarge: 1.3 };

const TODAY_PANELS = ['hints', 'daypart', 'people', 'events', 'tasks', 'cleaning', 'plants', 'shifts', 'done', 'shopping', 'meals', 'polls', 'status', 'timers', 'points', 'waste'];
const PANEL_LABELS = {
  de: {
    hints: 'Hinweis-Leiste oben', daypart: 'Morgens/abends: Guten Morgen bzw. Für morgen', people: 'Wer macht was? (Personen antippen)', events: 'Termine', tasks: 'Heute zu tun', done: 'Heute erledigt', shopping: 'Einkaufsliste',
    meals: 'Heute gibt es (Essensplan)', status: 'Wer ist wo? und Pinnwand', timers: 'Timer', points: 'Punkte', waste: 'Müllabfuhr', cleaning: 'Putzplan', plants: 'Blumen gießen', shifts: 'Dienstplan',
    polls: 'Abstimmungen (antippen zum Abstimmen)',
  },
  en: {
    hints: 'Hint bar at the top', daypart: 'Mornings/evenings: good morning or for tomorrow', people: 'Who does what? (tap a person)', events: 'Events', tasks: 'To do today', done: 'Done today', shopping: 'Shopping list',
    meals: 'Today’s meal (meal plan)', status: 'Who is where? and pinboard', timers: 'Timers', points: 'Points', waste: 'Bin collection', cleaning: 'Cleaning', plants: 'Water the plants', shifts: 'Shifts',
    polls: 'Polls (tap to vote)',
  },
};

/**
 * Eine Farbe aus Orbit — nur, wenn sie wirklich eine Farbe ist: `#rgb`…`#rrggbbaa`, `rgb(…)`/`rgba(…)` oder
 * `hsl(…)`/`hsla(…)` mit Zahlen, als ganzer Wert geprüft. Alles andere (z. B. `red;"><img …>`) ergibt `null` — die
 * Werte stammen von Familienmitgliedern und landen in `style="…"`.
 */
function accentColor(value) {
  if (Array.isArray(value) && value.length === 3) {
    return `rgb(${value.map((v) => Math.max(0, Math.min(255, Math.round(Number(v) || 0)))).join(',')})`;
  }
  if (typeof value !== 'string') return null;
  const v = value.trim();
  if (/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v)) return v;
  if (/^(?:rgba?|hsla?)\(\s*[0-9.]+%?(?:\s*[,\s/]\s*[0-9.]+%?){2,3}\s*\)$/i.test(v)) return v;
  return null;
}

const esc = (v) =>
  String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function dayKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}
function mondayOf(key) {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return addDays(key, -((date.getDay() + 6) % 7));
}
function isoWeek(key) {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil(((date - yearStart) / 86400000 + 1) / 7);
}
function scaleQty(q, factor) {
  if (!q || factor === 1) return q || '';
  const m = /^(\d+(?:[.,]\d+)?|[½¼¾])(.*)$/.exec(String(q).trim());
  if (!m) return q;
  const v = { '½': 0.5, '¼': 0.25, '¾': 0.75 }[m[1]] ?? Number(m[1].replace(',', '.'));
  return `${String(Math.round(v * factor * 100) / 100).replace('.', ',')}${m[2]}`;
}

class OrbitFamilyCard extends HTMLElement {
  static getStubConfig() {
    return {};
  }

  static getConfigElement() {
    const el = document.createElement('orbit-family-card-editor');
    el.single = this.fixedTab || null;
    return el;
  }

  /** Einzelkarten legen hier ihren einen Reiter fest. */
  static get fixedTab() {
    return null;
  }

  setConfig(config) {
    const before = this._config || {};
    this._config = { ...(config || {}) };
    const fixed = this.constructor.fixedTab;
    const valid = TABS.map((t) => t[0]);
    if (fixed) {
      this._tabs = [fixed];
    } else {
      const wanted = Array.isArray(this._config.tabs) ? this._config.tabs.filter((t) => valid.includes(t)) : [];
      this._tabs = wanted.length ? wanted : valid;
    }
    const today = Array.isArray(this._config.today) ? this._config.today.filter((t) => TODAY_PANELS.includes(t)) : [];
    this._todayPanels = today.length ? today : TODAY_PANELS;
    this._ui = this._ui || {
      tab: null, listId: null, sheet: null, recipeQuery: '', recipeCat: null, servings: null,
      newTaskFor: [], newTaskDay: 'today', inputs: {}, taskWho: '', taskWhen: 'all', timerFor: [], cook: null,
    };
    const start = this._config.start_tab && this._tabs.includes(this._config.start_tab) ? this._config.start_tab : this._tabs[0];
    if (!this._ui.tab || !this._tabs.includes(this._ui.tab) || before.start_tab !== this._config.start_tab) this._ui.tab = start;
    this._homeCards = null;
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this._render();
  }

  /** Aussehen: „bubble“ (Standard seit 0.5) oder „classic“ (Reiter oben, Fenster in der Mitte). */
  get _bubble() {
    return this._config.look !== 'classic';
  }

  /** Bubble-Leiste oben mittig (Standard seit 0.5.0) — unten nur, wenn „nav: bottom“ gewählt ist. */
  get _navBottom() {
    return this._bubble && this._config.nav === 'bottom';
  }

  /** Bereichsfarben wie in der App (Standard an; aus: alles in der einen Farbe). */
  get _areaColors() {
    return this._config.area_colors !== false;
  }

  /** Nachtmodus: zwischen night_start und night_end gedimmt — ein Tipp weckt für zwei Minuten. */
  _isNight(now = new Date()) {
    if (!this._config.night_mode) return false;
    if (this._wokeUntil && Date.now() < this._wokeUntil) return false;
    const start = Number.isFinite(Number(this._config.night_start)) ? Number(this._config.night_start) : 22;
    const end = Number.isFinite(Number(this._config.night_end)) ? Number(this._config.night_end) : 6;
    const h = now.getHours();
    if (start === end) return false;
    return start < end ? h >= start && h < end : h >= start || h < end;
  }

  _nightScreen() {
    const s = this._state;
    const now = new Date();
    const upcoming = s ? [...this._eventsOn(this._today), ...this._eventsOn(addDays(this._today, 1))]
      .filter((e) => e.allDay ? e.end > this._today : Date.parse(e.end) > Date.now())[0] : null;
    const waste = s && (s.waste || []).find((w) => w.next === addDays(this._today, 1) || w.next === this._today);
    const timers = s ? (s.timers || []).filter((t) => t.status === 'running') : [];
    return `<div class="night" data-act="wake">
      <div class="night-clock" data-clock>${esc(now.toLocaleTimeString(this._locale(), { hour: '2-digit', minute: '2-digit' }))}</div>
      <div class="night-date">${esc(now.toLocaleDateString(this._locale(), { weekday: 'long', day: 'numeric', month: 'long' }))}</div>
      ${timers.map((tm) => `<div class="night-line">${esc(tm.emoji || '⏲️')} ${esc(tm.label || this.t('timer'))} <b data-ends="${esc(tm.endsAt)}">${this._left(tm.endsAt)}</b></div>`).join('')}
      ${upcoming ? `<div class="night-line">${esc(this.t('next_event'))}: ${esc(upcoming.title)} · ${esc(upcoming.allDay ? this._relDay(upcoming.start) : `${this._relDay(dayKey(new Date(upcoming.start)))}, ${this._fmtTime(upcoming.start)}`)}</div>` : ''}
      ${waste ? `<div class="night-line">${esc(waste.emoji || '🗑️')} ${esc(waste.name)} ${esc(this.t(waste.next === this._today ? 'waste_today' : 'waste_tomorrow'))}</div>` : ''}
      <div class="night-hint">${esc(this.t('night_tap'))}</div></div>`;
  }

  get _showHeader() {
    const v = this._config.show_header;
    return v === undefined ? !this.constructor.fixedTab : v !== false;
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first) this._connect();
    for (const card of this._homeCards || []) card.hass = hass;
    const weather = this._config && this._config.weather;
    if (weather && hass.states[weather] !== this._weatherState) {
      this._weatherState = hass.states[weather];
      this._renderHeaderOnly();
    }
  }

  get hass() {
    return this._hass;
  }

  getCardSize() {
    return 14;
  }

  getGridOptions() {
    return { columns: 'full', rows: 'auto' };
  }

  connectedCallback() {
    this._tick = setInterval(() => this._onTick(), 1000);
    if (this._hass && !this._unsub) this._connect();
  }

  disconnectedCallback() {
    clearInterval(this._tick);
    if (this._unsub) {
      this._unsub.then((u) => u()).catch(() => {});
      this._unsub = null;
    }
  }

  // ----------------------------------------------------------------- Daten

  t(key) {
    const en = this._hass && String(this._hass.locale?.language || this._hass.language || 'de').startsWith('en');
    return (en ? EN : DE)[key] || DE[key] || key;
  }

  _connect() {
    if (!this._hass || this._unsub) return;
    const msg = { type: 'orbit/subscribe' };
    if (this._config.entry_id) msg.entry_id = this._config.entry_id;
    this._unsub = this._hass.connection.subscribeMessage((ev) => {
      this._entryId = ev.entry_id;
      if (ev.state) {
        if (this._state && ev.state.stamp !== this._state.stamp) this._calCache = null;
        this._state = ev.state;
      }
      this._stale = !!ev.error;
      this._people = ev.people || {};
      this._pending = ev.pending || 0;
      this._updatedAt = ev.updated_at || null;
      this._render();
    }, msg);
    this._unsub.catch((err) => {
      this._error = err && err.message ? err.message : String(err);
      this._unsub = null;
      this._render();
    });
  }

  async _act(action, data = {}, okText = null) {
    try {
      const msg = { type: 'orbit/action', action, data };
      if (this._entryId) msg.entry_id = this._entryId;
      this._busy = true;
      const res = await this._hass.callWS(msg);
      this._busy = false;
      if (res && res.queued) this._toast(this.t('queued'));
      else if (okText) this._toast(okText);
      return res;
    } catch (err) {
      this._busy = false;
      this._toast(`${this.t('error')}: ${err && err.message ? err.message : err}`, true);
      return null;
    }
  }

  /** Kurz ein Stern mit Text (Punkte gebucht). */
  _celebrateNow(text) {
    this._celebrate = { text: `${text} ★ · ${this.t('great')}`, until: Date.now() + 1800 };
    setTimeout(() => this._render(), 1900);
    this._render();
  }

  async _ws(type, extra = {}) {
    const msg = { type, ...extra };
    if (this._entryId) msg.entry_id = this._entryId;
    return this._hass.callWS(msg);
  }

  /** Kurze Meldung unten; mit [listId] zum Antippen — öffnet die Liste (z. B. nach „Auf die Liste“). */
  _toast(text, bad = false, listId = null) {
    this._ui.toast = { text, bad, listId };
    this._render();
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this._ui.toast = null;
      this._render();
    }, listId ? 6000 : 2600);
  }

  // ----------------------------------------------------------------- Hilfen

  get _members() {
    return (this._state && this._state.members) || [];
  }

  _member(id) {
    return this._members.find((m) => m.id === id);
  }

  /** „home“/„away“ laut Ortung in Home Assistant (Person zugeordnet unter Konfigurieren → Personen). */
  _presence(id) {
    const entity = this._people && this._people[id];
    const st = entity && this._hass && this._hass.states[entity];
    if (!st || st.state === 'unknown' || st.state === 'unavailable') return null;
    return st.state === 'home' ? 'home' : 'away';
  }

  /** Status aus Orbit — sonst, was das Handy sagt. */
  _statusOf(m) {
    return m.status || this._presence(m.id);
  }

  _isKid(m) {
    const kids = Array.isArray(this._config.kids) ? this._config.kids : [];
    const first = (m.name || '').split(' ')[0].toLowerCase();
    return kids.some((k) => String(k).trim().toLowerCase() === first || String(k).trim().toLowerCase() === (m.name || '').toLowerCase() || k === m.id);
  }

  _color(id) {
    const m = this._member(id);
    // Nur geprüfte Farben (siehe accentColor) — sonst die Palette.
    const own = m && accentColor(m.color);
    if (own) return own;
    const i = Math.max(0, this._members.findIndex((x) => x.id === id));
    return PALETTE[i % PALETTE.length];
  }

  _avatar(id, size = 28) {
    const m = this._member(id);
    const name = m ? m.name : '?';
    return `<span class="av" style="--c:${this._color(id)};--s:${size}px" title="${esc(name)}">${esc((name || '?').slice(0, 1).toUpperCase())}</span>`;
  }

  get _today() {
    return dayKey(new Date());
  }

  _locale() {
    return (this._hass && (this._hass.locale?.language || this._hass.language)) || 'de';
  }

  _fmtDay(key, opts = { weekday: 'long', day: 'numeric', month: 'long' }) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(this._locale(), opts);
  }

  _fmtTime(iso) {
    return new Date(iso).toLocaleTimeString(this._locale(), { hour: '2-digit', minute: '2-digit' });
  }

  /** Tage von heute bis [key] (negativ: vorbei). */
  _daysTo(key) {
    const [y, m, d] = key.split('-').map(Number);
    const [ty, tm, td] = this._today.split('-').map(Number);
    return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86400000);
  }

  _relDay(key) {
    if (key === this._today) return this.t('today');
    if (key === addDays(this._today, 1)) return this.t('tomorrow');
    return this._fmtDay(key, { weekday: 'short', day: 'numeric', month: 'short' });
  }

  _openTasks() {
    const horizon = addDays(this._today, 7);
    return ((this._state && this._state.tasks) || []).filter(
      (t) => t.status !== 'done' && !t.notYetDue && (!t.dueDay || t.dueDay <= horizon),
    );
  }

  _taskGroup(t) {
    if (t.status === 'done') return 4;
    if (t.dueDay === this._today) return 0;
    if (t.dueDay && t.dueDay < this._today) return 1;
    if (t.dueDay) return 2;
    return 3;
  }

  _sortTasks(list) {
    return [...list].sort((a, b) => {
      const ga = this._taskGroup(a);
      const gb = this._taskGroup(b);
      if (ga !== gb) return ga - gb;
      const da = a.due || '';
      const db = b.due || '';
      return ga === 1 ? db.localeCompare(da) : da.localeCompare(db) || a.title.localeCompare(b.title);
    });
  }

  _doneToday() {
    return ((this._state && this._state.tasks) || [])
      .filter((t) => t.status === 'done' && t.completedAt && dayKey(new Date(t.completedAt)) === this._today)
      .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  }

  /** Heute Gegossenes und Geputztes als Zeilen für „Heute erledigt“. */
  _doneDutiesToday() {
    const s = this._state || {};
    const row = (icon, title, sub, who) => `<div class="task duty is-done compact"><span class="check on">✓</span>
      <div class="task-main"><div class="task-title">${icon} ${esc(title)}</div>${sub ? `<div class="chips"><span class="chip ok">✓ ${esc(sub)}</span></div>` : ''}</div>
      <div class="task-who">${who}</div></div>`;
    const plants = (s.plants || []).filter((p) => p.wateredToday)
      .map((p) => row(esc(p.symbol || '🪴'), p.name, `${this.t('watered_by')}${p.lastWateredByName ? ` · ${p.lastWateredByName.split(' ')[0]}` : ''}`, ''));
    const cleaning = (s.cleaning || []).filter((c) => c.day === this._today && c.done)
      .map((c) => row('🧽', c.title, `${this.t('cleaned_by')}${c.personName ? ` · ${c.personName.split(' ')[0]}` : ''}`, this._dutyWho(c)));
    return [...cleaning, ...plants];
  }

  _eventsOn(key) {
    return ((this._state && this._state.events) || []).filter((e) => {
      if (e.allDay) return e.start <= key && e.end > key;
      return dayKey(new Date(e.start)) === key;
    });
  }

  _shoppingLists() {
    const lists = (this._state && this._state.lists) || [];
    return [...lists].sort((a, b) => (a.kind === 'shopping' ? 0 : 1) - (b.kind === 'shopping' ? 0 : 1));
  }

  /** Die Einkaufsliste, die gerade am meisten gebraucht wird (die meisten offenen Artikel). */
  _mainList() {
    const lists = this._shoppingLists();
    const open = (l) => l.items.filter((i) => !i.checked).length;
    const shopping = lists.filter((l) => l.kind === 'shopping');
    const pool = shopping.length ? shopping : lists;
    return [...pool].sort((a, b) => open(b) - open(a))[0] || null;
  }

  _currentList() {
    const lists = this._shoppingLists();
    return lists.find((l) => l.id === this._ui.listId) || this._mainList();
  }

  // ----------------------------------------------------------------- Bausteine

  _taskRow(t, { showWho = true, compact = false, by = null } = {}) {
    const done = t.status === 'done';
    const group = this._taskGroup(t);
    const chips = [];
    if (done) {
      const who = t.doneByNames && t.doneByNames.length ? t.doneByNames.join(', ') : t.completedByName;
      chips.push(`<span class="chip ok">✓ ${esc(who || this.t('done_msg'))}${t.completedAt ? ` · ${this._fmtTime(t.completedAt)}` : ''}</span>`);
    } else if (t.dueDay) {
      const label = t.dueHasTime && t.due ? `${this._relDay(t.dueDay)}, ${this._fmtTime(t.due)}` : this._relDay(t.dueDay);
      chips.push(`<span class="chip ${group === 1 || t.overdue ? 'bad' : group === 0 ? 'now' : ''}">${esc(label)}</span>`);
    }
    if (t.points && !done) chips.push(`<span class="chip pts">★ ${t.points}</span>`);
    if (t.recurring && !done) chips.push('<span class="chip">↻</span>');
    if (t.recipeId && !done) chips.push('<span class="chip now">🍳</span>');
    if (t.pending) chips.push(`<span class="chip pts" title="${esc(this.t('pending_n'))}">⏳</span>`);
    const subs = t.subtasks || [];
    if (subs.length) chips.push(`<span class="chip">${subs.filter((s) => s.done).length}/${subs.length}</span>`);
    const who = showWho
      ? (t.assignees && t.assignees.length
          ? t.assignees.map((a) => this._avatar(a, 24)).join('')
          : `<span class="all">${esc(this.t('everyone'))}</span>`)
      : '';
    // Aufgabe mit Rezept („Kochen“, z. B. nach dem Einkauf): antippen öffnet gleich das Rezept (0.8.1).
    const open = t.recipeId && !done
      ? `data-act="open-recipe" data-id="${esc(t.recipeId)}" data-servings="${t.recipeServings || ''}" data-task="${esc(t.id)}"`
      : `data-act="open-task" data-id="${esc(t.id)}"`;
    return `<div class="task ${done ? 'is-done' : ''} ${compact ? 'compact' : ''} ${t.recipeId && !done ? 'has-recipe' : ''}" ${open}>
      <button class="check ${done ? 'on' : ''}" data-act="${done ? 'reopen' : by ? 'complete-by' : 'complete'}" data-id="${esc(!done && by ? by : t.id)}" data-task="${esc(t.id)}" aria-label="${esc(done ? this.t('reopen') : this.t('mark_done'))}">${done ? '✓' : ''}</button>
      <div class="task-main"><div class="task-title">${esc(t.title)}</div><div class="chips">${chips.join('')}</div></div>
      <div class="task-who">${who}</div>
    </div>`;
  }

  /** Die Leiste oben auf „Heute“: Müll, Geburtstage, laufende Timer, Essen, Überfälliges. */
  _hints() {
    const s = this._state;
    const tomorrow = addDays(this._today, 1);
    const out = [];
    for (const w of s.waste || []) {
      if (w.next === this._today || w.next === tomorrow) {
        out.push(`<span class="hint ${w.next === this._today ? 'hot' : ''}">${esc(w.emoji || '🗑️')} ${esc(w.name)} ${esc(this.t(w.next === this._today ? 'waste_today' : 'waste_tomorrow'))}${w.assigneeName ? ` · ${esc(w.assigneeName)}` : ''}</span>`);
      }
    }
    for (const [day, key] of [[this._today, 'birthday_today'], [tomorrow, 'birthday_tomorrow']]) {
      for (const e of this._eventsOn(day).filter((x) => x.birthday)) {
        out.push(`<span class="hint ${day === this._today ? 'hot' : ''}">🎂 ${esc(e.title.replace(/🎂/g, '').trim())} ${esc(this.t(key))}</span>`);
      }
    }
    for (const tm of (s.timers || []).filter((x) => x.status === 'running')) {
      out.push(`<span class="hint" data-act="tab" data-tab="timer">${esc(tm.emoji || '⏲️')} ${esc(tm.label || this.t('timer'))} <b data-ends="${esc(tm.endsAt)}">${this._left(tm.endsAt)}</b></span>`);
    }
    for (const m of (s.meals || []).filter((x) => x.day === this._today).slice(0, 2)) {
      out.push(`<span class="hint" ${m.recipeId ? `data-act="open-recipe" data-id="${esc(m.recipeId)}" data-servings="${m.servings || ''}"` : ''}>🍽️ ${esc(m.name)}</span>`);
    }
    const low = (s.pantry || []).filter((p) => (p.low || p.empty) && !p.onList);
    if (low.length && this._tabs.includes('pantry')) {
      out.push(`<span class="hint" data-act="pantry-low">📦 ${low.length === 1 ? esc(low[0].name) : low.length} ${esc(this.t('stock_low_n'))}</span>`);
    }
    const overdue = this._openTasks().filter((t) => t.dueDay && t.dueDay < this._today).length;
    if (overdue) out.push(`<span class="hint warn" data-act="tab" data-tab="tasks">⚠️ ${overdue} ${esc(this.t('overdue_n'))}</span>`);
    return out.length ? `<div class="hints">${out.join('')}</div>` : '';
  }

  _statusPanel() {
    const s = this._state;
    const icon = { home: '🏠', away: '🚶', late: '⏰' };
    const people = this._members.map((m) => {
      const st = this._statusOf(m);
      const phone = !m.status && st ? ` · ${esc(this.t('by_phone'))}` : '';
      return `<button class="st" data-act="person" data-id="${esc(m.id)}"><span class="st-av">${this._avatar(m.id, 36)}<i>${icon[st] || ''}</i></span>
      <span class="st-name">${esc(m.name)}</span><span class="muted small">${esc(this.t(st ? `st_${st}` : 'st_none'))}${phone}</span></button>`;
    }).join('');
    const wall = (s.wall || []).slice(0, 4).map((w) => `<div class="post">${w.authorId ? this._avatar(w.authorId, 26) : ''}
      <div><div class="post-text">${w.mood ? `<span class="mood">${esc(w.mood)}</span> ` : ''}${esc(w.text)}</div>
      <div class="muted small">${esc(w.authorName)} · ${esc(this._fmtTime(w.createdAt))}</div></div></div>`).join('');
    return `<section class="panel"><h3>${esc(this.t('status'))}</h3><div class="status-row">${people}</div>
      ${wall ? `<h4>📌 ${esc(this.t('wall'))}</h4>${wall}` : ''}</section>`;
  }

  /** Wer bei einer Abstimmung schon für Antwort [option] gestimmt hat. */
  _pollVoters(pollId, option) {
    const p = ((this._state && this._state.polls) || []).find((x) => x.id === pollId);
    const o = p && p.options[Number(option)];
    return o ? o.voters : [];
  }

  /** Eine offene Abstimmung (0.9): Antworten als Balken mit den Bildern der Abstimmenden — antippen stimmt ab. */
  _pollCard(p) {
    const most = Math.max(0, ...p.options.map((o) => o.voters.length));
    const opts = p.options.map((o, i) => {
      const n = o.voters.length;
      const pct = p.total ? Math.round((n * 100) / p.total) : 0;
      return `<button class="poll-opt ${n && n === most ? 'lead' : ''}" data-act="vote" data-poll="${esc(p.id)}" data-option="${i}" data-title="${esc(o.text)}" aria-label="${esc(`${o.text}: ${n} ${this.t(n === 1 ? 'poll_vote' : 'poll_votes')}`)}">
        <span class="poll-bar" style="width:${pct}%"></span>
        <span class="poll-text">${esc(o.text)}</span>
        <span class="poll-voters">${o.voters.slice(0, 4).map((v) => this._avatar(v, 22)).join('')}${n > 4 ? `<b>+${n - 4}</b>` : ''}</span>
        <span class="poll-pct">${p.total ? `${pct} %` : ''}</span></button>`;
    }).join('');
    const meta = [`${p.total} ${this.t(p.total === 1 ? 'poll_vote' : 'poll_votes')}`];
    if (p.deadline) {
      const day = dayKey(new Date(p.deadline));
      // „endet morgen 16:00“ — mitten im Satz klein (die Überschrift „Morgen“ bleibt groß).
      const rel = day === this._today || day === addDays(this._today, 1) ? this._relDay(day).toLowerCase() : this._relDay(day);
      meta.push(`${this.t('poll_ends')} ${rel} ${this._fmtTime(p.deadline)}`);
    }
    if (!p.total) meta.push(this.t('poll_tap'));
    return `<div class="poll ${p.pending ? 'pending' : ''}"><div class="poll-q">${esc(p.question)}</div>${opts}<div class="muted small">${esc(meta.join(' · '))}</div></div>`;
  }

  _mealRow(m) {
    const img = m.recipeId && this._recipeDetails && this._recipeDetails[m.recipeId] && this._recipeDetails[m.recipeId].image;
    const attrs = m.recipeId ? `data-act="open-recipe" data-id="${esc(m.recipeId)}" data-servings="${m.servings || ''}"` : '';
    return `<div class="meal ${m.recipeId ? 'clickable' : ''}" ${attrs}>
      <div class="meal-img" ${img ? `style="background-image:url('${esc(img)}')"` : ''}>${img ? '' : '🍽️'}</div>
      <div><div class="meal-name">${esc(m.name)}</div>${m.servings ? `<div class="muted small">👥 ${m.servings} ${esc(this.t('servings'))}</div>` : ''}</div>
      ${m.recipeId ? '<span class="chip now">📖</span>' : ''}</div>`;
  }

  _viewMeals() {
    const meals = (this._state && this._state.meals) || [];
    if (!meals.length) return `<section class="panel"><div class="empty"><ha-icon icon="mdi:food-variant"></ha-icon><p class="muted">${esc(this.t('no_meals'))}</p></div></section>`;
    const days = [...new Set(meals.map((m) => m.day))];
    this._loadRecipeImages(meals.filter((m) => m.recipeId).map((m) => ({ id: m.recipeId, hasImage: true })).slice(0, 14));
    return `<div class="grid three">${days.map((day) => `<section class="panel ${day === this._today ? 'day is-today' : ''}">
      <h3>${esc(this._relDay(day))}${day === this._today || day === addDays(this._today, 1) ? ` <span class="muted small">${esc(this._fmtDay(day, { weekday: 'short', day: 'numeric', month: 'short' }))}</span>` : ''}</h3>
      ${meals.filter((m) => m.day === day).map((m) => this._mealRow(m)).join('')}</section>`).join('')}</div>`;
  }

  _eventRow(e) {
    const time = e.allDay ? this.t('all_day') : `${this._fmtTime(e.start)}–${this._fmtTime(e.end)}`;
    const icon = e.birthday && !e.title.includes('🎂') ? '🎂 ' : e.holiday ? '🎉 ' : '';
    const people = (e.persons || []).map((p) => this._avatar(p, 20)).join('');
    return `<div class="event"><div class="event-time">${esc(time)}</div>
      <div class="event-main"><div class="event-title">${icon}${esc(e.title)}</div>${e.location ? `<div class="muted small">📍 ${esc(e.location)}</div>` : ''}</div>
      <div class="task-who">${people}</div></div>`;
  }

  /**
   * Ein Artikel (0.8 schlanker): Antippen hakt nicht sofort ab — der Artikel wird durchgestrichen und erst nach drei
   * Sekunden abgehakt; noch einmal antippen nimmt es zurück. Wer es holt, steht als kleines Bild daneben.
   */
  _itemRow(list, i) {
    const soon = this._ui.soon && this._ui.soon[i.id];
    const done = i.checked || Boolean(soon);
    return `<div class="item ${done ? 'is-done' : ''} ${soon ? 'is-soon' : ''}" data-act="toggle-item" data-list="${esc(list.id)}" data-id="${esc(i.id)}" data-checked="${i.checked ? 1 : 0}">
      <span class="box ${done ? 'on' : ''}">${done ? '✓' : ''}</span>
      <span class="item-name">${esc(i.name)}${i.quantity ? ` <span class="qty">${esc(i.quantity)}</span>` : ''}${i.pending ? ' <span class="chip pts">⏳</span>' : ''}
        ${soon ? `<span class="soon-hint">${esc(this.t('tap_undo'))}</span>` : ''}</span>
      <span class="item-who">${i.assignedTo ? this._avatar(i.assignedTo, 22) : ''}</span>
      <button class="icon-btn" data-act="edit-item" data-list="${esc(list.id)}" data-id="${esc(i.id)}" aria-label="${esc(this.t('edit'))}">✎</button>
    </div>`;
  }

  _timerCard(tm, big = false) {
    const done = tm.status === 'done' || Date.parse(tm.endsAt) <= Date.now();
    return `<div class="timer ${done ? 'is-done' : ''} ${big ? 'big' : ''}">
      <div class="timer-emoji">${esc(tm.emoji || '⏲️')}</div>
      <div class="timer-main"><div class="timer-label">${esc(tm.label || this.t('timer'))}</div>
        <div class="timer-left" data-ends="${esc(tm.endsAt)}">${done ? esc(this.t('finished')) : this._left(tm.endsAt)}</div></div>
      <div class="timer-actions">
        <button class="pill" data-act="timer-extend" data-id="${esc(tm.id)}" data-sec="${done ? tm.durationSeconds || 60 : 60}">${done ? esc(this.t('again')) : `+1 ${esc(this.t('min'))}`}</button>
        <button class="pill stop" data-act="timer-stop" data-id="${esc(tm.id)}">${done ? '✕' : '■'} ${esc(done ? this.t('remove') : this.t('stop'))}</button>
      </div></div>`;
  }

  _left(iso) {
    const s = Math.max(0, Math.round((Date.parse(iso) - Date.now()) / 1000));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return h ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
  }

  // ----------------------------------------------------------------- Reiter

  _viewToday() {
    const s = this._state;
    const todo = this._sortTasks(this._openTasks().filter((t) => t.dueDay === this._today));
    const overdue = this._sortTasks(this._openTasks().filter((t) => t.dueDay && t.dueDay < this._today));
    const done = this._doneToday();
    const list = this._mainList();
    const timers = s.timers || [];
    const panels = {
      events: () => {
        const events = this._eventsOn(this._today);
        // Steht abends „Für morgen“ oben, kommen die Termine von morgen nicht noch einmal (0.8.1).
        const tomorrow = this._daypartMode() === 'evening' ? [] : this._eventsOn(addDays(this._today, 1));
        return `<section class="panel"><h3>${esc(this.t('events_today'))}</h3>
          ${events.length ? events.map((e) => this._eventRow(e)).join('') : `<p class="muted">${esc(this.t('nothing_today'))}</p>`}
          ${tomorrow.length ? `<h4>${esc(this.t('tomorrow'))}</h4>${tomorrow.slice(0, 4).map((e) => this._eventRow(e)).join('')}` : ''}</section>`;
      },
      tasks: () => `<section class="panel"><h3>${esc(this.t('todo'))} <span class="count">${todo.length}</span></h3>
        ${todo.length ? todo.slice(0, 12).map((t) => this._taskRow(t)).join('') : `<p class="muted big-empty">${esc(this.t('all_done'))}</p>`}
        ${todo.length > 12 && this._tabs.includes('tasks') ? `<button class="link" data-act="tab" data-tab="tasks">+ ${todo.length - 12} ${esc(this.t('more'))}</button>` : ''}
        ${overdue.length ? `<details class="overdue" ${this._ui.overdueOpen ? 'open' : ''}><summary data-act="overdue-toggle"><span class="chip bad">${overdue.length} ${esc(this.t('overdue'))}</span></summary>
          ${overdue.slice(0, 5).map((t) => this._taskRow(t)).join('')}
          ${overdue.length > 5 && this._tabs.includes('tasks') ? `<button class="link" data-act="tab" data-tab="tasks">${esc(this.t('show_all'))} (${overdue.length})</button>` : ''}</details>` : ''}</section>`,
      done: () => {
        // Seit 0.8.1 auch Gegossenes und Geputztes von heute (stand vorher nur bei Pflanzen bzw. Putzplan).
        const extra = this._doneDutiesToday();
        const n = done.length + extra.length;
        return n ? `<section class="panel"><h3>${esc(this.t('done_today'))} <span class="count ok">${n}</span></h3>${extra.join('')}${done.slice(0, 8).map((t) => this._taskRow(t, { compact: true })).join('')}</section>` : '';
      },
      shopping: () => (list ? `<section class="panel"><h3>${esc(listEmoji(list))} ${esc(list.name)} <span class="count">${list.items.filter((i) => !i.checked).length}</span></h3>
        ${this._addItemForm(list)}
        ${list.items.filter((i) => !i.checked).slice(0, 8).map((i) => this._itemRow(list, i)).join('') || `<p class="muted">${esc(this.t('no_items'))}</p>`}</section>` : ''),
      timers: () => (timers.length ? `<section class="panel"><h3>${esc(this.t('timer'))}</h3>${timers.map((tm) => this._timerCard(tm)).join('')}</section>` : ''),
      points: () => {
        if (s.family && s.family.pointsEnabled === false) return '';
        const ranking = [...this._members].sort((a, b) => b.points - a.points);
        return `<section class="panel"><h3>${esc(this.t('points'))}</h3><div class="ranking">${ranking.map((m, i) => `<div class="rank"><span class="pos">${i + 1}</span>${this._avatar(m.id, 32)}<span class="rank-name">${esc(m.name)}</span><span class="rank-pts">${m.points.toLocaleString(this._locale())}</span></div>`).join('')}</div></section>`;
      },
      hints: () => this._hints(),
      meals: () => {
        const today = (s.meals || []).filter((m) => m.day === this._today);
        if (!today.length) return '';
        return `<section class="panel"><h3>🍽️ ${esc(this.t('meals_today'))}</h3>${today.map((m) => this._mealRow(m)).join('')}</section>`;
      },
      polls: () => {
        const polls = s.polls || [];
        if (!polls.length) return '';
        return `<section class="panel"><h3>🗳️ ${esc(this.t('polls'))} <span class="count">${polls.length}</span></h3>${polls.slice(0, 3).map((p) => this._pollCard(p)).join('')}</section>`;
      },
      status: () => this._statusPanel(),
      people: () => this._peopleStrip(),
      daypart: () => this._daypart(),
      cleaning: () => this._cleaningPanel(),
      plants: () => this._plantsPanel(),
      shifts: () => this._shiftsPanel(),
      waste: () => (s.waste && s.waste.length ? `<section class="panel"><h3>${esc(this.t('waste'))}</h3>${s.waste.slice(0, 4).map((w) => `<div class="waste"><span>${esc(w.emoji)} ${esc(w.name)}</span><span class="chip ${w.next === addDays(this._today, 1) ? 'now' : ''}">${esc(this._relDay(w.next))}${w.assigneeName ? ` · ${esc(w.assigneeName)}` : ''}</span></div>`).join('')}</section>` : ''),
    };
    const top = ['hints', 'people', 'daypart'];
    const head = this._todayPanels.filter((k) => top.includes(k)).map((k) => panels[k]()).join('');
    return `${head}<div class="grid three masonry">${this._todayPanels.filter((k) => !top.includes(k)).map((k) => panels[k]()).join('')}</div>`;
  }

  // ----------------------------------------------------------------- Putzplan, Dienstplan, Pflanzen (0.8)

  _dutyWho(d) {
    if (d.forAll) return `<span class="chip">${esc(this.t('all_members'))}</span>`;
    return d.person ? this._avatar(d.person, 24) : '';
  }

  _cleaningPanel() {
    const list = ((this._state && this._state.cleaning) || []).filter((c) => c.day === this._today);
    if (!list.length) return '';
    const open = list.filter((c) => !c.done).length;
    return `<section class="panel"><h3>🧽 ${esc(this.t('cleaning_h'))} <span class="count ${open ? '' : 'ok'}">${open || '✓'}</span></h3>
      ${list.map((c) => `<div class="task duty ${c.done ? 'is-done' : ''}" data-act="cleaning" data-id="${esc(c.id)}" data-day="${esc(c.day)}" data-done="${c.done ? 1 : 0}" data-all="${c.forAll ? 1 : 0}" data-title="${esc(c.title)}">
        <span class="check ${c.done ? 'on' : ''}">${c.done ? '✓' : ''}</span>
        <span class="task-title">${esc(c.title)}</span>
        <span class="task-who">${this._dutyWho(c)}</span></div>`).join('')}</section>`;
  }

  _shiftsPanel() {
    const all = (this._state && this._state.shifts) || [];
    const tomorrow = addDays(this._today, 1);
    const today = all.filter((x) => x.day === this._today);
    const next = all.filter((x) => x.day === tomorrow);
    if (!today.length && !next.length) return '';
    const row = (x) => `<div class="event"><div class="event-time">${esc(this._fmtTime(x.start))}–${esc(this._fmtTime(x.end))}</div>
      <div class="event-main"><div class="event-title">${esc(x.title || this.t('shifts_h'))}</div>${x.personName ? `<div class="muted small">${esc(x.personName)}</div>` : ''}</div>
      <div class="task-who">${x.person ? this._avatar(x.person, 22) : ''}</div></div>`;
    return `<section class="panel"><h3>🗓️ ${esc(this.t('shifts_h'))}</h3>
      ${today.length ? today.map(row).join('') : `<p class="muted">${esc(this.t('nothing_today'))}</p>`}
      ${next.length ? `<h4>${esc(this.t('tomorrow'))}</h4>${next.slice(0, 4).map(row).join('')}` : ''}</section>`;
  }

  _plantsPanel() {
    const plants = (this._state && this._state.plants) || [];
    const due = plants.filter((p) => p.due || p.wateredToday);
    if (!plants.length) return '';
    if (!due.length) return '';
    return `<section class="panel"><h3>🪴 ${esc(this.t('plants_h'))} <span class="count ${due.some((p) => !p.wateredToday) ? '' : 'ok'}">${due.filter((p) => !p.wateredToday).length || '✓'}</span></h3>
      ${due.map((p) => `<div class="task duty ${p.wateredToday ? 'is-done' : ''}" ${p.wateredToday ? '' : `data-act="water" data-id="${esc(p.id)}"`}>
        <span class="check ${p.wateredToday ? 'on' : ''}">${p.wateredToday ? '✓' : ''}</span>
        <span class="task-title">${esc(p.symbol)} ${esc(p.name)}${p.room ? ` <span class="muted small">· ${esc(p.room)}</span>` : ''}
          ${p.wateredToday && p.lastWateredByName ? `<span class="muted small"> · ${esc(this.t('water_done'))}: ${esc(p.lastWateredByName.split(' ')[0])}</span>` : ''}
          ${!p.wateredToday && p.nextWater && p.nextWater < this._today ? ` <span class="chip bad">${esc(this.t('overdue'))}</span>` : ''}</span>
        <span class="task-who">${p.who.length === 1 ? this._avatar(p.who[0], 24) : p.who.length > 1 ? `<span class="chip">${esc(this.t('all_members'))}</span>` : ''}</span></div>`).join('')}</section>`;
  }

  /** „Wer hat es gemacht?“ für Putzplan („Alle“) und Pflanzen — wer antippt, ist gemeint. */
  _sheetWhoFor(sh) {
    const options = sh.options && sh.options.length ? sh.options : this._members.map((m) => m.id);
    const heading = sh.what === 'vote' ? 'poll_who' : sh.what === 'water' ? 'who_watered' : 'who_cleaned';
    return `<h2>${esc(this.t(heading))}</h2><p class="muted">${esc(sh.title || '')}</p>
      <div class="who">${options.map((id) => {
        // Abstimmung: Wer diese Antwort schon gewählt hat, ist markiert.
        const chosen = sh.what === 'vote' && this._pollVoters(sh.id, sh.option).includes(id);
        return `<button class="who-btn ${chosen ? 'chosen' : ''}" data-act="who-pick" data-member="${esc(id)}">${this._avatar(id, 64)}<span>${chosen ? '✓ ' : ''}${esc(this._member(id) ? this._member(id).name.split(' ')[0] : '?')}</span></button>`;
      }).join('')}</div>
      <div class="sheet-actions"><button class="pill ghost" data-act="close">${esc(this.t('close'))}</button></div>`;
  }

  /** Leiste „Wer macht was?“: jede Person mit offenen Aufgaben heute — antippen öffnet ihre Ansicht. */
  _peopleStrip() {
    if (!this._members.length) return '';
    const icon = { home: '🏠', away: '🚶', late: '⏰' };
    const today = this._today;
    return `<div class="people-strip" role="group" aria-label="${esc(this.t('people_h'))}">${this._members.map((m) => {
      const mine = this._openTasks().filter((t) => t.assignees.includes(m.id) && t.dueDay && t.dueDay <= today);
      const open = mine.filter((t) => t.dueDay === today).length;
      const late = mine.length - open;
      const st = this._statusOf(m);
      return `<button class="person-chip" data-act="person" data-id="${esc(m.id)}">${this._avatar(m.id, 40)}
        <span class="pc-name">${esc((m.name || '').split(' ')[0])}${st ? ` ${icon[st] || ''}` : ''}</span>
        <span class="pc-counts"><span class="pc-count ${open ? '' : 'ok'}">${open ? `${open} ${esc(this.t('today').toLowerCase())}` : '✓'}</span>${late ? `<span class="pc-count bad" title="${esc(this.t('overdue'))}">⚠ ${late}</span>` : ''}</span></button>`;
    }).join('')}</div>`;
  }

  /** Morgens (5–10 Uhr) der Tag auf einen Blick, abends (17–23 Uhr) schon der nächste. Sonst nichts. */
  /** 'morning' (5–10 Uhr), 'evening' (17–23 Uhr) oder null — nur wenn der Abschnitt auch angezeigt wird. */
  _daypartMode() {
    if (this._config.daypart === false || !this._todayPanels.includes('daypart')) return null;
    const h = new Date().getHours();
    return h >= 5 && h < 10 ? 'morning' : h >= 17 && h < 23 ? 'evening' : null;
  }

  _daypart() {
    const mode = this._daypartMode();
    if (!mode) return '';
    const s = this._state;
    const morning = mode === 'morning';
    const day = morning ? this._today : addDays(this._today, 1);
    const events = this._eventsOn(day).sort((a, b) => (a.allDay ? 0 : 1) - (b.allDay ? 0 : 1) || a.start.localeCompare(b.start));
    const tasks = this._openTasks().filter((t) => t.dueDay === day);
    const waste = (s.waste || []).filter((w) => w.next === day);
    const meals = (s.meals || []).filter((m) => m.day === day);
    const w = this._config.weather && this._hass && this._hass.states[this._config.weather];
    const lines = [];
    if (morning && w) lines.push(`<div class="dp-line">🌤️ ${esc(w.attributes.temperature ?? '')}${esc(w.attributes.temperature_unit || '°')} · ${esc(this._hass.formatEntityState ? this._hass.formatEntityState(w) : w.state)}</div>`);
    // Morgens stehen die Termine von heute schon unter „Termine“ — nicht doppelt.
    if (!(morning && this._todayPanels.includes('events'))) for (const e of events.slice(0, 5)) lines.push(`<div class="dp-line"><b>${esc(e.allDay ? this.t('all_day') : this._fmtTime(e.start))}</b> ${esc(e.title)}${(e.persons || []).map((p) => this._avatar(p, 20)).join('')}</div>`);
    for (const b of waste) lines.push(`<div class="dp-line hot">${esc(b.emoji || '🗑️')} ${esc(b.name)} ${esc(this.t(morning ? 'waste_today' : 'waste_tomorrow'))}${b.assigneeName ? ` · ${esc(b.assigneeName)}` : ''}</div>`);
    for (const m of meals.slice(0, 2)) lines.push(`<div class="dp-line" ${m.recipeId ? `data-act="open-recipe" data-id="${esc(m.recipeId)}" data-servings="${m.servings || ''}"` : ''}>🍽️ ${esc(m.name)}</div>`);
    if (tasks.length) lines.push(`<div class="dp-line" data-act="tab" data-tab="tasks">✓ ${tasks.length} ${esc(this.t('tasks_n'))}: ${esc(tasks.slice(0, 3).map((t) => t.title).join(', '))}${tasks.length > 3 ? ' …' : ''}</div>`);
    if (!lines.length && morning) return '';
    return `<section class="panel daypart ${morning ? 'morning' : 'evening'}"><h3>${morning ? '☀️' : '🌙'} ${esc(this.t(morning ? 'good_morning' : 'for_tomorrow'))}
      <span class="muted small">${esc(this._fmtDay(day, { weekday: 'long', day: 'numeric', month: 'long' }))}</span></h3>
      ${lines.join('') || `<p class="muted">${esc(this.t('nothing_tomorrow'))}</p>`}</section>`;
  }

  /** Ansicht einer Person: ihr Tag, Status setzen, abhaken ohne „Wer war’s?“. Kinder: große Kacheln. */
  _viewPerson(id) {
    const m = this._member(id);
    if (!m) return this._viewToday();
    const kid = this._isKid(m);
    const today = this._today;
    const tomorrow = addDays(today, 1);
    const mine = this._openTasks().filter((t) => t.assignees.includes(id) || (!kid && !t.assignees.length));
    const dueToday = this._sortTasks(mine.filter((t) => t.dueDay === today));
    const overdue = this._sortTasks(mine.filter((t) => t.dueDay && t.dueDay < today));
    const now = [...dueToday, ...overdue];
    const next = this._sortTasks(mine.filter((t) => t.dueDay === tomorrow));
    const loose = kid ? [] : this._sortTasks(mine.filter((t) => !t.dueDay)).slice(0, 6);
    const done = this._doneToday().filter((t) => (t.doneByNames || []).includes(m.name) || t.completedByName === m.name);
    const events = this._eventsOn(today).filter((e) => !(e.persons || []).length || e.persons.includes(id));
    const st = this._statusOf(m);
    const statuses = [['home', '🏠'], ['away', '🚶'], ['late', '⏰']]
      .map(([k, e]) => `<button class="pill sel ${m.status === k ? 'on' : ''}" data-act="set-status" data-member="${esc(id)}" data-status="${k}">${e} ${esc(this.t(`st_${k}`))}</button>`)
      .join('') + (m.status ? `<button class="pill ghost" data-act="set-status" data-member="${esc(id)}" data-status="">${esc(this.t('st_clear'))}</button>` : '');
    const pointsOn = !(this._state.family && this._state.family.pointsEnabled === false);
    const head = `<section class="panel person-head ${kid ? 'kid' : ''}" style="--c:${this._color(id)}">
      <button class="pill ghost back" data-act="person-close">‹ ${esc(this.t('back'))}</button>
      <div class="ph-main">${this._avatar(id, kid ? 88 : 64)}<div><h2>${esc(m.name)}</h2>
        <div class="muted">${esc(this.t(st ? `st_${st}` : 'st_none'))}${!m.status && st ? ` · ${esc(this.t('by_phone'))}` : ''}${pointsOn ? ` · <b class="rank-pts">★ ${m.points.toLocaleString(this._locale())}</b>` : ''}</div></div></div>
      <div class="chips wrap" aria-label="${esc(this.t('set_status'))}">${statuses}</div></section>`;
    if (kid) {
      const tile = (t) => `<button class="kid-task" data-act="complete-by" data-task="${esc(t.id)}" data-id="${esc(id)}" data-points="${t.points || 0}">
        <span class="kid-check"></span><span class="kid-title">${esc(t.title)}</span>${t.points ? `<span class="kid-pts">★ ${t.points}</span>` : ''}</button>`;
      // Kinder: das Heutige zuerst, insgesamt höchstens 12 Kacheln (ein Berg Überfälliges entmutigt nur).
      const tiles = now.slice(0, 12);
      return `${head}<section class="panel"><h3>${esc(this.t('today_left'))} <span class="count">${now.length}</span></h3>
        <div class="kid-grid">${tiles.map(tile).join('') || `<p class="big-empty ok-text">${esc(this.t('all_mine_done'))}</p>`}</div>
        ${now.length > tiles.length ? `<p class="muted">+ ${now.length - tiles.length} ${esc(this.t('more'))}</p>` : ''}</section>
        ${done.length ? `<section class="panel"><h3>${esc(this.t('done_by_me'))} <span class="count ok">${done.length}</span></h3><div class="kid-grid">${done.map((t) => `<div class="kid-task is-done"><span class="kid-check">✓</span><span class="kid-title">${esc(t.title)}</span></div>`).join('')}</div></section>` : ''}
        ${next.length ? `<section class="panel"><h3>${esc(this.t('tomorrow_tasks'))}</h3>${next.map((t) => `<div class="dp-line">${esc(t.title)}</div>`).join('')}</section>` : ''}`;
    }
    const row = (t) => this._taskRow(t, { showWho: t.assignees.length > 1 || !t.assignees.length, by: id });
    return `${head}<div class="grid two">
      <section class="panel"><h3>${esc(this.t('today_left'))} <span class="count">${dueToday.length}</span></h3>
        ${dueToday.map(row).join('') || `<p class="muted big-empty">${esc(this.t('all_mine_done'))}</p>`}
        ${overdue.length ? `<h4 class="bad-text">${esc(this.t('overdue_h'))} <span class="count">${overdue.length}</span></h4>
          ${(this._ui.overdueAll ? overdue : overdue.slice(0, 5)).map(row).join('')}
          ${overdue.length > 5 && !this._ui.overdueAll ? `<button class="link" data-act="overdue-all">${esc(this.t('show_all'))} (${overdue.length})</button>` : ''}` : ''}
        ${loose.length ? `<h4>${esc(this.t('no_date'))}</h4>${loose.map(row).join('')}` : ''}
        ${next.length ? `<h4>${esc(this.t('tomorrow_tasks'))}</h4>${next.map(row).join('')}` : ''}</section>
      <section class="panel"><h3>${esc(this.t('my_events'))}</h3>
        ${events.map((e) => this._eventRow(e)).join('') || `<p class="muted">${esc(this.t('nothing_today'))}</p>`}
        <h4>${esc(this.t('done_by_me'))} <span class="count ok">${done.length}</span></h4>
        ${done.map((t) => this._taskRow(t, { compact: true, showWho: false })).join('') || '<p class="muted">—</p>'}</section></div>`;
  }

  // ----------------------------------------------------------------- Bildschirmschoner

  get _saverMinutes() {
    const n = Number(this._config.screensaver);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  async _loadSaverPhotos() {
    const root = this._config.screensaver_media;
    if (!root || this._saverLoading || (this._saverPhotosAt && Date.now() - this._saverPhotosAt < 60 * 60 * 1000)) return;
    this._saverLoading = true;
    const found = [];
    const walk = async (id, depth) => {
      const res = await this._hass.callWS({ type: 'media_source/browse_media', media_content_id: id });
      for (const c of res.children || []) {
        if (found.length >= 300) return;
        if (c.media_class === 'image' || String(c.media_content_type || '').startsWith('image/')) found.push(c.media_content_id);
        else if (c.can_expand && depth < 2) await walk(c.media_content_id, depth + 1);
      }
    };
    try {
      await walk(String(root), 0);
      for (let i = found.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [found[i], found[j]] = [found[j], found[i]];
      }
      this._saverPhotos = found;
      this._saverPhotosAt = Date.now();
    } catch (err) {
      console.warn('Orbit: Fotos für den Bildschirmschoner nicht geladen', err);
      this._saverPhotos = [];
      this._saverPhotosAt = Date.now();
    } finally {
      this._saverLoading = false;
    }
  }

  async _nextSaverPhoto() {
    const photos = this._saverPhotos || [];
    const el = this.shadowRoot && this.shadowRoot.querySelector('.saver-img');
    if (!photos.length || !el) return;
    this._saverIndex = ((this._saverIndex ?? -1) + 1) % photos.length;
    try {
      const res = await this._hass.callWS({ type: 'media_source/resolve_media', media_content_id: photos[this._saverIndex] });
      const url = res.url && res.url.startsWith('/') && this._hass.hassUrl ? this._hass.hassUrl(res.url) : res.url;
      const img = new Image();
      img.onload = () => {
        el.style.opacity = '0';
        setTimeout(() => {
          this._saverBg = `url('${String(url).replace(/'/g, '%27')}')`;
          const now = this.shadowRoot && this.shadowRoot.querySelector('.saver-img');
          if (!now) return;
          now.style.backgroundImage = this._saverBg;
          now.style.opacity = '1';
        }, 600);
      };
      img.src = url;
    } catch (_) {
      // nächstes Mal ein anderes Bild
    }
  }

  _saverScreen() {
    const s = this._state;
    const now = new Date();
    const upcoming = s ? [...this._eventsOn(this._today), ...this._eventsOn(addDays(this._today, 1))]
      .filter((e) => (e.allDay ? e.end > this._today : Date.parse(e.end) > Date.now()))[0] : null;
    const timers = s ? (s.timers || []).filter((t) => t.status === 'running') : [];
    return `<div class="saver" data-act="saver-wake"><div class="saver-img"></div>
      <div class="saver-info"><div class="saver-clock" data-clock>${esc(now.toLocaleTimeString(this._locale(), { hour: '2-digit', minute: '2-digit' }))}</div>
        <div class="saver-date">${esc(now.toLocaleDateString(this._locale(), { weekday: 'long', day: 'numeric', month: 'long' }))}</div>
        ${timers.map((tm) => `<div class="saver-line">${esc(tm.emoji || '⏲️')} ${esc(tm.label || this.t('timer'))} <b data-ends="${esc(tm.endsAt)}">${this._left(tm.endsAt)}</b></div>`).join('')}
        ${upcoming ? `<div class="saver-line">${esc(this.t('next_event'))}: ${esc(upcoming.title)} · ${esc(upcoming.allDay ? this._relDay(upcoming.start) : `${this._relDay(dayKey(new Date(upcoming.start)))}, ${this._fmtTime(upcoming.start)}`)}</div>` : ''}
      </div></div>`;
  }

  /** Neue Aufgabe (im Fenster): nur das Nötigste — alles Weitere in der App. */
  _addTaskForm() {
    const forIds = this._ui.newTaskFor;
    const chips = [['', this.t('everyone')], ...this._members.map((m) => [m.id, m.name])]
      .map(([id, name]) => {
        const on = id ? forIds.includes(id) : forIds.length === 0;
        return `<button type="button" class="pill sel ${on ? 'on' : ''}" data-act="new-task-for" data-id="${esc(id)}">${id ? this._avatar(id, 20) : ''}${esc(name)}</button>`;
      })
      .join('');
    const days = [['today', this.t('today')], ['tomorrow', this.t('tomorrow')], ['none', this.t('without_date')]]
      .map(([k, l]) => `<button type="button" class="pill sel ${this._ui.newTaskDay === k ? 'on' : ''}" data-act="new-task-day" data-day="${k}">${esc(l)}</button>`)
      .join('');
    return `<h2>${esc(this.t('new_task'))}</h2>
      <form class="add" data-form="task"><input id="in-task" placeholder="${esc(this.t('add_task'))}" autocomplete="off"><button class="pill solid" type="submit">+</button></form>
      <h4>${esc(this.t('for'))}</h4><div class="chips wrap">${chips}</div>
      <h4>${esc(this.t('when_filter'))}</h4><div class="chips wrap">${days}</div>
      <p class="muted small">${esc(this.t('in_app_hint'))}</p>
      <div class="sheet-actions"><button class="pill ghost" data-act="close">${esc(this.t('close'))}</button></div>`;
  }

  /** Gehört die Aufgabe zur gewählten Person? „Für alle“ gehört zu jedem. */
  _forWho(t, who) {
    return !who || !t.assignees.length || t.assignees.includes(who);
  }

  _viewTasks() {
    const who = this._members.some((m) => m.id === this._ui.taskWho) ? this._ui.taskWho : '';
    const when = this._ui.taskWhen || 'all';
    const today = this._today;
    const tomorrow = addDays(today, 1);
    const open = this._openTasks().filter((t) => this._forWho(t, who));
    const groups = [
      ['overdue', this.t('overdue_h'), (t) => t.dueDay && t.dueDay < today, ['all', 'today']],
      ['today', this.t('today'), (t) => t.dueDay === today, ['all', 'today']],
      ['tomorrow', this.t('tomorrow'), (t) => t.dueDay === tomorrow, ['all', 'tomorrow']],
      ['later', this.t('later'), (t) => t.dueDay && t.dueDay > tomorrow, ['all']],
      ['none', this.t('no_date'), (t) => !t.dueDay, ['all', 'none']],
    ];
    const name = who && this._member(who) ? this._member(who).name : '';
    const done = this._doneToday().filter((t) => this._forWho(t, who) || (name && (t.doneByNames || []).includes(name)));
    const count = (id) => this._openTasks().filter((t) => this._forWho(t, id)).length;
    const whoChips = [['', this.t('everyone')], ...this._members.map((m) => [m.id, m.name])]
      .map(([id, label]) => `<button class="pill sel ${who === id ? 'on' : ''}" data-act="task-who" data-id="${esc(id)}">${id ? this._avatar(id, 22) : ''}${esc(label)} <span class="count">${count(id)}</span></button>`)
      .join('');
    const whenChips = [['all', this.t('any_day')], ['today', this.t('today')], ['tomorrow', this.t('tomorrow')], ['none', this.t('no_date')]]
      .map(([k, label]) => `<button class="pill sel ${when === k ? 'on' : ''}" data-act="task-when" data-when="${k}">${esc(label)}</button>`)
      .join('');
    const sections = groups
      .filter(([, , , shownIn]) => shownIn.includes(when))
      .map(([key, label, test]) => {
        const list = this._sortTasks(open.filter(test));
        if (!list.length) return '';
        // Viele Überfällige (z. B. nach dem Urlaub): erst die neuesten fünf, der Rest auf Wunsch.
        const cut = key === 'overdue' && !this._ui.overdueAll && list.length > 5;
        const shown = cut ? list.slice(0, 5) : list;
        return `<h4 class="${key === 'overdue' ? 'bad-text' : ''}">${esc(label)} <span class="count">${list.length}</span></h4>
          ${shown.map((t) => this._taskRow(t, { showWho: !who || t.assignees.length !== 1 })).join('')}
          ${cut ? `<button class="link" data-act="overdue-all">${esc(this.t('show_all'))} (${list.length})</button>` : ''}`;
      })
      .join('');
    return `<section class="panel flat"><div class="filters">
        <div class="chips wrap" role="group" aria-label="${esc(this.t('who_filter'))}">${whoChips}</div>
        <div class="chips wrap" role="group" aria-label="${esc(this.t('when_filter'))}">${whenChips}<span class="sep"></span>
          <button class="pill solid" data-act="new-task">+ ${esc(this.t('new_task'))}</button></div>
      </div></section>
      <div class="grid two">
        <section class="panel">${sections || `<p class="muted big-empty">${esc(this.t('nothing_open'))}</p>`}</section>
        <section class="panel"><h3>${esc(this.t('done_today'))} <span class="count ok">${done.length}</span></h3>
          ${done.map((t) => this._taskRow(t, { compact: true })).join('') || `<p class="muted">—</p>`}</section>
      </div>`;
  }

  // ----------------------------------------------------------------- Kalender (Monat / Woche)

  _calRange() {
    const anchor = this._ui.calAnchor || this._today;
    if (this._ui.calMode === 'day') return { start: anchor, days: 1 };
    if (this._ui.calMode === 'week') {
      const startKey = mondayOf(anchor);
      return { start: startKey, days: 7 };
    }
    const [y, m] = anchor.split('-').map(Number);
    const first = dayKey(new Date(y, m - 1, 1));
    return { start: mondayOf(first), days: 42, month: m, year: y };
  }

  _calEventsFor(range) {
    const key = `${range.start}|${range.days}`;
    const cache = this._calCache;
    if (cache && cache.key === key) return cache.events;
    if (!this._calLoading || this._calLoading !== key) {
      this._calLoading = key;
      this._ws('orbit/events', { start: range.start, end: addDays(range.start, range.days) })
        .then((events) => {
          this._calCache = { key, events };
          this._calLoading = null;
          if (this._ui.tab === 'calendar' || (this._ui.sheet && this._ui.sheet.kind === 'event')) this._render();
        })
        .catch((e) => {
          this._calLoading = null;
          this._toast(`${this.t('error')}: ${e.message || e}`, true);
        });
    }
    return cache ? cache.events : null;
  }

  _eventsOnDay(events, key) {
    return (events || []).filter((e) => (e.allDay ? e.start <= key && e.end > key : dayKey(new Date(e.start)) === key));
  }

  _eventColor(e) {
    if (e.birthday) return '#d81b60';
    if (e.holiday) return '#b26a00';
    if (e.persons && e.persons.length) return this._color(e.persons[0]);
    return 'var(--o-green)';
  }

  _calChip(e) {
    const time = e.allDay ? '' : `<b>${esc(this._fmtTime(e.start))}</b> `;
    const icon = e.birthday && !e.title.includes('🎂') ? '🎂 ' : '';
    return `<div class="cal-ev ${e.allDay ? 'all' : ''}" style="--c:${this._eventColor(e)}" data-act="cal-event" data-uid="${esc(e.uid)}">${time}${icon}${esc(e.title)}</div>`;
  }

  _viewCalendar() {
    const range = this._calRange();
    const events = this._calEventsFor(range);
    this._calIndex = Object.fromEntries((events || []).map((e) => [e.uid, e]));
    const days = [];
    for (let i = 0; i < range.days; i++) days.push(addDays(range.start, i));
    const week = this._ui.calMode === 'week';
    const dayMode = this._ui.calMode === 'day';
    const title = dayMode
      ? this._fmtDay(range.start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
      : week
      ? `${this.t('cw')} ${isoWeek(range.start)} · ${this._fmtDay(range.start, { day: 'numeric', month: 'short' })} – ${this._fmtDay(addDays(range.start, 6), { day: 'numeric', month: 'short', year: 'numeric' })}`
      : new Date(range.year, range.month - 1, 1).toLocaleDateString(this._locale(), { month: 'long', year: 'numeric' });
    const weekdays = days.slice(0, 7).map((k) => this._fmtDay(k, { weekday: 'short' }));
    const tasksByDay = {};
    for (const t of this._openTasks()) if (t.dueDay) (tasksByDay[t.dueDay] = tasksByDay[t.dueDay] || []).push(t);
    const head = `<div class="cal-head">
        <div class="cal-nav"><button class="pill" data-act="cal-move" data-delta="-1" aria-label="zurück">‹</button>
          <button class="pill" data-act="cal-today">${esc(this.t('today'))}</button>
          <button class="pill" data-act="cal-move" data-delta="1" aria-label="vor">›</button></div>
        <h2 class="cal-title">${esc(title)}</h2>
        <div class="cal-nav"><button class="pill sel ${!week && !dayMode ? 'on' : ''}" data-act="cal-mode" data-mode="month">${esc(this.t('month'))}</button>
          <button class="pill sel ${week ? 'on' : ''}" data-act="cal-mode" data-mode="week">${esc(this.t('week'))}</button>
          <button class="pill sel ${dayMode ? 'on' : ''}" data-act="cal-mode" data-mode="day">${esc(this.t('day'))}</button>
          <button class="pill solid" data-act="new-event" data-day="${esc(dayMode ? range.start : this._ui.calSelected || this._today)}">+ ${esc(this.t('new_event_btn'))}</button></div>
      </div>`;
    if (!events) return `<section class="panel">${head}<p class="muted">${esc(this.t('loading'))}</p></section>`;
    if (dayMode) {
      const key = range.start;
      const evs = this._eventsOnDay(events, key);
      const allDay = evs.filter((e) => e.allDay);
      const timed = evs.filter((e) => !e.allDay).sort((a, b) => a.start.localeCompare(b.start));
      const tasks = this._sortTasks(this._openTasks().filter((t) => t.dueDay === key));
      const row = (e) => {
        const people = (e.persons || []).map((p) => this._avatar(p, 24)).join('');
        const icon = e.birthday && !e.title.includes('🎂') ? '🎂 ' : e.holiday ? '🎉 ' : '';
        const time = e.allDay ? this.t('all_day') : `${this._fmtTime(e.start)}–${this._fmtTime(e.end)}`;
        return `<div class="day-ev" style="--c:${this._eventColor(e)}" data-act="cal-event" data-uid="${esc(e.uid)}">
          <div class="event-time">${esc(time)}</div>
          <div><div class="event-title">${icon}${esc(e.title)}</div>${e.location ? `<div class="muted small">📍 ${esc(e.location)}</div>` : ''}</div>
          <div class="task-who">${people}</div></div>`;
      };
      return `<section class="panel ${key === this._today ? 'day is-today' : ''}">${head}
        <div class="grid two day-view"><div>
          ${allDay.length ? `<h4>${esc(this.t('all_day_h'))}</h4>${allDay.map(row).join('')}` : ''}
          ${timed.length && allDay.length ? `<h4>${esc(this.t('during_day'))}</h4>` : ''}${timed.map(row).join('')}
          ${evs.length ? '' : `<p class="muted big-empty">${esc(this.t('no_events'))}</p>`}
        </div><div>
          <h4>${esc(this.t('tasks_due'))} <span class="count">${tasks.length}</span></h4>
          ${tasks.map((t) => this._taskRow(t, { compact: true })).join('') || '<p class="muted">—</p>'}
        </div></div></section>`;
    }
    if (week) {
      return `<section class="panel">${head}<div class="cal-week">${days.map((k, i) => {
        const evs = this._eventsOnDay(events, k).sort((a, b) => (a.allDay ? 0 : 1) - (b.allDay ? 0 : 1) || a.start.localeCompare(b.start));
        const tasks = tasksByDay[k] || [];
        return `<div class="cal-wday ${k === this._today ? 'today' : ''}">
          <div class="cal-wday-head" data-act="cal-open-day" data-day="${k}"><span>${esc(weekdays[i])}</span><b>${Number(k.slice(8))}</b></div>
          ${evs.map((e) => this._calChip(e)).join('')}
          ${tasks.length ? `<div class="cal-tasks" data-act="cal-day" data-day="${k}">✓ ${tasks.length} ${esc(this.t('tasks_due'))}</div>` : ''}
        </div>`;
      }).join('')}</div></section>`;
    }
    return `<section class="panel">${head}
      <div class="cal-grid"><div class="cal-dow">${weekdays.map((w) => `<span>${esc(w)}</span>`).join('')}</div>
      ${days.map((k) => {
        const evs = this._eventsOnDay(events, k).sort((a, b) => (a.allDay ? 0 : 1) - (b.allDay ? 0 : 1) || a.start.localeCompare(b.start));
        const other = Number(k.slice(5, 7)) !== range.month;
        const tasks = tasksByDay[k] || [];
        return `<div class="cal-cell ${other ? 'other' : ''} ${k === this._today ? 'today' : ''} ${this._ui.calSelected === k ? 'sel' : ''}" data-act="cal-day" data-day="${k}">
          <span class="cal-num">${Number(k.slice(8))}</span>
          ${evs.slice(0, 3).map((e) => this._calChip(e)).join('')}
          ${evs.length > 3 ? `<div class="cal-more">+${evs.length - 3} ${esc(this.t('more'))}</div>` : ''}
          ${tasks.length ? `<span class="cal-dot" title="${esc(this.t('tasks_due'))}">✓${tasks.length}</span>` : ''}
        </div>`;
      }).join('')}</div></section>`;
  }

  _sheetDay(key) {
    const events = this._calCache ? this._eventsOnDay(this._calCache.events, key) : this._eventsOn(key);
    const tasks = this._openTasks().filter((t) => t.dueDay === key);
    return `<h2>${esc(this._fmtDay(key))}</h2>
      ${events.length ? events.map((e) => `<div class="event clickable" data-act="cal-event" data-uid="${esc(e.uid)}">${this._eventRow(e).replace(/^<div class="event">|<\/div>$/g, '')}</div>`).join('') : `<p class="muted">${esc(this.t('no_events'))}</p>`}
      ${tasks.length ? `<h4>${esc(this.t('tasks_due'))}</h4>${tasks.map((t) => this._taskRow(t, { compact: true })).join('')}` : ''}
      <div class="sheet-actions"><button class="pill solid" data-act="new-event" data-day="${esc(key)}">+ ${esc(this.t('new_event_btn'))}</button>
      <button class="pill ghost" data-act="close">${esc(this.t('close'))}</button></div>`;
  }

  _eventForm(e, day) {
    const start = e ? new Date(e.allDay ? `${e.start}T00:00:00` : e.start) : null;
    const end = e && !e.allDay ? new Date(e.end) : null;
    const pad = (n) => String(n).padStart(2, '0');
    const hm = (d) => (d ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : '');
    const dateValue = e ? (e.allDay ? e.start : dayKey(start)) : day;
    const allDay = e ? e.allDay : !this._ui.inputs['ev-start'];
    return `<form class="stack" data-form="${e ? 'edit-event' : 'new-event'}" ${e ? `data-id="${esc(e.id)}"` : ''}>
      <label>${esc(this.t('title'))}<input id="ev-title" value="${esc(e ? e.title : '')}" required></label>
      <div class="row3"><label>${esc(this.t('date'))}<input id="ev-date" type="date" value="${esc(dateValue)}"></label>
        <label>${esc(this.t('from'))}<input id="ev-start" type="time" value="${esc(e && !e.allDay ? hm(start) : '')}"></label>
        <label>${esc(this.t('to'))}<input id="ev-end" type="time" value="${esc(e && !e.allDay ? hm(end) : '')}"></label></div>
      <p class="muted small">${esc(allDay ? this.t('all_day') : '')}</p>
      <label>${esc(this.t('location'))}<input id="ev-loc" value="${esc(e && e.location ? e.location : '')}"></label>
      <label>${esc(this.t('description'))}<input id="ev-desc" value="${esc(e && e.description ? e.description : '')}"></label>
      <div class="sheet-actions"><button class="pill solid" type="submit">${esc(this.t('save'))}</button>
      <button class="pill ghost" type="button" data-act="close">${esc(this.t('close'))}</button></div></form>`;
  }

  _sheetEvent(uid) {
    const e = this._calIndex && this._calIndex[uid];
    if (!e) return '';
    const when = e.allDay
      ? `${this._fmtDay(e.start)} · ${this.t('all_day')}`
      : `${this._fmtDay(dayKey(new Date(e.start)))} · ${this._fmtTime(e.start)}–${this._fmtTime(e.end)}`;
    const people = (e.persons || []).map((p) => `${this._avatar(p, 24)} ${esc(this._member(p) ? this._member(p).name : '')}`).join(' ');
    if (e.editable) {
      return `<div class="ev-band" style="--c:${this._eventColor(e)}"></div><p class="muted">${esc(when)}</p>${people ? `<div class="chips">${people}</div>` : ''}${this._eventForm(e)}`;
    }
    return `<div class="ev-band" style="--c:${this._eventColor(e)}"></div><h2>${e.birthday && !e.title.includes('🎂') ? '🎂 ' : ''}${esc(e.title)}</h2>
      <p class="muted">${esc(when)}</p>
      ${e.location ? `<p>📍 ${esc(e.location)}</p>` : ''}${e.description ? `<p class="muted">${esc(e.description)}</p>` : ''}
      ${people ? `<div class="chips">${people}</div>` : ''}
      <p class="muted small">${esc(this.t('edit_in_app'))}</p>
      <div class="sheet-actions"><button class="pill ghost" data-act="close">${esc(this.t('close'))}</button></div>`;
  }

  _addItemForm(list) {
    return `<form class="add" data-form="item" data-list="${esc(list.id)}"><input id="in-item-${esc(list.id)}" placeholder="${esc(this.t('add_item'))}" autocomplete="off"><button class="pill solid" type="submit">+</button></form>`;
  }

  _viewShopping() {
    const lists = this._shoppingLists();
    const list = this._currentList();
    if (!list) return `<section class="panel"><p class="muted">${esc(this.t('no_items'))}</p></section>`;
    const open = list.items.filter((i) => !i.checked);
    const checked = list.items.filter((i) => i.checked);
    return `<div class="chips wrap tabs-lists">${lists.map((l) => `<button class="pill sel ${l.id === list.id ? 'on' : ''}" ${this._areaColors && accentColor(l.color) ? `style="--o-green:${accentColor(l.color)}"` : ''} data-act="list" data-id="${esc(l.id)}">${esc(listEmoji(l))} ${esc(l.name)} <span class="count">${l.items.filter((i) => !i.checked).length}</span></button>`).join('')}</div>
      <div class="grid two">
        <section class="panel">${this._addItemForm(list)}
          ${open.map((i) => this._itemRow(list, i)).join('') || `<p class="muted big-empty">${esc(this.t('no_items'))}</p>`}</section>
        <section class="panel"><h3>${esc(this.t('in_cart'))} <span class="count">${checked.length}</span></h3>
          ${checked.map((i) => this._itemRow(list, i)).join('')}
          ${checked.length ? `<button class="pill ghost" data-act="clear-checked" data-list="${esc(list.id)}">${esc(this.t('clear_checked'))}</button>` : ''}</section>
      </div>`;
  }

  // ----------------------------------------------------------------- Vorrat (0.6)

  get _pantry() {
    return (this._state && this._state.pantry) || [];
  }

  _pantryPlace(p) {
    return p.place || 'other';
  }

  _pantryTile(p) {
    const countable = p.count != null || !p.quantity;
    const count = p.count != null ? p.count : 0;
    const unit = p.unit || '';
    const state = p.empty ? 'empty' : p.low ? 'low' : '';
    const badges = [
      p.onList ? `<span class="chip now">🛒 ${esc(this.t('on_list'))}</span>` : '',
      p.empty ? `<span class="chip bad">${esc(this.t('stock_empty'))}</span>` : '',
      p.expires ? this._expiryChip(p.expires) : '',
      p.pending ? '<span class="chip pts">⏳</span>' : '',
    ].join('');
    const step = p.step || 1;
    const name = `<div class="stock-name">${esc(p.name)}<span class="stock-more" aria-hidden="true">›</span></div>`;
    const open = `data-act="stock-open" data-id="${esc(p.id)}" role="button" tabindex="0"`;
    if (!countable) {
      return `<div class="stock clickable ${state}" ${open}>${name}<div class="stock-qty">${esc(p.quantity)}</div>
        <div class="chips">${badges}</div><div class="muted small">${esc(this.t('not_countable'))}</div></div>`;
    }
    return `<div class="stock clickable ${state}" ${open}>${name}
      <div class="stock-row">
        <button class="stock-btn" data-act="stock" data-id="${esc(p.id)}" data-delta="${-step}" ${count <= 0 ? 'disabled' : ''} aria-label="${p.fill ? esc(this.t('fill_less')) : `−${step}`}">−</button>
        <div class="stock-count"><b>${count}</b><span>${esc(unit)}${step > 1 && !p.fill ? ` · ${step}/${esc(this.t('per_pack'))}` : ''}</span></div>
        <button class="stock-btn" data-act="stock" data-id="${esc(p.id)}" data-delta="${step}" ${p.fill && count >= 100 ? 'disabled' : ''} aria-label="${p.fill ? esc(this.t('fill_more')) : `+${step}`}">+</button>
      </div>
      <div class="chips">${badges}${!p.onList && (p.low || p.empty) ? `<button class="pill mini" data-act="stock-list" data-id="${esc(p.id)}">🛒 ${esc(this.t('stock_to_list'))}</button>` : ''}</div></div>`;
  }

  /** „⏳ bis 12.12.“ — rot, wenn abgelaufen, orange in den nächsten drei Tagen. */
  _expiryChip(key) {
    const days = this._daysTo(key);
    const cls = days < 0 ? 'bad' : days <= 3 ? 'pts' : '';
    const label = days < 0 ? this.t('expired_since') : days <= 1 ? this._relDay(key) : this._fmtDay(key, { day: 'numeric', month: 'numeric' });
    return `<span class="chip ${cls}">⏳ ${esc(days < 0 ? label : `${days > 1 ? `${this.t('best_before').split(' ').pop()} ` : ''}${label}`)}</span>`;
  }

  get _meds() {
    return this._config.show_meds === false ? [] : (this._state && this._state.meds) || [];
  }

  _medStock(m) {
    if (m.stock == null) return this.t('not_counted');
    const n = Math.round(m.stock * 10) / 10;
    return `${String(n).replace('.', ',')} ${n === 1 ? m.unitOne : m.unitMany}`;
  }

  _medTile(m) {
    const state = m.empty ? 'empty' : m.low ? 'low' : '';
    const reach = m.asNeeded ? this.t('as_needed') : m.daysLeft != null ? `${this.t('lasts')} ${m.daysLeft} ${this.t(m.daysLeft === 1 ? 'day1' : 'days')}` : '';
    return `<div class="stock med clickable ${state}" data-act="med-open" data-id="${esc(m.id)}" role="button" tabindex="0">
      <div class="stock-name">💊 ${esc(m.name)}<span class="stock-more" aria-hidden="true">›</span></div>
      <div class="stock-qty">${esc(this._medStock(m))}</div>
      ${reach ? `<div class="muted small">${esc(reach)}</div>` : ''}</div>`;
  }

  _viewPantry() {
    const all = this._pantry;
    const meds = this._meds;
    if (!all.length && !meds.length) return `<section class="panel"><div class="empty"><ha-icon icon="mdi:fridge-outline"></ha-icon><p class="muted">${esc(this.t('no_pantry'))}</p></div></section>`;
    // Wie die Regale der App: Kühlschrank, Vorratsschrank, Tiefkühler (= Lebensmittel), Haushalt.
    const order = ['fridge', 'cupboard', 'freezer', 'household', 'other'];
    const places = order.filter((pl) => all.some((p) => this._pantryPlace(p) === pl));
    const foodPlaces = places.filter((pl) => pl !== 'household');
    const isFood = (p) => this._pantryKind(p) === 'food';
    const hasFood = all.some(isFood);
    const hasHousehold = all.some((p) => !isFood(p));
    const sel = this._ui.pantryPlace || 'all';
    const sort = this._pantrySort();
    const query = (this._ui.inputs['in-pantry'] || '').trim().toLowerCase();
    let items = sel === 'meds' ? [] : all;
    if (sel === 'low') items = items.filter((p) => p.low || p.empty);
    else if (sel === 'food') items = items.filter(isFood);
    else if (sel !== 'all' && sel !== 'meds') items = items.filter((p) => this._pantryPlace(p) === sel);
    if (query) items = items.filter((p) => p.name.toLowerCase().includes(query));
    items = this._sortPantry(items, sort);
    let medItems = sel === 'all' || sel === 'meds' ? meds : sel === 'low' ? meds.filter((m) => m.low || m.empty) : [];
    if (query) medItems = medItems.filter((m) => `${m.name} ${m.person}`.toLowerCase().includes(query));
    medItems = this._sortMeds(medItems, sort);
    const lowCount = all.filter((p) => p.low || p.empty).length + meds.filter((m) => m.low || m.empty).length;
    const chip = (key, label, n) => `<button class="pill sel ${sel === key ? 'on' : ''}" data-act="pantry-place" data-place="${key}">${esc(label)} <span class="count">${n}</span></button>`;
    const count = (pl) => all.filter((p) => this._pantryPlace(p) === pl).length;
    const chips = [
      chip('all', this.t('pantry_all'), all.length),
      lowCount ? chip('low', `⚠ ${this.t('pantry_low')}`, lowCount) : '',
      hasFood && (hasHousehold || meds.length) ? chip('food', `🥫 ${this.t('kind_food')}`, all.filter(isFood).length) : '',
      ...(foodPlaces.length > 1 ? foodPlaces.map((pl) => chip(pl, this.t(`pl_${pl}`), count(pl))) : []),
      hasHousehold && (hasFood || meds.length) ? chip('household', `🧽 ${this.t('pl_household')}`, count('household')) : '',
      meds.length ? chip('meds', `💊 ${this.t('meds')}`, meds.length) : '',
    ].join('');
    const sorts = ['created', 'name', 'urgent'].map((k) => `<button class="pill sel small ${sort === k ? 'on' : ''}" data-act="pantry-sort" data-sort="${k}">${esc(this.t(`sort_${k}`))}</button>`).join('');
    // Ordnen nur beim Öffnen und Umstellen (Reihenfolge fest) — beim Zählen springt nichts weg.
    // Mit „Alle“ bzw. „Lebensmittel“ nach Regal.
    const shelves = sel === 'all' ? places : sel === 'food' ? foodPlaces : [];
    const groups = !query && shelves.length > 1
      ? shelves.map((pl) => [this.t(`pl_${pl}`), items.filter((p) => this._pantryPlace(p) === pl)])
      : [[null, items]];
    const medBlock = medItems.length
      ? `${sel === 'meds' ? '' : `<h3 class="stock-h">💊 ${esc(this.t('meds'))} <span class="count">${medItems.length}</span></h3>`}
        <div class="stock-grid">${medItems.map((m) => this._medTile(m)).join('')}</div>`
      : '';
    const body = items.length || medItems.length
      ? groups.filter(([, list]) => list.length).map(([title, list]) => `${title ? `<h3 class="stock-h">${esc(title)} <span class="count">${list.length}</span></h3>` : ''}
        <div class="stock-grid">${list.map((p) => this._pantryTile(p)).join('')}</div>`).join('') + medBlock
      : `<p class="muted big-empty">${esc(this.t('no_pantry_match'))}</p>`;
    return `<div class="chips wrap">${chips}</div>
      <div class="pantry-tools"><div class="add"><input id="in-pantry" type="search" placeholder="${esc(this.t('search_pantry'))}" autocomplete="off"></div>
        <div class="chips sort-chips" role="group" aria-label="${esc(this.t('sort_label'))}"><span class="muted small">↕</span>${sorts}</div></div>
      ${body}`;
  }

  /** Lebensmittel oder Haushalt — wie pantryKindOf in der App (gewählte Art, sonst die des Regals). */
  _pantryKind(p) {
    if (p.kind === 'food' || p.kind === 'household') return p.kind;
    return this._pantryPlace(p) === 'household' ? 'household' : 'food';
  }

  /** Reihenfolge im Vorrat (wie ⋮ → „Reihenfolge“ in der App), auf diesem Gerät gemerkt. */
  _pantrySort() {
    if (!this._ui.pantrySort) {
      let saved = null;
      try { saved = window.localStorage.getItem('orbit-pantry-sort'); } catch (_) { /* privat */ }
      this._ui.pantrySort = ['created', 'name', 'urgent'].includes(saved) ? saved : 'created';
    }
    return this._ui.pantrySort;
  }

  _sortPantry(items, sort) {
    const byName = (a, b) => a.name.localeCompare(b.name, this._locale());
    if (sort === 'name') return [...items].sort(byName);
    if (sort === 'urgent') {
      // Wie die App: abgelaufen, bald ablaufend (3 Tage), leer, knapp, der Rest.
      const today = new Date();
      const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      const soonKey = (() => { const d = new Date(today.getTime() + 3 * 86400000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
      const rank = (p) => (p.expires && p.expires < todayKey ? 0 : p.expires && p.expires <= soonKey ? 1 : p.empty ? 2 : p.low ? 3 : 4);
      return [...items].sort((a, b) => rank(a) - rank(b) || (a.expires || '9').localeCompare(b.expires || '9') || byName(a, b));
    }
    return [...items].sort((a, b) => (a.added ?? Infinity) - (b.added ?? Infinity) || byName(a, b));
  }

  _sortMeds(meds, sort) {
    const byName = (a, b) => a.name.localeCompare(b.name, this._locale());
    if (sort === 'urgent') return [...meds].sort((a, b) => (a.daysLeft ?? 999) - (b.daysLeft ?? 999) || byName(a, b));
    if (sort === 'created') return [...meds].sort((a, b) => (a.added ?? Infinity) - (b.added ?? Infinity) || byName(a, b));
    return [...meds].sort(byName);
  }

  /** Fenster eines Vorratsartikels: zählen, +1 Packung, Haltbarkeit, Liste, Verlauf mit Kurve. */
  _sheetPantryItem(id) {
    const p = this._pantry.find((x) => x.id === id);
    if (!p) return '';
    const countable = p.count != null || !p.quantity;
    const count = p.count != null ? p.count : 0;
    const step = p.step || 1;
    let expiry = '';
    if (p.expires) {
      const days = this._daysTo(p.expires);
      const when = this._fmtDay(p.expires, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
      const rest = days < 0 ? this.t('expired_since') : days === 0 ? this.t('today') : `${this.t('days_left_n')} ${days} ${this.t(days === 1 ? 'day1' : 'days')}`.trim();
      expiry = `<p class="${days < 0 ? 'bad-text' : days <= 3 ? 'warn-text' : 'muted'}">⏳ ${esc(this.t('best_before'))} ${esc(when)} · ${esc(rest)}</p>`;
    }
    // Füllstand (0.10.1): statt „+1 Packung“ einmal „Wieder voll“ — Stufen gibt es nur beim −/+.
    const packBtn = p.fill
      ? `<button class="pill solid" data-act="stock" data-id="${esc(p.id)}" data-set="100" ${count >= 100 ? 'disabled' : ''}>🧴 ${esc(this.t('fill_full'))}</button>`
      : p.packSize
      ? `<button class="pill solid" data-act="stock" data-id="${esc(p.id)}" data-delta="${p.packSize}">📦 ${esc(this.t('add_pack'))} (${p.packSize})</button>`
      : `<form class="add pack-form" data-form="pack" data-id="${esc(p.id)}"><input id="in-pack-${esc(p.id)}" type="number" min="1" max="9999" inputmode="numeric" placeholder="${esc(this.t('pack_ask'))}"><button class="pill solid" type="submit">📦 ${esc(this.t('add_pack'))}</button></form>`;
    const counter = countable
      ? `<div class="stock-row big">
          <button class="stock-btn" data-act="stock" data-id="${esc(p.id)}" data-delta="${-step}" ${count <= 0 ? 'disabled' : ''} aria-label="${p.fill ? esc(this.t('fill_less')) : `−${step}`}">−</button>
          <div class="stock-count"><b>${count}</b><span>${esc(p.unit || '')}</span></div>
          <button class="stock-btn" data-act="stock" data-id="${esc(p.id)}" data-delta="${step}" ${p.fill && count >= 100 ? 'disabled' : ''} aria-label="${p.fill ? esc(this.t('fill_more')) : `+${step}`}">+</button>
        </div>${packBtn}`
      : `<p class="stock-qty">${esc(p.quantity)}</p><p class="muted small">${esc(this.t('not_countable'))}</p>`;
    const list = p.onList
      ? `<span class="chip now">🛒 ${esc(this.t('on_list'))}</span>`
      : `<button class="pill" data-act="stock-list" data-id="${esc(p.id)}">🛒 ${esc(this.t('stock_to_list'))}</button>`;
    return `<h2>${esc(p.name)}</h2>
      <p class="muted">${esc(this.t(`pl_${this._pantryPlace(p)}`))}</p>
      ${expiry}${counter}
      <div class="chips">${list}</div>
      <h3>${esc(this.t('history'))}</h3>${this._historyBlock(p)}
      <div class="sheet-actions"><button class="pill ghost" data-act="close">${esc(this.t('close'))}</button></div>`;
  }

  /** Der Verlauf (geladen beim Öffnen): Kurve des Bestands, Verbrauch je Tag, die letzten Änderungen. */
  _historyBlock(p) {
    const h = this._ui.history;
    if (!h || h.id !== p.id || h.loading) return `<p class="muted">${esc(this.t('loading_history'))}</p>`;
    if (h.error) return `<p class="bad-text">${esc(h.error)}</p>`;
    const entries = h.data.entries || [];
    if (!entries.length) return `<p class="muted">${esc(this.t('no_history'))}</p>`;
    const num = (q) => {
      const m = /^\s*(\d+(?:[.,]\d+)?)/.exec(String(q || ''));
      return m ? Number(m[1].replace(',', '.')) : null;
    };
    // Punkte: Stand nach jeder Änderung (älteste zuerst), dazu heute der aktuelle.
    // Die letzten 90 Tage — sonst wird ein halbes Jahr ohne Änderung zur langen flachen Linie.
    const since = Date.now() - 90 * 86400000;
    const pts = entries.slice().reverse().map((e) => ({ t: Date.parse(e.at), v: num(e.to) })).filter((x) => x.v != null && x.t >= since);
    const nowV = p.count != null ? p.count : num(p.quantity);
    if (nowV != null) pts.push({ t: Date.now(), v: nowV });
    let chart = '';
    if (pts.length >= 2) {
      const W = 520, H = 120, pad = 6;
      const t0 = pts[0].t, t1 = pts[pts.length - 1].t || t0 + 1;
      const vmax = Math.max(...pts.map((x) => x.v), 1);
      const X = (t) => pad + ((t - t0) / Math.max(1, t1 - t0)) * (W - 2 * pad);
      const Y = (v) => H - pad - (v / vmax) * (H - 2 * pad);
      let d = `M${X(pts[0].t).toFixed(1)},${Y(pts[0].v).toFixed(1)}`;
      for (let i = 1; i < pts.length; i++) d += ` H${X(pts[i].t).toFixed(1)} V${Y(pts[i].v).toFixed(1)}`;
      const area = `${d} V${H - pad} H${X(pts[0].t).toFixed(1)} Z`;
      chart = `<svg class="hist-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(this.t('history'))}">
        <path d="${area}" class="hist-area"></path><path d="${d}" class="hist-line"></path></svg>
        <div class="hist-axis muted small"><span>${esc(new Date(t0).toLocaleDateString(this._locale(), { day: 'numeric', month: 'short' }))}</span><span>max ${vmax}</span><span>${esc(this.t('today'))}</span></div>`;
    }
    const stats = h.data.perDay
      ? `<p><b>${esc(this.t('per_day'))}:</b> ${String(h.data.perDay).replace('.', ',')} ${esc(this.t('per_day_unit'))}${h.data.daysLeft != null ? ` · ${esc(this.t('lasts'))} <b>${h.data.daysLeft} ${esc(this.t(h.data.daysLeft === 1 ? 'day1' : 'days'))}</b>` : ''}</p>`
      : '';
    const rows = entries.slice(0, 10).map((e) => {
      const at = new Date(e.at);
      const when = at.toLocaleDateString(this._locale(), { weekday: 'short', day: 'numeric', month: 'numeric' }) + ' ' + at.toLocaleTimeString(this._locale(), { hour: '2-digit', minute: '2-digit' });
      const delta = e.delta == null ? '' : `${e.delta > 0 ? '+' : e.delta < 0 ? '−' : '±'}${String(Math.abs(e.delta)).replace('.', ',')}`;
      return `<div class="hist-row"><span class="hist-delta ${e.delta > 0 ? 'up' : e.delta < 0 ? 'down' : ''}">${esc(delta)}</span>
        <span>${esc(e.to || '')}</span><span class="muted small">${esc(this.t(`r_${e.reason}`) || e.reason)}${e.byName ? ` · ${esc(e.byName)}` : ''}</span>
        <span class="muted small hist-when">${esc(when)}</span></div>`;
    }).join('');
    return `${chart}${stats}<div class="hist-list">${rows}</div>`;
  }

  /**
   * Fenster eines Medikaments: Vorrat, Reichweite, „Packung zugekauft“ (kein −/+ — eingenommen wird in der App).
   * Seit 0.8.1 ein Eintrag für alle (gleicher Name); hat jede Person ihre eigene Dose, wird je Dose nachgefüllt.
   */
  _sheetMed(id) {
    const m = this._meds.find((x) => x.id === id);
    if (!m) return '';
    const reach = m.asNeeded ? this.t('as_needed') : m.daysLeft != null ? `${this.t('lasts')} ${m.daysLeft} ${this.t(m.daysLeft === 1 ? 'day1' : 'days')}` : '';
    const parts = Array.isArray(m.parts) ? m.parts : [];
    let refill = '';
    if (parts.length > 1) {
      refill = `<p class="muted small">${esc(this.t('per_bottle'))}</p><div class="med-parts">${parts.map((p) => `<div class="med-part">
        <span class="med-part-name">${esc(p.person || m.name)}</span><span class="muted small">${esc(this._medStock({ ...m, stock: p.stock }))}</span>
        ${p.packSize ? `<button class="pill" data-act="med-refill" data-id="${esc(p.id)}">📦 +${p.packSize}</button>` : ''}</div>`).join('')}</div>`;
    } else if (m.stock != null) {
      const pack = m.packSize
        ? `<button class="pill solid" data-act="med-refill" data-id="${esc(m.id)}">📦 ${esc(this.t('bought_extra'))} (+${m.packSize} ${esc(m.unitMany)})</button>`
        : `<p class="muted small">${esc(this.t('pack_unknown'))}</p>`;
      refill = `${pack}
      <form class="add pack-form" data-form="med-amount" data-id="${esc(m.id)}"><input id="in-med-${esc(m.id)}" type="number" min="0.5" step="0.5" max="10000" inputmode="decimal" placeholder="${esc(this.t('other_amount'))} (${esc(m.unitMany)})"><button class="pill" type="submit">${esc(this.t('add'))}</button></form>`;
    }
    return `<h2>💊 ${esc(m.name)}</h2>
      <p class="stock-qty">${esc(this._medStock(m))}</p>${reach ? `<p class="${m.low ? 'warn-text' : 'muted'}">${esc(reach)}</p>` : ''}
      ${refill}
      <h3>${esc(this.t('med_history'))}</h3>${this._medHistory(m)}
      <p class="muted small">${esc(this.t('med_hint'))}</p>
      <div class="sheet-actions"><button class="pill ghost" data-act="close">${esc(this.t('close'))}</button></div>`;
  }

  /** Allgemeiner Verlauf: je Tag, wie viel genommen wurde und dazukam (alle zusammen), dazu das Nachfüllen. */
  _medHistory(m) {
    const h = this._ui.medLog;
    if (!h || h.id !== m.id || h.loading) return `<p class="muted">${esc(this.t('loading_history'))}</p>`;
    if (h.error) return `<p class="bad-text">${esc(h.error)}</p>`;
    const num = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
    const unit = (v) => (v === 1 ? m.unitOne : m.unitMany);
    const dayLabel = (key) => {
      const [y, mo, dd] = key.split('-').map(Number);
      return new Date(y, mo - 1, dd).toLocaleDateString(this._locale(), { weekday: 'short', day: 'numeric', month: 'numeric' });
    };
    const moves = (h.data.moves || []).filter((d) => d.taken > 0 || d.added > 0);
    const sum = (k) => moves.reduce((s, d) => s + d[k], 0);
    const rows = moves.slice().reverse().map((d) => `<div class="move-row"><span class="muted small move-day">${esc(dayLabel(d.day))}</span>
      ${d.taken > 0 ? `<span class="move-amt down">−${esc(num(d.taken))}</span>` : '<span></span>'}
      ${d.added > 0 ? `<span class="move-amt up">+${esc(num(d.added))}</span>` : '<span></span>'}</div>`).join('');
    const summary = moves.length
      ? `<p class="move-sum"><span class="move-amt down">−${esc(num(sum('taken')))}</span> ${esc(unit(sum('taken')))} ${esc(this.t('moved_taken'))} · <span class="move-amt up">+${esc(num(sum('added')))}</span> ${esc(this.t('moved_added'))}</p>`
      : `<p class="muted">${esc(this.t('no_moves'))}</p>`;
    const events = (h.data.events || []).slice(0, 5).map((e) => {
      const at = new Date(e.at);
      const what = e.kind === 'correct' ? `= ${num(e.count || 0)}` : `${(e.amount || 0) < 0 ? '−' : '+'}${num(Math.abs(e.amount || 0))}`;
      return `<div class="move-row"><span class="muted small move-day">${esc(at.toLocaleDateString(this._locale(), { day: 'numeric', month: 'numeric', year: '2-digit' }))}</span>
        <span class="move-amt ${(e.amount || 0) < 0 ? 'down' : 'up'}">${esc(what)} ${esc(m.unitMany)}</span><span class="muted small move-who">${esc(e.byName || '')}</span></div>`;
    }).join('');
    return `${summary}${rows ? `<div class="move-list">${rows}</div>` : ''}
      ${events ? `<h4>${esc(this.t('med_events'))}</h4><div class="move-list">${events}</div>` : ''}`;
  }

  async _openPantryItem(id) {
    this._ui.sheet = { kind: 'pantry-item', id };
    this._ui.history = { id, loading: true };
    this._render();
    try {
      const data = await this._ws('orbit/pantry_log', { item_id: id });
      if (this._ui.history && this._ui.history.id === id) this._ui.history = { id, data };
    } catch (err) {
      this._ui.history = { id, error: `${this.t('error')}: ${err && err.message ? err.message : err}` };
    }
    if (this._ui.sheet && this._ui.sheet.id === id) this._render();
  }

  _sheetStock(id) {
    const p = this._pantry.find((x) => x.id === id);
    if (!p) return '';
    const lists = this._shoppingLists().filter((l) => l.kind === 'shopping');
    const buttons = lists.length > 1
      ? lists.map((l) => `<button class="pill solid" data-act="stock-list" data-id="${esc(p.id)}" data-list="${esc(l.id)}">🛒 ${esc(l.name)}</button>`).join('')
      : `<button class="pill solid" data-act="stock-list" data-id="${esc(p.id)}">🛒 ${esc(this.t('stock_to_list'))}</button>`;
    return `<h2>📦 ${esc(p.name)}</h2>
      <p class="big-empty">${p.empty ? esc(this.t('stock_empty')) : `${esc(this.t('stock_left'))} <b>${esc(p.quantity || String(p.count))}</b>`}</p>
      <p>${esc(this.t('stock_ask'))}</p>
      <div class="sheet-actions">${buttons}<button class="pill ghost" data-act="close">${esc(this.t('stock_later'))}</button></div>`;
  }

  _viewRecipes() {
    if (!this._recipes) {
      if (!this._recipesLoading) {
        this._recipesLoading = true;
        this._ws('orbit/recipes')
          .then((r) => {
            this._recipes = r;
            this._recipesLoading = false;
            this._render();
          })
          .catch((e) => {
            this._recipesLoading = false;
            this._toast(`${this.t('error')}: ${e.message || e}`, true);
          });
      }
      return `<section class="panel"><p class="muted">${esc(this.t('loading'))}</p></section>`;
    }
    const q = (this._ui.inputs['in-recipe'] || '').trim().toLowerCase();
    const cat = this._ui.recipeCat;
    const items = this._recipes.recipes.filter((r) => (!q || r.name.toLowerCase().includes(q)) && (!cat || r.categoryId === cat));
    const cats = this._recipes.categories.filter((c) => this._recipes.recipes.some((r) => r.categoryId === c.id));
    this._loadRecipeImages(items.slice(0, 24));
    return `<section class="panel flat"><div class="add"><input id="in-recipe" placeholder="${esc(this.t('search_recipes'))}" autocomplete="off" value="${esc(this._ui.inputs['in-recipe'] || '')}"></div>
      <div class="chips wrap"><button class="pill sel ${!cat ? 'on' : ''}" data-act="recipe-cat" data-id="">${esc(this.t('all_cats'))}</button>${cats.map((c) => `<button class="pill sel ${cat === c.id ? 'on' : ''}" data-act="recipe-cat" data-id="${esc(c.id)}">${esc(c.emoji || '')} ${esc(c.name)}</button>`).join('')}</div></section>
      <div class="recipes">${items.map((r) => {
        const img = r.imageUrl || (this._recipeDetails && this._recipeDetails[r.id] && this._recipeDetails[r.id].image);
        return `<button class="recipe" data-act="open-recipe" data-id="${esc(r.id)}">
          <div class="recipe-img" ${img ? `style="background-image:url('${esc(img)}')"` : ''}>${img ? '' : '🍽️'}</div>
          <div class="recipe-name">${esc(r.name)}</div>
          <div class="chips">${r.prepTimeMinutes ? `<span class="chip">⏱ ${r.prepTimeMinutes} ${esc(this.t('minutes_short'))}</span>` : ''}<span class="chip">👥 ${r.servings}</span></div></button>`;
      }).join('') || `<p class="muted">${esc(this.t('no_recipes'))}</p>`}</div>`;
  }

  async _loadRecipeImages(list) {
    this._recipeDetails = this._recipeDetails || {};
    const missing = list.filter((r) => r.hasImage && !r.imageUrl && !this._recipeDetails[r.id]);
    if (!missing.length || this._loadingImages) return;
    this._loadingImages = true;
    for (const r of missing) {
      try {
        this._recipeDetails[r.id] = await this._ws('orbit/recipe', { recipe_id: r.id });
      } catch (_) {
        this._recipeDetails[r.id] = { image: null };
      }
    }
    this._loadingImages = false;
    if (this._ui.tab === 'recipes') this._render();
  }

  _viewTimer() {
    const timers = (this._state && this._state.timers) || [];
    const label = this._ui.inputs['in-timer-label'] || '';
    return `<div class="grid two">
      <section class="panel">${timers.length ? timers.map((tm) => this._timerCard(tm, true)).join('') : `<div class="empty"><ha-icon icon="mdi:timer-sand"></ha-icon><p class="muted">${esc(this.t('no_timer'))}</p></div>`}</section>
      <section class="panel"><h3>${esc(this.t('start_timer'))}</h3>
        <div class="chips wrap">${TIMER_LABELS.map(([de, en, e]) => [this.t('today') === 'Today' ? en : de, e]).map(([l, e]) => `<button class="pill sel ${label === l ? 'on' : ''}" data-act="timer-label" data-label="${esc(l)}" data-emoji="${esc(e)}">${e} ${esc(l)}</button>`).join('')}</div>
        <div class="add"><input id="in-timer-label" placeholder="${esc(this.t('label'))}" autocomplete="off"></div>
        <h4>🔔 ${esc(this.t('notify'))}</h4>
        <div class="chips wrap">${[['', this.t('everyone')], ...this._members.map((m) => [m.id, m.name])].map(([id, name]) => {
          const on = id ? this._ui.timerFor.includes(id) : !this._ui.timerFor.length;
          return `<button class="pill sel ${on ? 'on' : ''}" data-act="timer-for" data-id="${esc(id)}">${id ? this._avatar(id, 20) : ''}${esc(name)}</button>`;
        }).join('')}</div>
        <div class="presets">${TIMER_PRESETS.map((m) => `<button class="preset" data-act="timer-start" data-min="${m}">${m}<small>${esc(this.t('min'))}</small></button>`).join('')}</div>
        <form class="add" data-form="timer"><input id="in-timer-min" type="number" min="1" max="1440" placeholder="${esc(this.t('custom'))} (${esc(this.t('min'))})"><button class="pill solid" type="submit">${esc(this.t('start'))}</button></form>
      </section></div>`;
  }

  _viewHome() {
    const has = (this._config.home && this._config.home.length) || (this._config.home_cards && this._config.home_cards.length);
    const meters = this._meters;
    const goals = this._goals;
    const parts = [];
    if (meters.length) {
      parts.push(`<div class="stock-h"><h3>📟 ${esc(this.t('meters'))}</h3></div>
        <div class="stock-grid">${meters.map((m) => this._meterTile(m)).join('')}</div>`);
    }
    if (goals.length) {
      parts.push(`<div class="stock-h"><h3>🐷 ${esc(this.t('goals'))}</h3></div>
        <div class="stock-grid">${goals.map((g) => this._goalTile(g)).join('')}</div>`);
    }
    if (has) parts.push(`${parts.length ? '<div class="stock-h"></div>' : ''}<div class="home-grid" id="home-grid"></div>`);
    else if (!parts.length) parts.push(`<section class="panel"><p class="muted">${esc(this.t('home_hint'))}</p></section>`);
    return parts.join('');
  }

  /** Zähler und Sparziele aus Orbit (seit 0.10) — abschaltbar mit show_meters / show_goals. */
  get _meters() {
    return this._config.show_meters === false ? [] : (this._state && this._state.meters) || [];
  }

  get _goals() {
    return this._config.show_goals === false ? [] : (this._state && this._state.goals) || [];
  }

  _num(v, digits = 1) {
    return Number(v).toLocaleString(this._locale(), { maximumFractionDigits: digits });
  }

  _euro(cents) {
    return (cents / 100).toLocaleString(this._locale(), { style: 'currency', currency: 'EUR', maximumFractionDigits: cents % 100 ? 2 : 0 });
  }

  _meterTile(m) {
    const read = m.at ? new Date(m.at).toLocaleDateString(this._locale(), { day: 'numeric', month: 'short' }) : null;
    const year = m.yearly != null
      ? `≈ ${this._num(m.yearly, 0)} ${esc(m.unit)} ${esc(this.t('per_year'))}${m.yearlyCostCents != null ? ` · ≈ ${esc(this._euro(Math.round(m.yearlyCostCents / 100) * 100))}` : ''}`
      : '';
    return `<div class="stock clickable meter" data-act="meter-open" data-id="${esc(m.id)}" role="button" tabindex="0">
      <div class="stock-name">${esc(m.emoji || '📟')} ${esc(m.name)}<span class="stock-more" aria-hidden="true">›</span></div>
      <div class="stock-qty">${m.value != null ? `${esc(this._num(m.value))} <span class="muted small">${esc(m.unit)}</span>` : `<span class="muted small">${esc(this.t('not_read'))}</span>`}</div>
      ${read ? `<div class="muted small">${esc(this.t('read_on'))} ${esc(read)}</div>` : ''}
      ${year ? `<div class="small">${year}</div>` : ''}
      <div class="chips"><button class="pill mini" data-act="meter-open" data-id="${esc(m.id)}">✏️ ${esc(this.t('read_meter'))}</button></div></div>`;
  }

  _goalTile(g) {
    const due = g.daysLeft == null ? '' : g.daysLeft <= 0 ? this.t('due_today') : this.t('days_left_n').replace('{n}', g.daysLeft);
    return `<div class="stock goal">
      <div class="stock-name">${esc(g.name)}<span class="muted small">${g.percent} %</span></div>
      <div class="goal-bar"><span style="width:${Math.max(2, Math.min(100, g.percent))}%"></span></div>
      <div class="small"><b>${esc(this._euro(g.savedCents))}</b> <span class="muted">${esc(this.t('of'))} ${esc(this._euro(g.targetCents))}</span></div>
      ${g.nextStep ? `<div class="muted small">${esc(this.t('next_step'))}: ${esc(g.nextStep.name)} · ${esc(this._euro(g.nextStep.cents))}</div>` : ''}
      ${due ? `<div class="chips"><span class="chip ${g.daysLeft != null && g.daysLeft <= 14 ? 'now' : ''}">📅 ${esc(due)}</span></div>` : ''}</div>`;
  }

  _sheetMeter(id) {
    const m = this._meters.find((x) => x.id === id);
    if (!m) return '';
    const read = m.at ? new Date(m.at).toLocaleDateString(this._locale(), { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) : null;
    const facts = [
      m.perDay != null ? `≈ ${this._num(m.perDay)} ${esc(m.unit)} ${esc(this.t('per_day'))}` : '',
      m.yearly != null ? `≈ ${this._num(m.yearly, 0)} ${esc(m.unit)} ${esc(this.t('per_year'))}` : '',
      m.yearlyCostCents != null ? `≈ ${esc(this._euro(Math.round(m.yearlyCostCents / 100) * 100))} ${esc(this.t('per_year'))}` : '',
    ].filter(Boolean);
    return `<h2>${esc(m.emoji || '📟')} ${esc(m.name)}</h2>
      <p class="stock-qty">${m.value != null ? `${esc(this._num(m.value))} ${esc(m.unit)}` : esc(this.t('not_read'))}</p>
      ${read ? `<p class="muted">${esc(this.t('last_reading'))}: ${esc(read)}</p>` : ''}
      ${facts.length ? `<p class="small">${facts.join(' · ')}</p>` : ''}
      <form class="add pack-form" data-form="meter" data-id="${esc(m.id)}"><input id="in-meter-${esc(m.id)}" type="number" min="${m.value != null ? m.value : 0}" step="any" inputmode="decimal" placeholder="${esc(this.t('new_reading'))}${m.unit ? ` (${esc(m.unit)})` : ''}"><button class="pill solid" type="submit">${esc(this.t('save'))}</button></form>
      <div class="sheet-actions"><button class="pill ghost" data-act="close">${esc(this.t('close'))}</button></div>`;
  }

  async _mountHome() {
    const grid = this.shadowRoot.getElementById('home-grid');
    if (!grid) return;
    if (!this._homeCards) {
      const helpers = await window.loadCardHelpers();
      const configs = [
        ...(this._config.home || []).map((entity) => {
          const domain = String(entity).split('.')[0];
          const features =
            domain === 'cover' ? [{ type: 'cover-open-close' }] :
            domain === 'climate' ? [{ type: 'target-temperature' }] :
            domain === 'light' ? [{ type: 'light-brightness' }] : [];
          return { type: 'tile', entity, features, features_position: 'bottom' };
        }),
        ...(this._config.home_cards || []),
      ];
      this._homeCards = configs.map((c) => {
        const el = helpers.createCardElement(c);
        el.hass = this._hass;
        return el;
      });
    }
    for (const card of this._homeCards) grid.appendChild(card);
  }

  // ----------------------------------------------------------------- Fenster

  _sheetTask(t) {
    if (!t) return '';
    const subs = t.subtasks || [];
    const done = t.status === 'done';
    const assignChips = [['', this.t('everyone')], ...this._members.map((m) => [m.id, m.name])]
      .map(([id, name]) => {
        const on = id ? t.assignees.includes(id) : !t.assignees.length;
        return `<button class="pill sel ${on ? 'on' : ''}" data-act="assign" data-task="${esc(t.id)}" data-id="${esc(id)}">${id ? this._avatar(id, 22) : ''}${esc(name)}</button>`;
      })
      .join('');
    return `<h2>${esc(t.title)}</h2>
      ${t.description ? `<p class="muted">${esc(t.description)}</p>` : ''}
      ${subs.length ? `<h4>${esc(this.t('subtasks'))}</h4>${subs.map((s) => `<div class="item ${s.done ? 'is-done' : ''}" data-act="subtask" data-task="${esc(t.id)}" data-id="${esc(s.id)}" data-done="${s.done ? 1 : 0}"><span class="box ${s.done ? 'on' : ''}">${s.done ? '✓' : ''}</span><span class="item-name">${esc(s.title)}</span></div>`).join('')}` : ''}
      ${done ? '' : `<h4>${esc(this.t('assigned'))}</h4><div class="chips wrap">${assignChips}</div>
      <h4>${esc(this.t('points'))}</h4><div class="stepper"><button class="pill" data-act="points" data-task="${esc(t.id)}" data-delta="-1">−</button><span class="big-num">${t.points}</span><button class="pill" data-act="points" data-task="${esc(t.id)}" data-delta="1">+</button></div>`}
      <div class="sheet-actions">
        ${t.recipeId ? `<button class="pill" data-act="open-recipe" data-id="${esc(t.recipeId)}" data-servings="${t.recipeServings || ''}">🍳 ${esc(this.t('open_recipe'))}${t.recipeServings ? ` · ${t.recipeServings} ${esc(this.t('servings'))}` : ''}</button>` : ''}
        ${done ? `<button class="pill" data-act="reopen" data-id="${esc(t.id)}">${esc(this.t('reopen'))}</button>` : `<button class="pill solid" data-act="complete" data-id="${esc(t.id)}">✓ ${esc(this.t('mark_done'))}</button>
        <button class="pill" data-act="tomorrow" data-id="${esc(t.id)}">${esc(this.t('move_tomorrow'))}</button>`}
        <button class="pill ghost" data-act="close">${esc(this.t('close'))}</button></div>`;
  }

  _sheetWho(t) {
    const options = t.assignees.length ? t.assignees : this._members.map((m) => m.id);
    return `<h2>${esc(this.t('who'))}</h2><p class="muted">${esc(t.title)}</p>
      <div class="who">${options.map((id) => `<button class="who-btn" data-act="complete-by" data-task="${esc(t.id)}" data-id="${esc(id)}">${this._avatar(id, 64)}<span>${esc(this._member(id) ? this._member(id).name : '?')}</span></button>`).join('')}</div>
      <div class="sheet-actions"><button class="pill ghost" data-act="close">${esc(this.t('close'))}</button></div>`;
  }

  _sheetItem(listId, itemId) {
    const list = this._shoppingLists().find((l) => l.id === listId);
    const item = list && list.items.find((i) => i.id === itemId);
    if (!item) return '';
    return `<h2>${esc(item.name)}</h2><form data-form="edit-item" data-list="${esc(listId)}" data-id="${esc(itemId)}" class="stack">
      <label>${esc(this.t('name'))}<input id="in-edit-name" value="${esc(item.name)}"></label>
      <label>${esc(this.t('quantity'))}<input id="in-edit-qty" value="${esc(item.quantity || '')}" placeholder="z. B. 2 l"></label>
      <div class="who-gets"><span class="muted small">${esc(this.t('who_gets'))}</span><div class="chips">
        <button type="button" class="pill sel ${item.assignedTo ? '' : 'on'}" data-act="assign-item" data-list="${esc(listId)}" data-id="${esc(itemId)}" data-member="">${esc(this.t('nobody_gets'))}</button>
        ${this._members.map((m) => `<button type="button" class="pill sel ${item.assignedTo === m.id ? 'on' : ''}" data-act="assign-item" data-list="${esc(listId)}" data-id="${esc(itemId)}" data-member="${esc(m.id)}">${this._avatar(m.id, 20)} ${esc(m.name.split(' ')[0])}</button>`).join('')}
      </div></div>
      <div class="sheet-actions"><button class="pill solid" type="submit">${esc(this.t('save'))}</button>
      <button class="pill danger" type="button" data-act="delete-item" data-list="${esc(listId)}" data-id="${esc(itemId)}">${esc(this.t('delete'))}</button>
      <button class="pill ghost" type="button" data-act="close">${esc(this.t('close'))}</button></div></form>`;
  }

  _sheetRecipe(id) {
    const r = this._recipeDetails && this._recipeDetails[id];
    if (!r || !r.ingredients) {
      if (!this._recipeLoading) {
        this._recipeLoading = true;
        this._ws('orbit/recipe', { recipe_id: id })
          .then((d) => {
            this._recipeDetails = this._recipeDetails || {};
            this._recipeDetails[id] = d;
            this._recipeLoading = false;
            this._render();
          })
          .catch(() => {
            this._recipeLoading = false;
          });
      }
      return `<p class="muted">${esc(this.t('loading'))}</p>`;
    }
    const servings = this._ui.servings || r.servings || 1;
    const factor = r.servings ? servings / r.servings : 1;
    const img = r.image || r.imageUrl;
    const steps = (r.instructions || '').split(/\n+/).map((s) => s.trim()).filter(Boolean);
    const lists = this._shoppingLists().filter((l) => l.kind === 'shopping');
    // Kochen am Tablet: Zutaten und Schritte abhaken (nur hier, bis das Rezept zu ist).
    const cook = this._cook(id);
    let current = -1;
    for (let n = 0; n < steps.length; n++) {
      if (!cook.steps.has(n)) {
        current = n;
        break;
      }
    }
    return `${img ? `<div class="hero-img" style="background-image:url('${esc(img)}')"></div>` : ''}
      <h2>${esc(r.name)}</h2>
      <div class="chips">${r.prepTimeMinutes ? `<span class="chip">⏱ ${r.prepTimeMinutes} ${esc(this.t('minutes_short'))}</span>` : ''}${r.caloriesPerServing ? `<span class="chip">${r.caloriesPerServing} kcal</span>` : ''}${r.createdByName ? `<span class="chip">${esc(this.t('by'))} ${esc(r.createdByName)}</span>` : ''}</div>
      ${r.description ? `<p class="muted">${esc(r.description)}</p>` : ''}
      <div class="grid two recipe-body"><div>
        <h4>${esc(this.t('ingredients'))}</h4>
        <div class="stepper"><button class="pill" data-act="servings" data-delta="-1">−</button><span class="big-num">${servings}</span><span class="muted">${esc(this.t('servings'))}</span><button class="pill" data-act="servings" data-delta="1">+</button></div>
        <ul class="ingredients">${r.ingredients.map((i, n) => `<li class="tick ${cook.ings.has(n) ? 'is-done' : ''}" data-act="ing" data-i="${n}"><span class="box ${cook.ings.has(n) ? 'on' : ''}">${cook.ings.has(n) ? '✓' : ''}</span>${i.quantity ? `<span class="qty">${esc(scaleQty(i.quantity, factor))}</span>` : ''} <span>${esc(i.name)}</span></li>`).join('')}</ul>
        ${lists.length ? `<h4>🛒 ${esc(this.t('to_shopping'))}</h4><div class="chips wrap">${lists.map((l) => `<button class="pill" data-act="recipe-to-list" data-id="${esc(r.id)}" data-list="${esc(l.id)}" data-servings="${servings}">+ ${esc(l.name)}</button>`).join('')}</div>` : ''}
      </div><div>
        <h4>${esc(this.t('steps'))} ${steps.length ? `<span class="count">${cook.steps.size}/${steps.length}</span>` : ''}</h4>
        <ol class="steps">${steps.map((st, n) => {
          const min = stepMinutes(st);
          const timer = min ? `<button class="pill step-timer" data-act="timer-start" data-min="${min}" data-label="${esc(`${r.name} · ${n + 1}.`)}" data-emoji="🍳" data-stay="1">⏲️ ${esc(String(min).replace('.', ','))} ${esc(this.t('min'))}</button>` : '';
          return `<li class="step ${cook.steps.has(n) ? 'is-done' : ''} ${n === current ? 'current' : ''}" data-act="step" data-i="${n}">${esc(st)}${timer}</li>`;
        }).join('')}</ol>
        ${steps.length ? (current >= 0 ? `<button class="pill solid big" data-act="next-step" data-n="${steps.length}">✓ ${esc(this.t('next_step'))} (${current + 1}/${steps.length})</button>` : `<p class="ok-text">${esc(this.t('all_steps_done'))}</p>`) : ''}
        ${cook.steps.size || cook.ings.size ? `<button class="link" data-act="cook-reset">↺ ${esc(this.t('reset_cook'))}</button>` : ''}
        ${r.prepTimeMinutes ? `<button class="pill solid" data-act="timer-start" data-min="${r.prepTimeMinutes}" data-label="${esc(r.name)}" data-emoji="🍳" data-stay="1">⏲️ ${esc(this.t('start_timer'))}: ${r.prepTimeMinutes} ${esc(this.t('min'))}</button>` : ''}
        <h4>⏲️ ${esc(this.t('quick_timer'))}</h4>
        <div class="chips wrap">${[3, 5, 10, 15, 20, 30, 45].map((m) => `<button class="pill small" data-act="timer-start" data-min="${m}" data-label="${esc(r.name)}" data-emoji="🍳" data-stay="1">${m} ${esc(this.t('min'))}</button>`).join('')}</div>
        ${this._recipeTimers(r.name)}
        ${this._ui.sheet && this._ui.sheet.task && this._task(this._ui.sheet.task) && this._task(this._ui.sheet.task).status !== 'done'
          ? `<button class="pill solid big" data-act="complete" data-id="${esc(this._ui.sheet.task)}">✓ ${esc(this.t('cooked_done'))}</button>
             <button class="link" data-act="open-task" data-id="${esc(this._ui.sheet.task)}">${esc(this.t('task_details'))}</button>` : ''}
      </div></div>
      <div class="sheet-actions"><button class="pill ghost" data-act="close">${esc(this.t('close'))}</button></div>`;
  }

  /** Laufende Timer dieses Rezepts, damit man sie beim Kochen sieht. */
  _recipeTimers(name) {
    const list = ((this._state && this._state.timers) || []).filter((tm) => tm.status === 'running' && (tm.label === name || tm.label.startsWith(`${name} · `)));
    return list.length ? `<div class="recipe-timers">${list.map((tm) => this._timerCard(tm)).join('')}</div>` : '';
  }

  _cook(id) {
    if (!this._ui.cook || this._ui.cook.recipe !== id) this._ui.cook = { recipe: id, ings: new Set(), steps: new Set() };
    return this._ui.cook;
  }

  _sheet() {
    const sh = this._ui.sheet;
    if (!sh || !this._state) return '';
    const task = sh.task ? this._state.tasks.find((t) => t.id === sh.task) : null;
    let inner = '';
    if (sh.kind === 'task') inner = this._sheetTask(task);
    if (sh.kind === 'who' && task) inner = this._sheetWho(task);
    if (sh.kind === 'item') inner = this._sheetItem(sh.list, sh.item);
    if (sh.kind === 'recipe') inner = this._sheetRecipe(sh.recipe);
    if (sh.kind === 'day') inner = this._sheetDay(sh.day);
    if (sh.kind === 'event') inner = this._sheetEvent(sh.uid);
    if (sh.kind === 'new-task') inner = this._addTaskForm();
    if (sh.kind === 'stock') inner = this._sheetStock(sh.id);
    if (sh.kind === 'pantry-item') inner = this._sheetPantryItem(sh.id);
    if (sh.kind === 'med') inner = this._sheetMed(sh.id);
    if (sh.kind === 'meter') inner = this._sheetMeter(sh.id);
    if (sh.kind === 'who-for') inner = this._sheetWhoFor(sh);
    if (sh.kind === 'new-event') inner = `<h2>${esc(this.t('new_event_btn'))}</h2>${this._eventForm(null, sh.day)}`;
    if (!inner) return '';
    return `<div class="scrim" data-act="close"></div><div class="sheet ${sh.kind === 'recipe' ? 'wide' : ''}" role="dialog">${inner}</div>`;
  }

  // ----------------------------------------------------------------- Zeichnen

  _header() {
    const s = this._state;
    const now = new Date();
    const w = this._config.weather && this._hass && this._hass.states[this._config.weather];
    const weather = w ? `<span class="weather">${esc(w.attributes.temperature ?? '')}${esc(w.attributes.temperature_unit || '°')} · ${esc(this._hass.formatEntityState ? this._hass.formatEntityState(w) : w.state)}</span>` : '';
    const icons = Object.fromEntries(TABS);
    const tabColor = (k) => (this._areaColors && AREA_COLORS[k] ? `style="--o-green:${AREA_COLORS[k]}"` : '');
    const tabs = this._tabs.length > 1 && !this._navBottom ? this._tabBar() : '';
    if (!this._showHeader) return `<header class="top bare">${tabs}</header>`;
    const name = this._config.title || (s ? s.family.name : 'Orbit');
    const clock = this._config.show_clock === false ? '' : `<div class="clock" data-clock>${esc(now.toLocaleTimeString(this._locale(), { hour: '2-digit', minute: '2-digit' }))}</div>`;
    const brand = `<div class="brand"><div class="family">${esc(name)}</div>
        <div class="date">${esc(now.toLocaleDateString(this._locale(), { weekday: 'long', day: 'numeric', month: 'long' }))} ${weather}</div></div>`;
    // Bubble: Familienname links, Leiste oben in der Mitte, große Uhr rechts — die Leiste bleibt immer an derselben Stelle.
    if (this._bubble && !this._navBottom) return `<header class="top nav-top">${brand}${tabs}${clock || '<div></div>'}</header>`;
    return `<header class="top">
      ${brand}
      ${clock}${tabs}
    </header>`;
  }

  _tabBar() {
    const icons = Object.fromEntries(TABS);
    const tabColor = (k) => (this._areaColors && AREA_COLORS[k] ? `style="--o-green:${AREA_COLORS[k]}"` : '');
    const active = this._ui.person ? null : this._ui.tab;
    return `<nav class="tabs ${this._bubble ? (this._navBottom ? 'dock' : 'dock top') : ''}">${this._tabs.map((k) => `<button class="tab ${active === k ? 'on' : ''}" ${tabColor(k)} data-act="tab" data-tab="${k}" aria-label="${esc(this.t(k))}"><ha-icon icon="${icons[k]}"></ha-icon><span>${esc(this.t(k))}</span></button>`).join('')}</nav>`;
  }

  _renderHeaderOnly() {
    const root = this.shadowRoot;
    const head = root && root.querySelector('header.top');
    if (!head) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = this._header();
    head.replaceWith(tmp.firstElementChild);
  }

  _render() {
    if (!this.shadowRoot) return;
    const root = this.shadowRoot;
    // Eingaben und Fokus über das Neuzeichnen retten.
    const active = root.activeElement;
    const focusId = active && active.id;
    const caret = active && typeof active.selectionStart === 'number' ? active.selectionStart : null;
    // Eingaben merkt sich der „input“-Lauscher; hier nicht aus dem Feld zurücklesen — sonst überschriebe ein
    // leeres Feld, was ein Knopf gerade gesetzt hat (z. B. „Nudeln“ beim Timer).
    let body = '';
    if (this._error) body = `<section class="panel"><p class="bad-text">${esc(this._error)}</p></section>`;
    else if (!this._state) body = `<section class="panel"><p class="muted">${esc(this.t('loading'))}</p></section>`;
    else {
      const views = {
        today: () => this._viewToday(), tasks: () => this._viewTasks(), calendar: () => this._viewCalendar(),
        shopping: () => this._viewShopping(), recipes: () => this._viewRecipes(), timer: () => this._viewTimer(),
        meals: () => this._viewMeals(), pantry: () => this._viewPantry(),
        home: () => this._viewHome(),
      };
      body = this._ui.person && this._member(this._ui.person) ? this._viewPerson(this._ui.person) : (views[this._ui.tab] || views.today)();
    }
    const theme = this._config.theme || 'auto';
    const dark = theme === 'dark' || (theme === 'auto' && !!(this._hass && this._hass.themes && this._hass.themes.darkMode));
    const accent = accentColor(this._config.accent);
    const area = this._areaColors ? AREA_COLORS[this._ui.tab] : null;
    const zoom = FONT_ZOOM[this._config.font_scale] || 1;
    const bg = this._config.background || 'default';
    const bgImage = bg === 'image' && this._config.background_image ? String(this._config.background_image) : '';
    const cardStyle = [
      accent ? `--o-green:${esc(accent)}` : '',
      bgImage ? `background-image:url('${esc(bgImage)}')` : '',
    ].filter(Boolean).join(';');
    this._nightNow = this._isNight();
    root.innerHTML = `<style>${STYLE}</style><ha-card class="orbit ${dark ? 'dark' : ''} ${this._bubble ? 'bubble' : ''} ${this._navBottom ? 'nav-bottom' : ''} ${this.constructor.fixedTab ? 'single' : ''} bg-${esc(bg)}" ${cardStyle ? `style="${cardStyle}"` : ''}>
      <div class="zoom" style="zoom:${zoom}">
      ${this._header()}
      ${this._stale || this._pending ? `<div class="banner">${this._stale ? esc(this.t('stale')) : ''}${this._stale && this._updatedAt ? ` · ${esc(this.t('as_of'))} ${esc(this._fmtTime(this._updatedAt))}` : ''}${this._pending ? `${this._stale ? ' · ' : ''}⏳ ${this._pending} ${esc(this.t('pending_n'))}` : ''}</div>` : ''}
      <main ${area ? `style="--o-green:${area};--o-green-soft:color-mix(in srgb, ${area} 16%, var(--o-surface))"` : ''}>${body}</main>
      ${this._navBottom && this._tabs.length > 1 ? this._tabBar() : ''}</div>${this._sheet()}
      ${this._nightNow ? this._nightScreen() : this._saverOn ? this._saverScreen() : ''}
      ${this._celebrate && this._celebrate.until > Date.now() ? `<div class="celebrate" aria-live="polite"><div class="cel-star">⭐</div><div class="cel-text">${esc(this._celebrate.text)}</div></div>` : ''}
      ${this._ui.toast ? (this._ui.toast.listId
        ? `<button class="toast link-toast" data-act="open-list" data-id="${esc(this._ui.toast.listId)}">${esc(this._ui.toast.text)} <b>${esc(this.t('open_list'))} ›</b></button>`
        : `<div class="toast ${this._ui.toast.bad ? 'bad' : ''}">${esc(this._ui.toast.text)}</div>`) : ''}
    </ha-card>`;
    root.querySelectorAll('input[id]').forEach((el) => {
      if (this._ui.inputs[el.id] != null) el.value = this._ui.inputs[el.id];
    });
    if (focusId) {
      const el = root.getElementById(focusId);
      if (el) {
        el.focus();
        if (caret != null && el.setSelectionRange) {
          try {
            el.setSelectionRange(caret, caret);
          } catch (_) {
            // Zahlenfelder kennen keine Auswahl.
          }
        }
      }
    }
    if (!this._wired) this._wire();
    if (this._ui.tab === 'home' && !this._ui.person) this._mountHome();
    if (this._saverOn) {
      const el = root.querySelector('.saver-img');
      if (el && this._saverBg) el.style.backgroundImage = this._saverBg;
    }
  }

  _wire() {
    this._wired = true;
    const root = this.shadowRoot;
    const touched = () => {
      this._lastTouch = Date.now();
    };
    root.addEventListener('pointerdown', touched, true);
    root.addEventListener('keydown', touched, true);
    root.addEventListener('click', (ev) => this._onClick(ev));
    root.addEventListener('submit', (ev) => this._onSubmit(ev));
    root.addEventListener('input', (ev) => {
      const el = ev.target;
      if (el && el.id) this._ui.inputs[el.id] = el.value;
      if (el && (el.id === 'in-recipe' || el.id === 'in-pantry')) {
        clearTimeout(this._searchTimer);
        this._searchTimer = setTimeout(() => this._render(), 250);
      }
    });
  }

  _onTick() {
    const root = this.shadowRoot;
    if (!root) return;
    if (this._config && this._config.night_mode && this._isNight() !== !!this._nightNow) this._render();
    const hour = new Date().getHours();
    if (this._hour !== undefined && hour !== this._hour && this._ui.tab === 'today' && !this._ui.person) this._render();
    this._hour = hour;
    if (this._saverMinutes && this._state) {
      this._lastTouch = this._lastTouch || Date.now();
      if (!this._saverOn && !this._nightNow && !this._ui.sheet && Date.now() - this._lastTouch > this._saverMinutes * 60000) {
        this._saverOn = true;
        this._loadSaverPhotos().then(() => this._nextSaverPhoto());
        this._render();
      } else if (this._saverOn) {
        this._saverTick = (this._saverTick || 0) + 1;
        if (this._saverTick % 20 === 0) this._nextSaverPhoto();
      }
    }
    const time = new Date().toLocaleTimeString(this._locale(), { hour: '2-digit', minute: '2-digit' });
    root.querySelectorAll('[data-clock]').forEach((clock) => {
      clock.textContent = time;
    });
    root.querySelectorAll('[data-ends]').forEach((el) => {
      const ends = Date.parse(el.dataset.ends);
      if (ends <= Date.now()) {
        if (!el.dataset.rang) {
          el.dataset.rang = '1';
          el.textContent = this.t('finished');
          el.closest('.timer') && el.closest('.timer').classList.add('is-done');
          this._chime(el.dataset.ends);
          if (this._saverOn) {
            this._saverOn = false;
            this._lastTouch = Date.now();
            setTimeout(() => this._render(), 50);
          }
        }
      } else {
        el.textContent = this._left(el.dataset.ends);
      }
    });
  }

  /** Kurzer Gong am Tablet, wenn ein Timer abläuft (je Timer einmal). */
  _chime(key) {
    this._rung = this._rung || new Set();
    if (this._rung.has(key)) return;
    this._rung.add(key);
    try {
      const ctx = this._audio || (this._audio = new (window.AudioContext || window.webkitAudioContext)());
      [0, 0.35, 0.7].forEach((offset) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, ctx.currentTime + offset);
        g.gain.exponentialRampToValueAtTime(0.4, ctx.currentTime + offset + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + offset + 0.3);
        o.connect(g).connect(ctx.destination);
        o.start(ctx.currentTime + offset);
        o.stop(ctx.currentTime + offset + 0.32);
      });
    } catch (_) {
      // Ohne Ton geht es auch.
    }
  }

  // ----------------------------------------------------------------- Bedienung

  _task(id) {
    return this._state && this._state.tasks.find((t) => t.id === id);
  }

  _complete(t) {
    if (t.assignees.length === 1) {
      this._act('complete_task', { task_id: t.id, by: t.assignees[0] }, `✓ ${t.title}`);
      this._ui.sheet = null;
      this._render();
      return;
    }
    this._ui.sheet = { kind: 'who', task: t.id };
    this._render();
  }

  async _onClick(ev) {
    const el = ev.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (this._audio && this._audio.state === 'suspended') this._audio.resume();
    if (!this._audio) {
      try {
        this._audio = new (window.AudioContext || window.webkitAudioContext)();
      } catch (_) {
        // egal
      }
    }
    const d = el.dataset;
    switch (act) {
      case 'cal-move': {
        const anchor = this._ui.calAnchor || this._today;
        const delta = Number(d.delta);
        if (this._ui.calMode === 'day') this._ui.calAnchor = addDays(anchor, delta);
        else if (this._ui.calMode === 'week') this._ui.calAnchor = addDays(anchor, 7 * delta);
        else {
          const [y, m] = anchor.split('-').map(Number);
          this._ui.calAnchor = dayKey(new Date(y, m - 1 + delta, 1));
        }
        this._render();
        break;
      }
      case 'cal-today':
        this._ui.calAnchor = this._today;
        this._ui.calSelected = this._today;
        this._render();
        break;
      case 'cal-mode':
        this._ui.calMode = d.mode;
        this._ui.calAnchor = this._ui.calSelected || this._ui.calAnchor || this._today;
        this._render();
        break;
      case 'cal-open-day':
        this._ui.calMode = 'day';
        this._ui.calAnchor = d.day;
        this._ui.calSelected = d.day;
        this._ui.sheet = null;
        this._render();
        break;
      case 'cal-day':
        this._ui.calSelected = d.day;
        this._ui.sheet = { kind: 'day', day: d.day };
        this._render();
        break;
      case 'cal-event':
        ev.stopPropagation();
        for (const k of ['ev-title', 'ev-date', 'ev-start', 'ev-end', 'ev-loc', 'ev-desc']) delete this._ui.inputs[k];
        this._ui.sheet = { kind: 'event', uid: d.uid };
        this._render();
        break;
      case 'new-event':
        for (const k of ['ev-title', 'ev-date', 'ev-start', 'ev-end', 'ev-loc', 'ev-desc']) delete this._ui.inputs[k];
        this._ui.sheet = { kind: 'new-event', day: d.day || this._today };
        this._render();
        break;
      case 'overdue-toggle':
        ev.preventDefault();
        this._ui.overdueOpen = !this._ui.overdueOpen;
        this._render();
        break;
      case 'tab':
        this._ui.tab = d.tab;
        this._ui.person = null;
        this._ui.sheet = null;
        this._render();
        break;
      case 'pantry-place':
        this._ui.pantryPlace = d.place;
        this._render();
        break;
      case 'pantry-sort':
        this._ui.pantrySort = d.sort;
        try { window.localStorage.setItem('orbit-pantry-sort', d.sort); } catch (_) { /* privat */ }
        this._render();
        break;
      case 'pantry-low':
        this._ui.tab = 'pantry';
        this._ui.pantryPlace = 'low';
        this._ui.person = null;
        this._render();
        break;
      case 'stock': {
        ev.stopPropagation();
        const inItem = this._ui.sheet && this._ui.sheet.kind === 'pantry-item';
        const res = await this._act('adjust_pantry', d.set != null ? { item_id: d.id, set: Number(d.set) } : { item_id: d.id, delta: Number(d.delta) });
        // Unter den Mindestbestand gefallen oder aufgebraucht: nachfragen, ob es auf die Einkaufsliste soll.
        if (res && res.ask) {
          this._ui.sheet = { kind: 'stock', id: d.id };
          this._render();
        } else if (inItem && res) this._openPantryItem(d.id);
        break;
      }
      case 'open-list':
        this._ui.listId = d.id;
        this._ui.tab = 'shopping';
        this._ui.sheet = null;
        this._ui.person = null;
        this._ui.toast = null;
        this._render();
        break;
      case 'stock-open':
        this._openPantryItem(d.id);
        break;
      case 'meter-open':
        this._ui.sheet = { kind: 'meter', id: d.id };
        this._render();
        break;
      case 'med-open':
        this._ui.sheet = { kind: 'med', id: d.id };
        this._ui.medLog = { id: d.id, loading: true };
        this._render();
        this._ws('orbit/med_log', { med_id: d.id })
          .then((data) => { if (this._ui.medLog && this._ui.medLog.id === d.id) this._ui.medLog = { id: d.id, data }; })
          .catch((err) => { this._ui.medLog = { id: d.id, error: err && err.message ? err.message : String(err) }; })
          .finally(() => { if (this._ui.sheet && this._ui.sheet.id === d.id) this._render(); });
        break;
      case 'med-refill': {
        const m = this._meds.find((x) => x.id === d.id || (x.ids || []).includes(d.id));
        const res = await this._act('refill_med', { med_id: d.id });
        if (res) this._toast(`💊 +${res.added} ${m ? m.name : ''} ${this.t('refilled')}`);
        break;
      }
      case 'stock-list': {
        ev.stopPropagation();
        const p = this._pantry.find((x) => x.id === d.id);
        const res = await this._act('pantry_to_list', { item_id: d.id, list_id: d.list || null });
        if (res) {
          this._ui.sheet = null;
          this._toast(`🛒 ${p ? p.name : ''} → ${res.listName || this.t('shopping')}`, false, res.listId || null);
        }
        break;
      }
      case 'close':
        this._ui.sheet = null;
        this._ui.servings = null;
        this._ui.cook = null;
        this._render();
        break;
      case 'open-task':
        this._ui.sheet = { kind: 'task', task: d.id };
        this._render();
        break;
      case 'complete': {
        ev.stopPropagation();
        const t = this._task(d.id);
        if (t) this._complete(t);
        break;
      }
      case 'complete-by': {
        ev.stopPropagation();
        const t = this._task(d.task);
        this._ui.sheet = null;
        const points = t ? t.points || 0 : 0;
        if (this._ui.person) {
          this._celebrate = { text: points ? `+${points} ★ · ${this.t('great')}` : this.t('great'), until: Date.now() + 1800 };
          setTimeout(() => this._render(), 1900);
        }
        this._render();
        await this._act('complete_task', { task_id: d.task, by: d.id }, this._ui.person ? null : `✓ ${t ? t.title : ''}`);
        break;
      }
      case 'person':
        this._ui.person = d.id;
        this._ui.sheet = null;
        this._render();
        break;
      case 'person-close':
        this._ui.person = null;
        this._render();
        break;
      case 'set-status':
        await this._act('set_status', { member_id: d.member, status: d.status || null });
        break;
      case 'saver-wake':
        ev.stopPropagation();
        this._saverOn = false;
        this._lastTouch = Date.now();
        this._render();
        break;
      case 'reopen':
        ev.stopPropagation();
        this._ui.sheet = null;
        await this._act('reopen_task', { task_id: d.id });
        break;
      case 'tomorrow': {
        const t = this._task(d.id);
        const day = addDays(this._today, 1);
        let due = day;
        if (t && t.dueHasTime && t.due) {
          const old = new Date(t.due);
          const [y, m, dd] = day.split('-').map(Number);
          due = new Date(y, m - 1, dd, old.getHours(), old.getMinutes()).toISOString();
        }
        this._ui.sheet = null;
        await this._act('update_task', { task_id: d.id, due });
        break;
      }
      case 'assign': {
        const t = this._task(d.task);
        if (!t) break;
        let next = d.id ? (t.assignees.includes(d.id) ? t.assignees.filter((a) => a !== d.id) : [...t.assignees, d.id]) : [];
        await this._act('update_task', { task_id: t.id, assignees: next });
        break;
      }
      case 'points': {
        const t = this._task(d.task);
        if (!t) break;
        const points = Math.max(0, Math.min(1000, (t.points || 0) + Number(d.delta)));
        await this._act('update_task', { task_id: t.id, points });
        break;
      }
      case 'subtask':
        await this._act('toggle_subtask', { task_id: d.task, subtask_id: d.id, done: d.done !== '1' });
        break;
      case 'task-who':
        this._ui.taskWho = d.id || '';
        this._render();
        break;
      case 'overdue-all':
        this._ui.overdueAll = true;
        this._render();
        break;
      case 'task-when':
        this._ui.taskWhen = d.when || 'all';
        this._render();
        break;
      case 'new-task':
        this._ui.newTaskFor = this._ui.taskWho ? [this._ui.taskWho] : [];
        this._ui.newTaskDay = this._ui.taskWhen === 'tomorrow' ? 'tomorrow' : this._ui.taskWhen === 'none' ? 'none' : 'today';
        this._ui.sheet = { kind: 'new-task' };
        this._render();
        break;
      case 'new-task-for': {
        const ids = this._ui.newTaskFor;
        this._ui.newTaskFor = d.id ? (ids.includes(d.id) ? ids.filter((x) => x !== d.id) : [...ids, d.id]) : [];
        this._render();
        break;
      }
      case 'new-task-day':
        this._ui.newTaskDay = d.day;
        this._render();
        break;
      case 'list':
        this._ui.listId = d.id;
        this._render();
        break;
      case 'toggle-item': {
        if (ev.target.closest('[data-act="edit-item"]')) break;
        // Abgehaktes wieder öffnen: sofort. Offenes: erst nach drei Sekunden — bis dahin rückgängig per Tipp.
        if (d.checked === '1') {
          await this._act('update_item', { list_id: d.list, item_id: d.id, checked: false });
          break;
        }
        this._ui.soon = this._ui.soon || {};
        const pending = this._ui.soon[d.id];
        if (pending) {
          clearTimeout(pending);
          delete this._ui.soon[d.id];
          this._render();
          break;
        }
        this._ui.soon[d.id] = setTimeout(async () => {
          delete this._ui.soon[d.id];
          await this._act('update_item', { list_id: d.list, item_id: d.id, checked: true });
          this._render();
        }, 3000);
        this._render();
        break;
      }
      case 'assign-item':
        await this._act('update_item', { list_id: d.list, item_id: d.id, assigned_to: d.member || null });
        this._render();
        break;
      case 'vote': {
        // Mehrere Personen: erst „Wer stimmt ab?“ — allein gleich die eigene Stimme.
        if (this._members.length > 1) {
          this._ui.sheet = { kind: 'who-for', what: 'vote', id: d.poll, option: d.option, title: d.title };
          this._render();
          break;
        }
        await this._act('vote_poll', { poll_id: d.poll, option: Number(d.option) }, `🗳️ ${d.title} · ${this.t('poll_saved')}`);
        break;
      }
      case 'cleaning': {
        if (d.done === '1') {
          await this._act('cleaning_done', { duty_id: d.id, day: d.day, done: false });
          break;
        }
        if (d.all === '1' && this._members.length > 1) {
          this._ui.sheet = { kind: 'who-for', what: 'cleaning', id: d.id, day: d.day, title: d.title };
          this._render();
          break;
        }
        const res = await this._act('cleaning_done', { duty_id: d.id, day: d.day, done: true }, `✓ ${d.title}`);
        if (res && res.points) this._celebrateNow(`+${res.points} ${this.t('points')}`);
        break;
      }
      case 'water': {
        const p = ((this._state && this._state.plants) || []).find((x) => x.id === d.id);
        if (!p) break;
        this._ui.sheet = { kind: 'who-for', what: 'water', id: p.id, title: `${p.symbol} ${p.name}`, options: p.who.length > 1 ? p.who : [] };
        this._render();
        break;
      }
      case 'who-pick': {
        const sh = this._ui.sheet;
        if (!sh || sh.kind !== 'who-for') break;
        this._ui.sheet = null;
        this._render();
        if (sh.what === 'vote') {
          await this._act('vote_poll', { poll_id: sh.id, option: Number(sh.option), by: d.member }, `🗳️ ${sh.title} · ${this.t('poll_saved')}`);
          break;
        }
        const res = sh.what === 'water'
          ? await this._act('water_plant', { plant_id: sh.id, by: d.member }, `🪴 ${sh.title} ${this.t('water_done')}`)
          : await this._act('cleaning_done', { duty_id: sh.id, day: sh.day, done: true, by: d.member }, `✓ ${sh.title}`);
        if (res && res.points) this._celebrateNow(`+${res.points} ${this.t('points')}`);
        break;
      }
      case 'edit-item':
        ev.stopPropagation();
        this._ui.sheet = { kind: 'item', list: d.list, item: d.id };
        this._render();
        break;
      case 'delete-item':
        this._ui.sheet = null;
        await this._act('delete_item', { list_id: d.list, item_id: d.id });
        break;
      case 'clear-checked': {
        const list = this._shoppingLists().find((l) => l.id === d.list);
        for (const i of (list ? list.items : []).filter((x) => x.checked)) {
          await this._act('delete_item', { list_id: d.list, item_id: i.id });
        }
        break;
      }
      case 'recipe-cat':
        this._ui.recipeCat = d.id || null;
        this._render();
        break;
      case 'open-recipe':
        if (this._ui.cook && this._ui.cook.recipe !== d.id) this._ui.cook = null;
        this._ui.sheet = { kind: 'recipe', recipe: d.id, task: d.task || null };
        // Aus Tätigkeit oder Essensplan: gleich in der eingekauften bzw. geplanten Menge.
        this._ui.servings = Number(d.servings) > 0 ? Number(d.servings) : null;
        this._render();
        break;
      case 'ing':
      case 'step': {
        const c = this._cook(this._ui.sheet.recipe);
        const set = act === 'ing' ? c.ings : c.steps;
        const i = Number(d.i);
        if (set.has(i)) set.delete(i);
        else set.add(i);
        this._render();
        break;
      }
      case 'next-step': {
        const c = this._cook(this._ui.sheet.recipe);
        const n = Number(d.n);
        for (let i = 0; i < n; i++) {
          if (!c.steps.has(i)) {
            c.steps.add(i);
            break;
          }
        }
        this._render();
        break;
      }
      case 'cook-reset':
        this._ui.cook = null;
        this._render();
        break;
      case 'timer-for': {
        const ids = this._ui.timerFor;
        this._ui.timerFor = d.id ? (ids.includes(d.id) ? ids.filter((x) => x !== d.id) : [...ids, d.id]) : [];
        this._render();
        break;
      }
      case 'wake':
        this._wokeUntil = Date.now() + 2 * 60 * 1000;
        this._render();
        break;
      case 'servings': {
        const r = this._recipeDetails && this._recipeDetails[this._ui.sheet.recipe];
        const cur = this._ui.servings || (r && r.servings) || 1;
        this._ui.servings = Math.max(1, Math.min(40, cur + Number(d.delta)));
        this._render();
        break;
      }
      case 'recipe-to-list': {
        const res = await this._act('recipe_to_list', { recipe_id: d.id, list_id: d.list, servings: Number(d.servings) });
        if (res) this._toast(`${this.t('added')}: ${res.added}`);
        break;
      }
      case 'timer-label':
        this._ui.inputs['in-timer-label'] = d.label;
        this._ui.timerEmoji = d.emoji;
        this._render();
        break;
      case 'timer-start': {
        ev.stopPropagation();
        const label = d.label || this._ui.inputs['in-timer-label'] || '';
        const emoji = d.emoji || this._ui.timerEmoji || '⏲️';
        // Aus dem Rezept: das Rezept bleibt offen (man kocht ja weiter), der Timer erscheint darin.
        if (!d.stay) {
          this._ui.sheet = null;
          this._ui.tab = 'timer';
        }
        this._render();
        await this._act('start_timer', { seconds: Number(d.min) * 60, label, emoji, notify: this._ui.timerFor }, `⏲️ ${d.min} ${this.t('min')}`);
        this._ui.inputs['in-timer-label'] = '';
        this._ui.timerEmoji = null;
        break;
      }
      case 'timer-extend':
        await this._act('extend_timer', { timer_id: d.id, seconds: Number(d.sec) || 60 });
        break;
      case 'timer-stop':
        await this._act('delete_timer', { timer_id: d.id });
        break;
      default:
        break;
    }
  }

  async _onSubmit(ev) {
    ev.preventDefault();
    const form = ev.target;
    const kind = form.dataset.form;
    if (kind === 'pack') {
      const id = form.dataset.id;
      const size = Number((this._ui.inputs[`in-pack-${id}`] || '').trim());
      if (!Number.isInteger(size) || size < 1 || size > 9999) return;
      this._ui.inputs[`in-pack-${id}`] = '';
      const res = await this._act('adjust_pantry', { item_id: id, delta: size, pack_size: size }, `📦 +${size}`);
      if (res && this._ui.sheet && this._ui.sheet.id === id) this._openPantryItem(id);
      return;
    }
    if (kind === 'meter') {
      const id = form.dataset.id;
      const value = Number(String(this._ui.inputs[`in-meter-${id}`] || '').replace(',', '.'));
      if (!Number.isFinite(value) || value < 0 || String(this._ui.inputs[`in-meter-${id}`] || '').trim() === '') return;
      this._ui.inputs[`in-meter-${id}`] = '';
      const res = await this._act('add_meter_reading', { meter_id: id, value }, `📟 ${this.t('reading_saved')}`);
      if (res && this._ui.sheet && this._ui.sheet.kind === 'meter') { this._ui.sheet = null; this._render(); }
      return;
    }
    if (kind === 'med-amount') {
      const id = form.dataset.id;
      const amount = Number(String(this._ui.inputs[`in-med-${id}`] || '').replace(',', '.'));
      if (!(amount > 0)) return;
      this._ui.inputs[`in-med-${id}`] = '';
      const m = this._meds.find((x) => x.id === id);
      await this._act('refill_med', { med_id: id, amount }, `💊 +${String(amount).replace('.', ',')} ${m ? m.name : ''} ${this.t('refilled')}`);
      return;
    }
    if (kind === 'item') {
      const input = form.querySelector('input');
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      this._ui.inputs[input.id] = '';
      await this._act('add_item', { list_id: form.dataset.list, name: text }, `${this.t('added')}: ${text}`);
    } else if (kind === 'task') {
      const input = form.querySelector('input');
      const title = input.value.trim();
      if (!title) return;
      input.value = '';
      this._ui.inputs['in-task'] = '';
      const data = { title };
      if (this._ui.newTaskFor.length) data.assignees = this._ui.newTaskFor;
      if (this._ui.newTaskDay === 'today') data.due = this._today;
      if (this._ui.newTaskDay === 'tomorrow') data.due = addDays(this._today, 1);
      this._ui.sheet = null;
      this._render();
      await this._act('create_task', data, `${this.t('added')}: ${title}`);
    } else if (kind === 'timer') {
      const min = Number(form.querySelector('input').value);
      if (!(min > 0)) return;
      this._ui.inputs['in-timer-min'] = '';
      await this._act('start_timer', { seconds: Math.round(min * 60), label: this._ui.inputs['in-timer-label'] || '', emoji: this._ui.timerEmoji || '⏲️', notify: this._ui.timerFor }, `⏲️ ${min} ${this.t('min')}`);
    } else if (kind === 'edit-item') {
      const name = form.querySelector('#in-edit-name').value.trim();
      const quantity = form.querySelector('#in-edit-qty').value.trim();
      this._ui.sheet = null;
      await this._act('update_item', { list_id: form.dataset.list, item_id: form.dataset.id, name, quantity: quantity || null });
    } else if (kind === 'new-event' || kind === 'edit-event') {
      const val = (id) => (this.shadowRoot.getElementById(id) ? this.shadowRoot.getElementById(id).value.trim() : '');
      const title = val('ev-title');
      const day = val('ev-date') || this._today;
      const from = val('ev-start');
      const to = val('ev-end');
      if (!title) return;
      const data = { title, location: val('ev-loc') || null, description: val('ev-desc') || null };
      const [y, m, dd] = day.split('-').map(Number);
      if (from) {
        const [hh, mm] = from.split(':').map(Number);
        const startDate = new Date(y, m - 1, dd, hh, mm);
        let endDate = startDate;
        if (to) {
          const [eh, em] = to.split(':').map(Number);
          endDate = new Date(y, m - 1, dd, eh, em);
        }
        if (endDate <= startDate) endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
        data.start = startDate.toISOString();
        data.end = endDate.toISOString();
        data.all_day = false;
      } else {
        data.start = day;
        data.all_day = true;
      }
      this._ui.sheet = null;
      this._calCache = null;
      this._render();
      if (kind === 'edit-event') await this._act('update_event', { event_id: form.dataset.id, ...data }, `${this.t('saved')}: ${title}`);
      else await this._act('create_event', data, `${this.t('added')}: ${title}`);
      this._calCache = null;
      this._render();
    } else if (kind === 'event') {
      const title = (this.shadowRoot.getElementById('in-event').value || '').trim();
      const day = this.shadowRoot.getElementById('in-event-day').value || this._today;
      const time = this.shadowRoot.getElementById('in-event-time').value;
      if (!title) return;
      this._ui.inputs['in-event'] = '';
      const data = { title };
      if (time) {
        const [y, m, d] = day.split('-').map(Number);
        const [hh, mm] = time.split(':').map(Number);
        data.start = new Date(y, m - 1, d, hh, mm).toISOString();
      } else {
        data.start = day;
        data.all_day = true;
      }
      await this._act('create_event', data, `${this.t('added')}: ${title}`);
    }
  }
}

const STYLE = `
:host { display: block; }
.orbit {
  --o-bg: #f6f5f0; --o-surface: #ffffff; --o-ink: #1d2420; --o-muted: #5f6a63; --o-line: #e3e6df;
  --o-green: #236b4e; --o-green-soft: #e3eee7; --o-red: #c0392b; --o-red-soft: #fbe9e7; --o-amber: #b26a00;
  --o-amber-soft: #fff3e0; --o-shadow: 0 1px 2px rgba(20, 30, 25, 0.06), 0 6px 18px -10px rgba(20, 30, 25, 0.25);
  font-family: "Nunito", "Segoe UI", system-ui, sans-serif; color: var(--o-ink); background: var(--o-bg);
  border-radius: 24px; overflow: hidden; position: relative; padding: 0 0 18px;
}
.orbit.dark {
  --o-bg: #121815; --o-surface: #1b231f; --o-ink: #e8eee9; --o-muted: #9fb0a6; --o-line: #2c3832;
  --o-green: #7fcaa3; --o-green-soft: #20352a; --o-red: #ef8a7e; --o-red-soft: #3a2220; --o-amber: #f0b45e;
  --o-amber-soft: #3a2d1a; --o-shadow: none;
}
button { font: inherit; color: inherit; cursor: pointer; }
.top { display: grid; grid-template-columns: 1fr auto; gap: 8px 16px; padding: 18px 22px 10px; align-items: end; }
.family { font-size: 1.7rem; font-weight: 800; letter-spacing: -0.01em; }
.date { color: var(--o-muted); font-weight: 600; text-transform: capitalize; }
.weather { margin-left: 8px; color: var(--o-green); }
.clock { font-size: 2.6rem; font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1; }
.top.bare { padding: 14px 18px 0; }
.top.bare:empty { display: none; }
.orbit.single { background: var(--o-surface); padding-bottom: 10px; }
.orbit.single main { padding: 10px 6px 0; }
.orbit.single .panel { box-shadow: none; background: transparent; padding: 8px 10px; }
.orbit.single .top.bare { padding: 12px 12px 0; }
.orbit.single .tabs-lists { padding: 0 8px; }
.tabs { grid-column: 1 / -1; display: flex; gap: 8px; overflow-x: auto; padding: 6px 0 2px; scrollbar-width: none; }
.tab { display: flex; align-items: center; gap: 8px; border: 0; border-radius: 999px; padding: 10px 18px; min-height: 48px;
  background: var(--o-surface); box-shadow: var(--o-shadow); font-weight: 700; white-space: nowrap; }
.tab ha-icon { --mdc-icon-size: 22px; color: var(--o-green); }
.tab.on { background: var(--o-green); color: var(--o-bg); }
/* ---------- Bubble-Aussehen (Standard seit 0.5): weich, rund, Leiste unten, Fenster von unten ---------- */
.orbit.bubble { border-radius: 32px; padding-bottom: 0; overflow: clip; }
.orbit.bubble .top { padding-bottom: 4px; }
.orbit.bubble .brand { background: var(--o-surface); box-shadow: var(--o-shadow); border-radius: 28px; padding: 12px 20px; justify-self: start; }
.orbit.bubble .clock { background: var(--o-surface); box-shadow: var(--o-shadow); border-radius: 999px; padding: 12px 28px; font-size: clamp(2rem, 4.6vw, 3.6rem); white-space: nowrap; }
.top.nav-top { grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); grid-template-areas: "brand nav clock"; align-items: center; }
.top.nav-top .brand { grid-area: brand; justify-self: start; }
.top.nav-top .tabs { grid-area: nav; justify-self: center; }
.top.nav-top .clock { grid-area: clock; justify-self: end; }
.tabs.dock.top { position: static; margin: 0; }
.top.bare .tabs.dock.top { margin: 0 auto; }
@media (max-width: 1200px) {
  .top.nav-top { grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "brand clock" "nav nav"; }
}
/* Genug Platz: alle Reiter mit Namen (Leiste in eigener Zeile, oder sehr breiter Bildschirm). */
@media (min-width: 601px) and (max-width: 1200px), (min-width: 1700px) { .tabs.dock.top .tab span { display: inline; } .tabs.dock.top .tab { padding: 10px 16px; } }
.orbit.bubble .panel { border-radius: 30px; padding: 18px 18px 14px; }
.orbit.bubble .panel.flat { padding: 0; }
.orbit.bubble h3 { font-size: 1.2rem; }
.orbit.bubble .task { background: var(--o-bg); border-radius: 22px; margin: 3px 0; }
.orbit.bubble .item { background: var(--o-bg); border-radius: 16px; margin: 2px 0; }
.orbit.bubble .item.is-soon { background: var(--o-green-soft); }
.orbit.bubble .task:hover, .orbit.bubble .item:hover { background: var(--o-green-soft); }
.orbit.bubble .check { width: 44px; height: 44px; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--o-green) 30%, transparent); }
.orbit.bubble .pill { border-radius: 999px; box-shadow: 0 1px 1px rgba(20, 30, 25, 0.04); }
.orbit.bubble .pill.sel.on, .orbit.bubble .pill.solid { box-shadow: 0 6px 16px -8px var(--o-green); }
.orbit.bubble .hint { border-radius: 999px; padding: 10px 16px; }
.orbit.bubble .timer { border-radius: 26px; }
.orbit.bubble .recipe { border-radius: 28px; }
.orbit.bubble .cal-cell, .orbit.bubble .cal-wday { border-radius: 20px; }
.orbit.bubble.nav-bottom main { padding-bottom: 104px; }
.orbit.bubble.single main { padding-bottom: 0; }
.tabs.dock { position: sticky; bottom: 14px; z-index: 4; margin: -86px auto 14px; width: max-content; max-width: calc(100% - 28px);
  padding: 8px; gap: 4px; border-radius: 999px; background: color-mix(in srgb, var(--o-surface) 82%, transparent);
  backdrop-filter: blur(16px) saturate(1.4); -webkit-backdrop-filter: blur(16px) saturate(1.4);
  box-shadow: 0 10px 30px -12px rgba(10, 20, 15, 0.45), 0 0 0 1px color-mix(in srgb, var(--o-line) 70%, transparent); }
.tabs.dock .tab { box-shadow: none; background: transparent; min-height: 52px; padding: 10px 14px; transition: background 0.2s, padding 0.2s; }
.tabs.dock .tab span { display: none; }
.tabs.dock .tab.on span { display: inline; }
.tabs.dock .tab.on { background: var(--o-green); padding: 10px 20px; }
.tabs.dock .tab ha-icon { --mdc-icon-size: 26px; }
.orbit.bubble .scrim { backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); animation: fade 0.2s ease-out; }
.orbit.bubble .sheet { top: auto; bottom: 0; transform: translateX(-50%); border-radius: 32px 32px 0 0; padding-top: 30px;
  max-height: calc(100vh - 40px); animation: slideup 0.28s cubic-bezier(0.2, 0.9, 0.3, 1.1); box-shadow: 0 -12px 40px -16px rgba(0, 0, 0, 0.4); }
.orbit.bubble .sheet::before { content: ''; position: absolute; top: 10px; left: 50%; width: 44px; height: 5px; margin-left: -22px; border-radius: 999px; background: var(--o-line); }
@keyframes slideup { from { transform: translate(-50%, 100%); } to { transform: translate(-50%, 0); } }
@keyframes fade { from { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .orbit.bubble .sheet, .orbit.bubble .scrim { animation: none; } }
@media (max-width: 600px) { .orbit.bubble .clock { font-size: 1.9rem; padding: 10px 16px; } .orbit.bubble .brand { padding: 10px 14px; } .tabs.dock { padding: 5px; gap: 0; max-width: calc(100% - 12px); } .tabs.dock .tab { padding: 8px 7px; min-height: 46px; } .tabs.dock .tab ha-icon { --mdc-icon-size: 23px; } .tabs.dock .tab.on span { display: none; } .tabs.dock .tab.on { padding: 8px 12px; } }
.people-strip { display: flex; gap: 10px; overflow-x: auto; scrollbar-width: none; padding: 2px; }
.person-chip { border: 0; background: var(--o-surface); box-shadow: var(--o-shadow); border-radius: 20px; padding: 10px 14px;
  display: grid; justify-items: center; gap: 4px; min-width: 96px; font-weight: 800; }
.pc-count { font-size: 0.78rem; font-weight: 800; color: var(--o-amber); background: var(--o-amber-soft); border-radius: 999px; padding: 1px 8px; }
.pc-count.ok { color: var(--o-green); background: var(--o-green-soft); }
.pc-count.bad { color: var(--o-red); background: var(--o-red-soft); }
.pc-counts { display: flex; gap: 4px; flex-wrap: wrap; justify-content: center; }
button.st { border: 0; background: transparent; padding: 4px; border-radius: 16px; }
button.st:hover { background: var(--o-bg); }
.daypart { border-left: 6px solid var(--o-amber); }
.daypart.evening { border-left-color: #5b6cc4; }
.dp-line { font-weight: 700; padding: 4px 2px; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.dp-line[data-act] { cursor: pointer; }
.dp-line.hot { color: var(--o-amber); }
.person-head { gap: 10px; border-top: 6px solid var(--c); }
.person-head .back { justify-self: start; min-height: 36px; padding: 4px 10px; }
.ph-main { display: flex; gap: 16px; align-items: center; }
.person-head.kid h2 { font-size: 2rem; }
.kid-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 14px; }
.kid-task { border: 0; border-radius: 26px; background: var(--o-green-soft); min-height: 150px; padding: 18px; display: grid; gap: 10px;
  justify-items: center; align-content: center; text-align: center; font-weight: 800; font-size: 1.3rem; }
.kid-task.is-done { background: var(--o-bg); color: var(--o-muted); text-decoration: line-through; }
.kid-check { width: 64px; height: 64px; border-radius: 50%; border: 4px solid var(--o-green); display: grid; place-items: center; font-size: 2rem; color: var(--o-green); background: var(--o-surface); }
.kid-task:active .kid-check { background: var(--o-green); }
.kid-pts { color: var(--o-amber); font-size: 1.1rem; }
.celebrate { position: fixed; inset: 0; z-index: 30; display: grid; place-content: center; justify-items: center; pointer-events: none; }
.cel-star { font-size: 7rem; animation: pop 1.6s ease-out forwards; }
.cel-text { font-size: 1.8rem; font-weight: 900; color: var(--o-amber); background: var(--o-surface); border-radius: 999px; padding: 8px 22px; box-shadow: var(--o-shadow); animation: rise 1.6s ease-out forwards; }
@keyframes pop { 0% { transform: scale(0.2) rotate(-20deg); opacity: 0; } 25% { transform: scale(1.25) rotate(8deg); opacity: 1; } 70% { transform: scale(1); opacity: 1; } 100% { transform: scale(1.1) translateY(-40px); opacity: 0; } }
@keyframes rise { 0% { transform: translateY(20px); opacity: 0; } 25% { opacity: 1; transform: none; } 80% { opacity: 1; } 100% { opacity: 0; transform: translateY(-20px); } }
@media (prefers-reduced-motion: reduce) { .cel-star, .cel-text { animation: none; } }
.saver { position: fixed; inset: 0; z-index: 19; background: #0b0f0d; cursor: pointer; }
.saver-img { position: absolute; inset: 0; background: radial-gradient(circle at 30% 30%, #2d5a45, #0b0f0d 70%) center / cover no-repeat; transition: opacity 0.6s ease; }
.saver-info { position: absolute; left: 0; right: 0; bottom: 0; padding: 28px 32px; color: #fff; background: linear-gradient(transparent, rgba(0, 0, 0, 0.6)); display: grid; gap: 4px; }
.saver-clock { font-size: clamp(3rem, 10vw, 6.5rem); font-weight: 800; line-height: 1; font-variant-numeric: tabular-nums; text-shadow: 0 2px 12px rgba(0, 0, 0, 0.5); }
.saver-date { font-size: 1.3rem; font-weight: 700; text-transform: capitalize; }
.saver-line { font-size: 1.15rem; font-weight: 700; }
.tab.on ha-icon { color: var(--o-bg); }
main { padding: 8px 22px 0; display: grid; gap: 16px; }
.grid { display: grid; gap: 16px; align-items: start; }
.grid.three { grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); }
.grid.two { grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); }
.columns { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); align-items: start; }
.panel { background: var(--o-surface); border-radius: 22px; padding: 16px 16px 12px; box-shadow: var(--o-shadow); display: grid; gap: 8px; min-width: 0; }
.panel.flat { background: transparent; box-shadow: none; padding: 0; }
.panel.day.is-today { outline: 2px solid var(--o-green); }
h2 { margin: 0; font-size: 1.5rem; font-weight: 800; }
h3 { margin: 2px 0 4px; font-size: 1.15rem; font-weight: 800; display: flex; align-items: center; gap: 8px; }
h4 { margin: 10px 0 2px; font-size: 0.95rem; font-weight: 800; color: var(--o-muted); display: flex; gap: 8px; align-items: center; }
p { margin: 0; }
.muted { color: var(--o-muted); }
.small { font-size: 0.85rem; font-weight: 600; }
.big-empty { padding: 18px 0; font-size: 1.1rem; text-align: center; }
.bad-text { color: var(--o-red); font-weight: 700; }
.count { background: var(--o-green-soft); color: var(--o-green); border-radius: 999px; padding: 1px 10px; font-size: 0.85rem; }
.count.ok { background: var(--o-green); color: var(--o-bg); }
.av { --c: #236b4e; --s: 28px; width: var(--s); height: var(--s); border-radius: 50%; background: var(--c); color: #fff;
  display: inline-grid; place-items: center; font-weight: 800; font-size: calc(var(--s) * 0.45); flex: none; }
.all-av { --c: var(--o-muted); }
.all { font-size: 0.8rem; font-weight: 700; color: var(--o-muted); }
.task { display: grid; grid-template-columns: auto 1fr auto; gap: 12px; align-items: center; padding: 10px 8px; border-radius: 16px; cursor: pointer; }
.task:hover { background: var(--o-bg); }
.task.compact { padding: 6px 8px; }
.task.is-done .task-title { text-decoration: line-through; color: var(--o-muted); }
.check { width: 40px; height: 40px; border-radius: 50%; border: 2.5px solid var(--o-green); background: transparent; display: grid; place-items: center; font-size: 1.2rem; font-weight: 900; color: var(--o-bg); }
.check.on { background: var(--o-green); }
.task.compact .check { width: 30px; height: 30px; font-size: 0.9rem; }
.task-title { font-weight: 700; font-size: 1.05rem; line-height: 1.25; }
.task-who { display: flex; gap: 2px; align-items: center; }
.chips { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 3px; align-items: center; }
.chips.wrap { margin: 4px 0; }
.chip { font-size: 0.78rem; font-weight: 700; padding: 2px 9px; border-radius: 999px; background: var(--o-bg); color: var(--o-muted); }
.chip.now { background: var(--o-green-soft); color: var(--o-green); }
.chip.bad { background: var(--o-red-soft); color: var(--o-red); }
.chip.pts { background: var(--o-amber-soft); color: var(--o-amber); }
.chip.ok { background: var(--o-green-soft); color: var(--o-green); }
.pill { border: 0; border-radius: 999px; padding: 10px 16px; min-height: 44px; background: var(--o-bg); font-weight: 700; display: inline-flex; gap: 6px; align-items: center; }
.pill.sel.on { background: var(--o-green); color: var(--o-bg); }
.pill.solid { background: var(--o-green); color: var(--o-bg); }
.pill.ghost { background: transparent; color: var(--o-muted); }
.pill.danger { background: var(--o-red-soft); color: var(--o-red); }
.pill.stop { background: var(--o-red); color: #fff; min-width: 96px; justify-content: center; font-weight: 800; }
.timer.is-done .pill.stop { background: var(--o-ink); color: var(--o-bg); }
.pill.big { min-height: 56px; font-size: 1.15rem; padding: 12px 22px; width: 100%; justify-content: center; }
.zoom { display: block; }
.orbit.bg-transparent { background: transparent; }
.orbit.bg-image { background-size: cover; background-position: center; }
.orbit.bg-image .panel:not(.flat), .orbit.bg-image .tab { background: color-mix(in srgb, var(--o-surface) 86%, transparent); backdrop-filter: blur(8px); }
.hints { display: flex; gap: 8px; flex-wrap: wrap; }
.hint { background: var(--o-surface); box-shadow: var(--o-shadow); border-radius: 999px; padding: 8px 14px; font-weight: 700; cursor: default; }
.hint[data-act] { cursor: pointer; }
.hint.hot { background: var(--o-amber-soft); color: var(--o-amber); }
.hint.warn { background: var(--o-red-soft); color: var(--o-red); }
.hint b { font-variant-numeric: tabular-nums; }
.status-row { display: grid; grid-template-columns: repeat(auto-fill, minmax(88px, 1fr)); gap: 10px; }
.st { display: grid; justify-items: center; gap: 2px; text-align: center; }
.st-av { position: relative; }
.st-av i { position: absolute; right: -8px; bottom: -4px; font-style: normal; font-size: 1.05rem; }
.st-name { font-weight: 800; }
.post { display: grid; grid-template-columns: auto 1fr; gap: 10px; align-items: start; padding: 6px 4px; }
.post-text { font-weight: 600; }
.mood { font-size: 1.2rem; }
.meal { display: grid; grid-template-columns: 64px 1fr auto; gap: 12px; align-items: center; padding: 6px; border-radius: 16px; }
.meal.clickable { cursor: pointer; }
.meal.clickable:hover { background: var(--o-bg); }
.meal-img { width: 64px; height: 48px; border-radius: 12px; background: var(--o-green-soft) center / cover no-repeat; display: grid; place-items: center; font-size: 1.4rem; }
.meal-name { font-weight: 800; font-size: 1.05rem; }
.ingredients li.tick { cursor: pointer; align-items: center; padding: 4px 2px; border-radius: 10px; }
.ingredients li.tick .box { width: 24px; height: 24px; border-radius: 8px; font-size: 0.8rem; flex: none; }
.ingredients li.is-done span:last-child { text-decoration: line-through; color: var(--o-muted); }
.steps li.step { cursor: pointer; padding: 6px 8px; border-radius: 12px; }
.steps li.step.current { background: var(--o-green-soft); font-weight: 700; font-size: 1.08rem; }
.steps li.step.is-done { text-decoration: line-through; color: var(--o-muted); }
.ok-text { color: var(--o-green); font-weight: 800; }
.night { position: fixed; inset: 0; z-index: 20; background: #050807; color: #9fb0a6; display: grid; place-content: center;
  justify-items: center; gap: 10px; cursor: pointer; text-align: center; padding: 24px; }
.night-clock { font-size: clamp(4rem, 16vw, 11rem); font-weight: 800; color: #c9d6cf; font-variant-numeric: tabular-nums; line-height: 1; }
.night-date { font-size: 1.4rem; font-weight: 700; text-transform: capitalize; }
.night-line { font-size: 1.2rem; font-weight: 700; }
.night-hint { margin-top: 18px; font-size: 0.9rem; opacity: 0.6; }
.sep { width: 12px; }
.link { border: 0; background: none; color: var(--o-green); font-weight: 800; text-align: left; padding: 6px 8px; }
.add { display: flex; gap: 8px; }
.add input, .stack input { flex: 1; min-width: 0; font: inherit; font-size: 1.05rem; border: 2px solid var(--o-line); background: var(--o-surface); color: var(--o-ink);
  border-radius: 16px; padding: 12px 14px; min-height: 48px; box-sizing: border-box; }
.add input:focus, .stack input:focus { outline: none; border-color: var(--o-green); }
.event-form input[type="date"], .event-form input[type="time"] { flex: 0 0 auto; width: auto; }
.filters { display: grid; gap: 4px; }
.filters .sep { flex: 1; }
.day-ev { display: grid; grid-template-columns: 120px 1fr auto; gap: 12px; align-items: center; padding: 12px 14px; margin: 6px 0;
  border-radius: 16px; background: var(--o-bg); border-left: 5px solid var(--c); cursor: pointer; }
.day-ev:hover { filter: brightness(0.97); }
.day-view h4:first-child { margin-top: 0; }
.event { display: grid; grid-template-columns: 96px 1fr auto; gap: 10px; align-items: center; padding: 8px; border-radius: 14px; }
.event-time { font-weight: 800; color: var(--o-green); font-variant-numeric: tabular-nums; font-size: 0.9rem; }
.event-title { font-weight: 700; }
.item { display: grid; grid-template-columns: auto 1fr auto auto; gap: 10px; align-items: center; padding: 6px 6px 6px 10px; border-radius: 12px; cursor: pointer; min-height: 44px; transition: opacity 0.2s, background 0.2s; }
.item:hover { background: var(--o-bg); }
.box { width: 24px; height: 24px; border-radius: 50%; border: 2px solid color-mix(in srgb, var(--o-green) 70%, transparent); display: grid; place-items: center; color: var(--o-bg); font-weight: 900; font-size: 0.8rem; }
.box.on { background: var(--o-green); }
.item.is-done .item-name { text-decoration: line-through; color: var(--o-muted); }
.item-name { font-weight: 600; font-size: 0.98rem; display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; min-width: 0; }
.item-name .qty { font-size: 0.78rem; padding: 1px 8px; }
.item.is-soon { background: var(--o-green-soft); }
.soon-hint { width: 100%; font-size: 0.72rem; font-weight: 700; color: var(--o-green); }
.item-who { display: inline-flex; }
.item .icon-btn { width: 32px; height: 32px; font-size: 0.95rem; opacity: 0.6; }
.who-gets { display: grid; gap: 6px; }
.who-gets .pill { min-height: 36px; padding: 6px 12px; }
.task.duty .check { width: 32px; height: 32px; }
.pantry-tools { display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: center; }
.pantry-tools > .add { flex: 1 1 220px; }
.sort-chips { flex: 0 1 auto; align-items: center; gap: 6px; }
.pill.small { padding: 4px 10px; font-size: 0.82rem; min-height: 0; }
.step-timer { margin-left: 8px; padding: 2px 10px; font-size: 0.8rem; min-height: 0; vertical-align: middle; }
.recipe-timers { display: grid; gap: 6px; margin: 8px 0; }
.task.has-recipe .task-title::after { content: ' 📖'; }
.move-list { display: grid; gap: 2px; margin: 4px 0 8px; }
.move-row { display: grid; grid-template-columns: minmax(84px, auto) minmax(56px, auto) 1fr; gap: 10px; align-items: center; padding: 6px 10px; border-radius: 12px; background: var(--o-bg); }
.move-row > * { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.move-who { text-align: right; }
.move-amt { font-weight: 800; font-variant-numeric: tabular-nums; }
.move-amt.down { color: var(--o-red); }
.move-amt.up { color: var(--o-green); }
.move-sum { margin: 4px 0 6px; }
.med-parts { display: grid; gap: 4px; margin: 4px 0 8px; }
.med-part { display: grid; grid-template-columns: 1fr auto auto; gap: 10px; align-items: center; padding: 6px 10px; border-radius: 12px; background: var(--o-bg); }
.med-part-name { font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qty { font-weight: 800; color: var(--o-green); background: var(--o-green-soft); border-radius: 999px; padding: 2px 10px; font-size: 0.85rem; white-space: nowrap; }
.icon-btn { border: 0; background: transparent; color: var(--o-muted); font-size: 1.1rem; width: 40px; height: 40px; border-radius: 50%; }
.ranking { display: grid; gap: 6px; }
.who-btn.chosen { outline: 2px solid var(--o-green); outline-offset: -2px; }
.poll { display: grid; gap: 6px; padding: 4px 0 10px; }
.poll + .poll { border-top: 1px solid var(--o-line, rgba(127,127,127,.18)); padding-top: 10px; }
.poll.pending { opacity: .7; }
.poll-q { font-weight: 800; font-size: 1.05rem; line-height: 1.25; }
.poll-opt { position: relative; overflow: hidden; display: grid; grid-template-columns: 1fr auto auto; gap: 8px; align-items: center; min-height: 44px; padding: 6px 12px; border: 1px solid var(--o-line, rgba(127,127,127,.25)); border-radius: 14px; background: var(--o-bg); color: inherit; font: inherit; text-align: left; cursor: pointer; }
.poll-opt.lead { border-color: var(--o-green); }
.poll-bar { position: absolute; inset: 0 auto 0 0; background: var(--o-green-soft); transition: width .4s ease; }
.poll-text, .poll-voters, .poll-pct { position: relative; }
.poll-text { font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.poll-voters { display: flex; align-items: center; gap: 2px; }
.poll-voters b { font-size: .8rem; color: var(--o-muted); margin-left: 2px; }
.poll-pct { font-weight: 800; font-variant-numeric: tabular-nums; color: var(--o-green); min-width: 3ch; text-align: right; }
.rank { display: grid; grid-template-columns: 22px auto 1fr auto; gap: 10px; align-items: center; padding: 6px 4px; }
.pos { font-weight: 800; color: var(--o-muted); text-align: center; }
.rank-name { font-weight: 700; }
.rank-pts { font-weight: 800; color: var(--o-amber); font-variant-numeric: tabular-nums; }
.waste { display: flex; justify-content: space-between; gap: 8px; align-items: center; font-weight: 700; padding: 4px 8px; }
.timer { display: grid; grid-template-columns: auto 1fr auto; gap: 12px; align-items: center; background: var(--o-green-soft); border-radius: 18px; padding: 10px 12px; }
.timer.is-done { background: var(--o-amber-soft); animation: pulse 1.2s ease-in-out infinite; }
.timer-emoji { font-size: 1.8rem; }
.timer-label { font-weight: 700; }
.timer-left { font-weight: 800; font-size: 1.5rem; font-variant-numeric: tabular-nums; color: var(--o-green); }
.timer.is-done .timer-left { color: var(--o-amber); }
.timer.big .timer-left { font-size: 2.4rem; }
.timer-actions { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
@keyframes pulse { 50% { transform: scale(1.015); } }
@media (prefers-reduced-motion: reduce) { .timer.is-done { animation: none; } }
.presets { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 10px; margin: 6px 0; }
.preset { border: 0; border-radius: 18px; background: var(--o-green-soft); color: var(--o-green); font-size: 1.6rem; font-weight: 800; padding: 14px 0; display: grid; }
.preset small { font-size: 0.8rem; }
.recipes { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 14px; }
.recipe { border: 0; background: var(--o-surface); border-radius: 20px; overflow: hidden; text-align: left; padding: 0 0 12px; box-shadow: var(--o-shadow); display: grid; gap: 6px; }
.recipe-img { aspect-ratio: 4 / 3; background: var(--o-green-soft) center / cover no-repeat; display: grid; place-items: center; font-size: 2.4rem; }
.recipe-name { font-weight: 800; padding: 0 12px; line-height: 1.2; }
.recipe .chips { padding: 0 12px; }
.hero-img { aspect-ratio: 16 / 7; border-radius: 18px; background: center / cover no-repeat; }
.ingredients { margin: 4px 0; padding: 0; list-style: none; display: grid; gap: 6px; }
.ingredients li { display: flex; gap: 10px; align-items: baseline; font-weight: 600; }
.steps { margin: 4px 0 10px; padding-left: 22px; display: grid; gap: 8px; line-height: 1.45; }
.stepper { display: flex; gap: 12px; align-items: center; }
.big-num { font-size: 1.6rem; font-weight: 800; min-width: 2ch; text-align: center; }
.scrim { position: fixed; inset: 0; background: rgba(10, 16, 13, 0.45); z-index: 5; }
.sheet { position: fixed; z-index: 6; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(560px, calc(100vw - 32px));
  max-height: calc(100vh - 48px); overflow: auto; background: var(--o-surface); border-radius: 26px; padding: 22px; display: grid; gap: 10px; box-sizing: border-box; }
.sheet.wide { width: min(980px, calc(100vw - 32px)); }
.sheet-actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
.stack { display: grid; gap: 10px; }
.stack label { display: grid; gap: 4px; font-weight: 700; color: var(--o-muted); }
.who { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 12px; }
.who-btn { border: 0; background: var(--o-bg); border-radius: 20px; padding: 16px 8px; display: grid; gap: 8px; justify-items: center; font-weight: 800; font-size: 1.05rem; }
.home-grid { display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  --ha-card-border-radius: 22px; --ha-card-border-width: 0; --ha-card-box-shadow: var(--o-shadow); --ha-card-background: var(--o-surface); }
.overdue summary { list-style: none; cursor: pointer; padding: 6px 8px; }
.overdue summary::-webkit-details-marker { display: none; }
.empty { display: grid; justify-items: center; gap: 8px; padding: 28px 0; }
.stock-h { margin: 14px 4px 6px; display: flex; gap: 8px; align-items: center; }
.stock-grid { display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); }
.stock { background: var(--o-surface); border-radius: 22px; padding: 14px; box-shadow: var(--o-shadow); display: grid; gap: 8px; align-content: start; min-width: 0; }
.stock.low { box-shadow: inset 0 0 0 2px var(--o-amber), var(--o-shadow); }
.stock.empty { box-shadow: inset 0 0 0 2px var(--o-red), var(--o-shadow); }
.stock-name { font-weight: 800; font-size: 1.05rem; overflow-wrap: anywhere; }
.stock-qty { font-size: 1.4rem; font-weight: 800; color: var(--o-green); }
.stock-row { display: grid; grid-template-columns: 56px 1fr 56px; align-items: center; gap: 8px; }
.stock-btn { width: 56px; height: 56px; border-radius: 50%; border: 0; background: var(--o-green-soft); color: var(--o-green); font-size: 1.8rem; font-weight: 800; line-height: 1; cursor: pointer; }
.stock-btn:disabled { opacity: 0.35; cursor: default; }
.stock-btn:active:not(:disabled) { transform: scale(0.94); }
.stock-count { display: grid; justify-items: center; line-height: 1.1; }
.stock-count b { font-size: 2rem; }
.stock-count span { font-size: 0.8rem; color: var(--o-muted); text-align: center; }
.stock.low .stock-count b { color: var(--o-amber); }
.stock.empty .stock-count b { color: var(--o-red); }
.stock.clickable { cursor: pointer; }
.stock.clickable:hover { box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--o-green) 35%, transparent), var(--o-shadow); }
.stock-name { display: flex; justify-content: space-between; gap: 6px; }
.stock-more { color: var(--o-muted); font-weight: 400; }
.stock.med .stock-qty { font-size: 1.25rem; }
.stock-row.big { grid-template-columns: 72px 1fr 72px; margin: 6px 0; }
.stock-row.big .stock-btn { width: 72px; height: 72px; font-size: 2.2rem; }
.stock-row.big .stock-count b { font-size: 2.8rem; }
.pack-form { margin: 6px 0; }
.goal-bar { height: 10px; border-radius: 99px; background: var(--o-green-soft); overflow: hidden; }
.goal-bar span { display: block; height: 100%; border-radius: 99px; background: var(--o-green); }
.stock.goal .stock-name { align-items: baseline; }
.warn-text { color: var(--o-amber); font-weight: 700; }
.toast.link-toast { border: 0; cursor: pointer; font: inherit; display: flex; gap: 10px; align-items: center; }
.hist-chart { width: 100%; height: 120px; display: block; margin-top: 4px; }
.hist-area { fill: color-mix(in srgb, var(--o-green) 18%, transparent); }
.hist-line { fill: none; stroke: var(--o-green); stroke-width: 2.5; vector-effect: non-scaling-stroke; }
.hist-axis { display: flex; justify-content: space-between; margin-bottom: 6px; }
.hist-list { display: grid; gap: 2px; }
.hist-row { display: grid; grid-template-columns: 52px 1fr auto; grid-template-areas: "d q w" "d r r"; gap: 0 8px; align-items: center; padding: 6px 8px; border-radius: 12px; background: var(--o-bg); }
.hist-row > :nth-child(1) { grid-area: d; }
.hist-row > :nth-child(2) { grid-area: q; font-weight: 700; }
.hist-row > :nth-child(3) { grid-area: r; }
.hist-row > :nth-child(4) { grid-area: w; }
.hist-delta { font-weight: 800; font-size: 1.05rem; text-align: center; }
.hist-delta.up { color: var(--o-green); }
.hist-delta.down { color: var(--o-red); }
.pill.mini { min-height: 32px; padding: 4px 12px; font-size: 0.85rem; background: var(--o-green-soft); color: var(--o-green); }
@media (max-width: 600px) {
  .stock-grid { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
  .stock { padding: 12px; border-radius: 20px; }
  .stock-row { grid-template-columns: 44px 1fr 44px; gap: 4px; }
  .stock-btn { width: 44px; height: 44px; font-size: 1.5rem; }
  .stock-count b { font-size: 1.6rem; }
  .stock-name { font-size: 0.95rem; }
}
.empty ha-icon { --mdc-icon-size: 48px; color: var(--o-green); opacity: 0.6; }
.dot { color: var(--o-green); font-weight: 900; width: 1ch; }
.banner { margin: 0 22px; background: var(--o-amber-soft); color: var(--o-amber); border-radius: 14px; padding: 8px 12px; font-weight: 700; }
.toast { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); background: var(--o-ink); color: var(--o-bg); padding: 12px 20px; border-radius: 999px; font-weight: 700; z-index: 9; max-width: 90%; }
.toast.bad { background: var(--o-red); color: #fff; }
.tabs-lists { padding: 0 2px; }
.cal-head { display: grid; grid-template-columns: auto 1fr auto; gap: 10px; align-items: center; margin-bottom: 6px; }
.cal-title { text-align: center; text-transform: capitalize; font-size: 1.35rem; }
.cal-nav { display: flex; gap: 6px; flex-wrap: wrap; }
.cal-nav .pill { min-width: 44px; justify-content: center; }
.cal-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
.cal-dow { display: contents; }
.cal-dow span { text-align: center; font-weight: 800; color: var(--o-muted); font-size: 0.85rem; padding: 4px 0; text-transform: uppercase; }
.cal-cell { position: relative; min-height: 104px; border-radius: 14px; background: var(--o-bg); padding: 6px; display: flex; flex-direction: column; gap: 3px; cursor: pointer; min-width: 0; }
.cal-cell.other { opacity: 0.45; }
.cal-cell.today { outline: 2px solid var(--o-green); background: var(--o-green-soft); }
.cal-cell.sel { box-shadow: inset 0 0 0 2px var(--o-green); }
.cal-num { font-weight: 800; font-size: 0.95rem; }
.cal-cell.today .cal-num { color: var(--o-green); }
.cal-ev { --c: var(--o-green); font-size: 0.78rem; line-height: 1.25; padding: 2px 6px; border-radius: 7px; background: color-mix(in srgb, var(--c) 16%, transparent);
  border-left: 3px solid var(--c); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; }
.cal-ev.all { background: var(--c); color: #fff; border-left: 0; }
.cal-ev b { font-weight: 800; }
.cal-more { font-size: 0.75rem; font-weight: 800; color: var(--o-muted); padding-left: 4px; }
.cal-dot { position: absolute; top: 6px; right: 6px; font-size: 0.7rem; font-weight: 800; color: var(--o-amber); background: var(--o-amber-soft); border-radius: 999px; padding: 0 6px; }
.cal-week { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; }
.cal-wday { background: var(--o-bg); border-radius: 16px; padding: 8px 6px; display: flex; flex-direction: column; gap: 5px; min-height: 340px; min-width: 0; }
.cal-wday.today { outline: 2px solid var(--o-green); background: var(--o-green-soft); }
.cal-wday-head { display: grid; justify-items: center; cursor: pointer; padding-bottom: 4px; }
.cal-wday-head span { font-size: 0.8rem; font-weight: 800; color: var(--o-muted); text-transform: uppercase; }
.cal-wday-head b { font-size: 1.4rem; }
.cal-wday .cal-ev { white-space: normal; font-size: 0.85rem; padding: 5px 7px; }
.cal-tasks { font-size: 0.78rem; font-weight: 800; color: var(--o-amber); background: var(--o-amber-soft); border-radius: 8px; padding: 3px 7px; cursor: pointer; }
.event.clickable { cursor: pointer; }
.ev-band { height: 8px; border-radius: 999px; background: var(--c, var(--o-green)); margin-bottom: 4px; }
.row3 { display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 10px; }
.stack textarea { font: inherit; }
@media (max-width: 700px) {
  .cal-head { grid-template-columns: 1fr; } .cal-title { text-align: left; }
  .cal-cell { min-height: 64px; } .cal-cell .cal-ev { font-size: 0; padding: 0; height: 6px; border: 0; background: var(--c); }
  .cal-cell .cal-ev.all { height: 6px; }
  .cal-week { grid-template-columns: 1fr; } .cal-wday { min-height: 0; }
  .row3 { grid-template-columns: 1fr 1fr; }
}
@media (max-width: 600px) {
  .top { padding: 14px 14px 8px; } main { padding: 8px 12px 0; }
  .family { font-size: 1.35rem; } .clock { font-size: 2rem; }
  .tab span { display: none; } .tab { padding: 10px 14px; }
  .event { grid-template-columns: 76px 1fr auto; }
}
`;

// ------------------------------------------------------------------- grafischer Editor

const TAB_LABELS = {
  de: { today: 'Heute', tasks: 'Aufgaben', calendar: 'Kalender', shopping: 'Einkauf', pantry: 'Vorrat', recipes: 'Rezepte', meals: 'Essensplan', timer: 'Timer', home: 'Zuhause' },
  en: { today: 'Today', tasks: 'Tasks', calendar: 'Calendar', shopping: 'Shopping', pantry: 'Stock', recipes: 'Recipes', meals: 'Meal plan', timer: 'Timer', home: 'Home' },
};
const EDITOR_LABELS = {
  de: {
    entry_id: 'Orbit-Gruppe (nur bei mehreren)', tabs: 'Reiter (Reihenfolge per Ziehen)', start_tab: 'Startet mit',
    today: 'Bereiche auf „Heute“', show_header: 'Kopf mit Familienname, Datum und Uhr', show_clock: 'Uhr anzeigen',
    title: 'Titel statt Familienname', accent: 'Farbe', weather: 'Wetter oben', home: 'Geräte im Reiter „Zuhause“',
    theme: 'Hell oder dunkel', area_colors: 'Bereichsfarben wie in der App', font_scale: 'Schriftgröße',
    background: 'Hintergrund', background_image: 'Bild-Adresse (bei „Eigenes Bild“)', night_mode: 'Nachtmodus (gedimmt, Uhr groß)',
    night_start: 'Nacht ab (Uhr)', night_end: 'Nacht bis (Uhr)',
    show_meds: 'Medikamente im Reiter „Vorrat“ (nur die für alle freigegebenen)',
    show_meters: 'Zählerstände im Reiter „Zuhause“', show_goals: 'Sparziele im Reiter „Zuhause“',
    look: 'Aussehen', nav: 'Leiste (Bubble)', kids: 'Kinder-Ansicht für (Vornamen)', daypart: 'Morgens „Guten Morgen“, abends „Für morgen“',
    screensaver: 'Bildschirmschoner nach … Minuten (0 = aus)', screensaver_media: 'Fotos aus Medien (z. B. media-source://media_source/local/fotos)',
  },
  en: {
    entry_id: 'Orbit group (only with several)', tabs: 'Tabs (drag to reorder)', start_tab: 'Start with',
    today: 'Sections on “Today”', show_header: 'Header with family name, date and clock', show_clock: 'Show clock',
    title: 'Title instead of family name', accent: 'Color', weather: 'Weather in the header', home: 'Devices on the “Home” tab',
    theme: 'Light or dark', area_colors: 'Area colors like in the app', font_scale: 'Text size',
    background: 'Background', background_image: 'Image address (for “Own image”)', night_mode: 'Night mode (dimmed, big clock)',
    night_start: 'Night from (hour)', night_end: 'Night until (hour)',
    show_meds: 'Medicines on the “Stock” tab (only those shared with everyone)',
    show_meters: 'Meter readings on the “Home” tab', show_goals: 'Savings goals on the “Home” tab',
    look: 'Look', nav: 'Bar (bubble)', kids: 'Kids view for (first names)', daypart: 'Mornings “Good morning”, evenings “For tomorrow”',
    screensaver: 'Screensaver after … minutes (0 = off)', screensaver_media: 'Photos from Media (e.g. media-source://media_source/local/photos)',
  },
};
const CHOICES = {
  de: {
    look: [{ value: 'bubble', label: 'Bubble – runde Kacheln, Fenster von unten' }, { value: 'classic', label: 'Klassisch – Reiter oben links' }],
    nav: [{ value: 'top', label: 'Oben in der Mitte' }, { value: 'bottom', label: 'Schwebend unten' }],
    theme: [{ value: 'auto', label: 'Wie Home Assistant' }, { value: 'light', label: 'Immer hell' }, { value: 'dark', label: 'Immer dunkel' }],
    font_scale: [{ value: 'normal', label: 'Normal' }, { value: 'large', label: 'Groß' }, { value: 'xlarge', label: 'Sehr groß' }],
    background: [{ value: 'default', label: 'Orbit (hell/dunkel)' }, { value: 'transparent', label: 'Durchsichtig' }, { value: 'image', label: 'Eigenes Bild' }],
  },
  en: {
    look: [{ value: 'bubble', label: 'Bubble – rounded tiles, sheets from below' }, { value: 'classic', label: 'Classic – tabs at the top left' }],
    nav: [{ value: 'top', label: 'Top centre' }, { value: 'bottom', label: 'Floating at the bottom' }],
    theme: [{ value: 'auto', label: 'Like Home Assistant' }, { value: 'light', label: 'Always light' }, { value: 'dark', label: 'Always dark' }],
    font_scale: [{ value: 'normal', label: 'Normal' }, { value: 'large', label: 'Large' }, { value: 'xlarge', label: 'Extra large' }],
    background: [{ value: 'default', label: 'Orbit (light/dark)' }, { value: 'transparent', label: 'Transparent' }, { value: 'image', label: 'Own image' }],
  },
};
const editorLang = (hass) => (String((hass && (hass.locale?.language || hass.language)) || 'en').startsWith('de') ? 'de' : 'en');

class OrbitFamilyCardEditor extends HTMLElement {
  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (this._form) this._form.hass = hass;
    if (first && this._form) this._render();
  }

  setConfig(config) {
    this._config = { ...(config || {}) };
    this._render();
  }

  _schema() {
    const lang = editorLang(this._hass);
    const tabOptions = TABS.map(([k]) => ({ value: k, label: TAB_LABELS[lang][k] }));
    const panelOptions = TODAY_PANELS.map((k) => ({ value: k, label: PANEL_LABELS[lang][k] }));
    const single = this.single;
    const schema = [{ name: 'entry_id', selector: { config_entry: { integration: 'orbit' } } }];
    if (!single) {
      schema.push(
        { name: 'tabs', selector: { select: { multiple: true, reorder: true, mode: 'list', options: tabOptions } } },
        { name: 'start_tab', selector: { select: { mode: 'dropdown', options: tabOptions } } },
      );
    }
    if (!single || single === 'today') {
      schema.push({ name: 'today', selector: { select: { multiple: true, reorder: true, mode: 'list', options: panelOptions } } });
    }
    schema.push(
      { name: 'show_header', selector: { boolean: {} } },
      { name: 'show_clock', selector: { boolean: {} } },
      { name: 'title', selector: { text: {} } },
      { name: 'accent', selector: { color_rgb: {} } },
      { name: 'weather', selector: { entity: { domain: 'weather' } } },
      { name: 'look', selector: { select: { mode: 'dropdown', options: CHOICES[lang].look } } },
      { name: 'nav', selector: { select: { mode: 'dropdown', options: CHOICES[lang].nav } } },
      { name: 'area_colors', selector: { boolean: {} } },
      { name: 'theme', selector: { select: { mode: 'dropdown', options: CHOICES[lang].theme } } },
      { name: 'font_scale', selector: { select: { mode: 'dropdown', options: CHOICES[lang].font_scale } } },
      { name: 'background', selector: { select: { mode: 'dropdown', options: CHOICES[lang].background } } },
      { name: 'background_image', selector: { text: {} } },
      { name: 'night_mode', selector: { boolean: {} } },
      { name: 'night_start', selector: { number: { min: 0, max: 23, mode: 'box' } } },
      { name: 'night_end', selector: { number: { min: 0, max: 23, mode: 'box' } } },
      { name: 'daypart', selector: { boolean: {} } },
      { name: 'show_meds', selector: { boolean: {} } },
      { name: 'show_meters', selector: { boolean: {} } },
      { name: 'show_goals', selector: { boolean: {} } },
      { name: 'kids', selector: { text: { multiple: true } } },
      { name: 'screensaver', selector: { number: { min: 0, max: 60, mode: 'box', unit_of_measurement: 'min' } } },
      { name: 'screensaver_media', selector: { text: {} } },
    );
    if (!single || single === 'home') schema.push({ name: 'home', selector: { entity: { multiple: true } } });
    return schema;
  }

  _render() {
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (field) => EDITOR_LABELS[editorLang(this._hass)][field.name] || field.name;
      this._form.addEventListener('value-changed', (ev) => {
        const config = { ...ev.detail.value };
        for (const [k, v] of Object.entries(config)) {
          if (v === '' || v === undefined || (Array.isArray(v) && v.length === 0)) delete config[k];
        }
        this._config = config;
        this.dispatchEvent(new CustomEvent('config-changed', { detail: { config }, bubbles: true, composed: true }));
      });
      this.appendChild(this._form);
    }
    const data = {
      show_header: !this.single, show_clock: true, look: 'bubble', nav: 'top', show_meds: true, show_meters: true, show_goals: true, area_colors: true, theme: 'auto', font_scale: 'normal', background: 'default',
      night_mode: false, night_start: 22, night_end: 6, daypart: true, screensaver: 0, ...this._config,
    };
    if (!data.tabs && !this.single) data.tabs = TABS.map(([k]) => k);
    if (!data.today) data.today = [...TODAY_PANELS];
    this._form.hass = this._hass;
    this._form.data = data;
    this._form.schema = this._schema();
  }
}

// ------------------------------------------------------------------- Einzelkarten

const SINGLE_CARDS = [
  ['orbit-today-card', 'today', 'Orbit · Today', 'Events, to do today, done, shopping, points'],
  ['orbit-tasks-card', 'tasks', 'Orbit · Tasks', 'Tasks filtered by person and day, with “Who did it?”'],
  ['orbit-calendar-card', 'calendar', 'Orbit · Calendar', 'Month, week and day, add and change events'],
  ['orbit-shopping-card', 'shopping', 'Orbit · Shopping', 'Shopping lists with amounts'],
  ['orbit-pantry-card', 'pantry', 'Orbit · Stock', 'Household and kitchen stock: count with − and +, low items onto the list'],
  ['orbit-recipes-card', 'recipes', 'Orbit · Recipes', 'Recipes with servings and ingredients to the list'],
  ['orbit-meals-card', 'meals', 'Orbit · Meal plan', 'What’s for dinner – the next two weeks, recipes one tap away'],
  ['orbit-timer-card', 'timer', 'Orbit · Timer', 'Kitchen timers for the family'],
];

// ------------------------------------------------------------------- Dashboard-Vorlage

/**
 * `strategy: { type: custom:orbit }` — baut das Dashboard „Familie“ von selbst: die Familienkarte über die ganze
 * Breite; im Reiter „Zuhause“ stehen ohne eigene Angabe Heizung, Rollos und Temperaturen aus Home Assistant.
 * „Bearbeiten“ → „Kontrolle übernehmen“ macht daraus ein normales, frei änderbares Dashboard.
 */
class OrbitDashboardStrategy {
  static async generate(config, hass) {
    const { type, ...options } = config || {};
    const card = { type: 'custom:orbit-family-card', ...options };
    if (!card.home && hass && hass.states) {
      const ids = Object.keys(hass.states);
      const pick = (prefix, max, extra = () => true) => ids.filter((id) => id.startsWith(prefix) && extra(hass.states[id])).slice(0, max);
      card.home = [
        ...pick('sensor.', 4, (st) => st.attributes.device_class === 'temperature' && !/battery|cpu|processor/i.test(st.entity_id)),
        ...pick('climate.', 4),
        ...pick('cover.', 8),
      ];
    }
    if (!card.weather && hass && hass.states) {
      const w = Object.keys(hass.states).find((id) => id.startsWith('weather.'));
      if (w) card.weather = w;
    }
    const title = editorLang(hass) === 'de' ? 'Familie' : 'Family';
    return {
      title,
      views: [{ title, path: 'familie', icon: 'mdi:account-group', type: 'panel', cards: [card] }],
    };
  }
}

/**
 * Hat ein Admin beim Einrichten „Dashboard „Familie“ anlegen“ angehakt (Standard: aus), legt die Seite (bei Admins,
 * einmal) das Dashboard „Familie“ an — über die normale Schnittstelle von Home Assistant. Ohne Häkchen wird nichts
 * angelegt. Löscht man es, kommt es nicht wieder (die Integration merkt sich das).
 */
async function ensureFamilyDashboard() {
  for (let i = 0; i < 60; i++) {
    const ha = document.querySelector('home-assistant');
    const hass = ha && ha.hass;
    if (hass && hass.user && hass.connection) {
      if (!hass.user.is_admin) return;
      try {
        const state = await hass.callWS({ type: 'orbit/dashboard_state' });
        // Nur wenn beim Einrichten „Dashboard „Familie“ anlegen“ angehakt wurde (Standard: aus).
        if (!state.entries || !state.wanted || state.done) return;
        const list = await hass.callWS({ type: 'lovelace/dashboards/list' });
        if (!list.some((d) => d.url_path === 'dashboard-familie')) {
          await hass.callWS({
            type: 'lovelace/dashboards/create', url_path: 'dashboard-familie', title: editorLang(hass) === 'de' ? 'Familie' : 'Family',
            icon: 'mdi:account-group', mode: 'storage', show_in_sidebar: true, require_admin: false,
          });
          await hass.callWS({ type: 'lovelace/config/save', url_path: 'dashboard-familie', config: { strategy: { type: 'custom:orbit' } } });
          console.info('Orbit: Dashboard „Familie“ angelegt');
        }
        await hass.callWS({ type: 'orbit/dashboard_state', done: true });
      } catch (err) {
        console.warn('Orbit: Dashboard nicht angelegt', err);
      }
      return;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
}

if (!customElements.get('orbit-family-card')) {
  customElements.define('orbit-family-card', OrbitFamilyCard);
  customElements.define('orbit-family-card-editor', OrbitFamilyCardEditor);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: 'orbit-family-card',
    name: 'Orbit Family',
    description: 'Family screen: today, tasks, calendar, shopping, recipes, timers and home.',
    preview: false,
  });
  for (const [tag, tab, name, description] of SINGLE_CARDS) {
    customElements.define(tag, class extends OrbitFamilyCard {
      static get fixedTab() {
        return tab;
      }
    });
    window.customCards.push({ type: tag, name, description, preview: false });
  }
  if (!customElements.get('ll-strategy-dashboard-orbit')) {
    customElements.define('ll-strategy-dashboard-orbit', class extends HTMLElement {
      static generate(config, hass) {
        return OrbitDashboardStrategy.generate(config, hass);
      }

      // „Dashboard bearbeiten“ zeigt denselben Editor wie die Karte — ohne „Kontrolle übernehmen“.
      static async getConfigElement() {
        return document.createElement('orbit-family-card-editor');
      }
    });
  }
  if (!window.location.pathname.startsWith('/auth')) ensureFamilyDashboard();
  // Nunito wie in der App — liegt in der Integration selbst (SIL Open Font License, siehe NUNITO-OFL.txt): Das Tablet
  // lädt nichts von fremden Servern.
  if (!document.getElementById('orbit-font')) {
    const style = document.createElement('style');
    style.id = 'orbit-font';
    style.textContent = "@font-face { font-family: 'Nunito'; font-style: normal; font-weight: 200 1000; font-display: swap;" +
      " src: url('/orbit_static/nunito-latin.woff2') format('woff2'); }";
    document.head.appendChild(style);
  }
  console.info(`%c ORBIT %c Familienkarte ${VERSION}`, 'background:#236b4e;color:#fff;border-radius:4px;padding:2px 6px', '');
}
