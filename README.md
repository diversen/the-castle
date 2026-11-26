# The Castle

A short, English-language playable adaptation of the opening of Franz Kafka’s *The Castle*, with original dialogue and canvas illustrations. Follow K. from the snowy bridge to the inn and through Schwarzer’s two telephone calls. In daylight, follow the sign from the bridge to the schoolteacher, then take the bending road to a cottage.

Open `index.html` in a browser. No server or build is required. Click the ground to walk as K., or focus the canvas and use the arrow keys. Click a person or place (or use Tab and Enter on the scene) to approach. Open the ⓘ icon to read the narrator’s description. In a conversation, click a reply or press its number. Escape or **Step back** closes the panel. Select the same person again to reread the exchange. **Begin again** returns to the bridge. For testing, **Test a scene…** starts a fresh run at the selected moment, clearing the current conversation history.

Choose **Ambient sound** to hear the bridge wind, the stove and the two calls. At the inn, collect the bedding from the loft and bring it to the stove. Once K. settles down for the night, the conversation stays with him on the straw sack until morning. The telephone rings when you choose to wait or try to sleep again. Every passage stays on screen until you make a choice. In the morning you can ask about the portrait before going outside. After saying farewell, K. stays at the school gate. Follow the sign to the village road and walk past the frozen window until the lane appears between the gables. Signs lead back one place at a time. At the cottage, knock at the window and then approach the man in the open doorway. The bend is also available as a test start on the village road.

Select the castle towers at night to read Kafka’s opening paragraph. In daylight, K. sees the roofs on the hill. The door at the left of the inn leads back outside. Return to the inn to resume the same conversation.

## Translation

Copy `locales/en.js` to a new locale file such as `locales/da.js`. Register the copy as `castleLocales.da`, set its `lang` to `da`, and translate the values while retaining the IDs. Load its script after the English file in `index.html`. Open `index.html?lang=da` to play that version. English is the default and the fallback for an unknown locale.

The dialogue transitions live in `story.js`, separate from all player-facing text. Run `node --test story.test.cjs` to check every route through the opening.
