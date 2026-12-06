# Portfolio

A personal site for photography and professional work.

## Build and test

```sh
bun install --frozen-lockfile
bun run build                          # Lint, check formatting and types, build dist/
bun run test                           # Unit tests
bun --bun playwright install chromium  # Browser setup
bun run test:e2e                       # Desktop Playwright tests
```
