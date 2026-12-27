import { execFileSync } from 'node:child_process';
import { test, expect } from '@playwright/test';

test('only the site itself is published', async ({ request }) => {
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' })
    .trim().split('\n');
  expect(files).toContain('CLAUDE.md');
  const published = [];
  for (const file of files) {
    if ((await request.get(`/${file}`)).ok()) published.push(file);
  }
  expect(published).toContain('index.html');
  expect(published.filter((file) => file !== 'index.html' && !file.startsWith('assets/'))).toEqual([]);
});

test('loading the site makes no third-party requests, and nothing is missing', async ({ page, baseURL }) => {
  const thirdParty = [];
  const failed = [];
  page.on('request', (request) => {
    if (!request.url().startsWith(baseURL)) thirdParty.push(request.url());
  });
  page.on('response', (response) => {
    if (!response.ok()) failed.push(response.url());
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(await page.evaluate(() => document.fonts.check('16px "Schibsted Grotesk"'))).toBe(true);
  expect(thirdParty).toEqual([]);
  expect(failed).toEqual([]);
});
