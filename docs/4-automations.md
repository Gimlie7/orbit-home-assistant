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
| `sensor.<group>_stock_running_low` (`_vorrat_knapp`) | Number of stock items running low or used up; attribute `items` with name, amount, `on_list` |
| `sensor.<group>_meter_<name>` (`_zahler_<name>`) | Last meter reading (electricity, water, gas, heat). In kWh or m³ it can be used in the Energy dashboard; attributes `last_reading`, `per_day`, `per_year`, `cost_per_year_eur` |
| `sensor.<group>_savings_goal_<name>` (`_sparziel_<name>`) | Savings goal in percent; attributes `saved_eur`, `target_eur`, `due`, `days_left`, `next_step` |

## Actions

| Action | Fields |
|---|---|
| `orbit.add_task` | `title`, optional `assignee` (name), `due` (`2026-12-24` or a date-time), `points`, `description` |
| `orbit.complete_task` | `task` (title or id), optional `by` (who did it) |
| `orbit.add_event` | `title`, `start`, optional `end`, `all_day`, `location`, `description` |
| `orbit.start_timer` | `minutes`, optional `label` (e.g. pasta), `emoji`, `notify` (names; empty: everyone) |
| `orbit.get_tasks` | optional `person` (name or `person.…`), `day` (`today`, `tomorrow`, `overdue`, `today_and_overdue`, `all`) → response `tasks`, `count`, `titles` |
| `orbit.briefing` | `day` (`today`/`tomorrow`), optional `language` → response `text`, e.g. “Today: 9:00 dentist. 3 tasks: … Dinner is lasagne.” |
| `orbit.set_status` | `person`, `status` (`home`, `away`, `late`, `none`) |
| `orbit.adjust_stock` | `item` (name in the stock, a part is enough), `amount` (default −1) or `set`, optional `threshold` (ask from this number), `to_list` (`ask`, `auto`, `never`), `list` → response `quantity`, `count`, `ask` (now ask whether it should go on the list), `added_to_list` |
| `orbit.stock_to_list` | `item`, optional `list` – puts it on a shopping list, linked: ticking it off fills the stock up |
| `orbit.add_meter_reading` | `meter` (name in Orbit, a part is enough), `value`, optional `at` – a second value on the same day replaces the first; below the last reading is refused → response `value`, `unit`, `per_year` |
| `orbit.refresh` | fetches the latest state immediately |

Lists work with the standard Home Assistant actions: `todo.add_item`, `todo.update_item`, `todo.remove_item`.

## Triggers without YAML

In the automation editor choose **+ Add trigger → Device → your Orbit group** and pick what should happen:

| Trigger | Details in `trigger.event.data` |
|---|---|
| Task done | `title`, `by` (who), `points` |
| New task | `title`, `due`, `assignees` |
| Something put on a list | `list`, `item`, `quantity` |
| Something ticked off a list | `list`, `item` |
| Timer started | `label`, `emoji`, `minutes`, `ends_at` |
| Timer finished | `label`, `emoji`, `minutes`, `notify` (who gets the message) |
| Someone changed their status | `member`, `status` (`home`/`away`/`late`/empty), `old_status` |
| New pinboard message | `author`, `text` |
| Stock running low or used up | `item`, `count`, `quantity`, `min`, `empty`, `on_list` |

Behind them is the event `orbit_event` with a `type` (`task_completed`, `task_added`, `item_added`, `item_checked`,
`timer_started`, `timer_finished`, `status_changed`, `wall_post`, `stock_low`) – usable in YAML as an event trigger
too. Changes
from the app arrive within 30 seconds (at night and when nobody is home within the slow interval); “Timer finished”
comes to the second.

## Ready-made blueprints

Import with one click, then **Create automation** and fill in the fields:

| Blueprint | What it does | |
|---|---|---|
| **Timer finished → light and announcement** | Lights blink, voice speakers say “Pasta timer is done.” | [![Import blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FGimlie7%2Forbit-home-assistant%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Forbit%2Ftimer_finished.yaml) |
| **Bins go out tomorrow → reminder** | In the evening: phone notification with whose turn it is, announcement, a lamp in orange | [![Import blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FGimlie7%2Forbit-home-assistant%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Forbit%2Fwaste_evening.yaml) |
| **Everyone left → what is still open** | When the last person has left: what is still due today | [![Import blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FGimlie7%2Forbit-home-assistant%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Forbit%2Fnobody_home_tasks.yaml) |
| **Morning briefing by voice** | Every morning a speaker reads out the day (with Piper, local) | [![Import blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FGimlie7%2Forbit-home-assistant%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Forbit%2Fmorning_briefing.yaml) |
| **Task reminder with “Done” buttons** | A person gets their tasks on the phone; ✓ ticks them off in Orbit with points, the notification updates | [![Import blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FGimlie7%2Forbit-home-assistant%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Forbit%2Ftask_reminder.yaml) |
| **Appliance uses up stock** | A measuring plug (e.g. Shelly Plug) notices when the dishwasher or washing machine has finished → −1 tab or pod in the Orbit stock. When it runs low: a question on the phone “Put it on the shopping list?” – or straight onto the list | [![Import blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FGimlie7%2Forbit-home-assistant%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Forbit%2Fappliance_stock.yaml) |
| **Meter reading to Orbit** | Once a month (or week, or day) the value of a meter sensor in Home Assistant goes into the matching meter in Orbit – usage per month, projection and costs without reading the meter | [![Import blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FGimlie7%2Forbit-home-assistant%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Forbit%2Fmeter_reading.yaml) |

The “Done” buttons need the Home Assistant app on the phone. Create one automation per person.

**Appliance uses up stock – how it works:** the appliance counts as running when the plug measures more than 10 W for
2 minutes, and as finished when it stays below 3 W for 10 minutes. Then the stock goes down by one (or more per run).
After a run there is a pause of 60 minutes so that pumping out at the end does not count twice. All numbers can be
changed – dishwashers sometimes pause for a long time while drying; if a run is counted too early, make the
“finished” time longer. Without a phone it only counts (or puts it on the list right away). One automation per
appliance.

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
