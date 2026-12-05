# Photography collection sequence

- **Author** imkln
- **Status** Approved
- **Date** 2026-12-04

---

## Overview

The photography landing page at `/photography/` lets visitors browse a sequence of full-screen collection covers before opening a collection. Visitors start on Along Superior and scroll through Early Light, Blue Ice, and After Dark. Each new cover rises along a gently bowed edge that flattens as the image fills the screen. Once the cover fills the screen, its title emerges from a feature in the photograph and a **View collection** link appears below it.

## The Problem

Visitors need to browse the photographs at their own pace and know which collection they can open at any point. A transition that advances too readily can interrupt a pause or a reversal. If a title or link becomes active while the covers are still changing, visitors can lose track of which photograph it belongs to. Opening a collection should also preserve the visitor’s place when they return.

## Goals

- Keep each cover at its full-screen proportions during transitions and give the first and last covers a full-screen resting view. Allow visitors to reverse the transition or pause midway. Ease through the remaining portion when visitors release the scroll close to a resting cover in their direction of travel.
- Reveal each title after its cover fills the screen. Match the title’s position, angle, entry direction, and foreground mask to the photograph. Adapt the composition for narrow screens and keep the title and link legible.
- Place **View collection** beneath each title at the same angle. Use a text label without an underline and a diagonal arrow that moves outward and back. Restore the same cover when the visitor returns with Browser Back.
- Show a small down arrow at the bottom center of the first cover. Let it nudge downward, fade during the first transition, and reappear when the visitor returns. Make it advance to the second cover when clicked or tapped.
- While the pointer is over the opening arrow button or a **View collection** link, slightly speed up that control’s arrow animation. Return it to its normal pace when the pointer leaves.

## Non-Goals

- Collection detail pages and their gallery layout are outside this design. The sample destinations demonstrate the expected link and return behavior.
- Site-wide navigation, a progress display, and cursor effects are outside this design.
- Reduced-motion behavior and a JavaScript-disabled fallback are outside this design.
- Keyboard navigation and focus management are outside this design.

## Open Questions

- What public cover files and image descriptions will replace the four reference samples?
- Which destination pages will be available when the landing page ships? The reference demonstrates link and return behavior with sample destinations. Production destination pages are outside this design.

## Critical User Journeys

### Browse the cover sequence

- **Given** a visitor opens `/photography/` on a desktop or phone and sees Along Superior fill the screen.
- **When** they scroll toward the next cover, pause during the transition, and reverse direction.
- **Then** the curved edge tracks their scroll in both directions and holds at an intermediate position. Releasing near completion eases to the resting view in the direction of travel. The same sequence reaches a full-screen After Dark and can be retraced to Along Superior.

### Use the opening arrow

- **Given** Along Superior fills the opening view.
- **When** the visitor hovers over the down arrow button, clicks it, then scrolls back.
- **Then** its loop speeds up during hover, clicking advances to Early Light, and the cue returns at the opening cover.

### Open a collection and return

- **Given** a cover has filled the stage and its title and **View collection** control have appeared.
- **When** the visitor hovers over the link, opens it, and uses Browser Back.
- **Then** the arrow loop speeds up during hover, the link opens the configured destination, and the landing page returns to that cover.

## Technical Plan

### Astro route and feature files

The Astro route at `src/pages/photography/index.astro` loads the ordered collection entries at build time and passes them into `CoverSequence.astro`. Keep the entries and imported cover files under `src/features/photography/data/`. Each entry has a stable ID, title, destination, cover, and image description. Keep cover framing, title placement, and foreground masks in `src/features/photography/presentation/`, keyed by collection ID. This lets art direction change independently of collection order and link data.

| Area | Responsibility |
| --- | --- |
| `src/pages/photography/index.astro` | Assemble the landing route and supply collection data as props. |
| `src/features/photography/data/collections.ts` and `data/covers/` | Define the order, destinations, descriptions, and imported image assets. |
| `src/features/photography/presentation/CoverSequence.astro` | Render the stage, cover sections, and controls. |
| `src/features/photography/presentation/CoverSequence.css` | Set full-screen framing, layers, responsive placement, and animation styles. |
| `src/features/photography/presentation/cover-scroll.ts` | Read native scroll progress, paint the wipe, and handle settling, current-cover state, and return position. |

### Scroll position and the curved edge

Size the scroll area to give each pair of neighboring covers one viewport of travel. Keep a sticky full-screen stage inside it. Read the native document scroll position relative to the stage’s scroll area and divide it into intervals between covers. Clamp before the first and after the last interval. Render during animation frames so the view tracks the latest scroll position during both fast and slow input.

Use the reference’s timing as the starting point. Hold the outgoing cover fully visible for the first 24% of each interval, reveal the incoming cover over the middle 52%, and hold the incoming cover fully visible for the remaining 24%. During the reveal, paint the incoming cover above the outgoing cover and clip it to the area below a curved edge. The edge rises as progress increases, bows gently in the middle, and flattens at full coverage. Apply the reference’s subtle image drift and scale as a function of the same progress. Both images remain full-bleed and keep their aspect ratios.

On scroll end, check the last direction of travel and the distance to the end of the wipe in that direction. Start with the reference’s forward window of 64–76% of the interval and reverse window of 24–36%. Within that window, use a short native smooth scroll into the adjacent resting portion of the interval. Outside the window, leave the scroll position where the visitor stopped. Wait for an active touch gesture to end before settling. Use a short idle timer where the browser does not provide a scroll-end event. Derive the wipe from actual scroll position throughout, including when the visitor interrupts the settling scroll.

### Titles, links, and return position

Once the cover fills the stage, the title starts hidden behind a feature in the photograph and moves past that feature’s edge into view. Layer a masked copy of the photograph above the title so the feature continues to hide the letters as they pass behind it. Keep **View collection** above that mask. Use the reference’s per-cover placement, angle, entry direction, and mask, with distinct crop and placement values where needed on narrow screens. Keep the title and foreground aligned to the same image as it crops. A reversal before full coverage leaves the incoming title untriggered, and further scrolling within the resting portion leaves the current reveal running.

| Collection | Title movement and resting position | Sample destination |
| --- | --- | --- |
| Along Superior | Rises from behind the rock and settles along the shoreline. | `/photography/along-superior/` |
| Early Light | Rises over the ridge into the mist. | `/photography/early-light/` |
| Blue Ice | Slides out from under the ice slab and settles across the opening. | `/photography/blue-ice/` |
| After Dark | Emerges from behind the roofline and settles in the sky. | `/photography/after-dark/` |

Render **View collection** as an ordinary anchor to the configured destination, with an accessible name that identifies the collection. Store the active collection ID on the landing page’s browser history entry when the visitor opens a collection in the same tab. On Browser Back, use the stored ID and current viewport dimensions to restore that cover. A fresh visit starts at Along Superior.

### Opening cue and arrow motion

Render the down arrow as a button at the bottom center of Along Superior. Clicking or tapping it scrolls to Early Light. Fade the cue during the first transition and restore it when the opening cover returns. Each arrow uses a repeating movement matched to its direction. While a pointer hovers over the button or the **View collection** link, raise that arrow’s playback rate slightly. Restore the normal rate on pointer exit and keep the loop continuous through the rate change.

---

### Additional Resources

- [Approved experience and sample destinations](https://github.com/imkln/imkln.github.io/blob/47b6b65c949e5a534e76fb9c4ac24e922b678c41/docs/plans/photography-albums/README.md)
- [Interactive reference](https://github.com/imkln/imkln.github.io/blob/47b6b65c949e5a534e76fb9c4ac24e922b678c41/docs/plans/photography-albums/reference.html)

*Drafted with EGM*
