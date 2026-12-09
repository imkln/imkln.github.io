# Gallery

Photography lives at `/gallery/`. Photos rise into view row by row on load. Drag or scroll to move the grid, and click a photo to zoom in.

Put lowercase `.jpg` files in [gallery/](../../../src/assets/gallery/). The gallery loads them in filename order and displays them at equal area in their original aspect ratios.

Run `bun run build` and open the photo at `/gallery/`.

| Task | File |
| --- | --- |
| Gallery shell and styles | [Gallery.astro](../../../src/features/gallery/Gallery.astro), [gallery.css](../../../src/features/gallery/gallery.css) |
| Grid layout, panning, and tile recycling | [gallery.ts](../../../src/features/gallery/gallery.ts), [layout.ts](../../../src/features/gallery/layout.ts) |
| Photo preview and zoom | [preview.ts](../../../src/features/gallery/preview.ts) |
| Drag and scroll input | [pan.ts](../../../src/features/gallery/pan.ts) |
| Shared navigation and profile links | [Header.astro](../../../src/shared/header/Header.astro) |
| Change photo loading or order | [photos.ts](../../../src/features/gallery/photos.ts) |
| Adjust reveal timing shared with About | [reveal.css](../../../src/shared/styles/reveal.css) |
| Find browser tests for Photography | [gallery.spec.ts](../../../tests/e2e/gallery.spec.ts) |
