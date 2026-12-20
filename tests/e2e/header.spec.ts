import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function openMenu(page: Page) {
  await page.getByRole('button', { name: 'Open navigation' }).tap();
}

test.describe('Navigation', () => {
  test('navigates between About, Photography and Blog', async ({
    page,
    hasTouch,
  }) => {
    await page.goto('/');

    const nav = page.getByRole('navigation');

    for (const [name, path] of [
      ['Photography', '/gallery/'],
      ['Blog', '/blog/'],
      ['About', '/'],
    ] as const) {
      if (hasTouch) await openMenu(page);
      await nav.getByRole('link', { name }).click();
      await expect(page).toHaveURL(path);
    }
  });

  test('opens and closes the mobile menu', async ({ page, hasTouch }) => {
    test.skip(!hasTouch);
    await page.goto('/');
    const nav = page.getByRole('navigation');

    await openMenu(page);

    for (const name of ['About', 'Photography', 'Blog', 'GitHub', 'LinkedIn']) {
      await expect(nav.getByRole('link', { name })).toBeVisible();
    }

    await page.getByRole('button', { name: 'Close navigation' }).tap();
    await expect(nav).toBeHidden();
  });
});

test.describe('External links', () => {
  for (const [name, profile] of [
    ['GitHub', 'https://github.com/imkln/imkln.github.io'],
    ['LinkedIn', 'https://www.linkedin.com/in/imkln'],
  ] as const) {
    test(`opens ${name} in a new tab`, async ({ page, hasTouch }) => {
      await page
        .context()
        .route(profile, (route) => route.fulfill({ body: '' }));
      await page.goto('/');
      if (hasTouch) await openMenu(page);

      const popup = page.waitForEvent('popup');
      await page.getByRole('link', { name, exact: true }).click();
      await expect(await popup).toHaveURL(profile);
      if (hasTouch) await expect(page.getByRole('navigation')).toBeHidden();
    });
  }
});
