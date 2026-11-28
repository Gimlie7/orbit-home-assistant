# Orbit for Home Assistant

Brings your [Orbit](https://meinorbit.web.app) family into Home Assistant – made for a tablet in the kitchen, and for
your own cards and automations.

<img src="docs/images/today.webp" width="800" alt="Family dashboard: events, to do today, shopping and points">

* **“Family” dashboard** – creates itself after setup and looks like the Orbit app: today, tasks with “Who did it?”,
  a calendar with month and week, shopping with amounts, recipes, timers and your devices (heating, blinds, lights).
* **For the whole family** – not tied to one person; points, repetitions and history work like in the app.
* **Fully customizable** – tabs, order, sections, color and devices in the visual editor; single cards to arrange
  freely in any dashboard.
* **Entities and actions** for automations: calendar, task lists, shopping lists, sensors (due today, done, next
  event, bin collection, points, timers) plus `orbit.add_task`, `orbit.complete_task`, `orbit.add_event`.
* Home Assistant fetches the data itself – it does **not** have to be reachable from the internet.
* English and German, following the language of Home Assistant.

## Quick start

1. **HACS** → ⋮ → Custom repositories → `https://github.com/Gimlie7/orbit-home-assistant`, type **Integration** →
   download “Orbit” → restart Home Assistant.
2. **Orbit app** → Settings → Family → Advanced → **Home Assistant** → create an access key.
3. **Home Assistant** → Settings → Devices & services → Add integration → **Orbit** → paste the key.
4. Reload the page – **Family** appears on the left.

## Guide

1. [Setup](docs/1-setup.md) – access key, installation, first steps
2. [Using it](docs/2-using.md) – today, tasks, calendar, shopping, recipes, timer, home
3. [Customizing and arranging](docs/3-customizing.md) – editor, order, moving cards, your own dashboards
4. [Entities and automations](docs/4-automations.md) – all entities, actions and examples
5. [Kitchen tablet, help and privacy](docs/5-tablet-and-help.md)

## Without HACS

Copy the folder `custom_components/orbit` to `/config/custom_components/orbit` and restart Home Assistant.

The screenshots in this guide show an invented test family.
