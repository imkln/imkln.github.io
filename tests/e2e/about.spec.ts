import { expect, test } from '@playwright/test';

test('should show the intro and name on About', async ({ page }) => {
  await page.goto('/');

  await expect(
    page.getByRole('heading', { name: 'Kalen Iommazzo' }),
  ).toBeVisible();
  await expect(page.getByText(/I’m a full-stack engineer/)).toBeVisible();
  await expect(
    page.getByText(/Take a look at my photos on the Photography page/),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'About' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('should offer the resume and a way to get in touch', async ({ page }) => {
  await page.goto('/');

  const resume = page.getByRole('link', { name: 'Resume', exact: true });
  await expect(resume).toBeVisible();
  await expect(resume).toHaveAttribute('target', '_blank');
  const pdf = await page.request.get(
    (await resume.getAttribute('href')) ?? '/',
  );
  expect(pdf.ok()).toBe(true);
  expect(pdf.headers()['content-type']).toContain('application/pdf');

  const contact = page.getByRole('link', { name: 'Contact me', exact: true });
  await expect(contact).toBeVisible();
  await expect(contact).toHaveAttribute('href', 'mailto:kaleniomm1@gmail.com');
});

test('should open About from Photography', async ({ page }) => {
  await page.goto('/gallery/');
  await page.getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveTitle('Kalen Iommazzo');
});

for (const [name, profile] of [
  ['GitHub', 'https://github.com/imkln/imkln.github.io'],
  ['LinkedIn', 'https://www.linkedin.com/in/imkln'],
] as const) {
  test(`should open ${name} in a new tab`, async ({ page }) => {
    await page.context().route(profile, (route) => route.fulfill({ body: '' }));
    await page.goto('/');

    const link = page.getByRole('link', { name, exact: true });
    await link.hover();
    await expect(link.locator('.link-arrow')).toBeVisible();

    const [tab] = await Promise.all([page.waitForEvent('popup'), link.click()]);
    await expect(tab).toHaveURL(profile);
  });
}
