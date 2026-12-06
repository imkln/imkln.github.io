import { expect, test as it, type Page } from '@playwright/test';

function collectionLink(page: Page, title: string) {
  return page.getByRole('link', { name: `View collection: ${title}` });
}

it('should browse all four covers in order by scrolling', async ({ page }) => {
  await page.goto('/collections/');
  await expect(collectionLink(page, 'Along Superior')).toBeVisible();
  await expect(page.getByText('Scroll to explore')).toBeVisible();

  for (const title of ['Early Light', 'Blue Ice', 'After Dark']) {
    await page.mouse.wheel(0, 800);
    await expect(collectionLink(page, title)).toBeVisible();
    await expect(page.getByText('Scroll to explore')).toBeHidden();
  }
});

it('should open a collection and return to the same cover', async ({
  page,
}) => {
  await page.goto('/collections/');
  await page.mouse.wheel(0, 800);
  await collectionLink(page, 'Early Light').click();
  await expect(page).toHaveURL('/collections/early-light/');
  await expect(
    page.getByRole('heading', { name: 'Early Light' }),
  ).toBeVisible();

  await page.goBack();
  await expect(collectionLink(page, 'Early Light')).toBeVisible();
  await expect(page.locator('[data-collection="early-light"]')).toHaveClass(
    /is-restored/,
  );
});

it('should move the View collection label with the mouse', async ({ page }) => {
  await page.goto('/collections/');
  const label = page.getByText('View collection', { exact: true });
  await page.mouse.move(200, 200);
  await expect(label).toBeVisible();
  await expect.poll(async () => (await label.boundingBox())?.x).toBe(217);
  await page.mouse.move(360, 320);
  await expect.poll(async () => (await label.boundingBox())?.x).toBe(377);
  await expect.poll(async () => (await label.boundingBox())?.y).toBe(337);
});

it('should reverse a cover transition when scrolling back', async ({
  page,
}) => {
  await page.goto('/collections/');
  const nextCover = page.locator('[data-collection="early-light"]');
  await page.mouse.wheel(0, 320);
  await expect(nextCover).toBeVisible();
  await expect(collectionLink(page, 'Early Light')).toBeHidden();
  await page.mouse.wheel(0, -320);
  await expect(nextCover).toBeHidden();
  await expect(collectionLink(page, 'Along Superior')).toBeVisible();
});

it('should settle near either cover when scrolling stops', async ({ page }) => {
  await page.goto('/collections/');
  await page.mouse.wheel(0, 480);
  await expect(collectionLink(page, 'Early Light')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(616);
  await page.mouse.wheel(0, -296);
  await expect(collectionLink(page, 'Along Superior')).toBeVisible();
});
