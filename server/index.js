process.env.TZ ||= 'Europe/Istanbul';

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { seedDemo } from '../scripts/demo-seed.js';

export function isAutoSeedEnabled(env = process.env) {
  const val = String(env.AUTO_SEED_DEMO || '').trim().toLowerCase();
  return val === '1' || val === 'true';
}

export async function ensureDemoData({ db, baseUrl, autoSeed = false, silent = false }) {
  if (!autoSeed) return false;
  const { c } = db.prepare('SELECT COUNT(*) AS c FROM users').get();
  if (c > 0) return false;
  await seedDemo(baseUrl, { silent });
  return true;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const host = process.env.HOST || '0.0.0.0';
  const port = Number(process.env.PORT) || 3000;
  const dbPath = process.env.DB_PATH || 'data/app.db';
  const autoSeed = isAutoSeedEnabled();
  const { server, db } = createApp({ dbPath });

  server.listen(port, host, async () => {
    const displayHost = host === '0.0.0.0' || host === '::' ? 'localhost' : host;
    const localHost = host === '0.0.0.0' || host === '::' ? '127.0.0.1' : host;
    console.log(`Proje Yönetim Uygulaması çalışıyor → http://${displayHost}:${port}`);
    console.log(`Veritabanı: ${dbPath}`);
    if (autoSeed) {
      try {
        const seeded = await ensureDemoData({ db, baseUrl: `http://${localHost}:${port}`, autoSeed: true });
        if (seeded) console.log('AUTO_SEED_DEMO: boş veritabanı demo verileriyle dolduruldu.');
      } catch (err) {
        console.error('AUTO_SEED_DEMO hatası:', err.message);
      }
    }
  });
}
