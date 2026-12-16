// SCRUM-65: SQLite yedekleme ve geri yükleme testi (NFR-05).
// Uygulama açılışta ve 6 saatte bir data/backups/app-YYYY-MM-DD.db yedeği alır (VACUUM INTO),
// aynı günün yedeğinin üzerine yazmaz ve en yeni 14 yedeği tutar.
// Bu test gerçek bir dosya veritabanıyla çalışır (':memory:' değil); geçici klasör sonunda silinir.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../server/app.js';
import { localISO } from '../shared/parser.js';

const tmpDirs = [];
function tmpDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-backup-test-'));
  tmpDirs.push(dir);
  return dir;
}
after(() => {
  for (const d of tmpDirs) fs.rmSync(d, { recursive: true, force: true });
});

async function start(dbPath, backups) {
  const app = createApp({ dbPath, backups });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  let sid = '';
  const call = async (method, url, body) => {
    const res = await fetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(sid ? { Cookie: `sid=${sid}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie');
    if (set) sid = set.match(/sid=([^;]*)/)[1];
    return { status: res.status, json: await res.json().catch(() => ({})) };
  };
  return {
    app,
    get: (url) => call('GET', url),
    post: (url, body = {}) => call('POST', url, body),
    patch: (url, body = {}) => call('PATCH', url, body),
  };
}

function readOnly(file, fn) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    return fn(db);
  } finally {
    db.close();
  }
}

const USER = { name: 'Yedek Test', email: 'yedek@example.com', password: 'password123' };

test('yedek, veriyi eksiksiz içerir ve geri yüklenince uygulama aynı veriyle açılır', async () => {
  const dir = tmpDir();
  const dbPath = path.join(dir, 'data', 'app.db');
  const backupFile = path.join(dir, 'data', 'backups', `app-${localISO(new Date())}.db`);

  // 1) Veri oluştur: kullanıcı, proje, görev, alt görev, bağımlılık, yorum
  let c = await start(dbPath, false);
  assert.equal((await c.post('/api/register', USER)).status, 200);
  const project = (await c.post('/api/projects', { name: 'Yedek Projesi', code: 'YDK' })).json;
  const t1 = (await c.post(`/api/projects/${project.id}/tasks`, { title: 'Şemayı yedekle' })).json;
  const t2 = (await c.post(`/api/projects/${project.id}/tasks`, { title: 'Geri yüklemeyi dene' })).json;
  const sub = (await c.post(`/api/tasks/${t1.id}/subtasks`, { title: 'VACUUM INTO kontrolü' })).json;
  await c.patch(`/api/subtasks/${sub.id}`, { isCompleted: true });
  assert.equal((await c.post(`/api/tasks/${t2.id}/dependencies`, { dependsOnTaskId: t1.id })).status, 200);
  assert.equal((await c.post(`/api/tasks/${t1.id}/comments`, { body: 'Yedekten önce yazıldı' })).status, 200);
  await c.app.close();
  assert.equal(fs.existsSync(backupFile), false, 'backups:false iken yedek alınmamalı');

  // 2) Yedekleme açık başlat: açılışta günün yedeği alınır
  c = await start(dbPath, true);
  await c.app.close();
  assert.ok(fs.existsSync(backupFile), 'açılışta günün yedeği oluşmalı');

  // 3) Yedek dosyası sağlam ve şema sürümü aynı
  const liveVersion = readOnly(dbPath, (db) => db.prepare('PRAGMA user_version').get().user_version);
  readOnly(backupFile, (db) => {
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    assert.equal(db.prepare('PRAGMA user_version').get().user_version, liveVersion);
    assert.equal(db.prepare('PRAGMA journal_mode').get().journal_mode, 'delete', 'yedek tek dosya olmalı (WAL yok)');
  });

  // 4) Felaket: canlı veritabanı (WAL dosyalarıyla) silinir, yedek yerine kopyalanır
  for (const f of [dbPath, `${dbPath}-wal`, `${dbPath}-shm`]) fs.rmSync(f, { force: true });
  fs.copyFileSync(backupFile, dbPath);

  // 5) Geri yüklenen veritabanıyla uygulama açılır; giriş ve tüm veri yerinde
  c = await start(dbPath, false);
  try {
    assert.equal((await c.post('/api/login', { email: USER.email, password: USER.password })).status, 200);
    const projects = (await c.get('/api/projects')).json;
    assert.ok(projects.some((p) => p.id === project.id && p.code === 'YDK'), 'proje geri gelmeli');

    const tasks = (await c.get(`/api/projects/${project.id}/tasks`)).json;
    assert.deepEqual(tasks.map((t) => t.title).sort(), ['Geri yüklemeyi dene', 'Şemayı yedekle']);
    const restoredT1 = tasks.find((t) => t.id === t1.id);
    assert.equal(restoredT1.subtaskTotal, 1);
    assert.equal(restoredT1.subtaskCompleted, 1);
    assert.equal(tasks.find((t) => t.id === t2.id).isBlocked, true, 'bağımlılık geri gelmeli');

    const detail = (await c.get(`/api/tasks/${t1.id}`)).json;
    assert.ok(detail.comments.some((cm) => cm.body === 'Yedekten önce yazıldı'), 'yorum geri gelmeli');

    // Geri yüklenen veritabanına yazılabilir
    assert.equal((await c.post(`/api/projects/${project.id}/tasks`, { title: 'Geri yükleme sonrası' })).status, 200);
  } finally {
    await c.app.close();
  }
});

test('aynı günün yedeğinin üzerine yazılmaz, en yeni 14 yedek tutulur', async () => {
  const dir = tmpDir();
  const dbPath = path.join(dir, 'data', 'app.db');
  const backupDir = path.join(dir, 'data', 'backups');
  fs.mkdirSync(backupDir, { recursive: true });

  // Eski tarihli 16 sahte yedek + bugünün (içeriği bilinen) yedeği
  const oldNames = Array.from({ length: 16 }, (_, i) => `app-2020-01-${String(i + 1).padStart(2, '0')}.db`);
  for (const n of oldNames) fs.writeFileSync(path.join(backupDir, n), 'eski');
  const today = path.join(backupDir, `app-${localISO(new Date())}.db`);
  fs.writeFileSync(today, 'bugunun-yedegi');
  fs.writeFileSync(path.join(backupDir, 'notlar.txt'), 'app- ile başlamayan dosya silinmez');

  const c = await start(dbPath, true);
  await c.app.close();

  assert.equal(fs.readFileSync(today, 'utf8'), 'bugunun-yedegi', 'günün yedeği varsa üzerine yazılmamalı');
  const kept = fs.readdirSync(backupDir).filter((f) => f.startsWith('app-')).sort();
  assert.equal(kept.length, 14);
  assert.ok(kept.includes(path.basename(today)));
  assert.ok(!kept.includes('app-2020-01-01.db') && !kept.includes('app-2020-01-03.db'), 'en eski 3 yedek silinmeli');
  assert.ok(kept.includes('app-2020-01-04.db'));
  assert.ok(fs.existsSync(path.join(backupDir, 'notlar.txt')));
});
