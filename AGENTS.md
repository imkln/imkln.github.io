# Portfolio

A small, frontend-only personal site built with Astro and TypeScript. Visitors browse photo albums through an interactive map and visit a separate Work section. The site is intended for static deployment to GitHub Pages, with no server or database.

See [README.md](README.md) for setup, build, and test commands.

## Example layout

This shows where files go as the site grows.

```text
.
├── README.md
├── docs/
│   ├── context/
│   │   └── portfolio.md                 # Agreed project context
│   └── plans/
│       └── photography-map.md           # An implementation plan
├── src/
│   ├── pages/
│   │   ├── index.astro                  # Site entry
│   │   ├── work/index.astro             # Professional portfolio
│   │   └── photography/
│   │       ├── index.astro              # Map page
│   │       └── [slug].astro             # Album page
│   ├── features/photography/
│   │   ├── data/load-albums.ts          # Loads published album data
│   │   └── presentation/TravelMap.astro # Receives albums through props
│   └── shared/SiteHeader.astro          # Used across sections
├── tests/e2e/photography/map.spec.ts
├── eslint.config.mjs
└── playwright.config.mjs
```
