import { test, expect } from '@playwright/test';
import { linkTo, choose, expectOnly, expectNewTabLink } from './sections.js';

const PREVIEW = 'https://drive.google.com/file/d/1XdgIkfx8LPdkZXbvA8TgZ5iMWJgbxfRK/preview';
const OPEN = 'https://drive.google.com/file/d/1XdgIkfx8LPdkZXbvA8TgZ5iMWJgbxfRK/view?usp=sharing';
const DOWNLOAD = 'https://drive.google.com/uc?export=download&id=1XdgIkfx8LPdkZXbvA8TgZ5iMWJgbxfRK';

test('the Resume preview is requested only when the Resume Section opens', async ({ page, baseURL }) => {
  const thirdParty = [];
  page.on('request', (request) => {
    if (!request.url().startsWith(baseURL)) thirdParty.push(request.url());
  });
  await page.route(PREVIEW, (route) => route.fulfill({ contentType: 'text/html', body: '<p>The Resume</p>' }));

  await page.goto('/');
  // Contact is beside Resume in the page, so it is the likeliest to load the preview early.
  await choose(page, 'Contact');
  await expectOnly(page, 'Contact');
  await page.waitForLoadState('networkidle');
  expect(thirdParty).toEqual([]);

  await choose(page, 'Resume');
  await expect(page.frameLocator('iframe[title="Resume preview"]').getByText('The Resume')).toBeVisible();
  expect(thirdParty).toEqual([PREVIEW]);
});

test('the Resume opens in Google Drive and downloads, even if the preview does not load', async ({ page }) => {
  await page.route(PREVIEW, (route) => route.abort());
  await page.goto(linkTo('Resume'));
  const resume = page.getByRole('region', { name: 'Resume', exact: true });
  await expectNewTabLink(resume.getByRole('link', { name: 'Open in Google Drive', exact: true }), OPEN);
  const download = resume.getByRole('link', { name: 'Download', exact: true });
  await expect(download).toBeInViewport();
  await expect(download).toHaveAttribute('href', DOWNLOAD);
});
