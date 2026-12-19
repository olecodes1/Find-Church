/**
 * Serves the built app (dist/) and the API handlers on one local port.
 * Use it instead of `vercel dev` for a quick local run or preview.
 *
 * Usage: npm run build && npm run serve
 */
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const port = Number(process.env.PORT) || 4173;

if (!existsSync(resolve(dist, 'index.html'))) {
  console.error('dist/index.html not found. Run `npm run build` first.');
  process.exit(1);
}

const handlers = {
  auth: (await import('../api/auth.js')).default,
  conferences: (await import('../api/conferences.js')).default,
  areas: (await import('../api/areas.js')).default,
  churches: (await import('../api/churches.js')).default,
  statistics: (await import('../api/statistics.js')).default,
};

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://127.0.0.1:${port}`);

    if (url.pathname.startsWith('/api/')) {
      const name = url.pathname.slice('/api/'.length).replace(/\.js$/, '');
      const handler = handlers[name];
      if (!handler) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Not found' }));
        return;
      }
      const query = {};
      for (const [k, v] of url.searchParams.entries()) query[k] = v;
      let body;
      if (req.method === 'POST' || req.method === 'PUT') {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const raw = Buffer.concat(chunks).toString('utf8');
        body = raw ? JSON.parse(raw) : {};
      }
      const fakeReq = { method: req.method, url: req.url, query, body, headers: req.headers };
      const fakeRes = {
        statusCode: 200,
        setHeader: (k, v) => res.setHeader(k, v),
        getHeader: (k) => res.getHeader(k),
        status(code) { this.statusCode = code; return this; },
        json(data) {
          res.statusCode = this.statusCode;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(data));
          return this;
        },
        end() {
          res.statusCode = this.statusCode;
          res.end();
          return this;
        },
      };
      await handler(fakeReq, fakeRes);
      return;
    }

    let filePath = resolve(dist, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1)));
    if (!filePath.startsWith(dist)) {
      res.statusCode = 403;
      res.end('Forbidden');
      return;
    }
    if (!existsSync(filePath) || !(await stat(filePath)).isFile()) {
      filePath = resolve(dist, 'index.html');
    }
    const data = await readFile(filePath);
    res.statusCode = 200;
    res.setHeader('Content-Type', mime[extname(filePath)] || 'application/octet-stream');
    res.end(data);
  } catch (error) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: error.message }));
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Find-Church running at http://127.0.0.1:${port}`);
});
