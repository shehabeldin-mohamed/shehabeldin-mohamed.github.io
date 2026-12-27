import { test, expect } from '@playwright/test';
import { linkTo } from './sections.js';

/** Opens a Section from its own link and returns it. */
async function openSection(page, name) {
  await page.goto(linkTo(name));
  return page.getByRole('region', { name, exact: true });
}

// Each Section's whole text is compared, so nothing can be missing, misplaced or added.

test('About shows the agreed text, with no photo placeholder', async ({ page }) => {
  const about = await openSection(page, 'About');
  await expect(about).toHaveText(
    "About I'm Shehab, a final-year Computer Science student at the Polish-Japanese Academy of Information Technology in Warsaw, specializing in Intelligent Data Processing Systems. As a Data Engineer Trainee at Innowise, I built Python and SQL data loaders, Airflow pipelines and a Snowflake data warehouse. I'm now moving into AI engineering and looking for full-time opportunities.",
  );
  // The text starts right under the heading, so no space is held for a photo.
  const heading = await about.getByRole('heading').boundingBox();
  const text = await about.getByRole('paragraph').boundingBox();
  expect(text.x).toBeCloseTo(heading.x, 0);
  expect(text.y - (heading.y + heading.height)).toBeLessThan(60);
});

test('Education shows the degree, then five certifications, then two scholarships', async ({ page }) => {
  const education = await openSection(page, 'Education');
  await expect(education).toHaveText([
    'Education',
    'Polish-Japanese Academy of Information Technology',
    'B.Sc. Computer Science',
    'Specialization: Intelligent Data Processing Systems',
    'Oct 2023 – Feb 2027 (expected) Warsaw, Poland',
    'Certifications',
    'Claude Code 101 Claude Academy, Anthropic Dec 2026',
    'Astronomer Certification for Apache Airflow 3 Fundamentals Astronomer Jul 2026',
    'Astronomer Certification DAG Authoring for Apache Airflow 3 Astronomer Jul 2026',
    'Intermediate Python DataCamp Dec 2025',
    'Git Fundamentals DataCamp Dec 2025',
    'Scholarships',
    "Rector's Scholarship for Academic Excellence 2026/2027 winter semester",
    "Rector's Scholarship for Academic Excellence 2023/2024 summer semester",
  ].join(' '));
});

test('Experience shows the Innowise traineeship and its three pieces of work', async ({ page }) => {
  const experience = await openSection(page, 'Experience');
  await expect(experience).toHaveText([
    'Experience',
    'Innowise',
    'Data Engineer',
    'Trainee',
    'Feb 2026 – Jul 2026 Warsaw, Poland',
    'Snowflake data warehouse',
    'Medallion architecture with stored procedures and streams orchestrated by Airflow, audit logging, time travel, a secure view with row-level security, and a Power BI dashboard.',
    'Python and SQL data loader',
    'One-to-many schema for 1,000 rooms and 10,000 students, and a command-line loader using OOP, SOLID and raw SQL, with indexes, JSON/XML export, Docker and GitHub Actions CI.',
    'Airflow and MongoDB pipeline',
    'A file-sensor DAG with empty-file branching and Pandas cleaning in a TaskGroup, plus a Dataset-triggered DAG that loads MongoDB.',
  ].join(' '));

  // "Trainee" is directly below "Data Engineer".
  const role = await experience.getByText('Data Engineer', { exact: true }).boundingBox();
  const level = await experience.getByText('Trainee', { exact: true }).boundingBox();
  const gap = level.y - (role.y + role.height);
  expect(level.x).toBeCloseTo(role.x, 0);
  expect(gap).toBeGreaterThan(-1);
  expect(gap).toBeLessThan(10);
});

test('Volunteering shows WAWTech 2026, its date and what the owner did', async ({ page }) => {
  const volunteering = await openSection(page, 'Volunteering');
  await expect(volunteering).toHaveText([
    'Volunteering',
    'WAWTech 2026',
    'Volunteer',
    'An international tech conference by DOU',
    'Nov 2026',
    'Helped prepare tickets and welcome packages.',
    'Helped the team check in 3,000+ attendees, issue badges and guide them around the venue.',
    'Helped with badge verification and logistics.',
  ].join(' '));
});

test('Education shows a logo for the university and each certification', async ({ page }) => {
  const education = await openSection(page, 'Education');
  // Screen readers skip the logos, because the names are in the text.
  const logos = education.locator('svg[aria-hidden="true"]');
  await expect(logos).toHaveCount(6);
  for (const logo of await logos.all()) {
    await expect(logo).toBeVisible();
    // A logo missing from the icon file would draw nothing.
    await expect.poll(() => logo.evaluate((svg) => svg.getBBox().width)).toBeGreaterThan(0);
    // The logo is beside the first line of text, and starts level with it.
    const box = await logo.boundingBox();
    const text = await logo.locator('xpath=following-sibling::*[1]').boundingBox();
    expect(text.x).toBeGreaterThan(box.x + box.width);
    expect(Math.abs(box.y - text.y)).toBeLessThan(8);
  }
});

test('on larger screens, the university is on one line with the date and city to its right', async ({ page, isMobile }) => {
  test.skip(isMobile, 'larger screens only');
  const education = await openSection(page, 'Education');
  await page.evaluate(() => document.fonts.ready);
  const university = education.getByRole('heading', { name: /Polish-Japanese/ });
  const lines = await university.evaluate((heading) => {
    const range = document.createRange();
    range.selectNodeContents(heading);
    return range.getClientRects().length;
  });
  expect(lines).toBe(1);
  const name = await university.boundingBox();
  const date = await education.getByText('Oct 2023').boundingBox();
  const degree = await education.getByText('B.Sc. Computer Science').boundingBox();
  expect(date.x).toBeGreaterThan(name.x + name.width);
  expect(Math.abs(date.y - name.y)).toBeLessThan(8);
  expect(degree.y - (name.y + name.height), 'gap under the name').toBeLessThan(10);
});
