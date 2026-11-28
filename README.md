# Orbit für Home Assistant

Bringt deine [Orbit](https://meinorbit.web.app)-Familie nach Home Assistant – gedacht für ein Tablet in der Küche,
aber auch für Automationen.

* **Familien-Dashboard** „Familie“ legt die Integration von selbst an (wie die Orbit-App gestaltet): Heute,
  Aufgaben mit „Wer hat’s gemacht?“, Kalender, Einkauf mit Mengen, Rezepte, Timer und deine Geräte.
* **Einzelkarten** zum freien Anordnen: Heute, Aufgaben, Kalender, Einkauf, Rezepte, Timer – alles im grafischen
  Editor einstellbar (Reiter, Reihenfolge, Bereiche, Farbe, Wetter, Geräte).
* **Entitäten** für eigene Karten und Automationen: Kalender, Aufgabenlisten (gesamt und je Person), Listen,
  Anzeigen (heute fällig, überfällig, heute erledigt, nächster Termin, Müllabfuhr, Punkte, Timer) und Dienste
  (`orbit.add_task`, `orbit.complete_task`, `orbit.add_event`, `orbit.refresh`).

Home Assistant holt sich die Daten selbst – es muss nicht aus dem Internet erreichbar sein.

## Installation über HACS

1. HACS → ⋮ → **Benutzerdefinierte Repositories** → dieses Repository eintragen, Typ **Integration**.
2. „Orbit“ suchen → **Herunterladen** → Home Assistant neu starten.
3. In der Orbit-App: Einstellungen → Familie → Erweitert → **Home Assistant** → Zugangsschlüssel anlegen.
4. Home Assistant: Einstellungen → Geräte & Dienste → **Integration hinzufügen** → „Orbit“ → Schlüssel einfügen.
5. Fertig: In der Seitenleiste erscheint **Familie**. Anpassen über ✎ → „Kontrolle übernehmen“.

Updates kommen danach über HACS.

## Ohne HACS

Den Ordner `custom_components/orbit` nach `/config/custom_components/orbit` kopieren und Home Assistant neu starten.
