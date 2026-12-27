import { test, expect } from '@playwright/test';
import { SECTION_NAMES, menu, openMenu, linkTo, choose, expectOnly } from './sections.js';

test('the menu lists the nine Sections in order', async ({ page }) => {
  await page.goto('/');
  await openMenu(page);
  await expect(menu(page).getByRole('link')).toHaveText(SECTION_NAMES);
});

for (const name of SECTION_NAMES) {
  test(`${name} opens from the menu, alone`, async ({ page }) => {
    await page.goto(name === 'Home' ? linkTo('About') : '/');
    await choose(page, name);
    await expectOnly(page, name);
    await expect(page).toHaveURL(linkTo(name));
  });

  test(`${name} opens from its own link and is highlighted in the menu`, async ({ page }) => {
    await page.goto(linkTo(name));
    await expectOnly(page, name);
    await openMenu(page);
    await expect(menu(page).locator('[aria-current]')).toHaveText([name]);
  });
}

for (const unknown of ['#nope', '#sections-menu', '#About%20me']) {
  test(`the unknown link ${unknown} shows Home`, async ({ page }) => {
    await page.goto(`/${unknown}`);
    await expectOnly(page, 'Home');
    await openMenu(page);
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

test('the line under a menu item grows while hovered, unless motion is reduced', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones have no hover');
  const item = menu(page).getByRole('link', { name: 'Experience' });
  const isAnimating = () => item.evaluate((link) => link.getAnimations().length > 0);
  for (const [reducedMotion, animates] of [['no-preference', true], ['reduce', false]]) {
    await page.mouse.move(0, 0);
    await page.emulateMedia({ reducedMotion });
    await page.goto('/');
    // Slowed down so that the check cannot miss it.
    if (animates) await item.evaluate((link) => { link.style.transitionDuration = '5s'; });
    await item.hover();
    expect(await isAnimating(), reducedMotion).toBe(animates);
  }
});
