# Gallows Hill

A playable folk tale set over one night and one morning at The Crooked Willow. A tired traveller can earn a bowl of broth by feeding the innkeeper’s two pigs, then sleep on the bench under the ladder. In his dream a brass whistle plays three notes in the fire. It stays there when he tries the poker. In the morning he can draw it out of the ash.

Open `index.html` directly in a browser, choose Danish or English on the title screen and select **Begynd** or **Begin**. On the marsh road, walk towards the lit inn or click the traveller to read his thought. Click the floor or use the arrow keys to walk. Click a person or object to approach, or reach them with Tab and Enter. Choose a line with the mouse or its number key. Escape or **Step back** closes the conversation. The ⓘ opens the scene narration. Click the traveller himself to read his thoughts wherever he stands. Open **Things** to see what he is carrying and play the three notes. Listen beside the old willow or in the pigsty. After hearing the raven’s clue, he can ask the innkeeper for permission to search the loft by candlelight. Return the gold ring and the innkeeper calls you back at the door with a copper coin. Keep it and you can offer the ring itself at the ferry. The ferryman holds it out so you can still take it back. In daylight, follow the marsh road to the reed cutters’ shelter and take the bootmarked path down to the river. **Ambient sound** toggles the wind, hearth, pigs in the sty and lapping water at the ferry landing. Clouds, hearth flames and candlelight animate automatically.

Wheel ruts lead left from the inn towards the marsh. Bootprints lead right towards the inn. Click either set of tracks or walk to its edge to travel. Deep snow covers the staked path beyond the shelter. At dusk the traveller can follow his tracks back to the lit inn. In the morning he can also catch a sledge back or follow the bootprints to the ferry. To jump between story beats, serve the game on `localhost` (for example, run `python3 -m http.server 8000 --bind 127.0.0.1` and open `http://localhost:8000`). Select **Test mode (jump between scenes)** on the title screen before choosing **Begin**. The **Test a scene…** menu then appears below the game, with checkpoints including two morning visits to the marsh. **Begin again** returns to the title screen, where you choose a language before starting a new night.

When publishing changed assets, bump the shared `?v=` number in `index.html`, `style.css` and `ambience.js` so browsers fetch the new files.

## Story and translation

`story.js` connects interactions to choices, discoveries and room changes. `locales/en.js` contains the original English text and `locales/da.js` contains the Danish translation under the same IDs. English is selected by default. Open `index.html?lang=da` to preselect Danish.

The engraved yard and inn are SVG backgrounds. `room.js` draws the traveller, inhabitants, shadows and moveable objects. Source Serif 4 and Source Sans 3 are bundled for offline reading. The font licence is in [fonts/OFL.txt](fonts/OFL.txt).

Run `node --test` to check dialogue references, movement, scene transitions and puzzle progression. The earlier Kafka prototype is available in Git at `deadd9f`.
