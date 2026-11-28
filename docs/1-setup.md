# 1 · Setup

You need an Orbit account in a group, Home Assistant 2025.1 or newer and (recommended) HACS.
Home Assistant does **not** have to be reachable from the internet – it fetches the data from Orbit itself.

## Step 1: Create an access key in Orbit

In the Orbit app or on [meinorbit.web.app](https://meinorbit.web.app):
**Settings → Family → Advanced → Home Assistant → “Create access key”**.
Give it a name, for example “Kitchen tablet”.

<img src="images/app-home-assistant.webp" width="300" alt="Home Assistant section in the family settings"> <img src="images/app-key.webp" width="300" alt="Window with the access key and the server address">

* The key is shown **only once** – copy it right away.
* It belongs to **one** group and acts on your behalf: it sees what you see in the app.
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

**Settings → Devices & services → Add integration → “Orbit”** → paste the key → Submit.
The server address is already filled in.

<img src="images/ha-setup.webp" width="700" alt="Setup window with access key and server address">

## Step 4: Done

Reload the page. **“Family”** appears in the sidebar – the family dashboard has created itself (only once: if you
delete it, it does not come back).

<img src="images/family-sidebar.webp" width="800" alt="Family dashboard in the sidebar">

Next: [2 · Using it](2-using.md)
