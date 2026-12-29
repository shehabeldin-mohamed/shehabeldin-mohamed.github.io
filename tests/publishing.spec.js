import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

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

test('no PDF, such as the Resume or the LinkedIn Export, is in the repository', () => {
  expect(repositoryFiles().filter((file) => /\.pdf$/i.test(file))).toEqual([]);
});

// Patterns only: writing the real number here would publish it.
const PHONE_NUMBERS = [
  /\btel:/i,
  // International: a plus sign or 00, then 9 to 15 digits.
  /(?:\+|\b00)[ .-]?\(?[1-9](?:[ ().-]{0,2}\d){8,14}(?!\d)/,
  // National: 9 to 11 digits, together or in groups, but not a decimal such as 0.5.
  /(?<![\w.-])(?!\d\.\d+\b)\(?\d(?:[ ().-]{0,2}\d){8,10}(?![\w-]|\.\d)/,
];
const findPhoneNumber = (text) => PHONE_NUMBERS.map((pattern) => text.match(pattern)?.[0]).find(Boolean);

test('the phone number patterns recognise the usual ways to write one', () => {
  // Made of zeros and ones, so that these are nobody's number.
  const [three, two] = ['1'.repeat(3), '1'.repeat(2)];
  for (const number of [
    `+${two} ${three} ${three} ${three}`,
    `+${two}${three}${three}${three}`,
    `00${two} ${three}-${three}-${three}`,
    `+${two} (${three}) ${three}-${three}${two}`,
    `${three} ${three} ${three}`,
    `${three}-${three}-${three}`,
    `${three}.${three}.${three}`,
    `${three}${three}${three}`,
    `0${three}${three}${three}1`,
    ['tel', three].join(':'),
  ]) {
    expect(findPhoneNumber(`Phone: ${number}, Warsaw`), number).toBeTruthy();
  }
});

test('no phone number is in the site or the rest of the repository', () => {
  const found = [];
  for (const file of repositoryFiles()) {
    // Latin-1 keeps every byte, so the text inside images is searched too.
    let text = readFileSync(file, 'latin1');
    // Coordinates and colours in drawings can look like phone numbers.
    if (/\.(svg|html)$/.test(file)) text = text.replace(/\s(d|viewBox|points|transform|fill|stop-color)="[^"]*"/g, '');
    const number = findPhoneNumber(text);
    if (number) found.push(`${file}: ${number}`);
  }
  expect(found).toEqual([]);
});
