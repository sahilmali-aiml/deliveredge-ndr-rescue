import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml' };
const assets = new Set(['/src/exchange.js', '/src/main.js', '/src/cases.js', '/src/fixtures.js', '/src/styles.css', '/logo.svg']);

export const server = createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  const page = /^\/(cases(\/DE-\d+)?)?\/?$/.test(path);
  if ((!page && !assets.has(path)) || !['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(404).end();
    return;
  }
  const file = page ? '/index.html' : path;
  try {
    const data = await readFile(new URL('.' + file, import.meta.url));
    res.writeHead(200, {
      'Content-Type': types[file.split('.').pop()] + '; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
      'X-Content-Type-Options': 'nosniff',
    }).end(data);
  } catch {
    res.writeHead(500).end('Dashboard asset unavailable.');
  }
});

if (import.meta.main) {
  server.listen(5173, '127.0.0.1', () => console.log('DeliverEdge AI   http://127.0.0.1:5173/cases'));
}
