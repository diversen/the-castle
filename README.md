# The Borrowed Shadow

A playable folk tale set over one night and one morning at the Gallows Inn. A tired traveller can earn a bowl of broth by bringing down the rye loaf and feeding the innkeeper’s two pigs, then sleep under the ladder. In his dream, a folded letter lies in the fire with his name on it.

Open `index.html` directly in a browser, choose Danish or English on the title screen and select **Begynd** or **Begin**. The wind starts as you enter the first scene. Click the floor or use the arrow keys to walk. Click a person or object to approach, or reach them with Tab and Enter. Choose a line with the mouse or its number key. Escape or **Step back** closes the conversation. The ⓘ opens the scene narration. Click the traveller himself to read his thoughts wherever he stands. **Ambient sound** toggles the wind and hearth. Clouds, hearth flames and candlelight animate automatically.

Wheel ruts lead left from the inn towards the marsh. Bootprints lead right towards the inn. Click either set of tracks or walk to its edge to travel. At the shelter, decide whether to venture out across the marsh. At dusk he can follow his tracks back to the lit inn. In the morning he can also catch a sledge back. How he fares on the crossing depends on what he ate. **Test a scene…** includes two morning marsh checkpoints for trying the crossing with and without food. **Begin again** returns to the title screen, where you choose a language before starting a new night.

## Story and translation

`story.js` connects interactions to choices, discoveries and room changes. `locales/en.js` contains the original English text and `locales/da.js` contains the Danish translation under the same IDs. English is selected by default. Open `index.html?lang=da` to preselect Danish.

The engraved yard and inn are SVG backgrounds. `room.js` draws the traveller, inhabitants, shadows and moveable objects. Source Serif 4 and Source Sans 3 are bundled for offline reading. The font licence is in [fonts/OFL.txt](fonts/OFL.txt).

Run `node --test` to check dialogue references, movement, scene transitions and puzzle progression. The earlier Kafka prototype is available in Git at `deadd9f`.
