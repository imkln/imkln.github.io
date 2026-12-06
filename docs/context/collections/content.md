# Collection content

## Add a collection

1. Put the cover in [covers/](../../../src/content/collections/covers/) with a lowercase `.jpg` extension.
2. Add a record to [index.json](../../../src/content/collections/index.json) with a unique URL-safe `id`, `title`, `description`, `cover` (the exact filename), and `date` (`YYYY-MM-DD`).
3. Run `bun run build` and open the new cover from `/collections/`. The record generates its link and detail route at `/collections/<id>/`.

Collections appear newest first. Equal dates use the order in `index.json`. Counts are generated from the records.

If the new record changes the expected order or count, update the affected assertions in [the desktop collections tests](../../../tests/e2e/collections.spec.ts).

For a title placed or animated around a feature in the photo, see [title styling](presentation.md#style-one-cover-title). Shared interface text lives in [page.json](../../../src/content/collections/page.json).
