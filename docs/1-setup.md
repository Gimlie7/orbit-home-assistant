# 1 · Setup

You need an Orbit account in a group, Home Assistant 2025.1 or newer and (recommended) HACS.
Home Assistant does **not** have to be reachable from the internet – it fetches the data from Orbit itself.

## Step 1: Get a code from Orbit

In the Orbit app or on [meinorbit.web.app](https://meinorbit.web.app):
**Settings → Connections & devices → Home Assistant → “Connect with a code”**.

The app shows a code like `K7QF-2M9X`. It is valid for **10 minutes** and works **once** – leave the window open,
it says “Connected” as soon as Home Assistant has used it.

**Older app without “Connect with a code”?** Choose **“Or with an access key”** (in older versions “Create access
key”), give it a name, for example “Kitchen tablet”, and copy the key.

<img src="images/app-home-assistant.webp" width="300" alt="Home Assistant section in the family settings"> <img src="images/app-key.webp" width="300" alt="Window with the access key and the server address">

* The access key is shown **only once** – copy it right away. (With a code you never see the key – Home Assistant
  gets it directly.)
* Code and key belong to **one** group and act on your behalf: Home Assistant sees what you see in the app.
* The list shows when a key was last used. The crossed-out key icon **revokes** it – Home Assistant then asks for a
  new one.

## Step 2: Install the integration

**With HACS (recommended, one-click updates):**

1. Open HACS → top right **⋮ → Custom repositories**.
2. Repository: `https://github.com/Gimlie7/orbit-home-assistant`, type **Integration** → Add.
3. Search for **Orbit** → **Download**.
4. **Restart Home Assistant** (Settings → ⋮ → Restart Home Assistant).

**Without HACS:** copy the folder `custom_components/orbit` from this repository to
`/config/custom_components/orbit` (for example with the “Samba share” or “File editor” add-on) and restart.

## Step 3: Add the integration

**Settings → Devices & services → Add integration → “Orbit”** → choose:

* **With a code from the app (recommended)** – type in the code. Spaces, dashes and small letters don’t matter. The
  name (e.g. “Kitchen tablet”) is what the app later shows in its list.
* **With an access key** – paste the key. The server address is already filled in.

If Home Assistant says the code is wrong or expired, tap “New code” in the app.

<img src="images/ha-setup.webp" width="700" alt="Setup window with access key and server address">

## Step 4: Done

If you ticked **“Create the Family dashboard”** in the setup window (off by default), reload the page: **“Family”**
appears in the sidebar (created only once – if you delete it, it does not come back). Without the tick nothing is
changed in Home Assistant; add the dashboard yourself in two steps: **Settings → Dashboards → Add dashboard → New
dashboard from scratch**, then ✏️ Edit → ⋮ **Raw configuration editor** and replace everything with
`strategy: {type: custom:orbit}`.

<img src="images/family-sidebar.webp" width="800" alt="Family dashboard in the sidebar">

## Step 5 (optional): Who is who?

**Settings → Devices & services → Orbit → Configure → Next**: match everyone in Orbit with their person in Home
Assistant. Home Assistant suggests matches by first name. Then “Who is where?” shows the phone’s location, voice
commands know everyone, and with **“Set the Orbit status from presence”** Home Assistant sets 🏠/🚶 in Orbit when
someone comes home or leaves.

Next: [2 · Using it](2-using.md)
