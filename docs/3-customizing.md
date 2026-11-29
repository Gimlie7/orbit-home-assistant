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
| **Look** | **Bubble** (default): soft, rounded tiles, windows slide up from below. **Classic**: tabs at the top left, windows in the middle. |
| **Bar (bubble)** | **Top centre** (default): the tabs between family name and clock. **Floating at the bottom**: a bar that stays at the bottom edge while scrolling. |
| **Area colors like in the app** | On (default): every tab has its color from the app – calendar blue, shopping orange, recipes red … Off: everything in the one color above. |
| **Light or dark** | Like Home Assistant, always light or always dark – e.g. a dark kitchen tablet while the rest stays light. |
| **Text size** | Normal, large or extra large – for reading from across the kitchen. |
| **Background** | Orbit (light/dark), transparent (your Home Assistant theme shows through) or your own image (enter its address, e.g. `/local/kitchen.jpg`). |
| **Night mode** | Between “Night from” and “Night until” (default 22–6) the screen turns dark with a big clock, running timers, the next event and the bins for tomorrow. A tap wakes it for two minutes. |
| **Mornings/evenings** | On (default): “Good morning” from 5 to 10 o’clock, “For tomorrow” from 17 to 23 o’clock at the top of “Today”. |
| **Kids view for** | First names of the children – their view shows big tiles and a star when done. |
| **Screensaver after … minutes** | After so many minutes without a touch: your photos, a big clock, timers and the next event (0 = off). A tap wakes it; a finished timer too. |
| **Photos from Media** | A folder from **Media** in Home Assistant, e.g. `media-source://media_source/local/photos`. Put the photos into `/media/photos` (“Samba share” or “File editor” add-on, or Media → Upload). Subfolders count too; up to 300 photos, shuffled, a new one every 20 seconds. Without a folder the screensaver shows a calm green background. |

<img src="images/dark.webp" width="800" alt="Always dark with larger text">

<img src="images/night.webp" width="800" alt="Night mode">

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
| **Orbit · Meal plan** | The next two weeks, recipes one tap away |
| **Orbit · Timer** | Kitchen timers |

Single cards have no header and no tabs by default; each can be adjusted as above – for example a different color
per card.

### Advanced: YAML

```yaml
type: custom:orbit-family-card
tabs: [today, tasks, calendar, shopping, recipes, meals, timer, home]   # tabs and their order
start_tab: today
today: [hints, daypart, people, events, tasks, done, shopping, meals, status, timers, points, waste]   # sections on "Today"
show_header: true
show_clock: true
title: Kitchen
accent: '#236b4e'
weather: weather.forecast_home
area_colors: true      # colors per area like in the app
theme: auto            # auto | light | dark
font_scale: normal     # normal | large | xlarge
background: default    # default | transparent | image
background_image: /local/kitchen.jpg
night_mode: true
night_start: 22
night_end: 6
look: bubble           # bubble | classic
nav: top               # top | bottom (bubble bar)
daypart: true          # good morning / for tomorrow
kids: [Mia, Emil]      # big tiles for these first names
screensaver: 5         # minutes, 0 = off
screensaver_media: media-source://media_source/local/photos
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
`custom:orbit-shopping-card`, `custom:orbit-recipes-card`, `custom:orbit-meals-card`, `custom:orbit-timer-card`.
Example dashboards: [docs/examples](examples).

Next: [4 · Entities and automations](4-automations.md)
