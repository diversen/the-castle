# The Castle

A short, English-language playable adaptation of the opening of Franz Kafka’s *The Castle*, with original dialogue and canvas illustrations. Follow K. from the snowy bridge to the inn and through Schwarzer’s two telephone calls. In daylight, follow the sign from the bridge to the schoolteacher, then take the bending road to a cottage.

Open `index.html` in a browser. No server or build is required. Click the ground to walk as K., or focus the canvas and use the arrow keys. Click a person or place (or use Tab and Enter on the scene) to approach. Open the ⓘ icon to read the narrator’s description. In a conversation, click a reply or press its number. Escape or **Step back** closes the panel. Select the same person again to reread the exchange. **Begin again** returns to the bridge. For testing, **Test a scene…** starts a fresh run at the selected moment, clearing the current conversation history.

Choose **Ambient sound** to hear the bridge wind, the stove and the two calls. At the inn, collect the bedding from the loft and bring it to the stove. Once K. settles down for the night, the conversation stays with him on the straw sack until morning. The telephone rings when you choose to wait or try to sleep again. Every passage stays on screen until you make a choice. In the morning you can ask about the portrait before going outside. The camera follows K. across the bridge and through the inn. In daylight the inn door, school gate, village road and cottage share one continuous walk. After saying farewell, look for the sunlit tower window and follow the road. At the broken cartwheel, look back and choose whether to try the narrow lane. Click a sign to walk to the next landmark, or use the arrow keys. You can retrace the same route. At the cottage, take one more step through the snow and listen at the wall. A snowball against the window brings the old man to the door. The bend is also available as a test start on the village road.

Select the castle towers at night to read Kafka’s opening paragraph. In daylight, K. sees the roofs on the hill. The door at the left of the inn leads back outside. Crossing the threshold in either direction fades the scene through black over two seconds. Returning in daylight brings K. back to the morning room.

The current story ends when the old man lays a plank across the snow and invites K. inside. Select **At the cottage door** in the scene menu to play that last exchange.

## Typography

Dialogue uses Source Serif 4, with Source Sans 3 for speaker names. Both are bundled for offline play. The dialogue colours in `style.css` come from the scenery’s blue-grey shadows, pale snow and amber window light. The font licence is in [fonts/OFL.txt](fonts/OFL.txt).

## Translation

Copy `locales/en.js` to a new locale file such as `locales/da.js`. Register the copy as `castleLocales.da`, set its `lang` to `da`, and translate the values while retaining the IDs. Load its script after the English file in `index.html`. Open `index.html?lang=da` to play that version. English is the default and the fallback for an unknown locale.

The dialogue transitions live in `story.js`, separate from all player-facing text. Run `node --test` to check the story routes, camera tracking and interactions.
