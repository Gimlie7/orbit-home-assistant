# 5 · Kitchen tablet, help and privacy

## Setting up a kitchen tablet

* **Device:** an Android tablet (an older one works too) with a wall mount and permanent power.
* **App:** the Home Assistant app or **Fully Kiosk Browser** (full screen, screen wakes on motion, dark at night).
  In Fully Kiosk set the start URL to the dashboard, e.g.
  `http://homeassistant.local:8123/dashboard-familie/familie`.
* **Hide the sidebar:** bottom left tap your name → “Hide sidebar” – or choose the dashboard as default in the Home
  Assistant app.
* **Own user for the tablet:** Settings → People → add user (e.g. “Kitchen”, without admin rights). The family
  dashboard is visible to everyone.
* **Sound:** tap anywhere on the page once so the timer chime can play (browsers only allow sound after a touch).

## Frequently asked questions

**“Family” does not appear in the sidebar.**
Restart Home Assistant after installing, then reload the page with Ctrl + F5. If a dashboard with the address
`dashboard-familie` already exists, no second one is created. By hand: Settings → Dashboards → Add dashboard →
“New dashboard from scratch” → open it → ✎ → ⋮ → Raw configuration editor → `strategy:` / `  type: custom:orbit`.

**A card shows “Configuration error” or “Custom element doesn’t exist”.**
The card is not loaded yet: restart Home Assistant and reload the page with Ctrl + F5. You can check it at
`http://<home-assistant>:8123/orbit_static/orbit-family-card.js` – program code must appear there.

**“Access key invalid or revoked”.**
The key was revoked in Orbit or no longer belongs to the group. Create a new one in Orbit; Home Assistant asks under
Settings → Devices & services → Orbit to **re-authenticate** – paste the new key there.

**Changes from the app arrive with a delay.**
Home Assistant checks every 30 seconds. Immediately: action `orbit.refresh`.

**An event cannot be changed.**
Change repeating events, birthdays, holidays and events from Outlook, Google or subscriptions in the Orbit app.

**Several Orbit groups.**
Create a key for each group and add the integration once per group. In the cards choose under “Orbit group” which
one is shown.

## Privacy and security

* Home Assistant talks **directly** to Orbit; data goes nowhere else. The card loads no files from third-party
  servers (the font is included). The access key stays in Home Assistant and is never passed to the browser or the
  tablet.
* Orbit only stores a fingerprint of the key, not the key itself.
* The key sees what the person who created it sees – other people’s private tasks stay private.
* If that person leaves the group or the key is revoked, it stops working within a minute.
* Whoever can see the family dashboard sees the family’s data – place the tablet where that is fine.

Back to the [overview](../README.md)
