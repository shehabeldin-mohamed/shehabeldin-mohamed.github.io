import { expect } from '@playwright/test';

export const NAMES = [
  'Home', 'About', 'Education', 'Experience', 'Volunteering',
  'Projects', 'Skills', 'Resume', 'Contact',
];

export const menu = (page) => page.getByRole('navigation', { name: 'Sections' });
export const menuButton = (page) => page.getByRole('button', { name: 'Menu' });
export const linkTo = (name) => `/#${name.toLowerCase()}`;

/** Chooses a Section from the menu, opening the menu first where it is behind a button. */
export async function choose(page, name) {
  if (await menuButton(page).isVisible()) await menuButton(page).click();
  await menu(page).getByRole('link', { name, exact: true }).click();
}

/** Asserts that the named Section, and no other, is on screen. */
export async function expectOnly(page, name) {
  const home = page.getByRole('region', { name: 'Home', exact: true });
  if (name === 'Home') await expect(home).toBeVisible();
  else await expect(home).toBeHidden();
  for (const other of NAMES.slice(1)) {
    const heading = page.getByRole('heading', { name: other, exact: true });
    if (other === name) await expect(heading).toBeInViewport();
    else await expect(heading).toBeHidden();
  }
}
