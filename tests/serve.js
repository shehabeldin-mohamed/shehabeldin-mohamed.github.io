// Serves the repository the way GitHub Pages publishes it: nothing listed under
// `exclude` in _config.yml, and nothing starting with "." or "_".
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = 4173;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
};

const excluded = [...readFileSync(join(root, '_config.yml'), 'utf8').matchAll(/^ {2}- (.+?)\s*$/gm)]
  .map((match) => match[1].toLowerCase());

function isPublished(path) {
  const lower = path.toLowerCase();
  return !path.split('/').some((part) => /^[._]/.test(part))
    && !excluded.some((entry) => lower === entry || lower.startsWith(`${entry}/`));
}

createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, 'http://localhost');
    const path = decodeURIComponent(pathname).replaceAll('\\', '/').slice(1) || 'index.html';
    if (!isPublished(path)) throw new Error('not published');
    const body = await readFile(join(root, path));
    response.writeHead(200, {
      'Content-Type': types[extname(path).toLowerCase()] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    response.end(body);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain' });
    response.end('Not found');
  }
}).listen(port, 'localhost', () => console.log(`http://localhost:${port}`));
