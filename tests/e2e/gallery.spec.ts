import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

async function bounds(element: Locator) {
  const box = await element.boundingBox();
  if (!box) throw new Error('Expected a visible element');
  return box;
}

async function visibleTile(page: Page) {
  const tiles = page.locator('.gallery-tile');
  const index = await tiles.evaluateAll((elements) => {
    const header =
      document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
    return elements.findIndex((element) => {
      const { top, right, bottom, left } = element.getBoundingClientRect();
      return (
        top >= header &&
        left >= 0 &&
        right <= innerWidth &&
        bottom <= innerHeight
      );
    });
  });
  if (index < 0) throw new Error('Expected a photo inside the viewport');
  return tiles.nth(index);
}

async function longEdge(photo: Locator) {
  return photo.evaluate((image: HTMLImageElement) =>
    Math.max(image.naturalWidth, image.naturalHeight),
  );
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

    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.down();
    await page.mouse.move(x + width / 2 + 40, y + height / 2, { steps: 5 });
    await page.mouse.up();

    await expect
      .poll(async () => (await bounds(tile)).x)
      .toBeGreaterThan(x + 20);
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
      const axis = dx ? 'x' : 'y';

      for (let scroll = 0; scroll < 3; scroll++) {
        const tile = await visibleTile(page);
        const before = await bounds(tile);

        await page.mouse.wheel(dx, dy);
        await expect
          .poll(async () => (await bounds(tile))[axis])
          .not.toBe(before[axis]);
        await page.clock.runFor(1600);

        const photo = (await visibleTile(page)).locator('img');
        await expect.poll(() => longEdge(photo)).toBeGreaterThan(0);
      }
    }
  });

  test('follows the finger and keeps moving after a swipe', async ({
    page,
    hasTouch,
  }) => {
    test.skip(!hasTouch);
    const tile = await visibleTile(page);
    const { x, y, width, height } = await bounds(tile);
    const session = await page.context().newCDPSession(page);

    const start = { x: x + width / 2, y: y + height / 2 };
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [start],
    });
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ ...start, x: start.x - 30 }],
    });
    await expect
      .poll(async () => (await bounds(tile)).x, { intervals: [10] })
      .toBeCloseTo(x - 30, 0);
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ ...start, x: start.x - 50 }],
    });
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });

    await expect.poll(async () => (await bounds(tile)).x).toBeLessThan(x - 60);
    await expect(page.locator('.gallery-preview')).toBeHidden();
  });
});

test.describe('Photo preview', () => {
  test('opens the full-size photo and returns to the same spot when closed', async ({
    page,
    hasTouch,
  }) => {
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

    const fullSize = await page
      .locator('template')
      .evaluate(
        (template: HTMLTemplateElement, src) =>
          template.content.querySelector<HTMLImageElement>(`img[src="${src}"]`)
            ?.dataset.zoom,
        thumbnail,
      );
    if (!fullSize) throw new Error('Missing full-size photo');

    const size = await longEdge(photo);
    expect(size).toBeGreaterThan(0);

    if (hasTouch) await photo.tap();
    else await photo.click();

    const preview = page.locator('.gallery-preview');
    await expect(preview).toBeVisible();
    await expect(photo).toHaveAttribute('src', fullSize);
    await expect.poll(() => longEdge(photo)).toBeGreaterThan(size);
    await expect
      .poll(async () => (await bounds(tile)).width)
      .toBeGreaterThan(before.width);

    await preview.click();
    await expect(preview).toBeHidden();
    await expect(photo).toHaveAttribute('src', thumbnail);
    expect(await bounds(tile)).toEqual(before);
  });

  test('keeps the photo centered when the window is resized', async ({
    page,
  }) => {
    const tile = await visibleTile(page);
    await tile.locator('img').click();
    await page.setViewportSize({ width: 800, height: 600 });

    await expect(async () => {
      const { x, y, width, height } = await bounds(tile);
      expect(x + width / 2).toBeCloseTo(400, 0);
      expect(y + height / 2).toBeCloseTo(300, 0);
      await expect(tile).toBeInViewport({ ratio: 1 });
    }).toPass({ timeout: 3000 });
  });
});
