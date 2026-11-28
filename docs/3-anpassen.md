# 3 · Anpassen und anordnen

Es gibt drei Wege – vom einfachsten zum freiesten:

| Weg | Wofür | Bleibt automatisch aktuell? |
|---|---|---|
| **A · Dashboard „Familie“ einstellen** | Reiter, Reihenfolge, Bereiche, Farbe, Geräte | Ja |
| **B · Kontrolle übernehmen** | Die große Karte behalten und eigene Karten daneben setzen | Nein – ab dann bestimmst du alles |
| **C · Einzelkarten in eigene Dashboards** | Orbit-Teile beliebig zwischen eigene Karten mischen | – |

## A · Dashboard „Familie“ einstellen (empfohlen)

Dashboard **Familie** öffnen → oben rechts **✎ (Dashboard bearbeiten)**.

<img src="bilder/dashboard-bearbeiten.webp" width="800" alt="Dashboard bearbeiten mit Einstellungen">

| Einstellung | Wirkung |
|---|---|
| **Orbit-Gruppe** | Nur nötig, wenn mehrere Orbit-Gruppen eingerichtet sind. |
| **Reiter** | Welche Reiter es gibt. **Reihenfolge:** am Griff ☰ ziehen. ✕ entfernt, „Hinzufügen“ holt zurück. |
| **Startet mit** | Welcher Reiter beim Öffnen gezeigt wird. |
| **Bereiche auf „Heute“** | Welche Kästen auf „Heute“ stehen und in welcher Reihenfolge (ebenfalls ziehen). |
| **Kopf mit Familienname, Datum und Uhr** | Aus: nur die Reiter (spart Platz). |
| **Uhr anzeigen** | Die große Uhr oben rechts. |
| **Titel statt Familienname** | Eigener Titel, z. B. „Küche“. |
| **Farbe** | Die Akzentfarbe (Standard: Orbit-Grün). |
| **Wetter oben** | Eine Wetter-Entität für Temperatur und Wetter im Kopf. |
| **Geräte im Reiter „Zuhause“** | Leer: Heizungen, Rollos und Temperaturen werden selbst gefunden. Wählst du Geräte aus, erscheinen genau diese in dieser Reihenfolge – auch Licht, Schalter, Szenen usw. |

**Speichern** – fertig. Das Dashboard bleibt „lebendig“: Neue Listen, Personen und Rezepte erscheinen von selbst.

## B · Kontrolle übernehmen

Willst du neben der Orbit-Karte eigene Karten (Kameras, Energie, …) auf dieselbe Seite setzen:
**✎ → ⋮ → „Kontrolle übernehmen“**.

<img src="bilder/kontrolle-uebernehmen.webp" width="800" alt="Menü mit Kontrolle übernehmen">

Danach ist es ein normales Home-Assistant-Dashboard:

1. **Ansicht auf „Abschnitte“ umstellen**, damit mehrere Karten Platz haben: im Bearbeiten-Modus auf das ✎ neben
   dem Reiter „Familie“ tippen → **Ansichtstyp: Abschnitte** → Speichern.
2. **Karten hinzufügen:** „+“ in einem Abschnitt → Reiter **„Nach Karte“** → „Orbit“ suchen.

<img src="bilder/karte-hinzufuegen.webp" width="800" alt="Orbit-Karten in der Kartenauswahl">

3. **Verschieben:** Im Bearbeiten-Modus Karten mit der Maus/dem Finger an eine andere Stelle **ziehen**.
   Ganze Abschnitte verschiebst du am Griff **═** oben am Abschnitt; **⋮** am Abschnitt löscht oder verschiebt ihn.
4. **Größe:** Karte antippen → Reiter **„Layout“** → Breite und Höhe einstellen.

<img src="bilder/bearbeiten-abschnitte.webp" width="800" alt="Bearbeiten-Modus mit Abschnitten und Griffen">

5. **Karte einstellen:** Karte antippen → Reiter **„Konfiguration“**. Jede Orbit-Karte hat dieselben Einstellungen
   wie unter A, mit Vorschau rechts.

<img src="bilder/editor-einzelkarte.webp" width="800" alt="Editor einer Orbit-Karte mit Vorschau">

Zurück zum automatischen Dashboard: ✎ → ⋮ → **Raw-Konfigurationseditor** → alles ersetzen durch

```yaml
strategy:
  type: custom:orbit
```

## C · Einzelkarten in eigene Dashboards

In **jedem** Dashboard: Bearbeiten → **+ Karte hinzufügen → Nach Karte → „Orbit“**:

| Karte | Inhalt |
|---|---|
| **Orbit Familie** | Alles mit Reitern (wie das Dashboard „Familie“) |
| **Orbit · Heute** | Die Bereiche von „Heute“ |
| **Orbit · Aufgaben** | Aufgaben je Person mit „Wer hat’s gemacht?“ |
| **Orbit · Kalender** | Monat und Woche, Termine eintragen und ändern |
| **Orbit · Einkauf** | Einkaufslisten mit Mengen |
| **Orbit · Rezepte** | Rezepte mit Portionen und Zutaten auf die Liste |
| **Orbit · Timer** | Küchen-Timer |

Einzelkarten haben standardmäßig keinen Kopf und keine Reiter; jede lässt sich wie oben einstellen – z. B. eine
andere Farbe je Karte.

### Für Fortgeschrittene: YAML

```yaml
type: custom:orbit-family-card
tabs: [today, tasks, calendar, shopping, recipes, timer, home]   # Reiter und Reihenfolge
start_tab: today
today: [events, tasks, done, shopping, timers, points, waste]     # Bereiche auf „Heute“
show_header: true
show_clock: true
title: Küche
accent: '#236b4e'
weather: weather.forecast_home
home:
  - sensor.wohnzimmer_temperatur
  - climate.wohnzimmer
  - cover.kueche
home_cards:            # beliebige weitere Karten im Reiter „Zuhause“
  - type: weather-forecast
    entity: weather.forecast_home
entry_id: …            # nur bei mehreren Orbit-Gruppen
```

Einzelkarten: `custom:orbit-today-card`, `custom:orbit-tasks-card`, `custom:orbit-calendar-card`,
`custom:orbit-shopping-card`, `custom:orbit-recipes-card`, `custom:orbit-timer-card`.

Weiter: [4 · Entitäten und Automationen](4-automationen.md)
