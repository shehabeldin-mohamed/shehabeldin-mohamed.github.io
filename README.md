# shehabeldin-mohamed.github.io

The portfolio site of Shehabeldin Mohamed: plain HTML, CSS and JavaScript with no build step. GitHub Pages publishes the `main` branch as it is. The `CNAME` file sets its address, https://shehabeldin.dev/; do not delete it.

## Working on it

This needs Node.js 20 or later. Set up once:

```
npm install
npx playwright install chromium
```

View the site at http://localhost:4173:

```
npm start
```

Run the browser tests, at desktop and phone sizes:

```
npm test
```

## Replacing the Resume

The Resume is a file on the owner's Google Drive, `Shehabeldin_Mohamed_Resume.pdf`. It is not in this repository, and must not be added. To replace it without changing its link, upload a new version of the same file:

1. In Google Drive, right-click the file and choose **File information > Manage versions**.
2. Choose **Upload new version** and select the new PDF.
3. In a private browser window, open the Resume Section of the site. Check that the new Resume shows, opens and downloads without signing in.

Do not upload it as a separate file or delete the old one: that creates a new link, and the site would still point to the old one. Before uploading, check that the PDF has no phone number in its text, links or document properties.

## Keeping files off the live site

GitHub Pages publishes every file in the repository unless `_config.yml` excludes it. When you add a file that visitors should not see, list it there. The tests fail if anything other than `index.html`, `CNAME` and `assets/` would be published.
