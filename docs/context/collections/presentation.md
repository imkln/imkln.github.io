# Collection presentation

## Style one cover title

Add optional `titleStyle` CSS properties to that record in [index.json](../../../src/content/collections/index.json).

| Change | Properties |
| --- | --- |
| Resting position and size | `--title-x`, `--title-y`, `--title-size` |
| Entry offset and timing | `--from-x`, `--from-y`, `--title-duration`, `--title-timing` |
| Photo area that hides the title | `--foreground` with a CSS `polygon(...)` |

See [Sequence.css](../../../src/features/collections/presentation/sequence/Sequence.css) for defaults and all supported properties.

## Change shared behavior

| Change | Start here |
| --- | --- |
| Cover markup, link, or interface layout | [Sequence.astro](../../../src/features/collections/presentation/sequence/Sequence.astro) and [Sequence.css](../../../src/features/collections/presentation/sequence/Sequence.css) |
| Which cover is active or where scrolling settles | [position.ts](../../../src/features/collections/presentation/sequence/position.ts) |
| How scrolling paints, settles, or restores a cover | [scroll.ts](../../../src/features/collections/presentation/sequence/scroll.ts) |
| How the pointer label follows the mouse or remembers the opened collection | [controls.ts](../../../src/features/collections/presentation/sequence/controls.ts) |

Leave keyboard behavior to the browser. Verify changes with `bun run test` and `bun run test:e2e`. Browser coverage is desktop only.
