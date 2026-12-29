import { expect } from '@playwright/test';

export const SECTION_NAMES = [
  'Home', 'About', 'Education', 'Experience', 'Volunteering',
  'Projects', 'Skills', 'Resume', 'Contact',
];

export const menu = (page) => page.getByRole('navigation', { name: 'Sections' });
export const menuButton = (page) => page.getByRole('button', { name: 'Menu' });
export const linkTo = (name) => `/#${name.toLowerCase()}`;

/** Opens the menu where it is behind a button; elsewhere it is already open. */
export async function openMenu(page) {
  if (await menuButton(page).isVisible()) await menuButton(page).click();
}

/** Chooses a Section from the menu. */
export async function choose(page, name) {
  await openMenu(page);
  await menu(page).getByRole('link', { name, exact: true }).click();
}

/** Asserts that the named Section, and no other, is on screen. */
export async function expectOnly(page, name) {
  const home = page.getByRole('region', { name: 'Home', exact: true });
  if (name === 'Home') await expect(home).toBeVisible();
  else await expect(home).toBeHidden();
  for (const other of SECTION_NAMES.slice(1)) {
    const heading = page.getByRole('heading', { name: other, exact: true });
    if (other === name) await expect(heading).toBeInViewport();
    else await expect(heading).toBeHidden();
  }
}

/** Asserts that a link is on screen and opens the address in a new tab. */
export async function expectNewTabLink(link, url) {
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', url);
  await expect(link).toHaveAttribute('target', '_blank');
}

/** Returns a list that fills with the address of every request to another site. */
export function recordThirdPartyRequests(page, baseURL) {
  const urls = [];
  page.on('request', (request) => {
    if (!request.url().startsWith(baseURL)) urls.push(request.url());
  });
  return urls;
}
