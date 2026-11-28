# Orbit in Home Assistant

Die Integration bringt eine Orbit-Gruppe nach Home Assistant – gedacht vor allem für ein Tablet in der Küche.
Home Assistant holt sich die Daten selbst bei Orbit ab. Es muss dafür **nicht** aus dem Internet erreichbar sein.

## Familienkarte (empfohlen fürs Küchen-Tablet)

Die Integration bringt eine eigene Karte mit, gestaltet wie die Orbit-App: `type: custom:orbit-family-card`
(Vorlage: `dashboard_familie.yaml`). Reiter:

* **Heute** – Termine heute und morgen, heute zu tun (Überfälliges eingeklappt), heute erledigt mit Namen und
  Uhrzeit, Einkaufsliste, Punkte-Rangliste, Müllabfuhr, laufende Timer.
* **Aufgaben** – eine Spalte je Person plus „Alle“. Abhaken: Ist genau eine Person zuständig, bekommt sie die
  Punkte; sonst fragt die Karte „Wer hat’s gemacht?“. Antippen öffnet die Aufgabe: Unterpunkte abhaken,
  Zuständigkeit und Punkte ändern, auf morgen schieben. Neue Aufgaben für Alle oder bestimmte Personen,
  heute/morgen/ohne Datum.
* **Kalender** – die nächsten 14 Tage mit Terminen und fälligen Aufgaben; Termine eintragen.
* **Einkauf** – alle Listen; „2 l Milch, 6 Eier, Butter“ wird zu drei Artikeln mit Menge; Menge und Name per ✎
  ändern; Abgehaktes entfernen.
* **Rezepte** – Suche, Kategorien, Bilder; im Rezept die Portionen umrechnen, Zutaten auf eine Einkaufsliste,
  Timer mit der Zubereitungszeit.
* **Timer** – Schnellwahl (Nudeln, Eier, Pizza …), 1–60 Minuten, eigene Zeit; am Tablet ertönt ein Gong, und
  Orbit schickt wie gewohnt die Nachricht aufs Handy.
* **Zuhause** – eure Geräte (unter `home:` in der Karte eintragen).

Die Karte ist für die ganze Familie gedacht und an keine Person gebunden.

## Was kommt rein

| Entität | Was |
|---|---|
| `calendar.<gruppe>_kalender` | Familienkalender mit Serien, Geburtstagen, Feiertagen und abonnierten Kalendern; neue Termine lassen sich anlegen |
| `todo.<gruppe>_tatigkeiten` | Alle offenen Tätigkeiten (bis eine Woche voraus): zuerst heute, dann überfällig, dann die nächsten Tage. Abhaken bucht Punkte und legt die nächste Wiederholung an – wie in der App |
| `todo.<gruppe>_tatigkeiten_<person>` | Dasselbe je Person. Wer hier abhakt, bekommt die Punkte („erledigt von“) |
| `todo.<gruppe>_<liste>` | Jede Liste (Einkauf, Drogerie, Packliste …): eintragen, abhaken, löschen; die Menge steht in der Beschreibung |
| `sensor.<gruppe>_heute_fallig` / `_uberfallig` / `_heute_erledigt` | Zahlen, in den Attributen die Tätigkeiten |
| `sensor.<gruppe>_termine_heute` / `_nachster_termin` | Termine heute, nächster Termin mit Uhrzeit |
| `sensor.<gruppe>_nachste_mullabfuhr` | Nächster Abholtag, in den Attributen alle Tonnen mit „wer ist dran“ |
| `sensor.<gruppe>_punkte_<person>` | Punktestand je Person |
| `sensor.<gruppe>_<liste>_offen` | Offene Artikel je Liste |

Dienste für Automationen: `orbit.add_task`, `orbit.complete_task`, `orbit.add_event`, `orbit.refresh`
(Beispiel: Waschmaschine fertig → `orbit.add_task` „Wäsche aufhängen“ für Mia).

## Einrichten

1. **Schlüssel anlegen:** Orbit-App → Einstellungen → Familie → Erweitert → **Home Assistant** →
   „Zugangsschlüssel anlegen“. Schlüssel und Server-Adresse kopieren – der Schlüssel wird nur einmal angezeigt.
2. **Integration kopieren:** Den Ordner `custom_components/orbit` nach `/config/custom_components/orbit` in
   Home Assistant kopieren (z. B. mit dem Add-on „File editor“, „Studio Code Server“ oder über die Samba-Freigabe).
3. Home Assistant **neu starten**.
4. Einstellungen → Geräte & Dienste → **Integration hinzufügen** → „Orbit“ → Schlüssel einfügen
   (die Server-Adresse ist schon eingetragen).
5. **Dashboard:** Inhalt von `dashboard_familie.yaml` einfügen (Anleitung steht oben in der Datei). Wer lieber
   die Standard-Karten von Home Assistant nimmt: `dashboard_kueche.yaml`.

## Küchen-Tablet

* Am einfachsten: altes Android-Tablet mit der **Home-Assistant-App** oder **Fully Kiosk Browser**
  (Vollbild, Bildschirm geht bei Bewegung an), Wandhalterung und Dauerstrom.
* Im Dashboard die Seitenleiste ausblenden: Profil (unten links) → „Seitenleiste ausblenden“ – bzw. in
  Fully Kiosk die Start-URL direkt auf das Familien-Dashboard setzen, z. B.
  `http://homeassistant.local:8123/dashboard-familie/familie`.
* Nach einem Update der Integration den Ordner `custom_components/orbit` ersetzen, Home Assistant neu starten und
  am Tablet die Seite einmal neu laden.
* Eigene Geräte (Innentemperatur, Heizung, Rollos, Licht) im Abschnitt „Zuhause“ eintragen – Beispiele stehen
  in der Datei.

## Gut zu wissen

* Aktualisierung: Home Assistant fragt alle 30 Sekunden kurz nach, ob sich etwas geändert hat, und lädt nur dann
  alles neu. Änderungen aus der App sind also nach spätestens etwa einer halben Minute in der Küche.
* Der Schlüssel handelt in deinem Namen und sieht, was du in der App siehst (private Tätigkeiten anderer nicht).
  Widerrufen geht jederzeit in der App – Home Assistant fragt dann nach einem neuen.
* Wiederkehrende Termine und das Löschen von Tätigkeiten oder Terminen gehen bewusst nur in der App.
