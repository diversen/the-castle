# The Borrowed Shadow

A playable folk tale set over one night and one morning at the Gallows Inn. A traveller with an empty purse accepts a bed in exchange for a letter lost in the inn. Search the room in a dream and decide what to do with the seal before morning.

Open `index.html` directly in a browser, choose Danish or English on the title screen and select **Begynd** or **Begin**. The wind starts as you enter the first scene. Click the floor or use the arrow keys to walk. Click a person or object to approach, or reach them with Tab and Enter. Choose a line with the mouse or its number key. Escape or **Step back** closes the conversation. The ⓘ opens the scene narration. Click the traveller himself to read his thoughts wherever he stands. **Ambient sound** toggles the wind and hearth.

The **Test a scene…** menu starts a fresh run at dusk, at the evening bargain, in the dream, on either morning branch or in the yard. **Begin again** starts a new night. The morning yard is open to explore. Returning to the inn resumes the morning that follows the player's choice about the seal.

## Story and translation

`story.js` connects interactions to choices, discoveries and room changes. `locales/en.js` contains the original English text and `locales/da.js` contains the Danish translation under the same IDs. English is selected by default. Open `index.html?lang=da` to preselect Danish.

The engraved yard and inn are SVG backgrounds. `room.js` draws the traveller, inhabitants, shadows and moveable objects. Source Serif 4 and Source Sans 3 are bundled for offline reading. The font licence is in [fonts/OFL.txt](fonts/OFL.txt).

Run `node --test` to check dialogue references, movement, scene transitions and puzzle progression. The earlier Kafka prototype is available in Git at `deadd9f`.
