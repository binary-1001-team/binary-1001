// SCRUM-24: FR-01 (kayıt/giriş) ve FR-02 (proje) için ek entegrasyon testleri.
// Her test dosyası kendi bellek içi veritabanıyla çalışır; diğer testleri etkilemez.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';

let app;
let base;

function client() {
  let sid = '';
  const call = async (method, url, body) => {
    const res = await fetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(sid ? { Cookie: `sid=${sid}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie');
    if (set) sid = set.match(/sid=([^;]*)/)[1];
    return { status: res.status, json: await res.json().catch(() => ({})), setCookie: set };
  };
  return { get: (u) => call('GET', u), post: (u, b = {}) => call('POST', u, b), del: (u) => call('DELETE', u) };
}

before(async () => {
  app = createApp({ dbPath: ':memory:' });
  await new Promise((r) => app.server.listen(0, r));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => app.close());

const admin = client();
const user = client();
const valid = { name: 'Test Kullanıcı', email: 'test@x.com', password: 'sifre1234' };

test('FR-01: geçersiz e-posta ve eksik alanlar 400 döner, kullanıcı oluşmaz', async () => {
  const c = client();
  assert.equal((await c.post('/api/register', { ...valid, email: 'gecersiz' })).status, 400);
  assert.equal((await c.post('/api/register', { ...valid, name: '' })).status, 400);
  assert.equal((await c.post('/api/register', { ...valid, password: undefined })).status, 400);
  assert.equal(app.db.prepare('SELECT COUNT(*) c FROM users').get().c, 0);
});

test('FR-01: şifre sınırı — 7 karakter reddedilir, 8 karakter kabul edilir', async () => {
  assert.equal((await client().post('/api/register', { ...valid, password: '1234567' })).status, 400);
  const r = await admin.post('/api/register', { ...valid, email: 'admin@x.com', password: '12345678' });
  assert.equal(r.status, 200);
  assert.equal(r.json.isAdmin, true); // ilk kullanıcı Yönetici
  assert.equal(r.json.password, undefined); // yanıtta şifre/hash yok
  assert.equal(r.json.pass_hash, undefined);
});

test('FR-01: başarılı giriş oturum çerezi verir ve /api/me kullanıcıyı döner', async () => {
  assert.equal((await user.post('/api/register', valid)).status, 200);
  const c = client();
  const l = await c.post('/api/login', { email: 'TEST@x.com', password: valid.password }); // e-posta büyük/küçük harf duyarsız
  assert.equal(l.status, 200);
  assert.match(l.setCookie, /sid=.+HttpOnly/);
  const me = await c.get('/api/me');
  assert.equal(me.status, 200);
  assert.equal(me.json.email, 'test@x.com');
  assert.equal((await client().get('/api/me')).status, 401);
});

test('FR-01: çıkış yapınca oturum geçersiz olur', async () => {
  const c = client();
  await c.post('/api/login', { email: valid.email, password: valid.password });
  assert.equal((await c.get('/api/projects')).status, 200);
  assert.equal((await c.post('/api/logout')).status, 200);
  assert.equal((await c.get('/api/projects')).status, 401);
});

test('FR-02: proje oluşturma — Yönetici başarılı, kod büyük harfe çevrilir, varsayılan sütunlar gelir', async () => {
  const r = await admin.post('/api/projects', { name: 'Web Sitesi', code: 'web' });
  assert.equal(r.status, 200);
  assert.equal(r.json.code, 'WEB');
  const detail = (await admin.get(`/api/projects/${r.json.id}`)).json;
  assert.equal(detail.columns.length, 4);
  assert.equal((await admin.get('/api/projects')).json.length, 1);
});

test('FR-02: geçersiz proje adı/kodu 400, normal kullanıcı 403, aynı kod 409', async () => {
  assert.equal((await admin.post('/api/projects', { name: '', code: 'ABC' })).status, 400);
  assert.equal((await admin.post('/api/projects', { name: 'X', code: '1A' })).status, 400); // rakamla başlayamaz
  assert.equal((await admin.post('/api/projects', { name: 'X', code: 'A' })).status, 400); // çok kısa
  assert.equal((await user.post('/api/projects', { name: 'Yeni', code: 'YENI' })).status, 403);
  assert.equal((await admin.post('/api/projects', { name: 'Kopya', code: 'WEB' })).status, 409);
});

test('FR-02: olmayan projeye erişim 404, üye olmayan 403', async () => {
  assert.equal((await admin.get('/api/projects/99999')).status, 404);
  assert.equal((await admin.del('/api/projects/99999')).status, 404);
  const id = (await admin.get('/api/projects')).json[0].id;
  assert.equal((await user.get(`/api/projects/${id}`)).status, 403);
});
