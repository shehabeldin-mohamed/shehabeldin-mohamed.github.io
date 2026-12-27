# shehabeldin-mohamed.github.io

The portfolio site of Shehabeldin Mohamed: plain HTML, CSS and JavaScript with no build step. GitHub Pages publishes the `main` branch as it is.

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

## Keeping files off the live site

GitHub Pages publishes every file in the repository unless `_config.yml` excludes it. When you add a file that visitors should not see, list it there. The tests fail if anything other than `index.html` and `assets/` would be published.
