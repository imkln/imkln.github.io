# Portfolio

My software engineering portfolio and photography gallery.

## Run locally

```sh
bun install --frozen-lockfile
bun --bun astro dev
```

## Build and test

```sh
bun run build                          # Lint, check formatting and types, build dist/
bun run test                           # Unit tests
bun --bun playwright install chromium  # Browser setup
bun run test:e2e                       # Desktop Playwright tests
```
