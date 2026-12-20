import { expect, test } from '@playwright/test';

test('shows the name, intro and links on About', async ({ page, hasTouch }) => {
  await page.goto('/');

  const header = page.getByRole('banner');
  await expect(header).toBeVisible();

  if (hasTouch) {
    await expect(header.getByText('Kalen Iommazzo')).toBeInViewport();
    await expect(
      header.getByRole('button', { name: 'Open navigation' }),
    ).toBeVisible();
    await expect(page.getByRole('heading')).toBeHidden();
  } else {
    await expect(
      page.getByRole('heading', { name: 'Kalen Iommazzo' }),
    ).toBeInViewport();
    await expect(header.getByRole('navigation')).toBeVisible();
  }

  for (const paragraph of [
    /I’m a full-stack engineer/,
    /Take a look at my photos/,
  ]) {
    await expect(page.getByText(paragraph)).toBeInViewport({ ratio: 1 });
  }

  await expect(page.getByRole('link', { name: 'Resume' })).toBeInViewport();
  await expect(page.getByRole('link', { name: 'Contact me' })).toBeInViewport();
});

test('clicking Resume loads a PDF', async ({ page }) => {
  await page.goto('/');

  const resume = page.getByRole('link', { name: 'Resume' });
  const url = await resume.evaluate((link: HTMLAnchorElement) => link.href);
  const response = page
    .context()
    .waitForEvent('response', (res) => res.url() === url);
  await resume.click();

  const pdf = await response;
  expect(pdf.ok()).toBe(true);
  expect(pdf.headers()['content-type']).toContain('application/pdf');
});

test('clicking Contact me uses the correct email address', async ({ page }) => {
  await page.goto('/');
  const contact = page.getByRole('link', { name: 'Contact me' });

  // Intercept the mail link before the browser opens a mail app.
  const clicks = await contact.evaluateHandle((link: HTMLAnchorElement) => {
    const destinations: string[] = [];
    window.addEventListener(
      'click',
      (event) => {
        if (!event.defaultPrevented && event.composedPath().includes(link)) {
          destinations.push(link.href);
          event.preventDefault();
        }
      },
      { once: true },
    );
    return destinations;
  });

  await contact.click();
  expect(await clicks.jsonValue()).toEqual(['mailto:kaleniomm1@gmail.com']);
});
