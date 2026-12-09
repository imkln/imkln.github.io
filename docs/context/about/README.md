# About and home

The About page is the home page (`/`). It has a left-aligned professional intro, a large name along the bottom, and the shared header. On load, the intro rises into view line by line, followed by the name at the same stagger.

| Task | File |
| --- | --- |
| Edit the intro or name | [About.astro](../../../src/features/about/About.astro) |
| Adjust typography or placement | [about.css](../../../src/features/about/about.css) |
| Change how the name fits or how the intro is split into lines | [about.ts](../../../src/features/about/about.ts) |
| Adjust reveal timing shared with Photography | [reveal.css](../../../src/shared/styles/reveal.css) |
| Change navigation or profile links | [Header.astro](../../../src/shared/header/Header.astro) |
| Change how the home route is assembled | [index.astro](../../../src/pages/index.astro) |
| Find browser tests for About and profile links | [about.spec.ts](../../../tests/e2e/about.spec.ts) |
