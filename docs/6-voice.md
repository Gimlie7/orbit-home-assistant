# 6 · Voice with Assist

Ask Home Assistant about your Orbit day – by voice, on a speaker in the kitchen, or by typing in the Assist dialog.
The integration brings the sentences along (English and German); nothing to set up in Orbit.

## What you can say

| Ask | Example answer |
|---|---|
| “What’s on today?” / „Was steht heute an?“ (also *tomorrow*, *on Friday*) | “Today: 4 tasks: … Dinner is lasagne. 3 overdue.” |
| “What events do we have on Friday?” / „Welche Termine habe ich am 12. Dezember?“ (*today, tomorrow, the day after tomorrow, on Monday, next Monday, this/next week, at the weekend, on December 12*) | “On Friday: 9:00 dentist and 16:00 piano lesson.” |
| “What does Mia have to do today?” / „Was muss Mia heute machen?“ | “Mia has 2 tasks today: … Overdue: …” |
| “What tasks are due today?” / „Was ist überfällig?“ | |
| “What’s on the shopping list?” / „Was steht auf dem Wocheneinkauf?“ | “Weekly shopping has 8 items: 500 g tomatoes, …” |
| “What’s for dinner tomorrow?” / „Was gibt es heute zu essen?“ | “Today: Lasagne.” |
| “Who is home?” / „Wo ist Paul?“ | “Home: Clara and Emil. Out: Nora.” |
| “When is the bin collection?” / „Wann kommt der Müll?“ | “Next: paper tomorrow (Clara), …” |
| “Who has the most points?” / „Wie viele Punkte hat Fiona?“ | |
| “Mark take out the rubbish done by Paul” / „Müll rausbringen ist erledigt, das war Paul“ | “Done: take out the rubbish. Points for Paul.” |
| “Start pasta timer for 10 minutes” / „Starte Nudel-Timer für zehn Minuten“ (also *a timer for half an hour*) | “Pasta timer running: 10 minutes.” |
| “How long is left?” / „Stoppe alle Timer“ | |
| “We need milk” / „Setz Milch auf den Wocheneinkauf“ / „Brot ist alle“ | “Milk is now on Weekly shopping.” |
| “Paul is out” / „Mia ist zu Hause“ / „Emil kommt später“ | “Okay, Paul is out.” – sets the status in Orbit |

The names of your family, lists and open tasks are part of the sentences – the integration keeps them up to date
when something changes in Orbit. Tasks with several people ask “Who did it?” if you don’t say a name.

Switch the voice commands off under **Settings → Devices & services → Orbit → Configure → Voice commands**.

## Hardware and setup – all local, also on a Raspberry Pi 4

1. **A voice speaker:** the [Home Assistant Voice Preview Edition](https://www.home-assistant.io/voice-pe/) (wake
   word “Okay Nabu”, recognised on the device itself). Any other Assist satellite works too; on a tablet the
   Home Assistant app can run Assist with a button.
2. **Speech recognition – Speech-to-Phrase:** Settings → Add-ons → Add-on store → **Speech-to-Phrase** → install
   and start. It only understands the sentences Home Assistant knows (like the ones above), but on a Raspberry Pi 4
   it answers in under a second. (Whisper understands free speech but needs several seconds on a Pi 4.)
3. **Voice – Piper:** Add-on store → **Piper** → install and start (choose a German or English voice).
4. Both appear under **Settings → Devices & services** – confirm them.
5. **Settings → Voice assistants → Home Assistant** (or add one): conversation agent *Home Assistant*, speech-to-text
   *Speech-to-Phrase*, text-to-speech *Piper*, language German or English.
6. Add the Voice PE in Home Assistant (it shows up by itself) and choose this assistant for it.

Speech-to-Phrase learns new names automatically; after adding a new person or list give it a minute.

**Shopping by voice:** once a day the integration fetches the items your family buys (the 300 most frequent from
the last 90 days and from your lists) and adds them to the sentences. So Speech-to-Phrase understands “We need milk”
or „Setz Hafermilch auf die Drogerie“ – the item goes to the list you name, otherwise to the shopping list. Something
you have never bought before: add it once in the app or on the tablet; from the next day it works by voice too.

**Limits of Speech-to-Phrase:** it cannot recognise words it has never seen – a brand-new item or the name of a new
dish. Lists, people, open tasks, your usual items and the usual timer names (pasta, eggs, pizza, tea, rice …) work.
For free speech use Whisper on a stronger computer or Home Assistant Cloud.

Adding items to a list works with Home Assistant’s own sentences: every Orbit list has its name as a voice alias, the
first shopping list also “Shopping list” / „Einkaufsliste“ – “Add milk to Weekly shopping”.

Back to the [overview](../README.md)
