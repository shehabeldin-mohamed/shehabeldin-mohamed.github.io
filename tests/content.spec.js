import { test, expect } from '@playwright/test';
import { linkTo } from './sections.js';

/** Opens a Section from its own link and returns it. */
async function open(page, name) {
  await page.goto(linkTo(name));
  return page.getByRole('region', { name, exact: true });
}

test('About shows the agreed text, with no photo placeholder', async ({ page }) => {
  const about = await open(page, 'About');
  await expect(about.getByRole('paragraph')).toHaveText([
    "I'm Shehab, a final-year Computer Science student at the Polish-Japanese Academy of Information Technology in Warsaw, specializing in Intelligent Data Processing Systems. As a Data Engineer Trainee at Innowise, I built Python and SQL data loaders, Airflow pipelines and a Snowflake data warehouse. I'm now moving into AI engineering and looking for full-time opportunities.",
  ]);
  await expect(about.getByRole('img')).toHaveCount(0);
});

test('Education shows the degree, then five certifications, then two scholarships', async ({ page }) => {
  const education = await open(page, 'Education');
  await expect(education).toHaveText(new RegExp([
    'Polish-Japanese Academy of Information Technology \\(PJAIT\\), Warsaw',
    'BSc Computer Science',
    'Specialization: Intelligent Data Processing Systems',
    'Oct 2023 – Feb 2027 \\(expected\\)',
    'Certifications',
    'Claude Code 101',
    'Scholarships',
    "Rector's Scholarship",
  ].join('.*'), 's'));
  // Each fact is checked inside its own item, so an issuer or date cannot sit on the wrong one.
  await expect(education.getByRole('listitem')).toHaveText([
    /^\s*Claude Code 101\s+Claude Academy, Anthropic\s+Dec 2026\s*$/,
    /^\s*Astronomer Certification for Apache Airflow 3 Fundamentals\s+Astronomer\s+Jul 2026\s*$/,
    /^\s*Astronomer Certification DAG Authoring for Apache Airflow 3\s+Astronomer\s+Jul 2026\s*$/,
    /^\s*Intermediate Python\s+DataCamp\s+Dec 2025\s*$/,
    /^\s*Git Fundamentals\s+DataCamp\s+Dec 2025\s*$/,
    /^\s*Rector's Scholarship for Academic Excellence\s+2026\/2027 winter semester\s*$/,
    /^\s*Rector's Scholarship for Academic Excellence\s+2023\/2024 summer semester\s*$/,
  ]);
});

test('Experience shows the Innowise traineeship and its three pieces of work', async ({ page }) => {
  const experience = await open(page, 'Experience');
  await expect(experience).toHaveText(/Innowise, Warsaw\s+Data Engineer\s+Trainee\s+Feb 2026 – Jul 2026/);
  const role = await experience.getByText('Data Engineer', { exact: true }).boundingBox();
  const level = await experience.getByText('Trainee', { exact: true }).boundingBox();
  expect(level.x).toBeCloseTo(role.x, 0);
  expect(level.y - (role.y + role.height), 'gap between the two lines').toBeGreaterThanOrEqual(0);
  expect(level.y - (role.y + role.height), 'gap between the two lines').toBeLessThan(10);

  await expect(experience.getByRole('listitem')).toHaveText([
    /^\s*Snowflake data warehouse\s+Medallion architecture with stored procedures and streams orchestrated by Airflow, audit logging, time travel, a secure view with row-level security, and a Power BI dashboard\.\s*$/,
    /^\s*Python and SQL data loader\s+One-to-many schema for 1,000 rooms and 10,000 students, and a command-line loader using OOP, SOLID and raw SQL, with indexes, JSON\/XML export, Docker and GitHub Actions CI\.\s*$/,
    /^\s*Airflow and MongoDB pipeline\s+A file-sensor DAG with empty-file branching and Pandas cleaning in a TaskGroup, plus a Dataset-triggered DAG that loads MongoDB\.\s*$/,
  ]);
});

test('Volunteering shows WAWTech 2026, its date and what the owner did', async ({ page }) => {
  const volunteering = await open(page, 'Volunteering');
  await expect(volunteering).toHaveText(/WAWTech 2026\s+Volunteer\s+An international tech conference by DOU\s+Nov 2026/);
  await expect(volunteering.getByRole('listitem')).toHaveText([
    'Helped prepare tickets and welcome packages.',
    'Helped the team check in 3,000+ attendees, issue badges and guide them around the venue.',
    'Helped with badge verification and logistics.',
  ]);
});
