# Yedekleme ve Veritabanı: SQLite ve PostgreSQL 18

**Jira:** SCRUM-65 · **Sorumlu:** Hakan Gürsoy · **Tarih:** 15.12.2026

Bu belge iki soruyu cevaplar:
1. Uygulamanın bugün kullandığı **SQLite** veritabanı nasıl yedekleniyor ve yedekten nasıl geri dönülür? (testli)
2. SQLite ile `db/postgres/` klasöründeki **PostgreSQL 18** şeması arasında ne fark var, hangisi ne zaman kullanılmalı?

---

## 1. SQLite yedekleme (mevcut uygulama, NFR-05)

Yedekleme `server/app.js` içinde, uygulama dosya veritabanıyla (`data/app.db`) çalışırken otomatik yapılır.

| Konu | Davranış |
|---|---|
| Yöntem | `VACUUM INTO 'data/backups/app-YYYY-MM-DD.db'`: uygulama çalışırken tutarlı, tek dosyalık bir kopya üretir (WAL dosyası gerekmez) |
| Ne zaman | Uygulama açılırken ve sonra **6 saatte bir** kontrol edilir |
| Günde kaç yedek | **1**: o günün dosyası varsa üzerine yazılmaz |
| Saklama süresi | En yeni **14** `app-*.db` dosyası tutulur, eskileri silinir (`app-` ile başlamayan dosyalara dokunulmaz) |
| Hata olursa | Uygulama durmaz, konsola `Yedekleme hatası: ...` yazılır |
| Kapatma | `createApp({ backups: false })` ve `:memory:` veritabanında yedek alınmaz (testler böyle çalışır) |

### Geri yükleme adımları

1. Uygulamayı durdurun.
2. `data/app.db`, `data/app.db-wal` ve `data/app.db-shm` dosyalarını silin (ya da başka bir klasöre taşıyın).
3. Dönmek istediğiniz yedeği kopyalayın: `data/backups/app-2026-12-14.db` → `data/app.db`
4. Uygulamayı başlatın ve `GET /api/health` cevabında `"db": "ok"` olduğunu kontrol edin.

Yedeğin şema sürümü eskiyse (`PRAGMA user_version` < 3) uygulama açılışta eksik tabloları kendisi oluşturur (`openDb` geçişleri).

### Test: `test/backup.test.js`

`npm test` ile CI'da her PR'da çalışır. Geçici bir klasörde **gerçek dosya veritabanı** kullanır:

| Test | Doğrulanan |
|---|---|
| Yedek ve geri yükleme | Kullanıcı, proje, 2 görev, alt görev (tamamlanmış), bağımlılık ve yorum oluşturulur. Yedekleme açık başlatılınca günün yedeği oluşur. Yedek `PRAGMA integrity_check = ok`, şema sürümü canlıyla aynı ve tek dosya (WAL yok). Canlı veritabanı silinip yedek yerine konunca uygulama açılır: giriş yapılır, proje, görevler, alt görev sayaçları, engelli (bağımlı) görev ve yorum geri gelir, yeni görev yazılabilir. |
| Saklama kuralı | 16 eski sahte yedek + bugünün yedeği varken uygulama başlatılır: bugünün yedeğinin üzerine yazılmaz, en eski 3 dosya silinir, 14 dosya kalır, `app-` ile başlamayan dosya silinmez. |

### Bilinen sınırlar (canlıya almadan önce)

- **Dosya ekleri yedeklenmez.** `data/uploads/` klasörü `VACUUM INTO` kapsamında değil. Veritabanı geri yüklenince ek kayıtları gelir, dosyaların kendisi gelmez.
- **Yedek aynı diskte durur.** Disk kaybolursa yedekler de kaybolur. Haftada bir yedeğin başka bir yere (ör. bulut depolama) kopyalanması önerilir.
- **En fazla 1 günlük veri kaybı (RPO ≤ 24 saat).** Günde tek yedek alındığı için son yedekten sonraki değişiklikler geri yükleme sonrası kaybolur.
- **Render:** Render'daki web servislerinin dosya sistemi kalıcı değildir; kalıcı disk (*persistent disk*) bağlanmazsa her yeniden dağıtımda `data/app.db` **ve** yedekler silinir. Canlıya alma (SCRUM-43) sırasında `data/` klasörünün kalıcı diske bağlandığı kontrol edilmeli.

---

## 2. PostgreSQL 18 yedekleme (`db/postgres/`)

Yerel PostgreSQL 18 üzerinde denendi (15.12.2026, demo veri: 5 kullanıcı, 2 proje, 30 görev):

```bash
pg_dump -h localhost -U postgres -Fc -f binary1001.dump binary1001          # yedek: 73 KB, 0,5 sn
createdb -h localhost -U postgres -T template0 -E UTF8 binary1001_restore
pg_restore -h localhost -U postgres -d binary1001_restore binary1001.dump    # geri yükleme: 0,3 sn
```

Geri yüklenen veritabanında 5 kullanıcı, 30 görev ve 5 tetikleyicinin hepsi yerindeydi; `db/postgres/test/kurallar_testi.sql` **28/28** geçti. Yani tetikleyiciler (değiştirilemez aktivite kaydı, döngü engeli, görev numarası) yedekle birlikte taşınır.

Canlıda yönetilen bir PostgreSQL servisi kullanılırsa servisin kendi otomatik yedeği (ve varsa zamana dönük geri yükleme) açılmalı; `pg_dump` ek güvence olarak kalır.

---

## 3. SQLite ve PostgreSQL 18 karşılaştırması

| Konu | SQLite (uygulama, `server/db.js`) | PostgreSQL 18 (`db/postgres/`) |
|---|---|---|
| Kurulum | Yok: Node.js 22'nin `node:sqlite` modülü, tek dosya (`data/app.db`) | Ayrı sunucu (yerel kurulum, Docker veya yönetilen servis) |
| Tablo sayısı | 20, şema sürümü 3 (`PRAGMA user_version`) | 21 tablo + `v_tasks` görünümü, migration 001–003 |
| Eşzamanlılık | Aynı anda tek yazıcı (WAL ile okumalar engellenmez) | Çok sayıda eşzamanlı yazıcı (MVCC) |
| Kimlik / zaman | `INTEGER AUTOINCREMENT`, zaman milisaniye sayısı | `BIGINT IDENTITY`, `TIMESTAMPTZ` (saat dilimli) |
| Kuralların yeri | Çoğu kural uygulama kodunda (`app.js`) | Kurallar veritabanında da var: 30 CHECK, 5 tetikleyici; uygulamada hata olsa bile veri bozulmaz |
| Oturum | Token SHA-256 hash'i, 7 gün (PR #3) | Aynı yaklaşım: `sessions.token_hash`, 7 gün, `revoked_at` |
| Alt görev (FR-09) | Ayrı `subtasks` kontrol listesi tablosu | `tasks` satırı (`type='subtask'`, `parent_id`). Ayrıntı: `db/postgres/README.md` |
| Bağımlılık (FR-09) | `task_dependencies(id, task_id, depends_on_task_id)`, döngü kontrolü kodda | `(predecessor_id, successor_id, type, lag_days)`, döngü ve projeler arası bağ tetikleyiciyle |
| Arama (FR-15) | Projenin tüm görevleri belleğe alınır, sorgu dili JavaScript'te süzer | `tasks.search_vector` + GIN indeksi, Türkçe kök bulma |
| Yedekleme | `VACUUM INTO`, günde 1, 14 gün, aynı diskte | `pg_dump` / `pg_restore`; yönetilen serviste otomatik yedek |
| Test | `npm test` (CI) | `db/postgres/test/kurallar_testi.sql` (28 test, PostgreSQL 18) |
| Uygun olduğu yer | Ders teslimi, demo, tek sunucu, küçük ekip | Çok kullanıcılı canlı ortam, büyüyen veri, raporlama |

### Öneri

- **Final teslim (bu sprint): SQLite kalsın.** Kurulum gerektirmez, 70+ testi var, yedekleme çalışıyor ve testli. Geçiş riski teslim tarihine göre yüksek.
- Render'da `data/` klasörü kalıcı diske bağlanmalı; mümkünse yedekler haftalık olarak dışarı kopyalanmalı.
- **Teslim sonrası** PostgreSQL'e geçilecekse sıra: `server/app.js`'teki senkron sorguların `pg` ile async yapılması → FR-09 farkları için karar (`db/postgres/README.md`) → SQLite verisinin taşınması → `pg_dump` yedeği ve yönetilen servis yedeği.
