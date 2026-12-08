import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

async function visibleTile(page: Page) {
  const tiles = page.locator('.gallery-tile');
  const index = await tiles.evaluateAll((elements) =>
    elements.findIndex((element) => {
      const { top, right, bottom, left } = element.getBoundingClientRect();
      return (
        top >= 0 && left >= 0 && right <= innerWidth && bottom <= innerHeight
      );
    }),
  );
  if (index < 0) throw new Error('Expected a tile inside the viewport');
  return tiles.nth(index);
}

async function bounds(element: Locator) {
  const box = await element.boundingBox();
  if (!box) throw new Error('Expected a visible element');
  return box;
}

async function openGallery(page: Page) {
  await page.goto('/gallery/');
  await expect(page.locator('.gallery-plane')).not.toHaveAttribute('inert');
}

test('should move photos up when you scroll down', async ({ page }) => {
  await openGallery(page);
  const tile = await visibleTile(page);
  const before = await bounds(tile);
  await page.mouse.move(
    before.x + before.width / 2,
    before.y + before.height / 2,
  );
  await page.mouse.wheel(0, 24);

  await expect
    .poll(async () => (await bounds(tile)).y)
    .toBeLessThan(before.y - 10);
});

test('should move photos when you drag', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openGallery(page);
  const tile = await visibleTile(page);
  const before = await bounds(tile);

  const x = before.x + before.width / 2;
  const y = before.y + before.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 40, y, { steps: 5 });
  await page.mouse.up();

  await expect
    .poll(async () => (await bounds(tile)).x)
    .toBeGreaterThan(before.x + 20);
  await expect(page.locator('.gallery-preview')).toBeHidden();
});

test('should open and close a photo after scrolling', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openGallery(page);
  const original = await visibleTile(page);
  const originalSource = await original.locator('img').getAttribute('src');

  await page.mouse.move(640, 400);
  await page.mouse.wheel(4790, 3310);
  await expect
    .poll(async () =>
      (await visibleTile(page)).locator('img').getAttribute('src'),
    )
    .not.toBe(originalSource);

  const tile = await visibleTile(page);
  const source = await tile.locator('img').getAttribute('src');
  const before = await bounds(tile);
  await tile.click();

  const preview = page.locator('.gallery-preview');
  await expect(preview).toBeVisible();
  await expect(preview.locator('img')).toHaveAttribute('src', source ?? '');
  await preview.locator('img').click();
  await expect(preview).toBeHidden();
  await expect(tile.locator('img')).toHaveAttribute('src', source ?? '');
  expect(await bounds(tile)).toEqual(before);
});

for (const [name, profile] of [
  ['GitHub', 'https://github.com/imkln'],
  ['LinkedIn', 'https://www.linkedin.com/in/imkln'],
] as const) {
  test(`should open ${name} in a new tab`, async ({ page }) => {
    await page.context().route(profile, (route) => route.fulfill({ body: '' }));
    await page.goto('/gallery/');

    const link = page.getByRole('link', { name, exact: true });
    await link.hover();
    await expect(link.getByText('↗', { exact: true })).toBeVisible();

    const [tab] = await Promise.all([page.waitForEvent('popup'), link.click()]);
    await expect(tab).toHaveURL(profile);
  });
}
