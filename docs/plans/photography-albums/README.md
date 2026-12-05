# Photography collection sequence

**Status** · Design approved for implementation

## Experience

`/photography/` opens on a full-screen collection cover. As the visitor scrolls down, the next cover rises into view along a gently bowed edge that flattens as the image fills the screen. Scrolling back reverses the same transition. A pause midway holds the composition. When the visitor is already close to completing a transition in the direction they were scrolling, releasing the scroll eases through the remaining part.

Each title emerges from a feature in its photograph once the cover fills the screen. **View collection** sits below the title at the same angle, without an underline. Its diagonal arrow gently moves outward and back on a loop.

A small down arrow at the bottom center introduces scrolling on the first cover. It nudges downward on a loop, fades during the first transition, and reappears on return to the opening cover. Clicking it advances to the second collection.

[Download the interactive HTML reference](reference.html) and open it in a browser to review the four sample covers. The sample destinations demonstrate the cover link and return behavior. The collection detail pages and their gallery layout are outside the scope of this plan.

## Sample sequence

| Collection | Title reveal | Sample destination |
| --- | --- | --- |
| Along Superior | The title rises from behind the rock and settles along the shoreline. | `/photography/along-superior/` |
| Early Light | The title rises over the ridge into the mist. | `/photography/early-light/` |
| Blue Ice | The title slides out from under the ice slab and settles across the opening. | `/photography/blue-ice/` |
| After Dark | The title emerges from behind the roofline and settles in the sky. | `/photography/after-dark/` |

## Browsing and collection links

- Keep the covers at their full-screen proportions throughout the reversible transition. The first and last covers have a full-screen resting view.
- Give each title a position, angle, entry direction, and foreground mask matched to its cover. Adapt the composition to narrow screens. Begin the incoming title reveal after its cover fills the screen so it does not restart during the transition.
- Link each cover to its collection destination. Browser Back should return the visitor to that cover. Only the current collection link can take focus.
- With reduced motion enabled, use static cover changes, show titles at rest, and keep both arrows still. In the production route, covers and links should remain available in ordinary vertical flow when JavaScript is disabled.

## Implementation outline

1. Add the photography landing route in Astro. Keep the ordered public collection data in `src/features/photography/data/`, with a stable ID, title, destination, cover, and image description for each entry.
2. Build the static cover sections and wire up the collection links. Confirm link targets and keyboard order before adding the scroll effect.
3. Add the curved, scroll-driven transition and the close-range easing in the presentation layer. Track the current cover to coordinate the title reveal, link focus, and opening arrow.
4. Compare the implementation with the reference on desktop and phone. Tune timing and framing with the sample covers before replacing them with public collection assets.

## Proposed verification

- Scroll between covers in both directions. Pause midway and confirm the view holds. Stop near the end of a transition and confirm it eases into the next cover in that direction.
- Verify the title starts revealing only after its cover fills the screen and stays readable when settled on desktop and phone.
- Verify both arrows loop. Activate the opening arrow with a pointer and keyboard, check that focus stays usable, and verify the arrow reappears when returning to the opening cover.
- Follow **View collection**, then use Browser Back to return to the same cover. Verify only the current cover link takes focus.
- Run the route with reduced motion and with JavaScript disabled. Verify that every cover and collection link remains reachable.

Site-wide navigation, a progress display, and cursor effects are outside the scope of this plan.
