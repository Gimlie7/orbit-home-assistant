# 1 · Einrichten

Du brauchst: ein Orbit-Konto in einer Gruppe, Home Assistant ab Version 2025.1 und (empfohlen) HACS.
Home Assistant muss **nicht** aus dem Internet erreichbar sein – es holt sich die Daten selbst bei Orbit ab.

## Schritt 1: Zugangsschlüssel in Orbit anlegen

In der Orbit-App oder auf [meinorbit.web.app](https://meinorbit.web.app):
**Einstellungen → Familie → Erweitert → Home Assistant → „Zugangsschlüssel anlegen“**.
Gib ihm einen Namen, z. B. „Küchen-Tablet“.

<img src="bilder/app-home-assistant.webp" width="300" alt="Bereich Home Assistant in den Familien-Einstellungen"> <img src="bilder/app-schluessel.webp" width="300" alt="Fenster mit Schlüssel und Server-Adresse">

* Der Schlüssel wird **nur einmal** angezeigt – gleich kopieren.
* Er gilt für **eine** Gruppe und handelt in deinem Namen: Er sieht, was du in der App siehst.
* In der Liste siehst du, wann er zuletzt benutzt wurde. Mit dem durchgestrichenen Schlüssel-Symbol
  **widerrufst** du ihn – Home Assistant fragt dann nach einem neuen.

## Schritt 2: Integration installieren

**Mit HACS (empfohlen, Updates per Klick):**

1. HACS öffnen → oben rechts **⋮ → Benutzerdefinierte Repositories**.
2. Repository: `https://github.com/Gimlie7/orbit-home-assistant`, Typ **Integration** → Hinzufügen.
3. Nach **Orbit** suchen → **Herunterladen**.
4. **Home Assistant neu starten** (Einstellungen → ⋮ → Home Assistant neu starten).

**Ohne HACS:** den Ordner `custom_components/orbit` aus diesem Repository nach
`/config/custom_components/orbit` kopieren (z. B. mit dem Add-on „Samba share“ oder „File editor“) und neu starten.

## Schritt 3: Integration hinzufügen

**Einstellungen → Geräte & Dienste → Integration hinzufügen → „Orbit“** → Schlüssel einfügen → OK.
Die Server-Adresse ist schon eingetragen.

<img src="bilder/ha-einrichten.webp" width="700" alt="Einrichtungsfenster mit Zugangsschlüssel und Server-Adresse">

## Schritt 4: Fertig

Lade die Seite einmal neu. In der Seitenleiste erscheint **„Familie“** – das Familien-Dashboard hat sich von selbst
angelegt (nur einmal: Löschst du es, kommt es nicht wieder).

<img src="bilder/familie-seitenleiste.webp" width="800" alt="Dashboard Familie in der Seitenleiste">

Weiter: [2 · Bedienen](2-bedienen.md)
