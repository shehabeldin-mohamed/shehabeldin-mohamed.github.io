import { test, expect } from '@playwright/test';
import { SECTION_NAMES, linkTo, choose, expectOnly, expectNewTabLink, recordThirdPartyRequests } from './sections.js';

const PREVIEW = 'https://drive.google.com/file/d/1XdgIkfx8LPdkZXbvA8TgZ5iMWJgbxfRK/preview';
const OPEN = 'https://drive.google.com/file/d/1XdgIkfx8LPdkZXbvA8TgZ5iMWJgbxfRK/view?usp=sharing';
const DOWNLOAD = 'https://drive.google.com/uc?export=download&id=1XdgIkfx8LPdkZXbvA8TgZ5iMWJgbxfRK';

test('the Resume preview is requested only when the Resume Section opens', async ({ page, baseURL }) => {
  const thirdParty = recordThirdPartyRequests(page, baseURL);
  await page.route(PREVIEW, (route) => route.fulfill({ contentType: 'text/html', body: '<p>The Resume</p>' }));

  await page.goto('/');
  for (const name of SECTION_NAMES.filter((other) => other !== 'Resume')) {
    await choose(page, name);
    await expectOnly(page, name);
  }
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

test('on phones, the preview is about the shape of a page, without empty space below it', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones only');
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(linkTo('Resume'));
    const preview = await page.getByTitle('Resume preview').boundingBox();
    // An A4 page is 1.41 times as tall as it is wide, and Google adds space at its sides.
    expect(preview.height / preview.width, `at ${width}px`).toBeGreaterThan(1.25);
    expect(preview.height / preview.width, `at ${width}px`).toBeLessThan(1.42);
  }
});
