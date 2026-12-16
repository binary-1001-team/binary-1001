// SCRUM-43: Render canlı yayın yapılandırması ve AUTO_SEED_DEMO testleri.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../server/app.js';
import { ensureDemoData, isAutoSeedEnabled } from '../server/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let app;
let base;
let uploadDir;

before(async () => {
  uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-deploy-test-'));
  app = createApp({ dbPath: ':memory:', uploadDir });
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});

after(async () => {
  await app.close();
  fs.rmSync(uploadDir, { recursive: true, force: true });
});

test('render.yaml ve .node-version canlı yayın yapılandırmasını içerir', () => {
  const nodeVersion = fs.readFileSync(path.join(ROOT, '.node-version'), 'utf8').trim();
  assert.equal(nodeVersion, '22.14.0');

  const renderYaml = fs.readFileSync(path.join(ROOT, 'render.yaml'), 'utf8');
  assert.match(renderYaml, /startCommand:\s*npm start/);
  assert.match(renderYaml, /healthCheckPath:\s*\/api\/health/);
  assert.match(renderYaml, /key:\s*NODE_VERSION/);
  assert.match(renderYaml, /key:\s*AUTO_SEED_DEMO/);
  assert.match(renderYaml, /key:\s*TZ/);
});

test('isAutoSeedEnabled ortam değişkenini doğru yorumlar', () => {
  assert.equal(isAutoSeedEnabled({ AUTO_SEED_DEMO: '1' }), true);
  assert.equal(isAutoSeedEnabled({ AUTO_SEED_DEMO: 'true' }), true);
  assert.equal(isAutoSeedEnabled({ AUTO_SEED_DEMO: 'TRUE' }), true);
  assert.equal(isAutoSeedEnabled({ AUTO_SEED_DEMO: '0' }), false);
  assert.equal(isAutoSeedEnabled({ AUTO_SEED_DEMO: 'false' }), false);
  assert.equal(isAutoSeedEnabled({}), false);
});

test('ensureDemoData: autoSeed=false iken boş veritabanına dokunmaz', async () => {
  const seeded = await ensureDemoData({ db: app.db, baseUrl: base, autoSeed: false, silent: true });
  assert.equal(seeded, false);
  const { c } = app.db.prepare('SELECT COUNT(*) AS c FROM users').get();
  assert.equal(c, 0);
});

test('ensureDemoData: autoSeed=true iken boş DB doldurulur ve tekrar çağrıda yinelenmez', async () => {
  const first = await ensureDemoData({ db: app.db, baseUrl: base, autoSeed: true, silent: true });
  assert.equal(first, true);

  assert.equal(app.db.prepare('SELECT COUNT(*) AS c FROM users').get().c, 4);
  assert.equal(app.db.prepare('SELECT COUNT(*) AS c FROM projects').get().c, 1);
  assert.equal(app.db.prepare('SELECT COUNT(*) AS c FROM tasks').get().c, 6);

  const login = await fetch(`${base}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'yonetici@demo.com', password: 'demo12345' }),
  });
  assert.equal(login.status, 200);

  const health = await fetch(`${base}/api/health`);
  assert.equal(health.status, 200);
  const healthBody = await health.json();
  assert.equal(healthBody.status, 'ok');
  assert.equal(healthBody.db, 'ok');

  const second = await ensureDemoData({ db: app.db, baseUrl: base, autoSeed: true, silent: true });
  assert.equal(second, false);
  assert.equal(app.db.prepare('SELECT COUNT(*) AS c FROM users').get().c, 4);
  assert.equal(app.db.prepare('SELECT COUNT(*) AS c FROM projects').get().c, 1);
  assert.equal(app.db.prepare('SELECT COUNT(*) AS c FROM tasks').get().c, 6);
});
