import { test, expect } from '@playwright/test';
import { linkTo, expectNewTabLink } from './sections.js';

/** Opens a Section from its own link and returns it. */
async function openSection(page, name) {
  await page.goto(linkTo(name));
  return page.getByRole('region', { name, exact: true });
}

// Each Section's whole text is compared, so nothing can be missing, misplaced or added.

test('About shows the photo, the agreed text, city, email and interests', async ({ page }) => {
  const about = await openSection(page, 'About');
  await expect(about).toHaveText([
    'About',
    "I'm Shehab, a final-year Computer Science student at the Polish-Japanese Academy of Information Technology in Warsaw, specializing in Intelligent Data Processing Systems. As a Data Engineer Trainee at Innowise, I built Python and SQL data loaders, Airflow pipelines and a Snowflake data warehouse. I'm now moving into AI engineering and looking for full-time opportunities.",
    'City: Warsaw, Poland',
    'Email: shehabkh249@gmail.com',
    'Interests',
    'AI Agents',
    'Computer Vision',
    'Data Engineering',
    'Tech Events',
    'Fitness & Nutrition',
    'Fashion',
  ].join(' '));
  await expect(about.getByRole('link', { name: 'shehabkh249@gmail.com' })).toHaveAttribute('href', 'mailto:shehabkh249@gmail.com');

  const photo = about.getByRole('img', { name: 'Shehabeldin Mohamed' });
  await expect(photo).toBeVisible();
  await expect.poll(() => photo.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
});

test('Education shows the degree, then five certifications, then two awards', async ({ page }) => {
  const education = await openSection(page, 'Education');
  await expect(education).toHaveText([
    'Education',
    'Polish-Japanese Academy of Information Technology',
    'B.Sc. Computer Science',
    'Specialization: Intelligent Data Processing Systems',
    'Oct 2023 – Feb 2027 (expected) Warsaw, Poland',
    'Relevant coursework: Artificial Intelligence, Machine Vision, Statistical Data Analysis, Algorithms & Data Structures, Software Engineering, Relational Databases, Distributed Programming',
    'Certifications',
    'Claude Code 101 Claude Academy, Anthropic Dec 2026 View credential',
    'Astronomer Certification for Apache Airflow 3 Fundamentals Astronomer Jul 2026 View credential',
    'Astronomer Certification DAG Authoring for Apache Airflow 3 Astronomer Jul 2026 View credential',
    'Intermediate Python DataCamp Dec 2025 View credential',
    'Git Fundamentals DataCamp Dec 2025 View credential',
    'Honors & awards',
    "Rector's Scholarship Polish-Japanese Academy of Information Technology 2026/2027 winter semester",
    "Rector's Scholarship Polish-Japanese Academy of Information Technology 2023/2024 summer semester",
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
    'Snowflake data warehouse: Built a medallion architecture warehouse using stored procedures and streams orchestrated by Airflow. Added audit logging, time-travel queries, a secure view with row-level security, and a Power BI dashboard.',
    'Python & SQL data loader: Designed a relational schema for 1,000 rooms and 10,000 students and built a command-line loader in Python with raw SQL. Wrote analytical queries, proposed indexes to optimize them, and set up Docker and GitHub Actions CI.',
    'Airflow & MongoDB pipeline: Built two DAGs: one waits for a file, handles empty files and cleans the data with Pandas; the second is triggered by the first through a Dataset and loads the results into MongoDB. Wrote aggregation queries for analysis.',
  ].join(' '));

  // "Trainee" is directly below "Data Engineer".
  const role = await experience.getByText('Data Engineer', { exact: true }).boundingBox();
  const level = await experience.getByText('Trainee', { exact: true }).boundingBox();
  const gap = level.y - (role.y + role.height);
  expect(level.x).toBeCloseTo(role.x, 0);
  expect(gap).toBeGreaterThan(-1);
  expect(gap).toBeLessThan(10);

  // The logo does not run into the list.
  const logo = await experience.locator('svg').boundingBox();
  const list = await experience.getByRole('list').boundingBox();
  expect(list.y).toBeGreaterThan(logo.y + logo.height + 8);
});

test('Volunteering shows WAWTech 2026, its date, what the owner did and a photo', async ({ page }) => {
  const volunteering = await openSection(page, 'Volunteering');
  await expect(volunteering).toHaveText([
    'Volunteering',
    'WAWTech 2026',
    'Volunteer',
    'An international tech conference by DOU',
    'Nov 2026 Warsaw, Poland',
    'Helped prepare tickets and welcome packages.',
    'Helped the team check in 3,000+ attendees, issue badges and guide them around the venue.',
    'Helped with badge verification and logistics.',
  ].join(' '));

  const photo = volunteering.getByRole('img', { name: /WAWTech 2026/ });
  await expect(photo).toBeVisible();
  // The photo, and the logo that screen readers skip, have both loaded.
  const images = volunteering.locator('img');
  await expect(images).toHaveCount(2);
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  }
});

for (const [name, count, what] of [
  ['Education', 8, 'the university, each certification and each award'],
  ['Experience', 1, 'the employer'],
]) test(`${name} shows a logo for ${what}`, async ({ page }) => {
  const section = await openSection(page, name);
  // Screen readers skip the logos, because the names are in the text.
  const logos = section.locator('svg[aria-hidden="true"]:not(a svg)');
  await expect(logos).toHaveCount(count);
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

for (const [certification, url] of [
  ['Claude Code 101', 'https://academy.claude.com/verify/76413662ce481f3045545393471e2f13'],
  ['Astronomer Certification for Apache Airflow 3 Fundamentals', 'https://www.credly.com/badges/cbe1cd4a-6f74-46e8-bf06-11df6a5e576a/public_url'],
  ['Astronomer Certification DAG Authoring for Apache Airflow 3', 'https://www.credly.com/badges/781043a4-0de1-4b36-b38b-c0caa6a34d0f/public_url'],
  ['Intermediate Python', 'https://www.datacamp.com/statement-of-accomplishment/course/f4191c4968fd419defa2c0dd0f1a29a9eb795a81?raw=1'],
  ['Git Fundamentals', 'https://www.datacamp.com/statement-of-accomplishment/track/eb40e87f2b3f3f63eef68e6274bd59777753dfae?raw=1'],
]) {
  test(`${certification} links to its credential, in a new tab`, async ({ page }) => {
    const education = await openSection(page, 'Education');
    // The name says which certification it is, for screen readers that list links alone.
    const link = education.getByRole('listitem').filter({ hasText: certification })
      .getByRole('link', { name: `View credential: ${certification}`, exact: true });
    await expectNewTabLink(link, url);
  });
}

test('Projects shows a card for each project, with bullet points, a link and technologies', async ({ page }) => {
  const projects = await openSection(page, 'Projects');
  await expect(projects).toHaveText([
    'Projects',
    'School Management Database System',
    'A 12-table relational schema.',
    'Implemented in Oracle and SQL Server.',
    'Stored procedures, triggers and analytical queries.',
    'GitHub',
    'PL/SQL T-SQL Vertabelo',
    'InnPoint',
    'A desktop hotel management system.',
    'Role-based dashboards for reservations, check-in and check-out.',
    'GitHub',
    'Java Swing Hibernate H2',
    'Database Management System in C++',
    'An application for creating, modifying and querying databases with SQL-like commands.',
    'Data type validation.',
    'Saving and loading tables from text files.',
    'GitHub',
    'C++ CMake',
    'Puszka Pandory Recreation',
    'A simplified recreation of a classic Polish text adventure, played with English commands.',
    'A 15x15 map with six types of terrain, an inventory and item-based puzzles.',
    'Changes to the world, such as dug holes, last until the game restarts.',
    'GitHub',
    'SWI-Prolog',
    'Spring Code Formatter',
    'A web application that formats Java code with google-java-format and reports syntax errors.',
    'Saves code under a unique ID for 10 seconds to 90 days, then deletes it.',
    'GitHub',
    'Java Spring Boot Thymeleaf Gradle',
    'Spring Multilingual Personal Data Generator',
    'A web application that generates realistic personal data in 10 languages.',
    'Optional fields, such as address, job and email.',
    'Column headings translated into the selected language.',
    'GitHub',
    'Java Spring Boot Thymeleaf Datafaker Gradle',
  ].join(' '));
});

for (const [project, repository] of [
  ['School Management Database System', 'school-management-database-system'],
  ['InnPoint', 'InnPoint'],
  ['Database Management System in C++', 'database-management-system-in-cpp'],
  ['Puszka Pandory Recreation', 'puszka-pandory-recreation'],
  ['Spring Code Formatter', 'spring-code-formatter'],
  ['Spring Multilingual Personal Data Generator', 'spring-multilingual-personal-data-generator'],
]) {
  test(`${project} links to its repository, in a new tab`, async ({ page }) => {
    const projects = await openSection(page, 'Projects');
    const card = projects.getByRole('article').filter({ has: page.getByRole('heading', { name: project, exact: true }) });
    const link = card.getByRole('link', { name: `GitHub: ${project}`, exact: true });
    await expectNewTabLink(link, `https://github.com/shehabeldin-mohamed/${repository}`);
  });
}

const SKILLS = {
  'Languages & Databases': ['Python', 'SQL', 'Java', 'PostgreSQL', 'MySQL', 'SQL Server', 'Oracle', 'MongoDB'],
  'Data & Orchestration': ['Airflow', 'Snowflake', 'Pandas', 'NumPy', 'Power BI'],
  'Tools & Technologies': ['Docker', 'Git', 'GitHub Actions', 'Spring Boot', 'Hibernate', 'pytest', 'JUnit', 'Jira'],
  'Currently Learning': ['FastAPI', 'LangGraph', 'RAG'],
};

test('Skills shows four categories, then the spoken languages with levels', async ({ page }) => {
  const skills = await openSection(page, 'Skills');
  await expect(skills).toHaveText([
    'Skills',
    ...Object.entries(SKILLS).flat(2),
    'Spoken languages',
    'Arabic (native)',
    'English (C1)',
    'Polish (A1)',
  ].join(' '));
});

for (const [category, names] of Object.entries(SKILLS)) {
  test(`${category} shows a logo or an icon beside each skill`, async ({ page }) => {
    const skills = await openSection(page, 'Skills');
    const card = skills.getByRole('article').filter({ has: page.getByRole('heading', { name: category, exact: true }) });
    const items = card.getByRole('listitem');
    await expect(items).toHaveText(names);
    for (const item of await items.all()) {
      // Screen readers skip the logo, because the label names the skill.
      const logo = item.locator('img[alt=""], svg[aria-hidden="true"]');
      await expect(logo).toHaveCount(1);
      await logo.scrollIntoViewIfNeeded();
      await expect(logo).toBeVisible();
      // A missing file or icon would draw nothing.
      await expect.poll(() => logo.evaluate((element) => element.naturalWidth ?? element.getBBox().width)).toBeGreaterThan(0);
    }
  });
}

test('Contact shows three cards: address, social profiles and email', async ({ page }) => {
  const contact = await openSection(page, 'Contact');
  await expect(contact.getByRole('article')).toHaveText([
    'Address Warsaw, Poland',
    'Social Profiles',
    'Email shehabkh249@gmail.com',
  ]);
  for (const [name, url] of [
    ['LinkedIn', 'https://www.linkedin.com/in/shehabeldin-mohamed/'],
    ['GitHub', 'https://github.com/shehabeldin-mohamed'],
    ['Email (Google)', 'mailto:shehabkh249@gmail.com'],
    ['shehabkh249@gmail.com', 'mailto:shehabkh249@gmail.com'],
  ]) {
    const link = contact.getByRole('link', { name, exact: true });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', url);
  }
});

test('each Contact card has an icon, and the email stays on one line', async ({ page }) => {
  for (const width of [page.viewportSize().width, 1024, 768, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const contact = await openSection(page, 'Contact');
    await page.evaluate(() => document.fonts.ready);
    for (const card of await contact.getByRole('article').all()) {
      const icon = card.locator('> svg[aria-hidden="true"]');
      await expect(icon).toBeVisible();
      // A missing icon would draw nothing.
      await expect.poll(() => icon.evaluate((element) => element.getBBox().width)).toBeGreaterThan(0);
    }
    const email = contact.getByRole('link', { name: 'shehabkh249@gmail.com' });
    expect(await email.evaluate((link) => link.getClientRects().length), `lines at ${width}px`).toBe(1);
  }
});
