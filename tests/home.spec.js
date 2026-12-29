import { test, expect } from '@playwright/test';
import { linkTo } from './sections.js';

const PHRASES = [
  "I'm a Computer Science Student",
  "I'm a Developer",
  "I'm an AI Enthusiast",
  "I'm an Aspiring AI Engineer",
];

const home = (page) => page.getByRole('region', { name: 'Home', exact: true });
// The moving text is hidden from screen readers, so no role can find it.
const animatedLine = (page) => home(page).locator('p [aria-hidden="true"]');

test('the animated line keeps "I\'m" and types and deletes the rest of the phrases, in order', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  const completed = [];
  let sawOnlyIm = false;
  for (let step = 0; step < 700 && completed.length <= PHRASES.length; step += 1) {
    const text = (await animatedLine(page).textContent()).trim();
    expect(text).toMatch(/^I'm/);
    expect(PHRASES.some((phrase) => phrase.startsWith(text)), `unexpected text "${text}"`).toBe(true);
    if (text === "I'm") sawOnlyIm = true;
    if (PHRASES.includes(text) && completed.at(-1) !== text) completed.push(text);
    await page.clock.runFor(30);
  }
  expect(completed).toEqual([...PHRASES, PHRASES[0]]);
  expect(sawOnlyIm).toBe(true);
});

test('the animated line stays still with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto('/');
  for (let step = 0; step < 20; step += 1) {
    await expect(animatedLine(page)).toHaveText(PHRASES[0]);
    await page.clock.runFor(500);
  }
});

test('screen readers get all the phrases as text that never changes', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  const before = await home(page).ariaSnapshot();
  for (const phrase of PHRASES) expect(before).toContain(phrase);
  for (let step = 0; step < 10; step += 1) {
    await page.clock.runFor(730);
    expect(await home(page).ariaSnapshot()).toBe(before);
  }
});

for (const [name, url] of [
  ['LinkedIn', 'https://www.linkedin.com/in/shehabeldin-mohamed/'],
  ['GitHub', 'https://github.com/shehabeldin-mohamed'],
  ['Email (Google)', 'mailto:shehabkh249@gmail.com'],
]) {
  test(`the ${name} logo leads to the right place`, async ({ page }) => {
    await page.goto('/');
    const logo = home(page).getByRole('link', { name, exact: true });
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAttribute('href', url);
  });
}

test('Home fills the screen with the name, line, menu and logos from top to bottom', async ({ page, isMobile }) => {
  await page.goto(linkTo('Home'));
  const parts = [
    page.getByRole('heading', { name: 'Shehabeldin Mohamed' }),
    animatedLine(page),
    // On phones the menu is behind its button instead.
    ...(isMobile ? [] : [page.getByRole('navigation', { name: 'Sections' })]),
    home(page).getByRole('link', { name: 'LinkedIn' }),
  ];
  const boxes = await Promise.all(parts.map((part) => part.boundingBox()));
  for (let i = 1; i < boxes.length; i += 1) {
    expect(boxes[i].y).toBeGreaterThanOrEqual(boxes[i - 1].y + boxes[i - 1].height);
  }
  const { height } = page.viewportSize();
  const above = boxes[0].y;
  const below = height - (boxes.at(-1).y + boxes.at(-1).height);
  expect(Math.abs(above - below)).toBeLessThan(40);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(height);
});

test('Home does not shift while the line types, even on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.clock.install();
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const name = page.getByRole('heading', { name: 'Shehabeldin Mohamed' });
  const { y } = await name.boundingBox();
  for (let step = 0; step < 40; step += 1) {
    await page.clock.runFor(400);
    expect((await name.boundingBox()).y).toBe(y);
  }
});

test('the cursor blinks once after a phrase is complete, before deleting starts', async ({ page }) => {
  // Records from the first moment, in the page, so that nothing is missed.
  await page.addInitScript(() => {
    window.cursorStates = [];
    window.deletingStarted = false;
    document.addEventListener('DOMContentLoaded', () => {
      const line = document.querySelector('.animated-line');
      const complete = line.textContent;
      (function record() {
        if (line.textContent !== complete) {
          window.deletingStarted = true;
          return;
        }
        const state = getComputedStyle(line, '::after').opacity === '0' ? 'hidden' : 'visible';
        if (window.cursorStates.at(-1) !== state) window.cursorStates.push(state);
        requestAnimationFrame(record);
      }());
    });
  });
  await page.goto('/');
  await page.waitForFunction(() => window.deletingStarted);
  expect(await page.evaluate(() => window.cursorStates)).toEqual(['visible', 'hidden', 'visible']);
});
