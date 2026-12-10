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
  await expect(page.locator('.gallery-tile img').first()).toBeVisible();
}

test('should use low-res images in the grid', async ({ page }) => {
  await openGallery(page);
  const tile = await visibleTile(page);
  const photo = tile.locator('img');
  await expect
    .poll(() =>
      photo.evaluate((element) => {
        if (!(element instanceof HTMLImageElement)) return false;
        const longEdge = Math.max(element.naturalWidth, element.naturalHeight);
        return longEdge > 0 && longEdge <= 640;
      }),
    )
    .toBe(true);
});

test('should move photos when you drag', async ({ page }) => {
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
  await openGallery(page);
  const tile = await visibleTile(page);
  const start = await bounds(tile);
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.wheel(0, 24);
  await expect
    .poll(async () => (await bounds(tile)).y)
    .toBeCloseTo(start.y - 24 * 0.76, 1);

  const photo = tile.locator('img');
  const source = await photo.getAttribute('src');
  const before = await bounds(tile);
  await photo.click();

  const preview = page.locator('.gallery-preview');
  await expect(preview).toBeVisible();
  await expect(async () => {
    const enlarged = await bounds(tile);
    expect(enlarged.width).toBeGreaterThan(before.width);
    expect(enlarged.x + enlarged.width / 2).toBeCloseTo(640, 0);
  }).toPass();
  await preview.click();
  await expect(preview).toBeHidden();
  await expect(photo).toHaveAttribute('src', source ?? '');
  expect(await bounds(tile)).toEqual(before);
});

test('should open Photography from About', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Photography' }).click();
  await expect(page).toHaveTitle('Photography');
});
