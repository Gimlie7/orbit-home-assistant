# 5 · Küchen-Tablet, Hilfe und Datenschutz

## Küchen-Tablet einrichten

* **Gerät:** ein Android-Tablet (auch ein älteres) mit Wandhalterung und Dauerstrom.
* **App:** die Home-Assistant-App oder **Fully Kiosk Browser** (Vollbild, Bildschirm geht bei Bewegung an, nachts
  dunkel). In Fully Kiosk die Start-Adresse auf das Dashboard setzen, z. B.
  `http://homeassistant.local:8123/dashboard-familie/familie`.
* **Seitenleiste ausblenden:** unten links auf deinen Namen → „Seitenleiste ausblenden“ – oder in der
  Home-Assistant-App das Dashboard als Standard wählen.
* **Eigener Benutzer fürs Tablet:** Einstellungen → Personen → Benutzer hinzufügen (z. B. „Küche“, ohne
  Admin-Rechte). Das Familien-Dashboard ist für alle sichtbar.
* **Ton:** Damit der Timer-Gong klingt, einmal irgendwo auf der Seite tippen (Browser erlauben Ton erst nach einer
  Berührung).

## Häufige Fragen

**In der Seitenleiste erscheint kein „Familie“.**
Home Assistant nach der Installation neu starten, dann die Seite mit Strg + F5 neu laden. Gibt es schon ein
Dashboard mit der Adresse `dashboard-familie`, wird kein zweites angelegt. Von Hand: Einstellungen → Dashboards →
Dashboard hinzufügen → „Neu beginnen“ → öffnen → ✎ → ⋮ → Raw-Konfigurationseditor →
`strategy:` / `  type: custom:orbit`.

**Eine Karte zeigt „Konfigurationsfehler“ oder „Benutzerdefiniertes Element existiert nicht“.**
Die Karte ist noch nicht geladen: Home Assistant neu starten und die Seite mit Strg + F5 neu laden. Prüfen lässt
sich das unter `http://<home-assistant>:8123/orbit_static/orbit-family-card.js` – dort muss Programmtext erscheinen.

**„Zugangsschlüssel ungültig oder widerrufen“.**
Der Schlüssel wurde in Orbit widerrufen oder gehört nicht mehr zur Gruppe. In Orbit einen neuen anlegen; Home
Assistant meldet sich unter Einstellungen → Geräte & Dienste bei Orbit mit „Erneut authentifizieren“ – dort den neuen
Schlüssel einfügen.

**Änderungen aus der App kommen verzögert.**
Home Assistant fragt alle 30 Sekunden nach. Sofort: Aktion `orbit.refresh`.

**Ein Termin lässt sich nicht ändern.**
Serien, Geburtstage, Feiertage und Termine aus Outlook, Google oder Abos nur in der Orbit-App ändern.

**Mehrere Orbit-Gruppen.**
Für jede Gruppe einen Schlüssel anlegen und die Integration je Gruppe hinzufügen. In den Karten unter
„Orbit-Gruppe“ auswählen, welche gezeigt wird.

## Datenschutz und Sicherheit

* Home Assistant spricht **direkt** mit Orbit; Daten gehen nirgendwo sonst hin. Der Zugangsschlüssel bleibt in
  Home Assistant und wird nie an den Browser oder das Tablet weitergegeben.
* Orbit speichert nur einen Fingerabdruck des Schlüssels, nicht den Schlüssel selbst.
* Der Schlüssel sieht, was die Person sieht, die ihn angelegt hat – private Aufgaben anderer bleiben privat.
* Verlässt die Person die Gruppe oder wird der Schlüssel widerrufen, gilt er spätestens nach einer Minute nicht mehr.
* Wer das Familien-Dashboard sieht, sieht die Familiendaten: Das Tablet gehört deshalb an einen Ort, an dem das in
  Ordnung ist.

Zurück zur [Übersicht](../README.md)
