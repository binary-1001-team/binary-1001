// Çalışan sunucuya örnek kullanıcı, proje ve görevler ekler:  npm start  →  başka terminalde  npm run demo
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export async function seedDemo(base = process.env.BASE || 'http://localhost:3000', { silent = false } = {}) {
  function client() {
    let sid = '';
    return async (method, url, body) => {
      const res = await fetch(base + url, {
        method,
        headers: { 'Content-Type': 'application/json', ...(sid ? { Cookie: `sid=${sid}` } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const set = res.headers.get('set-cookie');
      if (set) sid = set.match(/sid=([^;]*)/)[1];
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(`${method} ${url}: ${json.error}`);
      return json;
    };
  }

  const users = [
    ['Yönetici Demo', 'yonetici@demo.com'],
    ['Ayşe Demir', 'ayse@demo.com'],
    ['Mehmet Kaya', 'mehmet@demo.com'],
    ['Veli Can', 'veli@demo.com'],
  ];
  const c = users.map(() => client());
  for (const [i, [name, email]] of users.entries()) {
    try { await c[i]('POST', '/api/register', { name, email, password: 'demo12345' }); }
    catch { await c[i]('POST', '/api/login', { email, password: 'demo12345' }); }
  }
  const p = await c[0]('POST', '/api/projects', { name: 'Web Sitesi', code: 'WEB' + Math.floor(Math.random() * 90 + 10), description: 'Kurumsal web sitesi yenileme' });
  await c[0]('POST', `/api/projects/${p.id}/members`, { email: 'ayse@demo.com', role: 'takim_uyesi' });
  await c[0]('POST', `/api/projects/${p.id}/members`, { email: 'mehmet@demo.com', role: 'proje_yoneticisi' });
  await c[0]('POST', `/api/projects/${p.id}/members`, { email: 'veli@demo.com', role: 'izleyici' });

  const cmds = [
    'Login sayfası mobilde çöküyor @ayse #bug #frontend !yuksek ^yarin ~4s',
    'Haftalık sprint sunumu @mehmet ^cuma !orta ~2s',
    'API dokümantasyonunu güncelle #backend !dusuk',
    'Ödeme ekranı hata veriyor @ayse #bug !acil ^01.10 ~6s',
    'Ana sayfa tasarımı @mehmet #frontend !orta ^+5 ~8s',
    'Veritabanı yedekleme betiği #backend @ayse !yuksek ^+2 ~3s',
  ];
  const tasks = [];
  for (const text of cmds) tasks.push((await c[1]('POST', `/api/projects/${p.id}/quick`, { text, confirm: true })).task);
  const meta = await c[0]('GET', `/api/projects/${p.id}`);
  await c[1]('POST', `/api/tasks/${tasks[0].id}/move`, { columnId: meta.columns[1].id });
  await c[1]('POST', `/api/tasks/${tasks[3].id}/move`, { columnId: meta.columns[2].id });
  await c[2]('POST', `/api/tasks/${tasks[2].id}/move`, { columnId: meta.columns[3].id });
  await c[2]('POST', `/api/tasks/${tasks[0].id}/comments`, { body: 'Safari’de de tekrar ediyor mu @ayse?' });

  // ---- Faz 2 örnekleri: şablon, zaman kaydı, ek, sütun
  await c[0]('POST', `/api/projects/${p.id}/templates`, { name: 'toplanti', title: 'Toplantı notları', description: 'Gündem:\n- \nKararlar:\n- ', priority: 'orta', estimateMin: 60, tags: ['toplanti'] });
  const day = (n) => { const x = new Date(); x.setDate(x.getDate() - n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  await c[1]('POST', `/api/tasks/${tasks[0].id}/time`, { minutes: 90, date: day(2), note: 'İlk inceleme' });
  await c[1]('POST', `/api/tasks/${tasks[0].id}/time`, { minutes: 45, date: day(1), note: 'Düzeltme denemesi' });
  await c[1]('POST', `/api/tasks/${tasks[3].id}/time`, { minutes: 400, date: day(1), note: 'Tahmini 6 saat; aşıldı' });
  const loginRes = await fetch(base + '/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'ayse@demo.com', password: 'demo12345' }),
  });
  const ayseSid = loginRes.headers.get('set-cookie').match(/sid=([^;]*)/)[1];
  await fetch(`${base}/api/tasks/${tasks[0].id}/attachments?name=${encodeURIComponent('hata-kaydi.log')}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream', Cookie: `sid=${ayseSid}` },
    body: 'TypeError: Cannot read properties of undefined (reading "width")\n  at layout.js:42\n',
  });

  if (!silent) {
    console.log(`Hazır. Giriş: ${users.map((u) => u[1]).join(', ')}  (şifre: demo12345)`);
    console.log(`İlk kullanıcı yoksa Yönetici olur; panoya bakmak için yonetici@demo.com ile girin.`);
  }
  return { project: p, tasks, users };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  await seedDemo();
}
