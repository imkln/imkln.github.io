import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

async function bounds(element: Locator) {
  const box = await element.boundingBox();
  if (!box) throw new Error('Expected a visible element');
  return box;
}

let markedTiles = 0;

async function visibleTile(page: Page) {
  const tiles = page.locator('.gallery-tile');
  const index = await tiles.evaluateAll((elements) => {
    const header = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
    return elements.findIndex((element) => {
      const { top, right, bottom, left } = element.getBoundingClientRect();
      return top >= header && left >= 0 && right <= innerWidth && bottom <= innerHeight;
    });
  });
  if (index < 0) throw new Error('Expected a photo inside the viewport');

  const id = String(++markedTiles);
  await tiles.nth(index).evaluate((element, value) => {
    element.setAttribute('data-test-id', value);
  }, id);

  return page.locator(`.gallery-tile[data-test-id="${id}"]`);
}

async function gridLayout(page: Page) {
  return page
    .locator('.gallery-tile')
    .evaluateAll((elements) => elements.map((element) => element.getAttribute('style')).sort());
}

async function longEdge(photo: Locator) {
  return photo.evaluate((image: HTMLImageElement) => Math.max(image.naturalWidth, image.naturalHeight));
}

test.beforeEach(async ({ page }) => {
  await page.goto('/gallery/');
  await expect(page.locator('.gallery-tile img').first()).toBeVisible();
});

test.describe('Panning', () => {
  test('drags photos without opening them', async ({ page, hasTouch }) => {
    test.skip(hasTouch);
    const tile = await visibleTile(page);
    const { x, y, width, height } = await bounds(tile);

    const centerX = x + width / 2;
    const centerY = y + height / 2;

    await page.mouse.move(centerX, centerY);
    await page.mouse.down();
    await page.mouse.move(centerX + 40, centerY, { steps: 5 });
    await page.mouse.up();

    await expect.poll(async () => (await bounds(tile)).x).toBeGreaterThan(x + 20);
    await expect(page.locator('.gallery-preview')).toBeHidden();
  });

  test('keeps scrolling in all four directions', async ({ page }) => {
    await page.clock.install();
    await page.mouse.move(200, 300);

    for (const [dx, dy] of [
      [10000, 0],
      [-10000, 0],
      [0, 10000],
      [0, -10000],
    ] as const) {
      for (let scroll = 0; scroll < 3; scroll++) {
        const before = await gridLayout(page);

        await page.mouse.wheel(dx, dy);
        await page.clock.runFor(1600);
        await expect.poll(() => gridLayout(page)).not.toEqual(before);

        const photo = (await visibleTile(page)).locator('img');
        await expect.poll(() => longEdge(photo)).toBeGreaterThan(0);
      }
    }
  });

  test('follows the finger and keeps moving after a swipe', async ({ page, hasTouch }) => {
    test.skip(!hasTouch);
    const tile = await visibleTile(page);
    const { x, y, width, height } = await bounds(tile);
    const session = await page.context().newCDPSession(page);

    const startX = x + width / 2;
    const startY = y + height / 2;

    function touch(type: 'touchStart' | 'touchMove' | 'touchEnd', distance = 0) {
      const touchPoints = type === 'touchEnd' ? [] : [{ x: startX - distance, y: startY }];
      return session.send('Input.dispatchTouchEvent', { type, touchPoints });
    }

    await touch('touchStart');
    await touch('touchMove', 30);
    await expect.poll(async () => (await bounds(tile)).x, { intervals: [10] }).toBeCloseTo(x - 30, 0);

    await touch('touchMove', 50);
    await touch('touchEnd');
    await expect.poll(async () => (await bounds(tile)).x).toBeLessThan(x - 60);
    await expect(page.locator('.gallery-preview')).toBeHidden();
  });
});

test.describe('Photo preview', () => {
  test('opens the full-size photo and returns to the same spot when closed', async ({ page, hasTouch }) => {
    if (!hasTouch) {
      await page.clock.install();
      await page.mouse.move(200, 300);
      await page.mouse.wheel(0, 240);
      await page.clock.runFor(1600);
    }

    const tile = await visibleTile(page);
    const photo = tile.locator('img');
    const before = await bounds(tile);
    const thumbnail = await photo.getAttribute('src');
    if (!thumbnail) throw new Error('Missing thumbnail');

    const fullSize = await page.locator('.gallery-photos').evaluate((script, src) => {
      const photos = JSON.parse(script.textContent) as { imageUrl: string; thumbnailUrl: string }[];
      return photos.find(({ thumbnailUrl }) => thumbnailUrl === src)?.imageUrl;
    }, thumbnail);
    if (!fullSize) throw new Error('Missing full-size photo');

    const size = await longEdge(photo);
    expect(size).toBeGreaterThan(0);

    if (hasTouch) await photo.tap();
    else await photo.click();

    const preview = page.locator('.gallery-preview');
    await expect(preview).toBeVisible();
    await expect(photo).toHaveAttribute('src', fullSize);
    await expect.poll(() => longEdge(photo)).toBeGreaterThan(size);
    await expect.poll(async () => (await bounds(tile)).width).toBeGreaterThan(before.width);

    await preview.click();
    await expect(preview).toBeHidden();
    await expect(photo).toHaveAttribute('src', thumbnail);
    expect(await bounds(tile)).toEqual(before);
  });

  test('keeps the photo centered when the window is resized', async ({ page }) => {
    const tile = await visibleTile(page);
    await tile.locator('img').click();
    await page.setViewportSize({ width: 800, height: 600 });

    await expect(async () => {
      const { x, y, width, height } = await bounds(tile);
      expect(x + width / 2).toBeCloseTo(400, 0);
      expect(y + height / 2).toBeCloseTo(300, 0);
      await expect(tile).toBeInViewport({ ratio: 0.99 });
    }).toPass({ timeout: 3000 });
  });
});

test.describe('Filtering', () => {
  test('shows only the photos in the chosen collection', async ({ page, hasTouch }) => {
    test.skip(hasTouch);
    const filter = page.locator('.gallery-filter');

    await filter.getByRole('button', { name: 'All' }).hover();
    await filter.getByRole('button', { name: 'Chicago' }).click();

    await expect
      .poll(() =>
        page.locator('.gallery-tile img').evaluateAll((images) => {
          return new Set(images.map((image) => image.getAttribute('src'))).size;
        }),
      )
      .toBe(3);
  });

  test('is hidden on phones', async ({ page, hasTouch }) => {
    test.skip(!hasTouch);
    await expect(page.locator('.gallery-filter')).toBeHidden();
  });
});
