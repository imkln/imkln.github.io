# Photo landscape

**Author** imkln · **Ready for implementation** · 2026-12-03

## Overview

The photography section opens on a scrollable journey through one illustrated landscape. Each album is a stop along the way. A portrait or landscape photograph sits within the terrain, with the album title and a link to open it close by.

In the [visual reference](reference.png), the shoreline photograph rises from pale, faceted rock. A lighthouse overlaps its lower edge, the album title sits on open ground, and a rail line draws the eye across the terrain toward a distant shed. The relationship between the photograph and the world around it should carry through to the other stops.

## The problem

Visitors need to recognize each album and know how to open it while they are moving through the illustration. The effect depends on what they see between albums as much as what they see at each stop. If the terrain ends at the edge of each composition, the journey breaks into separate scenes. If the illustration crowds a title or link, browsing becomes harder.

## Goals

- Make adjacent stops feel like places in the same world. Carry visible terrain or a connecting feature through the transition as visitors scroll in either direction.
- Carry the route across multiple screenfuls so visitors can pan past several album stops in one trip.
- Give portrait and landscape photographs room to keep their shape and make contact with the illustrated terrain. Keep the title and album link readable and easy to reach together.
- Keep every album reachable on desktop with reduced motion enabled.

## Non-goals

- The site home page, production album detail layouts, and the Work section are outside scope.
- A phone-specific composition and custom keyboard navigation or focus handling are outside the first release.

## Placeholder albums

Use the reference as the visual baseline for all three stops. The titles, covers, and destinations are placeholders. Each destination shows the same cover and title as its stop and links back to `/photography/`.

| Order | Title | Cover | Destination |
| --- | --- | --- | --- |
| 1 | Along Superior | Portrait of an autumn shoreline | `/photography/along-superior/` |
| 2 | Into the Pines | Landscape of a river winding through trees | `/photography/into-the-pines/` |
| 3 | The Quiet Cove | Portrait of a sheltered cove | `/photography/the-quiet-cove/` |

## Critical user journeys

1. **Browse between albums.** A visitor lands at the first stop and can see which album it represents and how to open it. As they scroll toward the next stop, a recognizable feature such as a shoreline, ridge, or track remains visible through the handoff. Scrolling back retraces the same terrain.
2. **Open an album.** A visitor finds a photo with its title and album link nearby. Clicking the link opens its configured destination.
3. **Browse with reduced motion.** The visitor can reach every stop and open its album using ordinary page scrolling.

## Technical plan

### Page and album stops

Add `/photography/` as a new route in the static site. Keep one ordered set of public album entries in the photography feature's `data/` directory. Each entry supplies the title, album URL, cover image, and text description. Use dimensions from the imported cover to reserve its space. The page passes the ordered entries to the presentation component. Keep image placement and surrounding illustrated elements in the feature's `presentation/` directory so art direction can change independently of album content.

Render each stop as a section with a heading, an image, and an ordinary link with an accessible name that identifies its album. Keep the sections in the same order visually and in the page markup. Use separate layers for the photo, terrain, and foreground details so an illustrated element can overlap the photo while the title and link sit on readable ground. Load the first cover immediately and defer later artwork where practical. Render album links in the static page. Check that published artwork, covers, and generated variants come from the approved public assets.

Follow the reference at Along Superior. Place the portrait on the left, the title and link just right of it, and illustrated shoreline in front of the lower edge. At Into the Pines, put the wide cover on the right above the trestle and set the title and link to its left. At The Quiet Cove, put the portrait on the right and the title and link on open terrain to its left. Carry the shoreline and a rail line past the lighthouse, through the trestle, and toward a lakeside cabin. Keep cover proportions and crop only to fit the intended portrait or landscape frame.

### Movement through the world

Ordinary vertical scrolling moves the view along a route that pans mostly sideways and diagonally, with vertical stretches where they follow the terrain. Keep the view in place while the illustrated world moves beneath it. Use one connected terrain and plan each transition around a visible feature that leads into the next stop. The scroll position determines the point on the route so visitors can pause anywhere or retrace their movement by scrolling back. Start with the first album in view and end with the last album fully readable.

Use three adjacent desktop viewport-width compositions in a shared scene. Frame the first, middle, and last stops at vertical offsets of roughly 18%, 3%, and 24% of the viewport height. Give each transition a bend that follows the rail line. Interpolate linearly between route points and start with 1.15 pixels of document scrolling per pixel of travel through the scene. Clamp the view at the first and last stops. Preserve the fraction of the route traveled when the viewport resizes. Keep these values easy to tune after the owner can scroll through the page and judge the feel.

Start with the stops in ordinary document flow and enable panning once the route can be resolved. Keep this layout when reduced motion is enabled or the motion script is unavailable. Keep the text readable and the links usable if artwork fails to load.

### Acceptance criteria

- The finished route has at least three album stops, shows both portrait and landscape framing, and spans multiple screenfuls on desktop. Placeholder covers are acceptable in both orientations.
- Visitors can pan from the first album through the middle stops to the last album and back. The terrain stays connected across successive transitions in both directions.
- Every stop keeps the photo, title, and link together. Clicking each link opens its configured destination. Links remain available with reduced motion enabled.

## Alternatives considered

- **Separate illustrations for each album.** The scenery would reset at every album, which would break the feeling of moving through one world.
- **Snap to each album as the visitor scrolls.** Each stop could settle into a predictable composition, but snapping can hurry visitors through the terrain between albums and make it harder to pause or reverse mid-transition. The design calls for visitors to set their own pace.
- **Straight vertical movement throughout.** This would be easier to frame across screen sizes and would feel familiar to scroll. The owner chose a route that primarily pans sideways and diagonally. Vertical stretches can still connect stops where they fit the terrain.

## Detailed implementation plan

| File | Work |
| --- | --- |
| `src/pages/photography/index.astro` | Render the photo landscape at the photography section route. Pass in the ordered public album entries at build time. |
| `src/pages/photography/[album].astro` | Render a lightweight placeholder destination for each album, using its title and cover. Add a link back to the landscape. |
| `src/features/photography/data/albums.ts` | Record a stable ID, title, destination URL, cover asset, and alt text for each album. Keep entries in browsing order. Use public cover assets, including placeholders where needed, and working destinations. |
| `src/features/photography/presentation/Landscape.astro` | Render the landscape and ordered album sections. Keep each photo, heading, and link in the same section. Load the first visible cover promptly and reserve dimensions for later covers. |
| `src/features/photography/presentation/Landscape.css` | Lay out album stops in ordinary document flow by default. With panning enabled, keep the viewport in place over the scroll range and layer the connected terrain, stops, and foreground artwork. Keep text on readable ground. |
| `src/features/photography/presentation/route.ts` | Derive the view position for each stop from its rendered placement and use the album order from the page data. Add route points at bends between stops and map the full native scroll range to the route from the first stop to the last. |
| `src/features/photography/presentation/pan.ts` | Enable panning when motion is allowed and route positions can be resolved. Translate the scene between adjacent route points from the current native scroll position. Recalculate the route when the viewport changes and restore normal flow if reduced motion is enabled. |
| `src/features/photography/presentation/assets/terrain.webp`, `foreground.webp` | Add the continuous terrain and transparent foreground artwork, using the reference as the guide. |
| `src/features/photography/data/covers/shore.webp`, `valley.webp`, `cove.webp` | Add the three placeholder covers described above. |
| `tests/e2e/photo-landscape.spec.ts` | Use the desktop project to check that visitors can scroll to every stop and back, that an album link opens its configured destination, and that links remain available in reduced-motion mode. |

Build the static page and verify the album links first. Lay out the connected terrain across the stops, then enable panning and exercise the full route and its fallback behavior.

### Verification

- Run `bun run build` and `bun run test --project=desktop` from the site repo.
- Check the finished route on desktop using ordinary scrolling, a fast scroll, and a reversal partway through a transition. Confirm the dominant movement is sideways or diagonal, the terrain stays connected across the route, and the first and last stops can each be read in full.
- Check that the portrait and landscape stops keep each cover, title, and link together. Open an album by clicking its link and repeat with reduced motion enabled.
- Disable the panning script and verify that the album links are usable in ordinary flow. Check that the text stays readable when artwork is unavailable.

*Drafted with EGM*
