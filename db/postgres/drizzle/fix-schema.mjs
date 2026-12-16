// drizzle-kit pull çıktısındaki bilinen hataları düzeltir ve schema.ts / relations.ts'i
// bu klasöre kopyalar. `npm run pull` bunu otomatik çalıştırır.
//   1. Boş metin varsayılanı bozuk yazılıyor: .default(')  →  .default('')
//   2. tsvector tipi tanınmıyor: unknown("search_vector") → customType ile tsvector
import { readFileSync, writeFileSync } from 'node:fs';

let schema = readFileSync('out/schema.ts', 'utf8');

schema = schema.replaceAll(".default(')", ".default('')");

if (schema.includes('unknown("search_vector")')) {
  schema = schema
    .replace('\t// TODO: failed to parse database type \'tsvector\'\n', '')
    .replace('unknown("search_vector")', 'tsvector("search_vector")')
    .replace(' } from "drizzle-orm/pg-core"', ', customType } from "drizzle-orm/pg-core"')
    .replace(
      'import { sql } from "drizzle-orm"\n',
      'import { sql } from "drizzle-orm"\n\n' +
        '// PostgreSQL tam metin arama tipi (drizzle\'da hazır yok). Sütun veritabanında üretilir, yazılmaz.\n' +
        'const tsvector = customType<{ data: string }>({ dataType: () => "tsvector" })\n'
    );
}

const kalan = schema.match(/unknown\(|TODO|default\('\)/g);
if (kalan) {
  console.error('Düzeltilemeyen yerler kaldı:', kalan);
  process.exit(1);
}

const baslik =
  '// BU DOSYA ÜRETİLMİŞTİR, ELLE DÜZENLEMEYİN.\n' +
  '// Kaynak: ../migrations/*.sql → veritabanı → `npm run pull` (drizzle-kit pull + fix-schema.mjs)\n' +
  '// drizzle-kit generate / push KULLANMAYIN: tetikleyicileri ve kuralları bozar.\n\n';

writeFileSync('schema.ts', baslik + schema);
writeFileSync('relations.ts', baslik + readFileSync('out/relations.ts', 'utf8'));
console.log('schema.ts ve relations.ts hazır.');
