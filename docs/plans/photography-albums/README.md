# Photography album sequence

**Status** · Draft for review

## Experience

`/photography/` opens on a full-screen album cover. Scroll down to bring the next cover up from the bottom of the viewport. Scroll back to reverse the same handoff. Each title emerges from a feature in its cover and settles into a readable position. **View album** sits below the title and follows its angle.

A small, animated downward chevron at the bottom center introduces scrolling on the first album. Clicking it advances to the second album. In the reference, the chevron nudges downward twice and then rests. It fades during the first handoff and reappears when the visitor returns to the opening album. The landing view has just the current cover, title, album link, and opening cue.

[Open the interactive reference](reference.html) and scroll both ways to see the image handoff, title reveals, and opening cue. The reference uses four sample albums and a lightweight sample gallery.

## Sample sequence

| Album | Title reveal | Sample destination |
| --- | --- | --- |
| Along Superior | The title rises from behind the rock and settles along the shoreline. | `/photography/along-superior/` |
| Early Light | The title rises over the ridge into the mist. | `/photography/early-light/` |
| Blue Ice | The title slides out from under the ice slab and settles across the opening. | `/photography/blue-ice/` |
| After Dark | The title emerges from behind the roofline and settles in the sky. | `/photography/after-dark/` |

## Browsing and album links

- Use native vertical scrolling. The visitor can slow down, stop midway through a handoff, or reverse direction. The first and last covers each have a full-screen resting view.
- Keep the outgoing and incoming cover at their full-screen proportions during the handoff. Reveal the incoming cover from bottom to top, with its title reveal beginning as the new image takes over.
- Give each album a title position, angle, entry direction, and foreground mask matched to its cover. Use an individually readable resting position on narrow screens, with a simpler reveal where the crop excludes the foreground feature.
- Render real links to album pages. The preview destinations show the selected album and offer a way back. Browser Back should restore the visitor's place. Only the active album's link can take focus during an animated handoff.
- With reduced motion enabled, show the title at rest and use static image changes. Keep the opening chevron visible without its nudge. A page with JavaScript disabled still shows the covers and links in ordinary vertical flow.

## Implementation outline

1. Add the photography landing route and sample album routes in Astro. Keep the ordered public album data in `src/features/photography/data/`, with a stable ID, title, destination, cover, and image description for each entry.
2. Build the static album sections and sample destinations first. Use local sample images and reserve cover dimensions. Confirm link targets and keyboard order before adding the scroll effect.
3. Add the scroll-driven cover handoff in the presentation layer. Keep the title art direction with the presentation assets. Track the active album to coordinate the title reveal, link focus, and opening chevron.
4. Compare the preview with the reference on desktop and phone. Tune the timing and framing against the sample covers before replacing them with public album assets.

## Proposed verification

- Browse from the opening album to the last album and back. Pause halfway through a handoff, then reverse. Verify that the covers respond to the scroll position and that the final view stays on the last album.
- Activate the opening chevron with pointer and keyboard. Verify it advances to the second album, leaves a usable focus position, and appears again on return to the opening album.
- Open an album from its cover and use Browser Back. Verify the selected album loads and Back restores the browsing position.
- Run the route with reduced motion and with JavaScript disabled. Verify every album remains reachable and its link works.
- Review the settled title and link on each sample cover at desktop and phone sizes. Verify the first and last compositions remain readable.

Site-wide navigation, a progress display, cursor effects, and the final album detail design are deferred.
