# 4 · Entities and automations

Besides the cards, the integration creates regular Home Assistant entities. `<group>` stands for your group name as
it appears in Home Assistant (e.g. `smith_family`). Entity names follow the language Home Assistant had when the
integration was added; the German equivalents are shown in brackets.

## Entities

| Entity | Content |
|---|---|
| `calendar.<group>_calendar` (`_kalender`) | Family calendar (series, birthdays, holidays, subscribed calendars); add events |
| `todo.<group>_tasks` (`_tatigkeiten`) | Open tasks (up to one week ahead): today, overdue, the next days |
| `todo.<group>_tasks_<person>` | The same per person – ticking off books the points for this person |
| `todo.<group>_<list>` | Every list (shopping, drugstore, packing …); amount in the description |
| `sensor.<group>_due_today` (`_heute_fallig`) | Number due today; attribute `tasks` with title, person, points |
| `sensor.<group>_overdue` (`_uberfallig`) | Number overdue |
| `sensor.<group>_done_today` (`_heute_erledigt`) | Number done today; attribute `tasks` with title, who, time |
| `sensor.<group>_events_today` (`_termine_heute`) | Number of events today; attribute `events` |
| `sensor.<group>_next_event` (`_nachster_termin`) | Time of the next event; attributes `title`, `location` |
| `sensor.<group>_next_bin_collection` (`_nachste_mullabfuhr`) | Next collection day; attribute `bins` with bin, days, whose turn |
| `sensor.<group>_points_<person>` (`_punkte_<person>`) | Points per person |
| `sensor.<group>_<list>_open` (`_<list>_offen`) | Open items per list; attribute `items` |
| `sensor.<group>_running_timers` (`_laufende_timer`) | Number of running timers; attribute `timers` |

## Actions

| Action | Fields |
|---|---|
| `orbit.add_task` | `title`, optional `assignee` (name), `due` (`2026-12-24` or a date-time), `points`, `description` |
| `orbit.complete_task` | `task` (title or id), optional `by` (who did it) |
| `orbit.add_event` | `title`, `start`, optional `end`, `all_day`, `location`, `description` |
| `orbit.start_timer` | `minutes`, optional `label` (e.g. pasta), `emoji`, `notify` (names; empty: everyone) |
| `orbit.refresh` | fetches the latest state immediately |

Lists work with the standard Home Assistant actions: `todo.add_item`, `todo.update_item`, `todo.remove_item`.

## Voice with Assist

See [6 · Voice](6-voice.md) – questions like “What’s on today?”, kitchen timers and ticking off tasks by voice,
all local on a Raspberry Pi.

## Examples

**Washing machine finished → task for Mia**

```yaml
alias: Hang up the laundry
triggers:
  - trigger: state
    entity_id: sensor.washing_machine_status
    to: finished
actions:
  - action: orbit.add_task
    data:
      title: Hang up the laundry
      assignee: Mia
      due: "{{ now().date() }}"
      points: 3
```

**Evening reminder when tasks are still open**

```yaml
alias: Open tasks in the evening
triggers:
  - trigger: time
    at: "19:00:00"
conditions:
  - condition: numeric_state
    entity_id: sensor.smith_family_due_today
    above: 0
actions:
  - action: notify.mobile_app_tablet
    data:
      message: >-
        Still open: {{ state_attr('sensor.smith_family_due_today', 'tasks') | map(attribute='title') | join(', ') }}
```

**Milk on the shopping list when the fridge sensor says so**

```yaml
actions:
  - action: todo.add_item
    target:
      entity_id: todo.smith_family_shopping
    data:
      item: Milk
      description: 2 l
```

Next: [5 · Kitchen tablet, help and privacy](5-tablet-and-help.md)
