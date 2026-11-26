# The Castle

This is an experiment in acting out a famous story. K.’s walk and the player’s dialogue choices carry the opening of Kafka’s *The Castle*. The current playable story ends when the old man lays a plank across the snow at the cottage door.

## Story and interaction

- Keep the story in English in `locales/en.js`. Use stable IDs in `story.js` so another locale can reuse the same scenes and choices. Keep literary source notes in code comments. The opening and credits are planned for later.
- Let the player decide when the next passage appears, including pauses and telephone calls. Preserve story progress when K. retraces his steps. Returning to the inn in daylight should bring him back to the morning room.
- Let K. observe distant landmarks from where he stands. For people, doors and nearby objects, walk him to the interaction point before it opens. Keep the camera still while the player reads.

## Scene artwork and movement

- Keep the flat, engraved look and the scale of the people and buildings consistent. The exterior SVGs supply the scenery, and `room.js` draws K., the other figures and changing details.
- The daylight walk is one panorama. Keep snow, wheel tracks and hatching in world coordinates so they stay on the ground as the camera pans. Keep the distant skyline in the fixed background. At joins, carry artwork past the image edge or draw adjoining surfaces together. Check corners and snowbanks while walking past them in both directions.
- Crossing the inn threshold uses a two-second fade through black. The signs along the village road lead to walking destinations within the same view.

Open `index.html` directly to play. Use **Test a scene…** to jump to a story beat and `node --test` to check story progression and movement.
