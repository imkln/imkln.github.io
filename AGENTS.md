# Portfolio

A small, frontend-only portfolio with an interactive photography map and a separate Work section.

- **Stack** — Astro, TypeScript, and Bun. ESLint and Prettier for checks, and Playwright for browser tests.
- **Deployment** — Publish the static `dist/` build to GitHub Pages after the build and browser checks pass. Deployment is planned.

See [README.md](README.md) for setup, build, and test commands.

## Directory guide

```text
.
├── README.md
├── docs/
│   ├── context/                  # Project context and decisions
│   └── plans/                    # Design proposals and steps for building features
├── src/
│   ├── pages/                    # Astro routes
│   ├── features/
│   │   └── <feature>/
│   │       ├── data/             # Loads feature data
│   │       └── presentation/     # Renders data passed in as props
│   └── shared/                   # Code used across features
├── tests/e2e/                    # Browser tests
├── eslint.config.mjs
└── playwright.config.mjs
```
