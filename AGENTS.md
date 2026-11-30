# Gallows Hill

The traveller finds shelter at The Crooked Willow. In the dream, a small brass whistle plays a short tune and stays in the fire when the traveller tries to lift it with the poker. In the morning he can draw it out of the ash beside the burning fire with the same poker. The previous Kafka prototype is in Git at `deadd9f`.

## Story and interaction

- Draw on the atmosphere of Otfried Preußler’s *Krabat*. Ground the traveller’s unease in ordinary work, hunger, winter light and unfamiliar customs. Let the uncanny emerge through his own experiences and dreams, with original characters, dialogue and plot.
- English is the game's primary language. Write and edit the story in `locales/en.js` first, then update the Danish translation in `locales/da.js`.
- Use Danish by default in all sessions when discussing the story with the user, including story proposals, scene descriptions and dialogue drafts.
- In each locale, `lines` holds dialogue and narration, `actions` holds the player's choices, and `places` holds scene names and descriptions. Keep the IDs stable when editing wording so `story.js` can use the same scenes and choices in both languages.
- Use the `player` speaker in `lodgingDialogue` for the traveller’s inner thoughts. Thoughts appear in white italics, player choices in gold, and scene descriptions in the narrator’s regular type throughout the game.
- Keep literary source notes in code comments. The black title screen offers both languages. Credits are planned for later.
- Let the player decide when the next passage appears, including pauses and discoveries. Preserve story progress when the traveller retraces his steps. Returning to the inn in daylight should bring him back to the morning room.
- Let the traveller observe distant landmarks from where he stands. For people, doors and nearby objects, walk him to the interaction point before it opens. Keep the camera still while the player reads.

## Scene artwork and movement

- Keep the flat, engraved look and the scale of the people and buildings consistent. The exterior SVGs supply the scenery, and `room.js` draws the traveller, the other figures and changing details.
- Keep snow, wheel tracks and hatching in world coordinates so they stay on the ground as the camera pans. Keep the distant skyline in the fixed background. At joins, carry artwork past the image edge or draw adjoining surfaces together. Check corners and snowbanks while walking past them in both directions.
- Crossing the inn threshold uses a two-second fade through black.

Open `index.html` directly to play. Use **Test a scene…** to jump to a story beat and `node --test` to check story progression and movement.
