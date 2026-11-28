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
 *   tabs: [today, tasks, calendar, shopping, recipes, timer, home]   # welche Reiter, in welcher Reihenfolge
 *   start_tab: today
 *   today: [events, tasks, done, shopping, timers, points, waste]     # Bereiche auf „Heute“
 *   show_header: true      # Familienname, Datum, Uhr
 *   show_clock: true
 *   title: …               # statt des Familiennamens
 *   accent: '#236b4e'      # Farbe (Standard: Orbit-Grün)
 *
 * Alles lässt sich auch im grafischen Editor einstellen. Einzelkarten: orbit-today-card, orbit-tasks-card,
 * orbit-calendar-card, orbit-shopping-card, orbit-recipes-card, orbit-timer-card. Dashboard-Vorlage:
 * `strategy: { type: custom:orbit }` (baut die Seite „Familie“ von selbst).
 */

const VERSION = '1.4.0';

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
};

const PALETTE = ['#2e7d32', '#1565c0', '#c2185b', '#ef6c00', '#6a1b9a', '#00838f', '#5d4037', '#ad1457'];
const TIMER_PRESETS = [1, 3, 5, 8, 10, 12, 15, 20, 30, 45, 60];
const TIMER_LABELS = [
  ['Nudeln', 'Pasta', '🍝'], ['Eier', 'Eggs', '🥚'], ['Pizza', 'Pizza', '🍕'], ['Kuchen', 'Cake', '🎂'],
  ['Tee', 'Tea', '🍵'], ['Reis', 'Rice', '🍚'], ['Pause', 'Break', '⏸️'],
];
const TABS = [
  ['today', 'mdi:home-heart'], ['tasks', 'mdi:checkbox-marked-circle-outline'], ['calendar', 'mdi:calendar-month'],
  ['shopping', 'mdi:cart-outline'], ['recipes', 'mdi:silverware-fork-knife'], ['timer', 'mdi:timer-outline'],
  ['home', 'mdi:home-thermometer-outline'],
];

const TODAY_PANELS = ['events', 'tasks', 'done', 'shopping', 'timers', 'points', 'waste'];
const PANEL_LABELS = {
  de: {
    events: 'Termine', tasks: 'Heute zu tun', done: 'Heute erledigt', shopping: 'Einkaufsliste', timers: 'Timer',
    points: 'Punkte', waste: 'Müllabfuhr',
  },
  en: {
    events: 'Events', tasks: 'To do today', done: 'Done today', shopping: 'Shopping list', timers: 'Timers',
    points: 'Points', waste: 'Bin collection',
  },
};

function accentColor(value) {
  if (Array.isArray(value) && value.length === 3) return `rgb(${value.map((v) => Number(v) || 0).join(',')})`;
  if (typeof value === 'string' && /^(#[0-9a-f]{3,8}|rgb\(|hsl\()/i.test(value.trim())) return value.trim();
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
      newTaskFor: [], newTaskDay: 'today', inputs: {}, taskWho: '', taskWhen: 'all',
    };
    const start = this._config.start_tab && this._tabs.includes(this._config.start_tab) ? this._config.start_tab : this._tabs[0];
    if (!this._ui.tab || !this._tabs.includes(this._ui.tab) || before.start_tab !== this._config.start_tab) this._ui.tab = start;
    this._homeCards = null;
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this._render();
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
      if (okText) this._toast(okText);
      return res;
    } catch (err) {
      this._busy = false;
      this._toast(`${this.t('error')}: ${err && err.message ? err.message : err}`, true);
      return null;
    }
  }

  async _ws(type, extra = {}) {
    const msg = { type, ...extra };
    if (this._entryId) msg.entry_id = this._entryId;
    return this._hass.callWS(msg);
  }

  _toast(text, bad = false) {
    this._ui.toast = { text, bad };
    this._render();
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this._ui.toast = null;
      this._render();
    }, 2600);
  }

  // ----------------------------------------------------------------- Hilfen

  get _members() {
    return (this._state && this._state.members) || [];
  }

  _member(id) {
    return this._members.find((m) => m.id === id);
  }

  _color(id) {
    const m = this._member(id);
    if (m && m.color) return m.color;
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

  _taskRow(t, { showWho = true, compact = false } = {}) {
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
    const subs = t.subtasks || [];
    if (subs.length) chips.push(`<span class="chip">${subs.filter((s) => s.done).length}/${subs.length}</span>`);
    const who = showWho
      ? (t.assignees && t.assignees.length
          ? t.assignees.map((a) => this._avatar(a, 24)).join('')
          : `<span class="all">${esc(this.t('everyone'))}</span>`)
      : '';
    return `<div class="task ${done ? 'is-done' : ''} ${compact ? 'compact' : ''}" data-act="open-task" data-id="${esc(t.id)}">
      <button class="check ${done ? 'on' : ''}" data-act="${done ? 'reopen' : 'complete'}" data-id="${esc(t.id)}" aria-label="${esc(done ? this.t('reopen') : this.t('mark_done'))}">${done ? '✓' : ''}</button>
      <div class="task-main"><div class="task-title">${esc(t.title)}</div><div class="chips">${chips.join('')}</div></div>
      <div class="task-who">${who}</div>
    </div>`;
  }

  _eventRow(e) {
    const time = e.allDay ? this.t('all_day') : `${this._fmtTime(e.start)}–${this._fmtTime(e.end)}`;
    const icon = e.birthday && !e.title.includes('🎂') ? '🎂 ' : e.holiday ? '🎉 ' : '';
    const people = (e.persons || []).map((p) => this._avatar(p, 20)).join('');
    return `<div class="event"><div class="event-time">${esc(time)}</div>
      <div class="event-main"><div class="event-title">${icon}${esc(e.title)}</div>${e.location ? `<div class="muted small">📍 ${esc(e.location)}</div>` : ''}</div>
      <div class="task-who">${people}</div></div>`;
  }

  _itemRow(list, i) {
    return `<div class="item ${i.checked ? 'is-done' : ''}" data-act="toggle-item" data-list="${esc(list.id)}" data-id="${esc(i.id)}" data-checked="${i.checked ? 1 : 0}">
      <span class="box ${i.checked ? 'on' : ''}">${i.checked ? '✓' : ''}</span>
      <span class="item-name">${esc(i.name)}</span>
      ${i.quantity ? `<span class="qty">${esc(i.quantity)}</span>` : ''}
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
        <button class="pill ghost" data-act="timer-stop" data-id="${esc(tm.id)}">${esc(done ? this.t('remove') : this.t('stop'))}</button>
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
        const tomorrow = this._eventsOn(addDays(this._today, 1));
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
      done: () => (done.length ? `<section class="panel"><h3>${esc(this.t('done_today'))} <span class="count ok">${done.length}</span></h3>${done.slice(0, 8).map((t) => this._taskRow(t, { compact: true })).join('')}</section>` : ''),
      shopping: () => (list ? `<section class="panel"><h3>${esc(list.name)} <span class="count">${list.items.filter((i) => !i.checked).length}</span></h3>
        ${this._addItemForm(list)}
        ${list.items.filter((i) => !i.checked).slice(0, 8).map((i) => this._itemRow(list, i)).join('') || `<p class="muted">${esc(this.t('no_items'))}</p>`}</section>` : ''),
      timers: () => (timers.length ? `<section class="panel"><h3>${esc(this.t('timer'))}</h3>${timers.map((tm) => this._timerCard(tm)).join('')}</section>` : ''),
      points: () => {
        if (s.family && s.family.pointsEnabled === false) return '';
        const ranking = [...this._members].sort((a, b) => b.points - a.points);
        return `<section class="panel"><h3>${esc(this.t('points'))}</h3><div class="ranking">${ranking.map((m, i) => `<div class="rank"><span class="pos">${i + 1}</span>${this._avatar(m.id, 32)}<span class="rank-name">${esc(m.name)}</span><span class="rank-pts">${m.points.toLocaleString(this._locale())}</span></div>`).join('')}</div></section>`;
      },
      waste: () => (s.waste && s.waste.length ? `<section class="panel"><h3>${esc(this.t('waste'))}</h3>${s.waste.slice(0, 4).map((w) => `<div class="waste"><span>${esc(w.emoji)} ${esc(w.name)}</span><span class="chip ${w.next === addDays(this._today, 1) ? 'now' : ''}">${esc(this._relDay(w.next))}${w.assigneeName ? ` · ${esc(w.assigneeName)}` : ''}</span></div>`).join('')}</section>` : ''),
    };
    return `<div class="grid three masonry">${this._todayPanels.map((k) => panels[k]()).join('')}</div>`;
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
    return `<div class="chips wrap tabs-lists">${lists.map((l) => `<button class="pill sel ${l.id === list.id ? 'on' : ''}" data-act="list" data-id="${esc(l.id)}">${esc(l.icon || (l.kind === 'shopping' ? '🛒' : '📝'))} ${esc(l.name)} <span class="count">${l.items.filter((i) => !i.checked).length}</span></button>`).join('')}</div>
      <div class="grid two">
        <section class="panel">${this._addItemForm(list)}
          ${open.map((i) => this._itemRow(list, i)).join('') || `<p class="muted big-empty">${esc(this.t('no_items'))}</p>`}</section>
        <section class="panel"><h3>${esc(this.t('in_cart'))} <span class="count">${checked.length}</span></h3>
          ${checked.map((i) => this._itemRow(list, i)).join('')}
          ${checked.length ? `<button class="pill ghost" data-act="clear-checked" data-list="${esc(list.id)}">${esc(this.t('clear_checked'))}</button>` : ''}</section>
      </div>`;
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
        <div class="presets">${TIMER_PRESETS.map((m) => `<button class="preset" data-act="timer-start" data-min="${m}">${m}<small>${esc(this.t('min'))}</small></button>`).join('')}</div>
        <form class="add" data-form="timer"><input id="in-timer-min" type="number" min="1" max="1440" placeholder="${esc(this.t('custom'))} (${esc(this.t('min'))})"><button class="pill solid" type="submit">${esc(this.t('start'))}</button></form>
      </section></div>`;
  }

  _viewHome() {
    const has = (this._config.home && this._config.home.length) || (this._config.home_cards && this._config.home_cards.length);
    if (!has) return `<section class="panel"><p class="muted">${esc(this.t('home_hint'))}</p></section>`;
    return '<div class="home-grid" id="home-grid"></div>';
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
    return `${img ? `<div class="hero-img" style="background-image:url('${esc(img)}')"></div>` : ''}
      <h2>${esc(r.name)}</h2>
      <div class="chips">${r.prepTimeMinutes ? `<span class="chip">⏱ ${r.prepTimeMinutes} ${esc(this.t('minutes_short'))}</span>` : ''}${r.caloriesPerServing ? `<span class="chip">${r.caloriesPerServing} kcal</span>` : ''}${r.createdByName ? `<span class="chip">${esc(this.t('by'))} ${esc(r.createdByName)}</span>` : ''}</div>
      ${r.description ? `<p class="muted">${esc(r.description)}</p>` : ''}
      <div class="grid two recipe-body"><div>
        <h4>${esc(this.t('ingredients'))}</h4>
        <div class="stepper"><button class="pill" data-act="servings" data-delta="-1">−</button><span class="big-num">${servings}</span><span class="muted">${esc(this.t('servings'))}</span><button class="pill" data-act="servings" data-delta="1">+</button></div>
        <ul class="ingredients">${r.ingredients.map((i) => `<li>${i.quantity ? `<span class="qty">${esc(scaleQty(i.quantity, factor))}</span>` : '<span class="dot">•</span>'} ${esc(i.name)}</li>`).join('')}</ul>
        ${lists.length ? `<h4>🛒 ${esc(this.t('to_shopping'))}</h4><div class="chips wrap">${lists.map((l) => `<button class="pill" data-act="recipe-to-list" data-id="${esc(r.id)}" data-list="${esc(l.id)}" data-servings="${servings}">+ ${esc(l.name)}</button>`).join('')}</div>` : ''}
      </div><div>
        <h4>${esc(this.t('steps'))}</h4>
        <ol class="steps">${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
        ${r.prepTimeMinutes ? `<button class="pill solid" data-act="timer-start" data-min="${r.prepTimeMinutes}" data-label="${esc(r.name)}" data-emoji="🍳">⏲️ ${esc(this.t('start_timer'))}: ${r.prepTimeMinutes} ${esc(this.t('min'))}</button>` : ''}
      </div></div>
      <div class="sheet-actions"><button class="pill ghost" data-act="close">${esc(this.t('close'))}</button></div>`;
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
    const tabs = this._tabs.length > 1
      ? `<nav class="tabs">${this._tabs.map((k) => `<button class="tab ${this._ui.tab === k ? 'on' : ''}" data-act="tab" data-tab="${k}"><ha-icon icon="${icons[k]}"></ha-icon><span>${esc(this.t(k))}</span></button>`).join('')}</nav>`
      : '';
    if (!this._showHeader) return `<header class="top bare">${tabs}</header>`;
    const name = this._config.title || (s ? s.family.name : 'Orbit');
    const clock = this._config.show_clock === false ? '' : `<div class="clock" data-clock>${esc(now.toLocaleTimeString(this._locale(), { hour: '2-digit', minute: '2-digit' }))}</div>`;
    return `<header class="top">
      <div class="brand"><div class="family">${esc(name)}</div>
        <div class="date">${esc(now.toLocaleDateString(this._locale(), { weekday: 'long', day: 'numeric', month: 'long' }))} ${weather}</div></div>
      ${clock}${tabs}
    </header>`;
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
        home: () => this._viewHome(),
      };
      body = (views[this._ui.tab] || views.today)();
    }
    const dark = !!(this._hass && this._hass.themes && this._hass.themes.darkMode);
    const accent = accentColor(this._config.accent);
    root.innerHTML = `<style>${STYLE}</style><ha-card class="orbit ${dark ? 'dark' : ''} ${this.constructor.fixedTab ? 'single' : ''}" ${accent ? `style="--o-green:${esc(accent)}"` : ''}>
      ${this._header()}
      ${this._stale ? `<div class="banner">${esc(this.t('stale'))}</div>` : ''}
      <main>${body}</main>${this._sheet()}
      ${this._ui.toast ? `<div class="toast ${this._ui.toast.bad ? 'bad' : ''}">${esc(this._ui.toast.text)}</div>` : ''}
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
    if (this._ui.tab === 'home') this._mountHome();
  }

  _wire() {
    this._wired = true;
    const root = this.shadowRoot;
    root.addEventListener('click', (ev) => this._onClick(ev));
    root.addEventListener('submit', (ev) => this._onSubmit(ev));
    root.addEventListener('input', (ev) => {
      const el = ev.target;
      if (el && el.id) this._ui.inputs[el.id] = el.value;
      if (el && el.id === 'in-recipe') {
        clearTimeout(this._searchTimer);
        this._searchTimer = setTimeout(() => this._render(), 250);
      }
    });
  }

  _onTick() {
    const root = this.shadowRoot;
    if (!root) return;
    const clock = root.querySelector('[data-clock]');
    if (clock) clock.textContent = new Date().toLocaleTimeString(this._locale(), { hour: '2-digit', minute: '2-digit' });
    root.querySelectorAll('[data-ends]').forEach((el) => {
      const ends = Date.parse(el.dataset.ends);
      if (ends <= Date.now()) {
        if (!el.dataset.rang) {
          el.dataset.rang = '1';
          el.textContent = this.t('finished');
          el.closest('.timer') && el.closest('.timer').classList.add('is-done');
          this._chime(el.dataset.ends);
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
        this._ui.sheet = null;
        this._render();
        break;
      case 'close':
        this._ui.sheet = null;
        this._ui.servings = null;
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
        const t = this._task(d.task);
        this._ui.sheet = null;
        this._render();
        await this._act('complete_task', { task_id: d.task, by: d.id }, `✓ ${t ? t.title : ''}`);
        break;
      }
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
      case 'toggle-item':
        if (ev.target.closest('[data-act="edit-item"]')) break;
        await this._act('update_item', { list_id: d.list, item_id: d.id, checked: d.checked !== '1' });
        break;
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
        this._ui.sheet = { kind: 'recipe', recipe: d.id };
        this._ui.servings = null;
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
        const label = d.label || this._ui.inputs['in-timer-label'] || '';
        const emoji = d.emoji || this._ui.timerEmoji || '⏲️';
        this._ui.sheet = null;
        this._ui.tab = 'timer';
        this._render();
        await this._act('start_timer', { seconds: Number(d.min) * 60, label, emoji }, `⏲️ ${d.min} ${this.t('min')}`);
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
      await this._act('start_timer', { seconds: Math.round(min * 60), label: this._ui.inputs['in-timer-label'] || '', emoji: this._ui.timerEmoji || '⏲️' }, `⏲️ ${min} ${this.t('min')}`);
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
.item { display: grid; grid-template-columns: auto 1fr auto auto; gap: 12px; align-items: center; padding: 10px 8px; border-radius: 14px; cursor: pointer; min-height: 48px; }
.item:hover { background: var(--o-bg); }
.box { width: 30px; height: 30px; border-radius: 10px; border: 2.5px solid var(--o-green); display: grid; place-items: center; color: var(--o-bg); font-weight: 900; }
.box.on { background: var(--o-green); }
.item.is-done .item-name { text-decoration: line-through; color: var(--o-muted); }
.item-name { font-weight: 700; font-size: 1.05rem; }
.qty { font-weight: 800; color: var(--o-green); background: var(--o-green-soft); border-radius: 999px; padding: 2px 10px; font-size: 0.85rem; white-space: nowrap; }
.icon-btn { border: 0; background: transparent; color: var(--o-muted); font-size: 1.1rem; width: 40px; height: 40px; border-radius: 50%; }
.ranking { display: grid; gap: 6px; }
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
  de: { today: 'Heute', tasks: 'Aufgaben', calendar: 'Kalender', shopping: 'Einkauf', recipes: 'Rezepte', timer: 'Timer', home: 'Zuhause' },
  en: { today: 'Today', tasks: 'Tasks', calendar: 'Calendar', shopping: 'Shopping', recipes: 'Recipes', timer: 'Timer', home: 'Home' },
};
const EDITOR_LABELS = {
  de: {
    entry_id: 'Orbit-Gruppe (nur bei mehreren)', tabs: 'Reiter (Reihenfolge per Ziehen)', start_tab: 'Startet mit',
    today: 'Bereiche auf „Heute“', show_header: 'Kopf mit Familienname, Datum und Uhr', show_clock: 'Uhr anzeigen',
    title: 'Titel statt Familienname', accent: 'Farbe', weather: 'Wetter oben', home: 'Geräte im Reiter „Zuhause“',
  },
  en: {
    entry_id: 'Orbit group (only with several)', tabs: 'Tabs (drag to reorder)', start_tab: 'Start with',
    today: 'Sections on “Today”', show_header: 'Header with family name, date and clock', show_clock: 'Show clock',
    title: 'Title instead of family name', accent: 'Color', weather: 'Weather in the header', home: 'Devices on the “Home” tab',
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
    const data = { show_header: !this.single, show_clock: true, ...this._config };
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
  ['orbit-calendar-card', 'calendar', 'Orbit · Calendar', 'Month and week, add and change events'],
  ['orbit-shopping-card', 'shopping', 'Orbit · Shopping', 'Shopping lists with amounts'],
  ['orbit-recipes-card', 'recipes', 'Orbit · Recipes', 'Recipes with servings and ingredients to the list'],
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
 * Nach dem Einrichten der Integration legt die Seite (bei Admins, einmal) das Dashboard „Familie“ an — über die
 * normale Schnittstelle von Home Assistant. Löscht man es, kommt es nicht wieder (die Integration merkt sich das).
 */
async function ensureFamilyDashboard() {
  for (let i = 0; i < 60; i++) {
    const ha = document.querySelector('home-assistant');
    const hass = ha && ha.hass;
    if (hass && hass.user && hass.connection) {
      if (!hass.user.is_admin) return;
      try {
        const state = await hass.callWS({ type: 'orbit/dashboard_state' });
        if (!state.entries || state.done) return;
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
