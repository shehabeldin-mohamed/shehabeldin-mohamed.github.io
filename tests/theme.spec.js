import { test, expect } from '@playwright/test';
import { SECTION_NAMES, linkTo, choose, expectOnly } from './sections.js';

const themeButton = (page) => page.getByRole('button', { name: 'Light mode' });

/** Asserts the theme a visitor sees: a dark or a light page background. */
async function expectTheme(page, theme) {
  const brightness = () => page.evaluate(() => {
    const [red, green, blue] = getComputedStyle(document.body).backgroundColor.match(/\d+/g).map(Number);
    return (red + green + blue) / 3;
  });
  if (theme === 'light') await expect.poll(brightness).toBeGreaterThan(230);
  else await expect.poll(brightness).toBeLessThan(25);
  await expect(themeButton(page)).toHaveAttribute('aria-pressed', String(theme === 'light'));
}

for (const colorScheme of ['light', 'dark']) {
  test(`new visitors get dark mode on a device set to ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/');
    await expectTheme(page, 'dark');
  });
}

for (const name of SECTION_NAMES) {
  test(`the theme can be switched both ways on ${name}`, async ({ page }) => {
    await page.goto(linkTo(name));
    await expect(themeButton(page)).toBeInViewport({ ratio: 1 });
    await themeButton(page).click();
    await expectTheme(page, 'light');
    await expectOnly(page, name);
    await themeButton(page).click();
    await expectTheme(page, 'dark');
  });
}

test('the chosen theme stays while moving between Sections', async ({ page }) => {
  await page.goto('/');
  await themeButton(page).click();
  await choose(page, 'Skills');
  await expectOnly(page, 'Skills');
  await expectTheme(page, 'light');
});

test('the last choice survives a reload', async ({ page }) => {
  await page.goto(linkTo('About'));
  await themeButton(page).click();
  await page.reload();
  await expectTheme(page, 'light');
  await themeButton(page).click();
  await page.reload();
  await expectTheme(page, 'dark');
});

test('returning light-mode visitors never see a flash of dark while loading', async ({ page }) => {
  await page.goto('/');
  await themeButton(page).click();

  // Records the background of every frame, in the page, so that nothing is missed.
  await page.addInitScript(() => {
    window.backgrounds = [];
    (function record() {
      if (document.body) {
        const { backgroundColor } = getComputedStyle(document.body);
        if (window.backgrounds.at(-1) !== backgroundColor) window.backgrounds.push(backgroundColor);
      }
      requestAnimationFrame(record);
    }());
  });
  // A slow connection: the page is on screen well before its deferred script arrives.
  await page.route('**/site.js', async (route) => {
    await new Promise((resolve) => { setTimeout(resolve, 500); });
    await route.continue();
  });
  await page.reload();
  await expectTheme(page, 'light');
  expect(await page.evaluate(() => window.backgrounds)).toHaveLength(1);
});

test('switching still works for the current visit when browser storage is blocked', async ({ page }) => {
  // What browsers do when the visitor blocks site data.
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Access is denied for this document.', 'SecurityError'); },
    });
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expectTheme(page, 'dark');
  await themeButton(page).click();
  await choose(page, 'About');
  await expectTheme(page, 'light');
  await themeButton(page).click();
  await expectTheme(page, 'dark');
  expect(errors).toEqual([]);
});

/** The contrast ratio, as WCAG 2 defines it, of each visible text and logo with the page background. */
function contrasts(page) {
  return page.evaluate(() => {
    const luminance = (color) => {
      const [red, green, blue] = color.match(/[\d.]+/g).slice(0, 3).map((value) => {
        const channel = value / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    };
    const background = luminance(getComputedStyle(document.body).backgroundColor);
    return [...document.body.querySelectorAll('*')]
      .filter((element) => element.checkVisibility({ visibilityProperty: true })
        && (element.matches('svg') || [...element.childNodes].some((node) => node.nodeType === 3 && node.data.trim())))
      .map((element) => {
        const text = luminance(getComputedStyle(element).color);
        const ratio = (Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05);
        return { element: element.outerHTML.slice(0, 80), ratio };
      });
  });
}

for (const theme of ['dark', 'light']) {
  test(`text contrast meets WCAG AA in ${theme} mode`, async ({ page }) => {
    await page.goto('/');
    if (theme === 'light') await themeButton(page).click();
    await expectTheme(page, theme);
    for (const name of SECTION_NAMES) {
      await page.goto(linkTo(name));
      await expectOnly(page, name);
      const found = await contrasts(page);
      expect(found.length).toBeGreaterThan(1);
      expect(found.filter(({ ratio }) => ratio < 4.5), name).toEqual([]);
    }
  });
}
