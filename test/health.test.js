// SCRUM-43: herkese açık GET /api/health uç noktası testleri.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';

let app;
let base;

before(async () => {
  app = createApp({ dbPath: ':memory:' });
  await new Promise((r) => app.server.listen(0, r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});

after(async () => app.close());

test('GET /api/health giriş yapmadan (çerezsiz) 200 döner', async () => {
  const res = await fetch(`${base}/api/health`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') || '', /application\/json/);
});

test('GET /api/health beklenen sağlık alanlarını döner', async () => {
  const res = await fetch(`${base}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');
  assert.equal(body.db, 'ok');
  assert.equal(body.version, '2.0.0');
  assert.equal(typeof body.uptimeSec, 'number');
  assert.ok(Number.isInteger(body.uptimeSec) && body.uptimeSec >= 0);
});
