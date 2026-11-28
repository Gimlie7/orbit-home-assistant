# 3 · Customizing and arranging

There are three ways – from simplest to most flexible:

| Way | What for | Stays up to date automatically? |
|---|---|---|
| **A · Adjust the “Family” dashboard** | Tabs, order, sections, color, devices | Yes |
| **B · Take control** | Keep the big card and put your own cards next to it | No – from then on you decide everything |
| **C · Single cards in your own dashboards** | Mix Orbit parts freely with your own cards | – |

## A · Adjust the “Family” dashboard (recommended)

Open the **Family** dashboard → top right **✎ (Edit dashboard)**.

<img src="images/edit-dashboard.webp" width="800" alt="Edit dashboard with the settings">

| Setting | Effect |
|---|---|
| **Orbit group** | Only needed if several Orbit groups are set up. |
| **Tabs** | Which tabs exist. **Order:** drag the handle ☰. ✕ removes, “Add” brings back. |
| **Start with** | The tab shown when the dashboard opens. |
| **Sections on “Today”** | Which boxes appear on “Today” and in which order (drag as well). |
| **Header with family name, date and clock** | Off: only the tabs (saves space). |
| **Show clock** | The large clock in the top right. |
| **Title instead of family name** | Your own title, e.g. “Kitchen”. |
| **Color** | The accent color (default: Orbit green). |
| **Weather in the header** | A weather entity for temperature and conditions in the header. |
| **Devices on the “Home” tab** | Empty: heating, blinds and temperatures are found automatically. If you pick devices, exactly these appear in this order – also lights, switches, scenes etc. |

**Save** – done. The dashboard stays “alive”: new lists, people and recipes appear by themselves.

## B · Take control

If you want your own cards (cameras, energy, …) on the same page as the Orbit card:
**✎ → ⋮ → “Take control”**.

<img src="images/take-control.webp" width="800" alt="Menu with Take control">

After that it is a normal Home Assistant dashboard:

1. **Switch the view to “Sections”** so several cards fit: in edit mode tap the ✎ next to the “Family” tab →
   **View type: Sections** → Save.
2. **Add cards:** “+” in a section → tab **“By card”** → search for “Orbit”.

<img src="images/add-card.webp" width="800" alt="Orbit cards in the card picker">

3. **Move:** in edit mode **drag** cards with the mouse or your finger to another place. Move whole sections with
   the handle **═** at the top of the section; **⋮** on a section deletes or moves it.
4. **Size:** tap the card → tab **“Layout”** → set width and height.

<img src="images/edit-sections.webp" width="800" alt="Edit mode with sections and handles">

5. **Adjust a card:** tap the card → tab **“Configuration”**. Every Orbit card has the same settings as in A, with a
   live preview on the right.

<img src="images/card-editor.webp" width="800" alt="Editor of an Orbit card with preview">

Back to the automatic dashboard: ✎ → ⋮ → **Raw configuration editor** → replace everything with

```yaml
strategy:
  type: custom:orbit
```

## C · Single cards in your own dashboards

In **any** dashboard: edit → **+ Add card → By card → “Orbit”**:

| Card | Content |
|---|---|
| **Orbit Family** | Everything with tabs (like the “Family” dashboard) |
| **Orbit · Today** | The sections of “Today” |
| **Orbit · Tasks** | Tasks filtered by person and day, with “Who did it?” |
| **Orbit · Calendar** | Month, week and day, add and change events |
| **Orbit · Shopping** | Shopping lists with amounts |
| **Orbit · Recipes** | Recipes with servings and ingredients to the list |
| **Orbit · Timer** | Kitchen timers |

Single cards have no header and no tabs by default; each can be adjusted as above – for example a different color
per card.

### Advanced: YAML

```yaml
type: custom:orbit-family-card
tabs: [today, tasks, calendar, shopping, recipes, timer, home]   # tabs and their order
start_tab: today
today: [events, tasks, done, shopping, timers, points, waste]     # sections on "Today"
show_header: true
show_clock: true
title: Kitchen
accent: '#236b4e'
weather: weather.forecast_home
home:
  - sensor.living_room_temperature
  - climate.living_room
  - cover.kitchen
home_cards:            # any additional cards on the "Home" tab
  - type: weather-forecast
    entity: weather.forecast_home
entry_id: …            # only with several Orbit groups
```

Single cards: `custom:orbit-today-card`, `custom:orbit-tasks-card`, `custom:orbit-calendar-card`,
`custom:orbit-shopping-card`, `custom:orbit-recipes-card`, `custom:orbit-timer-card`.
Example dashboards: [docs/examples](examples).

Next: [4 · Entities and automations](4-automations.md)
