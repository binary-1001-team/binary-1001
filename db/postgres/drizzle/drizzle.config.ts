// schema.ts'i veritabanından üretmek için: npm run pull
// SQL migration'lar (../migrations) ana kaynaktır. drizzle-kit generate / push KULLANMAYIN:
// tetikleyicileri ve CHECK kısıtlarını bilmez, şemayı bozar.
//
// Şifre buraya yazılmaz. DATABASE_URL ortam değişkeni varsa o kullanılır;
// yoksa yerel veritabanına bağlanılır ve şifre %APPDATA%\postgresql\pgpass.conf dosyasından okunur.
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  out: './out',
  dbCredentials: process.env.DATABASE_URL
    ? { url: process.env.DATABASE_URL }
    : { host: 'localhost', port: 5432, user: 'postgres', database: 'binary1001', ssl: false },
});
