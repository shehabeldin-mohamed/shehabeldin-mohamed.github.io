import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { recordThirdPartyRequests } from './sections.js';

/** Every file that is committed or could be. */
const repositoryFiles = () => execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' })
  .trim().split('\n');

test('only the site itself is published', async ({ request }) => {
  const files = repositoryFiles();
  expect(files).toContain('CLAUDE.md');
  const published = [];
  for (const file of files) {
    if ((await request.get(`/${file}`)).ok()) published.push(file);
  }
  expect(published).toContain('index.html');
  // CNAME holds only the site's own domain, and GitHub Pages needs it.
  expect(published.filter((file) => !['index.html', 'CNAME'].includes(file) && !file.startsWith('assets/'))).toEqual([]);
});

test('the site is set to the domain that the Resume links to', () => {
  expect(readFileSync('CNAME', 'utf8').trim()).toBe('shehabeldin.dev');
});

test('loading the site makes no third-party requests, and nothing is missing', async ({ page, baseURL }) => {
  const thirdParty = recordThirdPartyRequests(page, baseURL);
  const failed = [];
  page.on('response', (response) => {
    if (!response.ok()) failed.push(response.url());
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(await page.evaluate(() => document.fonts.check('16px "Schibsted Grotesk"'))).toBe(true);
  expect(thirdParty).toEqual([]);
  expect(failed).toEqual([]);
});

test('no PDF, such as the Resume or the LinkedIn Export, is in the repository', () => {
  expect(repositoryFiles().filter((file) => /\.pdf$/i.test(file))).toEqual([]);
});

// Patterns only: writing the real number here would publish it.
const PHONE_NUMBERS = [
  /\btel:/i,
  // International: a plus sign or 00, then 9 to 15 digits.
  /(?:\+|\b00)[ ./-]?\(?[1-9](?:[ ()./-]{0,3}\d){8,14}(?!\d)/,
  // National: 9 to 11 digits, together or in groups, but not a decimal such as 0.5.
  /(?<![a-z\d.])(?!\d\.\d+\b)\(?\d(?:[ ()./-]{0,3}\d){8,10}(?![\w-]|\.\d)/i,
];

function findPhoneNumber(source) {
  const text = source
    .replace(/&nbsp;|&#160;|&#xa0;|[\u00a0\u2009\u202f]/gi, ' ')
    .replace(/[\u2010-\u2015]/g, '-')
    .replace(/%2B/gi, '+');
  // With the tags, for links, and without them, for a number split by tags.
  const versions = [text, text.replace(/<[^<>]*>/g, '')];
  return PHONE_NUMBERS.flatMap((pattern) => versions.map((version) => version.match(pattern)?.[0])).find(Boolean);
}

test('the phone number patterns recognise the usual ways to write one', () => {
  // Made of zeros and ones, so that these are nobody's number.
  const [threeDigits, twoDigits] = ['1'.repeat(3), '1'.repeat(2)];
  for (const number of [
    `+${twoDigits} ${threeDigits} ${threeDigits} ${threeDigits}`,
    `+${twoDigits}${threeDigits}${threeDigits}${threeDigits}`,
    `00${twoDigits} ${threeDigits}-${threeDigits}-${threeDigits}`,
    `+${twoDigits} (${threeDigits}) ${threeDigits}-${threeDigits}${twoDigits}`,
    `${threeDigits} ${threeDigits} ${threeDigits}`,
    `${threeDigits}-${threeDigits}-${threeDigits}`,
    `${threeDigits}.${threeDigits}.${threeDigits}`,
    `${threeDigits}${threeDigits}${threeDigits}`,
    `0${threeDigits}${threeDigits}${threeDigits}1`,
    ['tel', threeDigits].join(':'),
    [threeDigits, threeDigits, threeDigits].join('&nbsp;'),
    [threeDigits, threeDigits, threeDigits].join('\u00a0'),
    [threeDigits, threeDigits, threeDigits].join('\u2013'),
    [threeDigits, threeDigits, threeDigits].join(' - '),
    [threeDigits, threeDigits, threeDigits].join('/'),
    `${threeDigits}<span>${threeDigits}</span>${threeDigits}`,
    `%2B${twoDigits}${threeDigits}${threeDigits}${threeDigits}`,
    `phone_${threeDigits}${threeDigits}${threeDigits}`,
  ]) {
    expect(findPhoneNumber(`Phone: ${number}, Warsaw`), number).toBeTruthy();
  }
});

test('no phone number is in the site or the rest of the repository', () => {
  const found = [];
  for (const file of repositoryFiles()) {
    // Images are read as text too, because their metadata could hold a number.
    let text = readFileSync(file, 'utf8');
    // Coordinates and colours in drawings can look like phone numbers.
    if (/\.(svg|html)$/.test(file)) text = text.replace(/\s(d|viewBox|points|transform|gradientTransform|values|fill|stop-color)="[^"]*"/g, '');
    const number = findPhoneNumber(text);
    if (number) found.push(`${file}: ${number}`);
  }
  expect(found).toEqual([]);
});
