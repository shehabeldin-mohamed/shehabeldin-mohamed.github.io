import { test, expect } from '@playwright/test';
import { SECTION_NAMES, menu, menuButton, openMenu, linkTo, expectOnly } from './sections.js';

for (const name of SECTION_NAMES) {
  test(`${name} does not scroll sideways`, async ({ page }) => {
    for (const width of [page.viewportSize().width, 320]) {
      await page.setViewportSize({ width, height: 700 });
      await page.goto(linkTo(name));
      await expectOnly(page, name);
      const overflow = await page.evaluate(() => {
        const { scrollWidth, clientWidth } = document.documentElement;
        return scrollWidth - clientWidth;
      });
      expect(overflow, `at ${width}px`).toBeLessThanOrEqual(0);
    }
  });
}

test('on Home the whole menu is on screen, without a button', async ({ page }) => {
  await page.goto('/');
  await expect(menuButton(page)).toBeHidden();
  for (const name of SECTION_NAMES) {
    await expect(menu(page).getByRole('link', { name, exact: true })).toBeInViewport({ ratio: 1 });
  }
});

test('in a Section, only phones put the menu behind a button', async ({ page, isMobile }) => {
  await page.goto(linkTo('About'));
  await expect(menuButton(page)).toBeVisible({ visible: isMobile });
  await expect(menu(page)).toBeVisible({ visible: !isMobile });
});

test('a phone held sideways still gets the menu button', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones only');
  await page.setViewportSize({ width: 915, height: 412 });
  await page.goto(linkTo('About'));
  await expect(menuButton(page)).toBeVisible();
  await expect(menu(page)).toBeHidden();
});

test('the phone menu opens, closes, and closes after a choice', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones only');
  await page.goto(linkTo('About'));
  const button = menuButton(page);
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(menu(page)).toBeVisible();
  await button.click();
  await expect(menu(page)).toBeHidden();

  for (const name of ['Skills', 'Skills']) {
    await button.click();
    await menu(page).getByRole('link', { name }).click();
    await expectOnly(page, name);
    await expect(menu(page)).toBeHidden();
  }
});

test('Escape closes the phone menu and returns to its button', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones only');
  await page.goto(linkTo('About'));
  await menuButton(page).click();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  await expect(menu(page)).toBeHidden();
  await expect(menuButton(page)).toBeFocused();
});

for (const name of ['Home', 'About']) {
  test(`every control on ${name} is reachable by keyboard with a visible focus style`, async ({ page }) => {
    await page.goto(linkTo('Home'));
    await page.goto(linkTo(name));
    await openMenu(page);
    const controls = page.locator('a:visible, button:visible');
    const total = await controls.count();
    expect(total).toBeGreaterThan(9);
    await controls.first().focus();
    for (let i = 0; i < total; i += 1) {
      const control = controls.nth(i);
      if (i > 0) await page.keyboard.press('Tab');
      else await page.keyboard.press('Shift+Tab').then(() => page.keyboard.press('Tab'));
      await expect(control).toBeFocused();
      await expect(control).toHaveCSS('outline-style', 'solid');
      await expect(control).toHaveCSS('outline-width', '2px');
    }
  });
}

test('Sections open by keyboard', async ({ page }) => {
  await page.goto('/');
  await menu(page).getByRole('link', { name: 'Projects' }).focus();
  await page.keyboard.press('Enter');
  await expectOnly(page, 'Projects');
});
