/**
 * End-to-end check over real HTTP.
 * Serves the built app from dist/ and calls the API handlers through a local
 * server, then checks pages, API data, auth protection and search.
 *
 * Run: npm run build && npm run test:e2e
 */
import http from 'node:http';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import authHandler from '../api/auth.js';
import conferencesHandler from '../api/conferences.js';
import areasHandler from '../api/areas.js';
import churchesHandler from '../api/churches.js';
import statisticsHandler from '../api/statistics.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const port = 4310;
const base = `http://127.0.0.1:${port}`;

if (!existsSync(resolve(dist, 'index.html'))) {
  console.error('dist/index.html not found. Run `npm run build` first.');
  process.exit(1);
}

const handlers = {
  auth: authHandler,
  conferences: conferencesHandler,
  areas: areasHandler,
  churches: churchesHandler,
  statistics: statisticsHandler,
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
    const url = new URL(req.url, base);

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

let passed = 0;
async function check(name, fn) {
  await fn();
  passed += 1;
  console.log(`  ok  ${name}`);
}

try {
  await new Promise((resolveStart, rejectStart) => {
    server.once('error', rejectStart);
    server.listen(port, '127.0.0.1', resolveStart);
  });

  console.log('E2E checks:');

  await check('home page loads the built app', async () => {
    const res = await fetch(`${base}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /<div id="root">/);
    assert.match(html, /19thDistrict\.png/);
  });

  await check('SPA route /find-church falls back to index.html', async () => {
    const res = await fetch(`${base}/find-church`);
    assert.equal(res.status, 200);
    assert.match(await res.text(), /<div id="root">/);
  });

  await check('built script and stylesheet load', async () => {
    const html = await (await fetch(`${base}/`)).text();
    const script = html.match(/src="(\/assets\/[^"]+\.js)"/);
    const css = html.match(/href="(\/assets\/[^"]+\.css)"/);
    assert.ok(script, 'script tag exists');
    assert.ok(css, 'stylesheet link exists');
    assert.equal((await fetch(`${base}${script[1]}`)).status, 200);
    const cssRes = await fetch(`${base}${css[1]}`);
    assert.equal(cssRes.status, 200);
    assert.match(await cssRes.text(), /backdrop-filter/, 'glass styles are in the bundle');
  });

  await check('GET /api/conferences returns the 5 conferences with 179 churches', async () => {
    const res = await fetch(`${base}/api/conferences`);
    assert.equal(res.status, 200);
    const list = await res.json();
    assert.equal(list.length, 5);
    assert.equal(list.reduce((sum, c) => sum + c.church_count, 0), 179);
    assert.ok(list.every((c) => Array.isArray(c.provinces) && c.provinces.length > 0));
  });

  await check('GET /api/churches returns 179 churches with members', async () => {
    const res = await fetch(`${base}/api/churches`);
    assert.equal(res.status, 200);
    const list = await res.json();
    assert.equal(list.length, 179);
    assert.ok(list.every((c) => typeof c.members === 'number'));
    assert.ok(list.some((c) => c.local_church_name === 'Lake Bethesda' && c.members === 6));
  });

  await check('near-me search sorts by distance', async () => {
    const res = await fetch(`${base}/api/churches?user_lat=-26.2041&user_lng=28.0473&radius=60`);
    assert.equal(res.status, 200);
    const list = await res.json();
    assert.ok(list.length > 0);
    assert.equal(typeof list[0].distance_km, 'number');
    for (let i = 1; i < list.length; i++) {
      assert.ok(list[i - 1].distance_km <= list[i].distance_km);
    }
  });

  await check('GET /api/statistics overview', async () => {
    const res = await fetch(`${base}/api/statistics?type=overview`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.total_conferences, 5);
    assert.equal(data.total_areas, 46);
    assert.equal(data.total_churches, 179);
  });

  await check('GET /api/auth reports the sign-in state', async () => {
    const res = await fetch(`${base}/api/auth`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(typeof data.adminExists, 'boolean');
    assert.equal(data.authenticated, false);
  });

  await check('POST /api/conferences without sign-in returns 401', async () => {
    const res = await fetch(`${base}/api/conferences`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conference_name: 'Should Not Exist' }),
    });
    assert.equal(res.status, 401);
    const data = await res.json();
    assert.match(data.error, /sign in/i);
  });

  await check('unknown API endpoint returns 404', async () => {
    const res = await fetch(`${base}/api/nope`);
    assert.equal(res.status, 404);
  });

  console.log(`\nE2E passed: ${passed} checks.`);
} catch (error) {
  console.error('\nE2E failed:', error);
  process.exitCode = 1;
} finally {
  server.close();
}
