import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { createApp } from '../server/app.js';
import { openDb, hashToken, SESSION_TTL_MS, SCHEMA_VERSION } from '../server/db.js';

let app;
let base;

before(async () => {
  app = createApp({ dbPath: ':memory:' });
  await new Promise((r) => app.server.listen(0, r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(() => app.close());

const call = async (method, url, { body, sid } = {}) => {
  const res = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(sid ? { Cookie: `sid=${sid}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const set = res.headers.get('set-cookie');
  return { status: res.status, set, sid: set?.match(/sid=([^;]*)/)?.[1], json: await res.json().catch(() => ({})) };
};
const register = (email) => call('POST', '/api/register', { body: { name: 'Test Kişi', email, password: 'sifre1234' } });

test('oturum anahtarı veritabanında düz metin değil, SHA-256 özeti olarak saklanır', async () => {
  const r = await register('hash@x.com');
  assert.equal(r.status, 200);
  assert.match(r.sid, /^[0-9a-f]{64}$/);
  const rows = app.db.prepare('SELECT token FROM sessions').all().map((x) => x.token);
  assert.ok(!rows.includes(r.sid), 'ham token veritabanında bulunmamalı');
  assert.ok(rows.includes(crypto.createHash('sha256').update(r.sid).digest('hex')), 'özet veritabanında olmalı');
  assert.equal((await call('GET', '/api/me', { sid: r.sid })).status, 200); // ham token ile giriş çalışır
});

test('veritabanında görünen özet çerez olarak kullanılamaz', async () => {
  const r = await register('leak@x.com');
  const stored = hashToken(r.sid);
  assert.equal((await call('GET', '/api/me', { sid: stored })).status, 401);
});

test('çerez ve sunucu tarafı oturum süresi 7 gündür', async () => {
  const r = await register('sure@x.com');
  assert.match(r.set, /Max-Age=604800(;|$)/);
  assert.equal(SESSION_TTL_MS, 7 * 24 * 3600 * 1000);
  // 6 gün 23 saatlik oturum geçerli
  app.db.prepare('UPDATE sessions SET created_at=? WHERE token=?').run(Date.now() - (SESSION_TTL_MS - 3600 * 1000), hashToken(r.sid));
  assert.equal((await call('GET', '/api/me', { sid: r.sid })).status, 200);
  // 7 gün 1 saatlik oturum, çerez tarayıcıda silinmese bile sunucu tarafından reddedilir
  app.db.prepare('UPDATE sessions SET created_at=? WHERE token=?').run(Date.now() - (SESSION_TTL_MS + 3600 * 1000), hashToken(r.sid));
  assert.equal((await call('GET', '/api/me', { sid: r.sid })).status, 401);
});

test('çıkış yapınca oturum silinir ve eski anahtar 401 döner', async () => {
  const r = await register('cikis@x.com');
  assert.equal((await call('GET', '/api/me', { sid: r.sid })).status, 200);
  const out = await call('POST', '/api/logout', { sid: r.sid });
  assert.equal(out.status, 200);
  assert.match(out.set, /Max-Age=0/);
  assert.equal(app.db.prepare('SELECT COUNT(*) c FROM sessions WHERE token=?').get(hashToken(r.sid)).c, 0);
  assert.equal((await call('GET', '/api/me', { sid: r.sid })).status, 401);
  assert.equal((await call('GET', '/api/projects', { sid: r.sid })).status, 401);
});

test('çıkış yalnızca o oturumu kapatır, aynı kullanıcının diğer oturumu açık kalır', async () => {
  await register('iki@x.com');
  const a = await call('POST', '/api/login', { body: { email: 'iki@x.com', password: 'sifre1234' } });
  const b = await call('POST', '/api/login', { body: { email: 'iki@x.com', password: 'sifre1234' } });
  await call('POST', '/api/logout', { sid: a.sid });
  assert.equal((await call('GET', '/api/me', { sid: a.sid })).status, 401);
  assert.equal((await call('GET', '/api/me', { sid: b.sid })).status, 200);
});

test('geçersiz çıkış isteği hata vermez ve süresi dolmuş oturumlar girişte temizlenir', async () => {
  assert.equal((await call('POST', '/api/logout', { sid: 'yok' })).status, 200);
  const r = await register('temizlik@x.com');
  app.db.prepare('UPDATE sessions SET created_at=? WHERE token=?').run(Date.now() - SESSION_TTL_MS - 1000, hashToken(r.sid));
  await call('POST', '/api/login', { body: { email: 'temizlik@x.com', password: 'sifre1234' } });
  assert.equal(app.db.prepare('SELECT COUNT(*) c FROM sessions WHERE token=?').get(hashToken(r.sid)).c, 0);
});

test('veritabanı geçişi: eski düz metin oturumlar hash\'lenir (açık oturum bozulmaz), 7 günden eskiler silinir', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-sess-'));
  const file = path.join(dir, 'old.db');
  const db = openDb(file);
  const now = Date.now();
  db.prepare("INSERT INTO users(name,email,handle,pass_hash,is_admin,created_at) VALUES('A','a@x.com','a','x:y',1,?)").run(now);
  const ins = db.prepare('INSERT INTO sessions(token,user_id,created_at) VALUES(?,1,?)');
  ins.run('taze-ham-token', now - 3600 * 1000);
  ins.run('eski-ham-token', now - 8 * 24 * 3600 * 1000);
  db.exec('PRAGMA user_version = 1;'); // Faz 2 görünümü: oturumlar düz metin
  db.close();
  const m = openDb(file);
  assert.equal(m.prepare('PRAGMA user_version').get().user_version, SCHEMA_VERSION);
  const tokens = m.prepare('SELECT token FROM sessions').all().map((r) => r.token);
  assert.deepEqual(tokens, [hashToken('taze-ham-token')]);
  m.close();
  const again = openDb(file); // ikinci açılışta tekrar hash'lenmez
  assert.deepEqual(again.prepare('SELECT token FROM sessions').all().map((r) => r.token), [hashToken('taze-ham-token')]);
  again.close();
  fs.rmSync(dir, { recursive: true, force: true });
});
