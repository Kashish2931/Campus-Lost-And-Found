const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../app');

test('Backend Health & Core Routing', async (t) => {
  await t.test('GET / should return 200 with built React SPA HTML', async () => {
    const res = await request(app).get('/');
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /text\/html/);
    assert.match(res.text, /Campus Lost &amp; Found|Campus Lost & Found/);
    assert.match(res.text, /<div id="root"><\/div>/);
  });

  await t.test('GET /api should return 200 with API welcome info', async () => {
    const res = await request(app).get('/api');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.match(res.body.message, /Campus Lost & Found/);
    assert.ok(res.body.endpoints);
    assert.equal(res.body.endpoints.health, '/api/health');
    assert.equal(res.body.endpoints.items, '/api/items');
    assert.equal(res.body.endpoints.auth, '/api/auth');
  });

  await t.test('GET /index.html, /signup.html, and /dashboard.html should serve SPA fallback HTML', async () => {
    for (const route of ['/index.html', '/signup.html', '/dashboard.html']) {
      const res = await request(app).get(route);
      assert.equal(res.status, 200);
      assert.match(res.headers['content-type'], /text\/html/);
      assert.match(res.text, /<div id="root"><\/div>/);
    }
  });

  await t.test('GET /assets/* should serve built Vite CSS and JS bundles', async () => {
    const assetsDir = path.resolve(__dirname, '../../frontend/dist/assets');
    const files = fs.readdirSync(assetsDir);
    const cssFile = files.find((f) => f.endsWith('.css'));
    const jsFile = files.find((f) => f.endsWith('.js'));

    assert.ok(cssFile, 'Built CSS asset should exist in frontend/dist/assets');
    assert.ok(jsFile, 'Built JS asset should exist in frontend/dist/assets');

    const resCss = await request(app).get(`/assets/${cssFile}`);
    assert.equal(resCss.status, 200);
    assert.match(resCss.headers['content-type'], /text\/css/);

    const resJs = await request(app).get(`/assets/${jsFile}`);
    assert.equal(resJs.status, 200);
    assert.match(resJs.headers['content-type'], /javascript/);
  });

  await t.test('GET /api/health should return 200 with JSON health status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(typeof res.body.message, 'string');
    assert.equal(typeof res.body.timestamp, 'string');
    assert.equal(typeof res.body.uptime, 'string');
  });

  await t.test('GET /api/undefined-route should return 404 with structured JSON', async () => {
    const res = await request(app).get('/api/undefined-route');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /Route not found/);
  });
});
