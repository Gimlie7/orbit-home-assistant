# Orbit for Home Assistant

Brings your [Orbit](https://meinorbit.web.app) family into Home Assistant – made for a tablet in the kitchen, and for
your own cards and automations.

**What it is for:** keeping an eye on the family day – what is due, who has done what, what is on the shopping list,
which events are coming. Small things are quick to do right on the tablet: tick off, add an item, start a timer,
add a simple task or event. Anything bigger – repeating tasks, reminders, subtasks, series of events, recipes,
settings – you create in the Orbit app; it shows up on the tablet within seconds.

<img src="docs/images/today.webp" width="800" alt="Family dashboard: who does what, events, to do today and done today">

* **“Family” dashboard** – tick “Create the Family dashboard” during setup (off by default) or add it yourself in
  two clicks (see below). It looks like the Orbit app: today with a hint bar (bins,
  birthdays, timers), who is where and the pinboard, tasks filtered by person and day with “Who did it?”, a calendar
  with month, week and day, shopping with amounts, the household and kitchen stock, recipes with a cooking mode, the
  meal plan, timers and your devices (heating, blinds, lights).
* **Shopping made easy** – slim rows; tapping marks an item and ticks it off after three seconds, so a wrong tap is
  undone with a second tap; set who gets it.
* **Made for the kitchen tablet** – soft, rounded look with the tabs in a bar at the top centre, a big clock and windows that slide up,
  area colors like in the app, light or dark, larger text, your own background, a night mode with a big clock and a
  screensaver with your photos.
* **Everyone their own view** – tap a person: their day, their status, tick off without “Who did it?”. Children get
  big tiles and a star when they are done. Mornings show “Good morning”, evenings “For tomorrow”.
* **Cleaning, plants and shifts** – today’s cleaning rota (tick off with points, “Who did it?” for shared jobs),
  plants that need water (tap → who watered it, the rota moves on) and today’s and tomorrow’s shifts.
* **Stock** – count kitchen and household items with big − and + buttons (dishwasher tabs, toilet paper, coffee …).
  Tap an item for “+1 pack”, its best-before date and its history (how fast it goes down). When something runs low
  it asks “Put it on the shopping list?”; ticking it off there fills the stock up again. Medicines shared with the
  whole family show up too – tap one to add a pack that was bought.
* **Appliances that count for you** – a measuring smart plug (e.g. Shelly) notices when the dishwasher or washing
  machine has finished and takes one tab or pod off the stock – with a question on the phone when it runs low.
* **Meters and savings goals** – the “Home” tab shows the meters from Orbit (electricity, water, gas, heat) with the
  last reading and the projection for the year, and a tap enters a new reading. A blueprint copies a meter sensor into
  Orbit every month. The family’s savings goals show up there too, with a progress bar.
* **For the whole family** – not tied to one person; points, repetitions and history work like in the app.
* **Fully customizable** – tabs, order, sections, color and devices in the visual editor; single cards to arrange
  freely in any dashboard.
* **Automations without YAML** – ready-made triggers like “Task done”, “Timer finished” or “Something put on a
  list”, and seven blueprints to import: timer → light blinks, bins tomorrow → reminder, everyone left → what is still
  open, morning briefing by voice, task reminder with “Done” buttons on the phone, appliance finished → stock −1, meter sensor → Orbit meter.
* **Entities and actions** for automations: calendar, task lists, shopping lists, sensors (due today, done, next
  event, bin collection, points, timers, stock running low) plus `orbit.add_task`, `orbit.complete_task`,
  `orbit.add_event`, `orbit.start_timer`, `orbit.get_tasks`, `orbit.briefing`, `orbit.set_status`,
  `orbit.adjust_stock`, `orbit.stock_to_list`, `orbit.add_meter_reading`.
* **People** – Orbit members are matched with the people in Home Assistant: “Who is where?” shows the phone’s
  location, and if you like Home Assistant sets the Orbit status when someone comes home or leaves.
* **Keeps working offline** – without internet, ticking off and adding things on the tablet is kept and sent later.
* **Voice with Assist** – “What’s on today?”, “What does Mia have to do?”, “Start pasta timer for 10 minutes”,
  “Take out the rubbish is done, that was Paul”, “We need milk”, “Paul is out” – in English and German, local and fast
  even on a Raspberry Pi 4.
* Home Assistant fetches the data itself – it does **not** have to be reachable from the internet. It checks for
  changes every 30 seconds, and less often at night and when nobody is home (adjustable).
* English and German, following the language of Home Assistant.

## Quick start

1. **HACS** → ⋮ → Custom repositories → `https://github.com/Gimlie7/orbit-home-assistant`, type **Integration** →
   download “Orbit” → restart Home Assistant.
2. **Orbit app** → Settings → Connections & devices → **Home Assistant** → **Connect with a code**.
3. **Home Assistant** → Settings → Devices & services → Add integration → **Orbit** → “With a code from the app” →
   type in the code (e.g. `K7QF-2M9X`).
4. Reload the page – **Family** appears on the left.

## Guide

1. [Setup](docs/1-setup.md) – access key, installation, first steps
2. [Using it](docs/2-using.md) – today, tasks, calendar, shopping, recipes, timer, home
3. [Customizing and arranging](docs/3-customizing.md) – editor, order, moving cards, your own dashboards
4. [Entities and automations](docs/4-automations.md) – all entities, actions and examples
5. [Kitchen tablet, help and privacy](docs/5-tablet-and-help.md)
6. [Voice with Assist](docs/6-voice.md) – what you can ask, speaker and setup on a Raspberry Pi

## Without HACS

Copy the folder `custom_components/orbit` to `/config/custom_components/orbit` and restart Home Assistant.

The screenshots in this guide show an invented test family.

## Adding the dashboard yourself

The integration never changes your Home Assistant configuration without asking. If you did not tick “Create the
Family dashboard” during setup, add it like this:

1. **Settings → Dashboards → Add dashboard → New dashboard from scratch**, title e.g. “Family”.
2. Open the new dashboard → ✏️ **Edit** → ⋮ **Raw configuration editor**, replace everything with

   ```yaml
   strategy:
     type: custom:orbit
   ```

3. Save. The dashboard now builds itself from your Orbit family and stays up to date.
