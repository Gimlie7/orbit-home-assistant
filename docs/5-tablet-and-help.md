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
* **At night:** switch on the **night mode** in the dashboard settings – dark screen, big clock, timers, next event
  and bins for tomorrow. Or let Fully Kiosk turn the screen off.
* **During the day:** the **screensaver** shows your photos with a big clock after a few minutes without a touch
  ([3 · Customizing](3-customizing.md)) – nicer than a list nobody looks at.

## How often Home Assistant checks

Home Assistant asks Orbit every **30 seconds** whether anything has changed – a tiny request. Only when something
changed does it fetch the full state (and otherwise once every six hours and at midnight for the new day).

To save requests, it checks less often when nobody needs it:

* **At night** (default 0–5 o’clock) every 5 minutes.
* **When nobody is home** every 5 minutes. “Nobody home” means: there are people in Home Assistant with location
  tracking (the Home Assistant app on the phone, or a router integration) and none of them is home. Without location
  tracking this has no effect.
* When someone **comes home** or the night ends, it checks **immediately**.

Change it under **Settings → Devices & services → Orbit → Configure**: switch night and away mode on or off, set the
night hours and how many minutes to wait.

<img src="images/options.webp" width="700" alt="Configure: how often Home Assistant checks Orbit">

The action `orbit.refresh` fetches the latest state right away at any time.

## Frequently asked questions

**A notice “Orbit can't be reached” under Settings → Repairs.**
Home Assistant hasn’t reached Orbit for 30 minutes – usually the internet or the router. Ticking off on the tablet
is kept and sent later; the notice disappears by itself once Orbit answers.

**A notice “Delete the old Orbit timer automation”.**
Since 1.6 the integration understands timer sentences itself. Delete the automation made from the old “Orbit voice
timer” blueprint, otherwise every timer starts twice.

**Something doesn't work and you want to report it.**
Settings → Devices & services → Orbit → ⋮ → **Download diagnostics**. The file contains numbers and settings only –
no key, no names, no tasks.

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
Home Assistant checks every 30 seconds – at night and when nobody is home only every few minutes (see above).
Immediately: action `orbit.refresh`.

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

Next: [6 · Voice](6-voice.md) · Back to the [overview](../README.md)
