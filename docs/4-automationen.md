# 4 · Entitäten und Automationen

Neben den Karten legt die Integration ganz normale Home-Assistant-Entitäten an. `<gruppe>` steht für deinen
Gruppennamen, so wie er in Home Assistant erscheint (z. B. `familie_mueller`).

## Entitäten

| Entität | Inhalt |
|---|---|
| `calendar.<gruppe>_kalender` | Familienkalender (Serien, Geburtstage, Feiertage, abonnierte Kalender); Termine anlegen |
| `todo.<gruppe>_tatigkeiten` | Offene Aufgaben (bis eine Woche voraus): heute, überfällig, die nächsten Tage |
| `todo.<gruppe>_tatigkeiten_<person>` | Dasselbe je Person – Abhaken bucht die Punkte für diese Person |
| `todo.<gruppe>_<liste>` | Jede Liste (Einkauf, Drogerie, Packliste …); Menge in der Beschreibung |
| `sensor.<gruppe>_heute_fallig` | Anzahl heute fällig; Attribut `tasks` mit Titel, Person, Punkten |
| `sensor.<gruppe>_uberfallig` | Anzahl überfällig |
| `sensor.<gruppe>_heute_erledigt` | Anzahl heute erledigt; Attribut `tasks` mit Titel, wer, Uhrzeit |
| `sensor.<gruppe>_termine_heute` | Anzahl Termine heute; Attribut `events` |
| `sensor.<gruppe>_nachster_termin` | Zeitpunkt des nächsten Termins; Attribute `title`, `location` |
| `sensor.<gruppe>_nachste_mullabfuhr` | Nächster Abholtag; Attribut `bins` mit Tonne, Tagen, wer dran ist |
| `sensor.<gruppe>_punkte_<person>` | Punktestand je Person |
| `sensor.<gruppe>_<liste>_offen` | Offene Artikel je Liste; Attribut `items` |
| `sensor.<gruppe>_laufende_timer` | Anzahl laufender Timer; Attribut `timers` |

Die Namen erscheinen in der Sprache, die Home Assistant beim Einrichten hatte (auf Englisch z. B.
`sensor.<gruppe>_due_today`).

## Dienste (Aktionen)

| Aktion | Felder |
|---|---|
| `orbit.add_task` | `title`, optional `assignee` (Name), `due` (`2026-12-24` oder Zeitpunkt), `points`, `description` |
| `orbit.complete_task` | `task` (Titel oder Kennung), optional `by` (wer es gemacht hat) |
| `orbit.add_event` | `title`, `start`, optional `end`, `all_day`, `location`, `description` |
| `orbit.refresh` | holt sofort den neuesten Stand |

Für Listen gelten die normalen Aktionen von Home Assistant: `todo.add_item`, `todo.update_item`, `todo.remove_item`.

## Beispiele

**Waschmaschine fertig → Aufgabe für Mia**

```yaml
alias: Wäsche aufhängen
triggers:
  - trigger: state
    entity_id: sensor.waschmaschine_status
    to: fertig
actions:
  - action: orbit.add_task
    data:
      title: Wäsche aufhängen
      assignee: Mia
      due: "{{ now().date() }}"
      points: 3
```

**Abends erinnern, wenn noch Aufgaben offen sind**

```yaml
alias: Offene Aufgaben am Abend
triggers:
  - trigger: time
    at: "19:00:00"
conditions:
  - condition: numeric_state
    entity_id: sensor.familie_mueller_heute_fallig
    above: 0
actions:
  - action: notify.mobile_app_tablet
    data:
      message: >-
        Noch offen: {{ state_attr('sensor.familie_mueller_heute_fallig', 'tasks') | map(attribute='title') | join(', ') }}
```

**Milch auf die Einkaufsliste, wenn der Kühlschrank-Sensor es meldet**

```yaml
actions:
  - action: todo.add_item
    target:
      entity_id: todo.familie_mueller_einkauf
    data:
      item: Milch
      description: 2 l
```

Weiter: [5 · Küchen-Tablet, Hilfe und Datenschutz](5-tablet-und-hilfe.md)
