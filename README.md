# Orbit für Home Assistant

Bringt deine [Orbit](https://meinorbit.web.app)-Familie nach Home Assistant – gedacht für ein Tablet in der Küche,
aber auch für eigene Karten und Automationen.

<img src="docs/bilder/heute.webp" width="800" alt="Familien-Dashboard: Termine, heute zu tun, Einkauf und Punkte">

* **Familien-Dashboard „Familie“** – legt sich nach dem Einrichten von selbst an, gestaltet wie die Orbit-App:
  Heute, Aufgaben mit „Wer hat’s gemacht?“, Kalender mit Monat und Woche, Einkauf mit Mengen, Rezepte, Timer und
  deine Geräte (Heizung, Rollos, Licht).
* **Für die ganze Familie** – an keine Person gebunden; Punkte, Wiederholungen und Verlauf wie in der App.
* **Frei anpassbar** – Reiter, Reihenfolge, Bereiche, Farbe und Geräte im grafischen Editor; Einzelkarten zum freien
  Anordnen in jedem Dashboard.
* **Entitäten und Aktionen** für Automationen: Kalender, Aufgabenlisten, Einkaufslisten, Anzeigen (heute fällig,
  erledigt, nächster Termin, Müllabfuhr, Punkte, Timer) sowie `orbit.add_task`, `orbit.complete_task`,
  `orbit.add_event`.
* Home Assistant holt sich die Daten selbst – es muss **nicht** aus dem Internet erreichbar sein.

## Schnellstart

1. **HACS** → ⋮ → Benutzerdefinierte Repositories → `https://github.com/Gimlie7/orbit-home-assistant`, Typ
   **Integration** → „Orbit“ herunterladen → Home Assistant neu starten.
2. **Orbit-App** → Einstellungen → Familie → Erweitert → **Home Assistant** → Zugangsschlüssel anlegen.
3. **Home Assistant** → Einstellungen → Geräte & Dienste → Integration hinzufügen → **Orbit** → Schlüssel einfügen.
4. Seite neu laden – links erscheint **Familie**.

## Anleitung

1. [Einrichten](docs/1-einrichten.md) – Schlüssel, Installation, erste Schritte
2. [Bedienen](docs/2-bedienen.md) – Heute, Aufgaben, Kalender, Einkauf, Rezepte, Timer, Zuhause
3. [Anpassen und anordnen](docs/3-anpassen.md) – Editor, Reihenfolge, Karten verschieben, eigene Dashboards
4. [Entitäten und Automationen](docs/4-automationen.md) – alle Entitäten, Aktionen und Beispiele
5. [Küchen-Tablet, Hilfe und Datenschutz](docs/5-tablet-und-hilfe.md)

## Ohne HACS

Den Ordner `custom_components/orbit` nach `/config/custom_components/orbit` kopieren und Home Assistant neu starten.

Die Bilder in dieser Anleitung zeigen eine erfundene Testfamilie.
