import { test, expect } from '@playwright/test';
import { NAMES, menu, menuButton, linkTo, choose, expectOnly } from './sections.js';

test('the menu lists the nine Sections in order', async ({ page }) => {
  await page.goto('/');
  await expect(menu(page).getByRole('link')).toHaveText(NAMES);
});

for (const name of NAMES) {
  test(`${name} opens from the menu, alone`, async ({ page }) => {
    await page.goto(name === 'Home' ? linkTo('About') : '/');
    await choose(page, name);
    await expectOnly(page, name);
    await expect(page).toHaveURL(linkTo(name));
  });

  test(`${name} opens from its own link and is highlighted in the menu`, async ({ page }) => {
    await page.goto(linkTo(name));
    await expectOnly(page, name);
    if (await menuButton(page).isVisible()) await menuButton(page).click();
    await expect(menu(page).locator('[aria-current]')).toHaveText([name]);
  });
}

for (const unknown of ['#nope', '#sections-menu', '#About%20me']) {
  test(`the unknown link ${unknown} shows Home`, async ({ page }) => {
    await page.goto(`/${unknown}`);
    await expectOnly(page, 'Home');
    await expect(menu(page).locator('[aria-current]')).toHaveText(['Home']);
  });
}

test('back and forward move between Sections', async ({ page }) => {
  await page.goto('/');
  await choose(page, 'About');
  await choose(page, 'Skills');
  await expectOnly(page, 'Skills');
  await page.goBack();
  await expectOnly(page, 'About');
  await page.goBack();
  await expectOnly(page, 'Home');
  await page.goForward();
  await expectOnly(page, 'About');
});

test('opening a Section moves the name and menu to the top', async ({ page }) => {
  await page.goto('/');
  const name = page.getByRole('link', { name: 'Shehabeldin Mohamed' });
  const onHome = await name.boundingBox();
  await choose(page, 'About');
  await expectOnly(page, 'About');
  const inSection = await name.boundingBox();
  expect(onHome.y).toBeGreaterThan(100);
  expect(inSection.y).toBeLessThan(60);
  await name.click();
  await expectOnly(page, 'Home');
});
