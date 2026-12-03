# Portfolio

A personal site for photography and professional work.

## Build and test

```sh
bun install --frozen-lockfile
bun run check
bun run build
```

The build runs lint, formatting, and type checks before writing the static site to `dist/`.

For browser tests, install Chromium once with `bun --bun playwright install chromium`, then run `bun run test`. Playwright builds and serves the site and runs desktop and phone profiles. Browser test cases will arrive with the first feature.

See [AGENTS.md](AGENTS.md) for the example file layout.
