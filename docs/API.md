# Binary 1001 — Kapsamlı API Dokümantasyonu (v3.0)

Bu belge, Binary 1001 Proje Yönetim Uygulaması’nın (`server/app.js`, `server/db.js`, `server/reports.js`, `shared/parser.js`) sunduğu **59 HTTP REST ve SSE uç noktasını**, **PR #3 (oturum güvenliği)**, **PR #4 (FR-09 alt görevler ve görev bağımlılıkları)** ve **v3.0 canlı yayın / sağlık kontrolü (`GET /api/health`)** güncellemeleri dahil olmak üzere kimlik doğrulama ve oturum yaşam döngüsünü, rol tabanlı yetkilendirme matrisini, veritabanı ve JSON veri modellerini, doğrulama sınırlarını, hata yanıtlarını ve uçtan uca örnekleri tanımlar.

---

## İçindekiler

1. [Genel Kurallar ve Mimari](#1-genel-kurallar-ve-mimari)
2. [Kimlik Doğrulama ve Oturum Güvenliği](#2-kimlik-doğrulama-ve-oturum-güvenliği)
3. [Yetkilendirme ve Rol Matrisi](#3-yetkilendirme-ve-rol-matrisi)
4. [Hata Biçimi ve HTTP Durum Kodları](#4-hata-biçimi-ve-http-durum-kodları)
5. [Ortak Veri Modelleri ve Veritabanı Özeti](#5-ortak-veri-modelleri-ve-veritabanı-özeti)
6. [Uç Noktalar (Endpoints)](#6-uç-noktalar-endpoints)
   - [6.1 Kimlik Doğrulama ve Sağlık Kontrolü (`/api/register`, `/api/login`, `/api/logout`, `/api/me`, `/api/health`)](#61-kimlik-doğrulama)
   - [6.2 Projeler ve Üyeler (`/api/projects`, `/members`)](#62-projeler-ve-üyeler)
   - [6.3 Etiketler (`/api/projects/:id/tags`)](#63-etiketler)
   - [6.4 Görevler, Alt Görevler, Bağımlılıklar ve Hızlı Komut Satırı (`/tasks`, `/subtasks`, `/dependencies`, `/quick`, `/move`)](#64-görevler-alt-görevler-bağımlılıklar-ve-hızlı-komut-satırı)
   - [6.5 Yorumlar (`/comments`)](#65-yorumlar)
   - [6.6 Bildirimler (`/api/notifications`)](#66-bildirimler)
   - [6.7 Aktivite Akışı (`/activity`)](#67-aktivite-akışı)
   - [6.8 Sorgu Dili Arama ve Kayıtlı Sorgular (`/search`, `/queries`)](#68-sorgu-dili-arama-ve-kayıtlı-sorgular)
   - [6.9 Yönetici Panosu ve İlerleme Raporları (`/dashboard`, `/reports`)](#69-yönetici-panosu-ve-ilerleme-raporları)
   - [6.10 Dosya Ekleri (`/attachments`)](#610-dosya-ekleri)
   - [6.11 Kanban Sütunları (`/columns`)](#611-kanban-sütunları)
   - [6.12 Görev Şablonları (`/templates`, `/tasks/from-template`)](#612-görev-şablonları)
   - [6.13 Zaman Takibi (`/timer`, `/time`)](#613-zaman-takibi)
   - [6.14 Kişisel Ana Sayfa Panosu (`/api/home`)](#614-kişisel-ana-sayfa-panosu)
   - [6.15 Canlı Güncelleme Akışı — SSE (`/api/stream`)](#615-canlı-güncelleme-akışı-sse)
7. [Uçtan Uca İstek Akışı Örnekleri (curl & JavaScript)](#7-uçtan-uca-istek-akışı-örnekleri-curl--javascript)

---

## 1. Genel Kurallar ve Mimari

- **Taban URL:** Yerelde varsayılan olarak `http://localhost:3000` (`PORT` ortam değişkeni ile değiştirilebilir). Canlı demo ortamı: `https://binary-1001.onrender.com`.
- **Sunucu Yapısı:** Harici framework olmadan Node.js yerleşik `node:http`, `node:sqlite` ve `node:crypto` modülleriyle çalışır. `/api/*` dışındaki `GET`/`HEAD` istekleri `public/` ve `/shared/` altındaki statik dosyaları sunar (`GET`/`HEAD` dışındaki statik istekler `405 İzin verilmeyen yöntem` döner).
- **İstek Gövdesi (`Content-Type` ve Boyut Sınırı):**
  - Dosya yükleme (`POST /api/tasks/:id/attachments`) dışındaki tüm gövdeli `POST`, `PATCH`, `PUT` ve gövdeli `DELETE` isteklerinde `Content-Type: application/json` başlığı bulunmalıdır (aksi halde `415 İçerik türü application/json olmalı`).
  - Standart JSON gövdesi en fazla **1.000.000 bayt** (~1 MB) olabilir (aşılırsa `413 İstek çok büyük`). Geçersiz JSON gövdelerinde `400 Geçersiz JSON` döner.
  - Dosya eki yüklemeleri ham ikili akış (`{ raw: true }`) kabul eder ve dosya başına üst sınır **10 MB** (`10 * 1024 * 1024` bayt) olarak uygulanır.
  - **Reddedilen Büyük Yüklemelerin Güvenli Kapatılması (PR #3):** `POST /api/tasks/:id/attachments` isteği `413` gibi bir hata ile reddedildiğinde, sunucu hata yanıtını göndermeden önce `discardBody(req, 2 * MAX_UPLOAD, 15_000)` ile kalan gövdeyi boşa tüketir (en fazla `20 MB` veya `15 sn`). Bu sayede özellikle Windows üzerinde okunmamış veri nedeniyle TCP soketinin sıfırlanması (`ECONNRESET`) ve istemcinin `413` JSON yanıtını okuyamaması önlenir. Sınır aşılırsa soket kesilir.
- **Yanıt Başlıkları:**
  - Tüm JSON yanıtları `Content-Type: application/json; charset=utf-8`, `Cache-Control: no-store` ve `X-Content-Type-Options: nosniff` başlıklarıyla döner.
  - Gövde döndürmeyen başarılı işlemler varsayılan olarak `200` koduyla `{ "ok": true }` döndürür.
- **Tarih ve Zaman Damgaları:**
  - `createdAt`, `updatedAt`, `editedAt`, `at`, `startedAt`, `inProgressAt`, `doneAt` alanları **milisaniye cinsinden Unix epoch** tam sayısıdır (örn. `1796470000000`).
  - `dueDate`, `createdDate`, raporlardaki `from`/`to` ve zaman kaydındaki `date` alanları sunucunun `TZ` saat dilimine göre (varsayılan `Europe/Istanbul`) `YYYY-AA-GG` biçimindedir.

---

## 2. Kimlik Doğrulama ve Oturum Güvenliği

Uygulama çerez tabanlı oturum yönetimi kullanır. PR #3 ile oturum anahtarlarının saklanması, ömrünün denetlenmesi, çıkış izolasyonu ve veritabanı geçişi güvenlik açısından sertleştirilmiştir.

```mermaid
sequenceDiagram
  participant Client as İstemci (Tarayıcı / curl)
  participant Server as Sunucu (server/app.js)
  participant DB as SQLite (sessions)

  Client->>Server: POST /api/login { email, password }
  Server->>Server: scrypt + timingSafeEqual doğrulama
  Server->>DB: DELETE FROM sessions WHERE created_at < (now - 7 gün)
  Server->>Server: rawToken = randomBytes(32).toString('hex')
  Server->>DB: INSERT INTO sessions(token = SHA256(rawToken), user_id, created_at)
  Server-->>Client: 200 Me + Set-Cookie: sid=<rawToken>; HttpOnly; SameSite=Lax; Max-Age=604800

  Client->>Server: GET /api/tasks/1 (Cookie: sid=<rawToken>)
  Server->>DB: SELECT u.* FROM sessions s JOIN users u WHERE s.token = SHA256(sid) AND s.created_at > (now - 7 gün)
  alt Geçerli ve süresi dolmamış oturum
    Server-->>Client: 200 JSON yanıtı
  else Yok, süresi dolmuş veya veritabanındaki hash doğrudan gönderilmiş
    Server-->>Client: 401 { "error": "Oturum açmanız gerekiyor" }
  end
```

- **Oturum Çerezi Üretimi:** Başarılı kayıt veya giriş sonrasında `startSession()` 32 baytlık kriptografik olarak rastgele (`crypto.randomBytes(32).toString('hex')`, 64 hex karakter) bir ham anahtar üretir ve yalnızca istemciye `Set-Cookie` başlığı ile iletir:
  ```http
  Set-Cookie: sid=<64-hex-karakter>; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800
  ```
- **Veritabanında SHA-256 Özetleme (`hashToken`):**
  - Veritabanındaki `sessions.token` sütununa **asla ham anahtar yazılmaz**; `hashToken(token)` (`crypto.createHash('sha256').update(String(token)).digest('hex')`) ile elde edilen 64 karakterlik SHA-256 özeti saklanır.
  - Her istekte gelen `sid` çerezi önce SHA-256 ile özetlenir, ardından `sessions` tablosunda aranır.
  - **Güvenlik Etkisi:** Veritabanı dosyası (`data/app.db`) sızsa bile `sessions.token` sütunundaki değer doğrudan `Cookie: sid=<özet>` olarak kullanıldığında sunucu tekrar SHA-256 alacağı için eşleşmez ve `401` ile reddedilir.
- **Çift Katmanlı 7 Günlük Oturum Süresi (`SESSION_TTL_MS`):**
  - Oturum süresi `SESSION_TTL_MS = 7 * 24 * 3600 * 1000` milisaniye (**7 gün / 604.800 saniye**) olarak tanımlıdır.
  - Süre yalnızca çerezin `Max-Age=604800` niteliğine bırakılmaz; her API isteğinde sunucu tarafında da `s.created_at > Date.now() - SESSION_TTL_MS` koşulu denetlenir. İstemci süresi dolmuş çerezi silmese veya eski çerezi tekrar gönderse bile sunucu `401` döndürür.
  - Süresi dolmuş oturum kayıtları her yeni giriş veya kayıt sırasında (`startSession`) `DELETE FROM sessions WHERE created_at < ?` sorgusuyla temizlenir.
- **Tekil Oturum Çıkışı ve Çoklu Cihaz İzolasyonu:**
  - `POST /api/logout` yalnızca o istekte gelen `sid` çerezinin SHA-256 özetine karşılık gelen satırı `sessions` tablosundan siler ve `sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0` çerezi gönderir.
  - Çıkış yapılan oturumun anahtarı bir sonraki istekte anında `401` dönerken, aynı kullanıcının başka tarayıcı veya cihazlardaki aktif oturumları etkilenmeden açık kalır.
  - Geçersiz veya veritabanında bulunmayan bir `sid` çereziyle yapılan çıkış isteği de hata vermez (`200 { "ok": true }`).
- **Veritabanı Geçişi (`v2` — `migrateSessionsToHash`):**
  - Eski sürümden (`SCHEMA_VERSION < 2`) açılan veritabanlarında `openDb()` önce 7 günden eski oturumları siler, ardından kalan düz metin oturum anahtarlarını yerinde `hashToken()` ile özetler; böylece aktif kullanıcıların oturumları bozulmaz. Geçiş yalnızca `user_version < 2` iken bir kez çalışır.
- **Şifre Güvenliği:** Şifreler `crypto.scryptSync(pw, salt, 64)` ve kullanıcı başına 16 baytlık rastgele tuz (`salt`) ile `salt:hash` biçiminde saklanır. Giriş doğrulaması sabit zamanlı `crypto.timingSafeEqual` ile yapılır; e-posta bulunamadığında bile sahte özet (`DUMMY_HASH`) üzerinden karşılaştırma yapılarak zamanlama saldırıları (user enumeration) önlenir.
- **İlk Kullanıcı Kuralı:** `users` tablosu boşken kayıt olan ilk kullanıcı otomatik olarak Sistem Yöneticisi (`is_admin = 1`) olur.
- **Herkese Açık Uç Noktalar:** Yalnızca `POST /api/register`, `POST /api/login`, `POST /api/logout`, `GET /api/me` ve `GET /api/health` oturum olmadan çağrılabilir (`{ public: true }`). Diğer tüm `/api/*` uç noktaları geçerli ve süresi dolmamış `sid` çerezi gerektirir (yoksa `401 Oturum açmanız gerekiyor`).
- **Giriş Hız Sınırı (Rate Limiting):** `POST /api/login` için `istemci_IP|e-posta` anahtarı bazında **60 saniyede en fazla 10 deneme** kabul edilir; aşıldığında `429 Çok fazla deneme. Bir dakika sonra tekrar deneyin.` döner.

---

## 3. Yetkilendirme ve Rol Matrisi

Sistemde genel `isAdmin` bayrağı ve proje içi `members.role` alanı birlikte değerlendirilir:

| Rol Kodu | Türkçe Adı | Kapsam |
| --- | --- | --- |
| `yonetici` | Yönetici | Sistem geneli (`is_admin = 1`). Tüm projelere otomatik olarak tam yetkiyle erişir; proje oluşturabilir ve silebilir. |
| `proje_yoneticisi` | Proje Yöneticisi | Proje içi rol. Üye ekleme/rol değiştirme, sütun düzenleme, görev silme ve Yönetici Panosu/Raporlar dahil proje içi tüm yetkilere sahiptir. |
| `takim_uyesi` | Takım Üyesi | Görev oluşturma, düzenleme, taşıma, alt görev ve bağımlılık yönetme, yorum yazma, dosya/şablon/zaman ekleme yetkisine sahiptir. Yalnızca **kendi açtığı** görevleri silebilir; Yönetici Panosu ve Raporları göremez (`403`). |
| `izleyici` | İzleyici | Salt okunur üyedir. Görevleri, alt görevleri, bağımlılıkları, aramayı, aktiviteyi ve Yönetici Panosu/Raporları görebilir; oluşturma/düzenleme/silme yapamaz (`403`). |

### Uç Nokta Yetki Özeti

- **Yalnızca Yönetici (`isAdmin`):** `POST /api/projects`, `DELETE /api/projects/:id`
- **Yönetici veya Proje Yöneticisi:** `POST/PATCH .../members`, `POST/PATCH/DELETE .../columns`, herhangi bir görevi/dosyayı/şablonu/zaman kaydını silme
- **Yönetici, Proje Yöneticisi veya İzleyici:** `GET /api/projects/:id/dashboard`, `GET /api/projects/:id/reports`
- **Yönetici, Proje Yöneticisi veya Takım Üyesi:** Görev oluşturma/düzenleme/taşıma, alt görev ekleme/düzenleme/silme (`POST /api/tasks/:id/subtasks`, `PATCH/DELETE /api/subtasks/:subtaskId`), görev bağımlılığı ekleme/kaldırma (`POST /api/tasks/:id/dependencies`, `DELETE /api/tasks/:id/dependencies/:depId`), yorum ekleme, etiket ekleme, dosya yükleme, şablon oluşturma, zaman sayacı başlatma, elle süre ekleme
- **Projenin Her Üyesi (veya Yönetici):** `GET /api/projects/:id`, görev/alt görev/bağımlılık/aktivite/arama/şablon listeleme, dosya indirme, `/api/stream?project=...`

---

## 4. Hata Biçimi ve HTTP Durum Kodları

Tüm hatalar tek tip JSON formatında döner. Bazı hatalar arayüzün veya istemcinin konum/çakışma gösterebilmesi için ek alanlar taşır:

```json
{ "error": "Hata açıklaması" }
```

Özel ek alan örnekleri:
- Sorgu dili sözdizimi hatası (`400`): `{ "error": "...", "pos": 14, "len": 3, "syntax": true }`
- Hızlı komut satırı hatası (`422`): `{ "error": "...", "errors": [{ "msg": "...", "pos": 10, "len": 5 }] }`
- Sütun silerken görev varsa (`409`): `{ "error": "Bu sütunda 3 görev var...", "code": "needs_target", "count": 3 }`
- Başka görevde çalışan sayaç varsa (`409`): `{ "error": "...", "code": "timer_running", "running": { ... } }`
- Tanınmayan görev ataması (`400`): `{ "error": "'@ali' projenin üyesi değil", "code": "unknown_user" }`
- Zorunlu `bug` şablonu alanı eksikse (`400`): `{ "error": "Zorunlu alan eksik: Yeniden üretme adımları", "field": "steps" }`

| Durum Kodu | Açıklama |
| --- | --- |
| `200` | Başarılı |
| `400` | Geçersiz istek verisi, sözdizimi hatası, kendine/farklı projeye/döngüsel görev bağımlılığı veya iş kuralı ihlali |
| `401` | Oturum yok, oturum süresi (7 gün) dolmuş, veritabanındaki özet doğrudan çerez olarak sunulmuş veya e-posta/şifre hatalı |
| `403` | Yetkisiz işlem (örn. `izleyici` yazma girişimi) veya kullanıcı projenin üyesi değil |
| `404` | İstenen kayıt (görev, alt görev, bağımlılık, proje vb.) veya uç nokta bulunamadı |
| `405` | Statik dosyalara `GET`/`HEAD` dışı yöntem |
| `409` | Tekillik veya durum çakışması (e-posta, proje kodu, sütun/şablon adı, yinelenen görev bağımlılığı, çalışan sayaç, dolu sütun silme) |
| `413` | JSON gövdesi > 1 MB veya dosya eki > 10 MB |
| `415` | JSON gövde gönderilirken `Content-Type: application/json` eksik |
| `422` | Hızlı komut satırı (`/quick`) ayrıştırma/doğrulama hatası |
| `429` | Giriş deneme limiti aşıldı (1 dakika bekleme) |
| `500` | Beklenmeyen sunucu hatası |

---

## 5. Ortak Veri Modelleri ve Veritabanı Özeti

### SQLite Tablo Yapısı (`server/db.js`, `SCHEMA_VERSION = 3`, 20 Tablo)

| Tablo | Amaç ve Önemli Kısıtlar |
| --- | --- |
| `users`, `sessions` | Kullanıcı hesapları (`scrypt` şifre özeti, `handle`, `is_admin`) ve SHA-256 özetli oturumlar (`token PRIMARY KEY`, `user_id ON DELETE CASCADE`, `created_at` ile 7 gün TTL) |
| `projects`, `members` | Projeler (`code`, `task_seq`) ve proje içi üyelik/rol ilişkileri |
| `board_columns` | Projeye özel Kanban sütunları (`name`, `kind`, `position`) |
| `tasks`, `tags`, `task_tags` | Görev kartları, renkli etiketler ve çoka-çok etiket ilişkisi |
| `subtasks` | Görev içi alt görevler (`id`, `task_id ON DELETE CASCADE`, `title`, `is_completed IN (0,1)`, `position`, `created_at`; `idx_subtasks_task(task_id, position, id)`) |
| `task_dependencies` | Aynı projedeki görev bağımlılıkları (`id`, `task_id ON DELETE CASCADE`, `depends_on_task_id ON DELETE CASCADE`, `created_at`; `UNIQUE(task_id, depends_on_task_id)`, `CHECK(task_id != depends_on_task_id)`, `idx_task_dependencies_depends_on`) |
| `comments`, `watchers`, `notifications` | Yorumlar, görev izleyicileri ve tekilleştirilmiş (`dedupe_key`) bildirimler |
| `activity` | Değiştirilemez işlem geçmişi (`task_id` FK değildir; görev silinse de kayıt korunur) |
| `saved_queries` | Kullanıcı ve projeye özel kayıtlı arama sorguları |
| `attachments` | Dosya eki üst verileri (`stored_name` diskte `data/uploads/` altındadır) |
| `templates` | Projeye özel görev şablonları |
| `time_entries` | Sayaç (`timer`) ve elle (`manual`) zaman kayıtları (kullanıcı başına en fazla 1 açık sayaç kısmi indeksi) |
| `user_prefs` | Kullanıcıya özel kişisel ana sayfa panel düzeni (`home_layout` JSON) |
| `task_events` | Burndown, haftalık tamamlama ve ortalama süre raporları için durum geçiş olayları |

### Veritabanı Sürüm Geçişleri (`openDb`)
- `v0 → v1`: Faz 2 tablolarının oluşturulması ve mevcut görevlerden `task_events` geçmişinin geriye dönük doldurulması (`backfillEvents`).
- `v1 → v2` (**PR #3**): 7 günden eski oturumların silinmesi ve açık kalan düz metin `sessions.token` kayıtlarının yerinde SHA-256 ile özetlenmesi (`migrateSessionsToHash`).
- `v2 → v3` (**PR #4 / FR-09**): `subtasks` ve `task_dependencies` tabloları ile indekslerinin oluşturulması.

### Görev (`Task`) Nesnesi

```json
{
  "id": 1,
  "key": "WEB-1",
  "number": 1,
  "projectId": 1,
  "title": "Login sayfası mobilde çöküyor",
  "description": "",
  "priority": "yuksek",
  "dueDate": "2026-12-06",
  "estimateMin": 240,
  "position": 1,
  "column": { "id": 2, "name": "Devam Ediyor", "kind": "progress", "position": 1 },
  "assignee": { "id": 2, "name": "Ayşe Demir", "handle": "ayse" },
  "creator": { "id": 2, "name": "Ayşe Demir", "handle": "ayse" },
  "tags": [{ "id": 1, "name": "bug", "color": "#e5484d" }],
  "attachmentCount": 1,
  "subtaskTotal": 3,
  "subtaskCompleted": 1,
  "isBlocked": false,
  "spentSec": 5400,
  "timersRunning": 0,
  "createdAt": 1796470000000,
  "updatedAt": 1796470500000,
  "createdDate": "2026-12-05",
  "inProgressAt": 1796470500000,
  "doneAt": null,
  "overdue": false
}
```

- `subtaskTotal` (`number`): Göreve bağlı toplam alt görev sayısı.
- `subtaskCompleted` (`number`): Tamamlanmış (`isCompleted: true`) alt görev sayısı.
- `isBlocked` (`boolean`): Görevin beklediği görevlerden (`task_dependencies`) en az birinin sütun türü (`column.kind`) `'done'` değilse `true`; beklediği tüm görevler `'done'` sütununa taşındığında, ilgili sütun `'done'` yapıldığında, bağımlılık kaldırıldığında veya engelleyen görev silindiğinde `false` olur.

### Alt Görev (`Subtask`) Nesnesi

```json
{
  "id": 12,
  "taskId": 1,
  "title": "Safari 18 üzerinde çerez başlığını doğrula",
  "isCompleted": false,
  "position": 0,
  "createdAt": 1796470600000
}
```

### Görev Bağımlılığı (`TaskDependency`) Nesnesi

```json
{
  "id": 7,
  "taskId": 2,
  "dependsOnTaskId": 1,
  "createdAt": 1796470700000,
  "dependsOnTask": {
    "id": 1,
    "key": "WEB-1",
    "title": "Login sayfası mobilde çöküyor",
    "column": { "id": 2, "name": "Devam Ediyor", "kind": "progress", "position": 1 },
    "...": "tam Task nesnesi"
  }
}
```

---

## 6. Uç Noktalar (Endpoints)

### 6.1 Kimlik Doğrulama

#### `POST /api/register`
Yeni kullanıcı oluşturur, `handle` üretir (ilk kelimenin Türkçe karakterlerden arındırılmış hali; çakışmada `2`, `3`… eklenir), süresi dolmuş oturumları temizler, veritabanına token'ın SHA-256 özetini yazar ve 7 gün geçerli (`Max-Age=604800`) ham `sid` çerezi ayarlar.
- **Yetki:** Herkese açık (`public`)
- **İstek Gövdesi:**
  ```json
  { "name": "Ayşe Demir", "email": "ayse@demo.com", "password": "demo12345" }
  ```
  Kurallar: `name` 1–80 karakter; `email` geçerli biçim (küçük harfe çevrilir); `password` en az 8 karakter.
- **Yanıt (`200`) ve Başlıklar:**
  ```http
  Set-Cookie: sid=<64-hex-karakter>; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800
  ```
  ```json
  { "id": 2, "name": "Ayşe Demir", "email": "ayse@demo.com", "handle": "ayse", "isAdmin": false }
  ```
- **Hatalar:**
  - `400`: Ad, e-posta veya şifre kuralı sağlanmadıysa.
  - `409`: `{ "error": "Bu e-posta ile zaten bir kayıt var" }`.

#### `POST /api/login`
Kimlik bilgilerini sabit zamanlı olarak doğrular, süresi dolmuş eski oturumları (`created_at < now - 7 gün`) veritabanından temizler, yeni token'ın SHA-256 özetini `sessions` tablosuna yazar ve 7 gün geçerli (`Max-Age=604800`) ham `sid` çerezi döndürür. Dakikada en fazla 10 deneme kabul edilir.
- **Yetki:** Herkese açık (`public`)
- **İstek Gövdesi:**
  ```json
  { "email": "ayse@demo.com", "password": "demo12345" }
  ```
- **Yanıt (`200`):**
  ```json
  { "id": 2, "name": "Ayşe Demir", "email": "ayse@demo.com", "handle": "ayse", "isAdmin": false }
  ```
- **Hatalar:**
  - `401`: `{ "error": "E-posta veya şifre hatalı" }` (kullanıcı yok/şifre yanlış ayrımı yapılmaz).
  - `429`: `{ "error": "Çok fazla deneme. Bir dakika sonra tekrar deneyin." }`.

#### `POST /api/logout`
İstek çerezindeki `sid` token'ının SHA-256 özetine karşılık gelen oturum satırını siler ve `sid` çerezini geçersiz kılar (`Max-Age=0`). Kullanıcının başka tarayıcı/cihazlardaki diğer oturumları açık kalır; geçersiz ya da eksik `sid` gönderilse de hata döndürmez.
- **Yetki:** Herkese açık (`public`)
- **Yanıt Başlığı:** `Set-Cookie: sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`
- **Yanıt (`200`):** `{ "ok": true }`

#### `GET /api/me`
Geçerli ve sunucu tarafındaki 7 günlük süresi dolmamış oturumdaki kullanıcı bilgisini döndürür.
- **Yetki:** Herkese açık (`public`)
- **Yanıt (`200`):** `Me` nesnesi (`{ id, name, email, handle, isAdmin }`).
- **Hatalar:** `401` (`{ "error": "Oturum açın" }`) — çerez yoksa, oturum silinmişse, süresi (7 gün) dolmuşsa veya veritabanındaki hash doğrudan çerez olarak gönderilmişse.

#### `GET /api/health`
Sunucu ve SQLite veritabanı sağlık durumunu kontrol eder (`SELECT 1` sorgusu çalıştırır). Render (`render.yaml`) ve izleme araçlarının sağlık kontrolü (health check) için kullanılır.
- **Yetki:** Herkese açık (`public` — oturum gerektirmez)
- **Yanıt (`200`):**
  ```json
  {
    "status": "ok",
    "uptimeSec": 124,
    "db": "ok",
    "version": "2.0.0"
  }
  ```

---

### 6.2 Projeler ve Üyeler

#### `GET /api/projects`
Kullanıcının erişebildiği projeleri özet sayılarla listeler (`isAdmin` tüm projeleri görür).
- **Yanıt (`200`):**
  ```json
  [
    {
      "id": 1,
      "name": "Web Sitesi",
      "code": "WEB",
      "description": "Kurumsal web sitesi yenileme",
      "role": "yonetici",
      "total": 6,
      "done": 1,
      "members": 4
    }
  ]
  ```

#### `POST /api/projects`
Yeni proje oluşturur, 4 varsayılan sütun (`Yapılacak` [`todo`], `Devam Ediyor` [`progress`], `Test (QA)` [`qa`], `Tamamlandı` [`done`]) ekler ve açan yöneticiyi `proje_yoneticisi` olarak üye listesine kaydeder.
- **Yetki:** Yalnızca Yönetici (`isAdmin`)
- **İstek Gövdesi:**
  ```json
  { "name": "Web Sitesi", "code": "WEB", "description": "Kurumsal site" }
  ```
  Kurallar: `name` 1–100 karakter; `code` `^[A-Z][A-Z0-9]{1,9}$` (otomatik büyük harfe çevrilir).
- **Yanıt (`200`):** `{ "id": 1, "name": "Web Sitesi", "code": "WEB", "description": "Kurumsal site" }`
- **Hatalar:** `400`, `403`, `409` (`Bu proje kodu zaten kullanılıyor`).

#### `DELETE /api/projects/:id`
Projeyi, ilişkili tüm kayıtları (görevler, alt görevler, bağımlılıklar, yorumlar, zaman kayıtları vb.) ve diskteki dosya eklerini kalıcı olarak siler.
- **Yetki:** Yalnızca Yönetici (`isAdmin`)
- **Yanıt (`200`):** `{ "ok": true }`

#### `GET /api/projects/:id`
Proje bilgilerini, kullanıcının rolünü, izin bayraklarını (`can`), üyeleri, sütunları ve etiketleri döndürür.
- **Yetki:** Proje üyesi veya Yönetici
- **Yanıt (`200`):**
  ```json
  {
    "project": { "id": 1, "name": "Web Sitesi", "code": "WEB", "description": "..." },
    "role": "proje_yoneticisi",
    "roleLabel": "Proje Yöneticisi",
    "can": {
      "manageMembers": true,
      "editColumns": true,
      "writeTask": true,
      "deleteAnyTask": true,
      "deleteOwnTask": false,
      "viewDashboard": true
    },
    "members": [
      { "id": 2, "name": "Ayşe Demir", "handle": "ayse", "email": "ayse@demo.com", "role": "takim_uyesi" }
    ],
    "columns": [
      { "id": 1, "name": "Yapılacak", "kind": "todo", "position": 0 }
    ],
    "tags": [
      { "id": 1, "name": "bug", "color": "#e5484d" }
    ]
  }
  ```

#### `POST /api/projects/:id/members`
Kayıtlı bir kullanıcıyı e-posta ile projeye ekler, aktiviteye `member_added` yazar ve SSE `members` olayı yayar.
- **Yetki:** `yonetici`, `proje_yoneticisi`
- **İstek Gövdesi:** `{ "email": "ayse@demo.com", "role": "takim_uyesi" }` (`role` opsiyonel, varsayılan `takim_uyesi`; geçerli değerler: `proje_yoneticisi`, `takim_uyesi`, `izleyici`)
- **Yanıt (`200`):** Güncel `members` dizisi.
- **Hatalar:** `400`, `403`, `404` (kullanıcı yok), `409` (zaten üye).

#### `PATCH /api/projects/:id/members/:uid`
Üyenin rolünü değiştirir, aktiviteye `role_changed` yazar ve SSE `members` olayı yayar.
- **Yetki:** `yonetici`, `proje_yoneticisi`
- **İstek Gövdesi:** `{ "role": "proje_yoneticisi" }`
- **Yanıt (`200`):** Güncel `members` dizisi.

---

### 6.3 Etiketler

#### `POST /api/projects/:id/tags`
Projede yeni etiket oluşturur veya mevcut etiketin rengini günceller.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi`
- **İstek Gövdesi:** `{ "name": "frontend", "color": "#3e63dd" }` (`color` opsiyonel `#RRGGBB`; verilmezse 8 renkli paletten sırayla atanır; `name` en fazla 30 karakter, harf/rakam/`_`/`-`)
- **Yanıt (`200`):** Projedeki tüm etiketlerin güncel listesi `[{ id, name, color }]`.

---

### 6.4 Görevler, Alt Görevler, Bağımlılıklar ve Hızlı Komut Satırı

#### `GET /api/projects/:id/tasks`
Projedeki tüm görevleri sütun ve kart pozisyonuna göre sıralı döndürür. Her `Task` nesnesi FR-09 kapsamında `subtaskTotal`, `subtaskCompleted` ve `isBlocked` alanlarını içerir.
- **Yetki:** Proje üyesi veya Yönetici
- **Yanıt (`200`):** `Task[]`

#### `POST /api/projects/:id/tasks`
Yapılandırılmış JSON alanlarıyla yeni görev oluşturur; `task_created` aktivitesi, `created` raporu olayı ve varsa atanan kişiye bildirim üretir.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi`
- **İstek Gövdesi:**
  ```json
  {
    "title": "API dokümantasyonunu güncelle",
    "description": "Tüm uç noktaları ekle",
    "assignee": "ayse",
    "priority": "orta",
    "dueDate": "2026-12-10",
    "estimateMin": 120,
    "tags": ["backend", "docs"],
    "columnId": 1
  }
  ```
  - Yalnızca `title` zorunludur (1–200 karakter).
  - `description`: ≤ 10.000 karakter.
  - `assignee`: Proje üyesinin `handle` değeri (`@` olsa da temizlenir) veya `null`.
  - `priority`: `dusuk`, `orta`, `yuksek`, `acil` veya `null`.
  - `dueDate`: `YYYY-AA-GG` veya `null`.
  - `estimateMin`: `0`–`99999` arası tam sayı (dakika) veya `null`.
- **Yanıt (`200`):** Oluşturulan `Task` nesnesi (`subtaskTotal: 0`, `subtaskCompleted: 0`, `isBlocked: false`).

#### `POST /api/projects/:id/quick`
`shared/parser.js` ile tek satırlık hızlı komutu ayrıştırır.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi`
- **İstek Gövdesi:** `{ "text": "Login hatası @ayse #bug !yuksek ^yarin ~4s", "confirm": true }`
- **Yanıt (`200`) Durumları:**
  1. Komutta `/sablon:ad` varsa görev oluşturulmaz, ön doldurma verisi döner:
     ```json
     {
       "created": false,
       "needsTemplate": true,
       "template": { "id": "bug", "name": "bug", "label": "Hata (Bug) Raporu", "...": "..." },
       "prefill": { "title": "Login hatası", "assignee": "ayse", "tags": ["bug"], "priority": "yuksek", "dueDate": "2026-12-06", "estimateMin": 240 }
     }
     ```
  2. `confirm` `true` değilse ve projede henüz tanımlı olmayan `#etiket` içeriyorsa onay ister:
     ```json
     {
       "created": false,
       "needsConfirm": true,
       "warnings": ["#bug etiketi bu projede yok; görev oluşturulurken yeni etiket olarak eklenecek"],
       "newTags": ["bug"]
     }
     ```
  3. Görev oluşturulduysa:
     ```json
     { "created": true, "task": { "...": "..." }, "warnings": [] }
     ```
- **Hatalar (`422`):** Söz dizimi hatası, projede olmayan `@kişi` veya bulunamayan `/sablon:ad`.

#### `GET /api/tasks/:id`
Görevi; yorumları, aktivite geçmişini, dosya eklerini, zaman kayıtlarını, alt görevleri (`subtasks`), bağımlılıkları (`dependencies`) ve `canDelete` bilgisini döndürür.
- **Yetki:** Proje üyesi veya Yönetici
- **Yanıt (`200`):**
  ```json
  {
    "task": {
      "id": 2,
      "key": "WEB-2",
      "title": "Yayın paketini hazırla",
      "subtaskTotal": 2,
      "subtaskCompleted": 1,
      "isBlocked": true,
      "...": "..."
    },
    "comments": [],
    "activity": [],
    "attachments": [],
    "timeEntries": [],
    "subtasks": [
      { "id": 1, "taskId": 2, "title": "Sürüm notlarını derle", "isCompleted": true, "position": 0, "createdAt": 1796470500000 },
      { "id": 2, "taskId": 2, "title": "CI kontrolünü doğrula", "isCompleted": false, "position": 1, "createdAt": 1796470510000 }
    ],
    "dependencies": [
      {
        "id": 1,
        "taskId": 2,
        "dependsOnTaskId": 1,
        "createdAt": 1796470520000,
        "dependsOnTask": { "id": 1, "key": "WEB-1", "title": "Oturum güvenliği testi", "column": { "id": 2, "name": "Devam Ediyor", "kind": "progress", "position": 1 }, "...": "..." }
      }
    ],
    "canDelete": true
  }
  ```

#### `GET /api/tasks/:id/subtasks`
Görevin alt görevlerini `position ASC, id ASC` sırasıyla döndürür.
- **Yetki:** Proje üyesi veya Yönetici
- **Yanıt (`200`):**
  ```json
  [
    { "id": 1, "taskId": 2, "title": "Sürüm notlarını derle", "isCompleted": true, "position": 0, "createdAt": 1796470500000 }
  ]
  ```
- **Hatalar:** `401`, `403` (proje üyesi değil), `404` (`Görev bulunamadı`).

#### `POST /api/tasks/:id/subtasks`
Göreve yeni alt görev ekler; `position` değerini `COALESCE(MAX(position), -1) + 1` olarak atar ve proje için SSE `changed` olayı yayar. *(Alt görev işlemleri `activity` tablosuna kayıt yazmaz.)*
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi` (`izleyici` → `403`)
- **İstek Gövdesi:**
  ```json
  { "title": "API testlerini yaz" }
  ```
  Kurallar: Başlık kırpılır (`trim()`); boş olamaz, en fazla 200 karakter olabilir.
- **Yanıt (`200`):**
  ```json
  { "id": 3, "taskId": 2, "title": "API testlerini yaz", "isCompleted": false, "position": 2, "createdAt": 1796470600000 }
  ```
- **Hatalar:**
  - `400`: `{ "error": "Alt görev başlığı gerekli (en fazla 200 karakter)" }`.
  - `403`: İzleyici veya proje dışı kullanıcı.
  - `404`: `{ "error": "Görev bulunamadı" }`.

#### `PATCH /api/subtasks/:subtaskId`
Alt görevin tamamlanma durumunu (`isCompleted`) ve/veya başlığını (`title`) günceller; üst görevdeki `subtaskCompleted` sayacı güncellenir ve SSE `changed` olayı yayınlanır.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi` (`izleyici` → `403`)
- **İstek Gövdesi:** Aşağıdaki alanlardan en az biri gönderilmelidir:
  ```json
  { "title": "Güncel adım", "isCompleted": true }
  ```
  Kurallar:
  - `isCompleted` gönderilmişse kesinlikle `boolean` (`true` veya `false`) olmalıdır (`"true"` gibi metin değerleri `400` ile reddedilir).
  - `title` gönderilmişse kırpılmış hali 1–200 karakter olmalıdır.
- **Yanıt (`200`):**
  ```json
  { "id": 3, "taskId": 2, "title": "Güncel adım", "isCompleted": true, "position": 2, "createdAt": 1796470600000 }
  ```
- **Hatalar:**
  - `400`: `isCompleted true veya false olmalı`, `Alt görev başlığı gerekli (en fazla 200 karakter)` veya `Güncellenecek alan belirtilmedi`.
  - `403`: Yetkisiz rol/üyelik.
  - `404`: `{ "error": "Alt görev bulunamadı" }`.

#### `DELETE /api/subtasks/:subtaskId`
Alt görevi kalıcı olarak siler ve SSE `changed` olayı yayar.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi` (`izleyici` → `403`)
- **Yanıt (`200`):** `{ "ok": true }`
- **Hatalar:** `403`, `404` (`{ "error": "Alt görev bulunamadı" }`).

#### `GET /api/tasks/:id/dependencies`
Görevin beklediği görevleri (`dependsOnTask` tam `Task` nesnesiyle birlikte) `id ASC` sırasıyla döndürür.
- **Yetki:** Proje üyesi veya Yönetici
- **Yanıt (`200`):**
  ```json
  [
    {
      "id": 1,
      "taskId": 2,
      "dependsOnTaskId": 1,
      "createdAt": 1796470700000,
      "dependsOnTask": {
        "id": 1,
        "key": "WEB-1",
        "title": "Oturum güvenliği testi",
        "column": { "id": 2, "name": "Devam Ediyor", "kind": "progress", "position": 1 },
        "...": "..."
      }
    }
  ]
  ```
- **Hatalar:** `401`, `403`, `404` (`Görev bulunamadı`).

#### `POST /api/tasks/:id/dependencies`
Görevler arasında *"bu görev (`:id`), beklediği görev (`dependsOnTaskId`) tamamlanmadan başlayamaz"* bağımlılığı kurar ve SSE `changed` olayı yayar. *(Bağımlılık işlemleri `activity` tablosuna kayıt yazmaz.)*
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi` (`izleyici` → `403`)
- **İstek Gövdesi:**
  ```json
  { "dependsOnTaskId": 1 }
  ```
- **Sunucu Doğrulama Kuralları:**
  1. `dependsOnTaskId` pozitif güvenli tam sayı (`>= 1`) olmalıdır (`400 Beklenen görev seçilmeli`).
  2. Görev kendisine bağımlı yapılamaz (`400 Bir görev kendisine bağımlı olamaz`).
  3. Beklenen görev var olmalı ve **aynı projede** yer almalıdır (`400 Beklenen görev aynı projede bulunmalı`).
  4. Aynı `(task_id, depends_on_task_id)` çifti ikinci kez eklenemez (`409 Bu görev bağımlılığı zaten mevcut`).
  5. Doğrudan veya dolaylı döngüsel bağımlılık (`WITH RECURSIVE` erişilebilirlik kontrolü: örn. `A → B → C` iken `C → A` eklenirse) engellenir (`400 Döngüsel görev bağımlılığı oluşturulamaz`).
- **Yanıt (`200`):**
  ```json
  {
    "id": 1,
    "taskId": 2,
    "dependsOnTaskId": 1,
    "createdAt": 1796470700000,
    "dependsOnTask": { "id": 1, "key": "WEB-1", "...": "..." }
  }
  ```
- **Hatalar:** `400`, `403`, `404` (`Görev bulunamadı`), `409`.

#### `DELETE /api/tasks/:id/dependencies/:depId`
Görevin belirtilen bağımlılığını kaldırır (`id = :depId` ve `task_id = :id` eşleşmelidir) ve SSE `changed` olayı yayar. Başka beklediği açık görev kalmadıysa görevin `isBlocked` değeri `false` olur.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi` (`izleyici` → `403`)
- **Yanıt (`200`):** `{ "ok": true }`
- **Hatalar:** `403`, `404` (`Görev bulunamadı` veya `Görev bağımlılığı bulunamadı`).

#### `GET /api/tasks/:id/subtasks`
Görevin alt görevlerini `position, id` sırasıyla döndürür.
- **Yetki:** Proje üyesi veya Yönetici

#### `POST /api/tasks/:id/subtasks`
Göreve yeni alt görev ekler.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi`
- **İstek Gövdesi:** `{ "title": "API testlerini yaz" }` (1–200 karakter)
- **Yanıt (`200`):** Oluşturulan alt görev (`{ id, taskId, title, isCompleted, position, createdAt }`)

#### `PATCH /api/subtasks/:subtaskId`
Alt görevin tamamlanma durumunu (`isCompleted`) ve/veya başlığını (`title`) günceller.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi`
- **İstek Gövdesi:** `{ "isCompleted": true }` veya `{ "title": "Yeni başlık" }`

#### `DELETE /api/subtasks/:subtaskId`
Alt görevi siler.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi`

#### `GET /api/tasks/:id/dependencies`
Görevin beklediği görevleri (`dependsOnTask` detayıyla) döndürür.
- **Yetki:** Proje üyesi veya Yönetici

#### `POST /api/tasks/:id/dependencies`
Görevler arasında "bu görev, şu görev bitmeden başlayamaz" bağımlılığı kurar. Kendine bağımlılık (`400`), farklı proje (`400`), yineleme (`409`) ve döngüsel bağımlılık (`400`) engellenir.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi`
- **İstek Gövdesi:** `{ "dependsOnTaskId": 5 }`

#### `DELETE /api/tasks/:id/dependencies/:depId`
Görev bağımlılığını kaldırır.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi`

#### `PATCH /api/tasks/:id`
Kısmi güncelleme yapar (`title`, `description`, `assignee`, `priority`, `dueDate`, `estimateMin`, `tags`). Değişen her alan için `field_changed` aktivitesi kaydeder; yeni atamada izleyici ve bildirim ekler.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi`
- **Yanıt (`200`):** Güncel `Task` nesnesi.

#### `DELETE /api/tasks/:id`
Görevi, kendisine bağlı tüm alt görevleri (`subtasks`), kendisinin bulunduğu tüm görev bağımlılıklarını (`task_dependencies` üzerinde hem `task_id` hem `depends_on_task_id` için `ON DELETE CASCADE`) ve diskteki eklerini siler; `task_deleted` aktivitesi ve `deleted` rapor olayı ekler. Bu görev başka bir görevi engelliyorsa o görevin `isBlocked` durumu otomatik güncellenir.
- **Yetki:** `yonetici`, `proje_yoneticisi` herhangi bir görevi; `takim_uyesi` yalnızca kendi oluşturduğu (`creator_id === user.id`) görevi silebilir.
- **Yanıt (`200`):** `{ "ok": true }`

#### `POST /api/tasks/:id/move`
Görevi hedef sütuna taşır veya aynı sütun içinde yeniden sıralar. *(Bir görev `isBlocked: true` durumunda olsa bile sütun taşıması sunucu tarafından engellenmez; engellilik durumu görsel uyarı olarak sunulur.)*
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi`
- **İstek Gövdesi:** `{ "columnId": 2, "beforeTaskId": 5 }` veya `{ "columnId": 2, "index": 0 }` (`beforeTaskId` / `index` verilmezse sona ekler)
- **Yan Etkiler:** Sütun değiştiyse `status_changed` aktivitesi, izleyenlere bildirim (`status`), `moved` olay kaydı (`task_events`) ve `inProgressAt`/`doneAt` güncellenir. Bir görev `done` türündeki bir sütuna taşındığında onu bekleyen diğer görevlerin `isBlocked` değeri otomatik olarak yeniden hesaplanır (`false` olabilir).
- **Yanıt (`200`):** Güncel `Task` nesnesi.

---

### 6.5 Yorumlar

#### `POST /api/tasks/:id/comments`
Göreve yorum ekler. Metindeki `@handle` ifadeleri proje üyeleriyle eşleşirse izleyiciye ekler ve `mention` bildirimi gönderir.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi`
- **İstek Gövdesi:** `{ "body": "Safari'de de tekrar ediyor mu @ayse?" }` (1–5000 karakter)
- **Yanıt (`200`):** `{ task, comments, activity, attachments, timeEntries, subtasks, dependencies }`

#### `PATCH /api/comments/:id`
Yorum metnini günceller (`editedAt` zaman damgasını set eder).
- **Yetki:** Yalnızca yorumu yazan kullanıcı
- **İstek Gövdesi:** `{ "body": "Güncellenmiş yorum" }`
- **Yanıt (`200`):** `{ task, comments, activity, attachments, timeEntries, subtasks, dependencies }`

#### `DELETE /api/comments/:id`
Yorumu siler.
- **Yetki:** Yalnızca yorumu yazan kullanıcı
- **Yanıt (`200`):** `{ task, comments, activity, attachments, timeEntries, subtasks, dependencies }`

---

### 6.6 Bildirimler

#### `GET /api/notifications`
Kullanıcının son 50 bildirimini ve okunmamış sayısını döndürür; çağrı sırasında son tarihine ≤ 24 saat kalan açık görevler için `due_soon` bildirimi üretir.
- **Yanıt (`200`):**
  ```json
  {
    "unread": 1,
    "items": [
      {
        "id": 5,
        "type": "mention",
        "message": "Mehmet Kaya, WEB-1 görevindeki yorumda senden bahsetti",
        "read": false,
        "at": 1796470500000,
        "projectId": 1,
        "taskId": 1,
        "taskKey": "WEB-1"
      }
    ]
  }
  ```
  `type` değerleri: `assigned`, `mention`, `status`, `due_soon`.

#### `POST /api/notifications/read-all`
Kullanıcının tüm bildirimlerini okundu yapar (`{ "ok": true }`).

#### `POST /api/notifications/:id/read`
Tek bildirimi okundu yapar (`{ "ok": true }`).

---

### 6.7 Aktivite Akışı

#### `GET /api/projects/:id/activity`
Değiştirilemez aktivite kayıtlarını en yeniden eskiye sıralı döndürür (güncelleme veya silme uç noktası yoktur).
- **Yetki:** Proje üyesi veya Yönetici
- **Sorgu Parametresi:** `limit` (`1`–`500`, varsayılan `100`)
- **Yanıt (`200`):**
  ```json
  [
    {
      "id": 14,
      "at": 1796470500000,
      "action": "status_changed",
      "taskId": 1,
      "taskKey": "WEB-1",
      "user": { "id": 2, "name": "Ayşe Demir", "handle": "ayse" },
      "text": "Durum: Yapılacak → Devam Ediyor"
    }
  ]
  ```

---

### 6.8 Sorgu Dili Arama ve Kayıtlı Sorgular

#### `GET /api/projects/:id/search`
`shared/parser.js` sorgu derleyicisiyle proje görevlerini filtreler ve sıralar.
- **Yetki:** Proje üyesi veya Yönetici
- **Sorgu Parametreleri:**
  - `q`: Sorgu ifadesi (örn. `atanan = ben() AND durum != Tamamlandı ORDER BY sonTarih ASC`)
  - `sort`: İsteğe bağlı alan adı (`durum`, `atanan`, `etiket`, `oncelik`, `sonTarih`, `olusturan`, `olusturma`, `surum`, `metin`) — verilirse `q` içindeki `ORDER BY` yerine kullanılır
  - `dir`: `asc` (varsayılan) veya `desc`
- **Yanıt (`200`):** `{ "count": 2, "tasks": [ ... ] }`
- **Hata (`400`):** Sözdizimi hatası varsa `{ "error": "...", "pos": 8, "len": 2, "syntax": true }`.

#### `GET /api/projects/:id/queries`
Kullanıcının bu projedeki kayıtlı sorgularını listeler.
- **Yanıt (`200`):** `[{ "id": 1, "name": "Bana atananlar", "query": "atanan = ben() AND durum != Tamamlandı" }]`

#### `POST /api/projects/:id/queries`
Sorguyu sözdizimi doğrulamasından geçirip kaydeder.
- **İstek Gövdesi:** `{ "name": "Acil hatalar", "query": "etiket = #bug AND oncelik IN (yuksek, acil)" }` (`name` ≤ 60 karakter)
- **Yanıt (`200`):** Güncel kayıtlı sorgular listesi.

#### `DELETE /api/queries/:id`
Kullanıcıya ait kayıtlı sorguyu siler (`{ "ok": true }`).

---

### 6.9 Yönetici Panosu ve İlerleme Raporları

#### `GET /api/projects/:id/dashboard`
Proje ilerlemesi, sütun dağılımı, üye iş yükü (açık görev sayısı, tahmini/harcanan dakika), riskli görevler (gecikmiş veya 3 gün içinde teslimi yaklaşan açık görevler), öncelik dağılımı ve filtrelenmiş son 10 aktiviteyi döndürür.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `izleyici` (`takim_uyesi` → `403`)
- **Sorgu Parametreleri:** `tag`, `assignee` (atanmamış için `-`), `from` (`YYYY-AA-GG`), `to` (`YYYY-AA-GG`) — tarih filtresi görev oluşturulma tarihine göre çalışır.
- **Yanıt (`200`):**
  ```json
  {
    "today": "2026-12-05",
    "doneColumnName": "Tamamlandı",
    "progress": { "total": 6, "done": 1, "open": 5, "pct": 17 },
    "statusDist": [{ "columnId": 1, "name": "Yapılacak", "kind": "todo", "count": 2 }],
    "workload": [{ "user": { "id": 2, "name": "Ayşe Demir", "handle": "ayse" }, "openCount": 3, "estimateMin": 780, "spentMin": 535 }],
    "risky": [ ... ],
    "priorityDist": { "acil": 1, "yuksek": 2, "orta": 2, "dusuk": 0, "yok": 0 },
    "recent": [ ... ]
  }
  ```

#### `GET /api/projects/:id/reports`
`task_events` olaylarından burndown, haftalık tamamlama ve ortalama tamamlanma süresini hesaplar (`server/reports.js`).
- **Yetki:** `yonetici`, `proje_yoneticisi`, `izleyici`
- **Sorgu Parametreleri:**
  - `to`: Bitiş tarihi (`YYYY-AA-GG`, varsayılan bugün; gelecek tarihse bugüne kırpılır)
  - `from`: Başlangıç tarihi (`YYYY-AA-GG`, varsayılan `to - 29 gün`; en fazla 366 günlük aralık)
- **Yanıt (`200`):**
  ```json
  {
    "from": "2026-11-06",
    "to": "2026-12-05",
    "burndown": [{ "date": "2026-12-05", "remaining": 5, "done": 1, "total": 6 }],
    "weekly": [{ "weekStart": "2026-11-30", "count": 1 }],
    "avgCompletion": { "samples": 1, "excluded": 0, "avgMs": 420000 }
  }
  ```
  Not: Haftalar Pazartesi başlar; "Devam Ediyor" (`progress`) sütunundan geçmeden tamamlanan görevler ortalamaya katılmaz ve `excluded` sayısında bildirilir.

---

### 6.10 Dosya Ekleri

#### `POST /api/tasks/:id/attachments`
Ham ikili gövde (`raw`) olarak görev eki yükler.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi`
- **Sorgu Parametresi:** `name` (dosya adı, güvenli karakterlere çevrilir, maks. 120 karakter)
- **Başlık:** `Content-Type` (dosya MIME türü)
- **Sınırlar:** En fazla **10 MB**, boş (`0` bayt) yüklemeler `400` ile reddedilir. Reddedilen büyük yüklemelerde kalan gövde boşa okunarak istemcinin `413` yanıtını temiz alması sağlanır.
- **Yanıt (`200`):** `{ "id": 1, "name": "ekran.png", "mime": "image/png", "size": 2048, "image": true, "user": { ... }, "at": 1796470500000 }`

#### `GET /api/attachments/:id`
Dosyayı döndürür. Yalnızca `image/png`, `image/jpeg`, `image/gif`, `image/webp` türleri `?download=1` verilmedikçe `inline` gösterilir; SVG ve HTML dahil diğer tüm dosyalar güvenlik için `Content-Type: application/octet-stream`, `Content-Disposition: attachment` ve `Content-Security-Policy: default-src 'none'; sandbox` başlıklarıyla indirmeye zorlanır.
- **Yetki:** Proje üyesi veya Yönetici

#### `DELETE /api/attachments/:id`
Dosya ekini veritabanından ve diskten siler (`{ "ok": true }`).
- **Yetki:** Yükleyen kullanıcı veya `yonetici` / `proje_yoneticisi` (İzleyici silemez).

---

### 6.11 Kanban Sütunları

#### `POST /api/projects/:id/columns`
Yeni sütun ekler (en fazla 12 sütun; `done` dışındaki sütunlar ilk `done` sütununun hemen önüne konur).
- **Yetki:** `yonetici`, `proje_yoneticisi`
- **İstek Gövdesi:** `{ "name": "Kod İnceleme", "kind": "custom" }` (`kind`: `todo`, `progress`, `custom`, `done`)
- **Yanıt (`200`):** Güncel `BoardColumn[]` dizisi.

#### `PATCH /api/columns/:id`
Sütun adını ve/veya türünü değiştirir. Tür değiştiyse sütundaki görevlerin zaman damgaları, `task_events` kayıtları ve bağımlı görevlerin `isBlocked` hesaplaması güncellenir.
- **Yetki:** `yonetici`, `proje_yoneticisi`
- **İstek Gövdesi:** `{ "name": "İnceleme", "kind": "custom" }`

#### `POST /api/projects/:id/columns/reorder`
Sütun sırasını günceller.
- **Yetki:** `yonetici`, `proje_yoneticisi`
- **İstek Gövdesi:** `{ "order": [1, 2, 5, 3, 4] }`

#### `DELETE /api/columns/:id`
Sütunu siler (projede en az 2 sütun ve en az 1 `done` sütunu kalmalıdır).
- **Yetki:** `yonetici`, `proje_yoneticisi`
- **Sorgu Parametresi:** `moveTo=<hedefColumnId>` (sütunda görev varsa zorunludur; yoksa `409` `{ code: "needs_target", count }`)
- **Yanıt (`200`):** Güncel `BoardColumn[]` dizisi.

---

### 6.12 Görev Şablonları

#### `GET /api/projects/:id/templates`
Hazır `bug` şablonunu (`builtin: true`) ve projeye özel şablonları döndürür.

#### `POST /api/projects/:id/templates`
Yeni şablon oluşturur (proje başına maks. 50 özel şablon; `name` 1–30 karakter harf/rakam/`_`/`-`, sadece rakam olamaz, `bug` rezervedir).
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi`
- **İstek Gövdesi:** `{ "name": "toplanti", "title": "Toplantı notları", "description": "...", "priority": "orta", "estimateMin": 60, "tags": ["toplanti"] }` veya mevcut görevden `{ "name": "kalip", "fromTaskId": 4 }`

#### `DELETE /api/templates/:id`
Özel şablonu siler (`bug` silinemez → `400`).
- **Yetki:** Şablonu oluşturan veya `yonetici` / `proje_yoneticisi` (İzleyici silemez).

#### `POST /api/projects/:id/tasks/from-template`
Şablondan görev açar.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi`
- **İstek Gövdesi (`bug` örneği):**
  ```json
  {
    "template": "bug",
    "title": "Mobilde menü açılmıyor",
    "assignee": "ayse",
    "priority": "acil",
    "values": {
      "browser": "Safari 18",
      "os": "iOS",
      "version": "2.0.0",
      "steps": "1. Menüyü aç\n2. Dokun",
      "expected": "Menü açılmalı",
      "actual": "Ekran donuyor"
    }
  }
  ```
- **Yanıt (`200`):** Oluşturulan `Task` nesnesi.

---

### 6.13 Zaman Takibi

#### `GET /api/timer`
Aktif sayacı döndürür (`{ "timer": { ... } }` veya `{ "timer": null }`).

#### `POST /api/tasks/:id/timer/start`
Görevde sayaç başlatır (kullanıcı başına aynı anda 1 sayaç). Başka görevde sayaç çalışıyorsa `409` (`code: "timer_running"`) döner; `{ "switch": true }` gönderilirse önceki sayacı durdurup yenisini başlatır.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi`

#### `POST /api/tasks/:id/timer/stop`
Çalışan sayacı durdurur (1 sn'den kısa kayıtlar silinir; aksi halde `time_logged` aktivitesi yazılır).
- **Yanıt (`200`):** `{ "timer": null }`

#### `POST /api/tasks/:id/time`
Elle zaman kaydı ekler.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi`
- **İstek Gövdesi:** `{ "minutes": 90, "date": "2026-12-04", "note": "İlk inceleme" }` (`minutes` `1`–`1440` arası tam sayı; `date` bugünden ileri olamaz; `note` ≤ 200 karakter)
- **Yanıt (`200`):** `{ "timeEntries": [ ... ] }`

#### `DELETE /api/time/:id`
Zaman kaydını siler.
- **Yetki:** Kaydı ekleyen veya `yonetici` / `proje_yoneticisi`

---

### 6.14 Kişisel Ana Sayfa Panosu

#### `GET /api/home`
Kişisel pano düzenini ve panellerin (`my_tasks`, `due_soon`, `notifications`, `saved_query`) verilerini döndürür.

#### `GET /api/home/queries`
Kullanıcının erişebildiği tüm projelerdeki kayıtlı sorgularını döndürür.

#### `PUT /api/home/layout`
Kullanıcının ana sayfa panel düzenini kaydeder (en fazla 12 panel).
- **İstek Gövdesi:**
  ```json
  {
    "panels": [
      { "id": "my_tasks", "type": "my_tasks", "config": {} },
      { "id": "q1", "type": "saved_query", "config": { "queryId": 2 } }
    ]
  }
  ```
- **Yanıt (`200`):** Güncel `GET /api/home` yanıtı.

---

### 6.15 Canlı Güncelleme Akışı (SSE)

#### `GET /api/stream`
`text/event-stream` bağlantısı açar (`retry: 3000`, 25 saniyede bir `: ping`).
- **Sorgu Parametresi:** `project` (proje ID'si; `0` veya boş ise yalnızca kullanıcı bildirim olayları gelir)
- **Olay Yükleri:**
  - `data: {"type":"changed","taskId":1}` — görev oluşturma/düzenleme/taşıma/silme, alt görev CRUD, görev bağımlılığı ekleme/silme, yorum, dosya eki ve zaman kaydı işlemlerinde yayınlanır.
  - `data: {"type":"columns"}`
  - `data: {"type":"members"}`
  - `data: {"type":"notify"}`

---

## 7. Uçtan Uca İstek Akışı Örnekleri (curl & JavaScript)

### `curl` ile Giriş, Görev Oluşturma, Alt Görev / Bağımlılık Yönetimi ve Çıkış

```bash
# 1. Giriş yap ve 7 günlük oturum çerezini kaydet
curl -i -c cookie.txt -X POST http://localhost:3000/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"yonetici@demo.com","password":"demo12345"}'

# 2. Yeni proje aç (yalnızca Yönetici)
curl -b cookie.txt -X POST http://localhost:3000/api/projects \
  -H "Content-Type: application/json" \
  -d '{"name":"Mobil Uygulama","code":"MOB","description":"iOS ve Android"}'

# 3. Hızlı komut satırı ve standart API ile iki görev oluştur
curl -b cookie.txt -X POST http://localhost:3000/api/projects/1/quick \
  -H "Content-Type: application/json" \
  -d '{"text":"Oturum özetleme @ayse #guvenlik !acil ^yarin ~3s","confirm":true}'

curl -b cookie.txt -X POST http://localhost:3000/api/projects/1/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Sürüm doğrulaması","priority":"yuksek"}'

# 4. İlk göreve alt görev ekle, tamamla ve görev detayını kontrol et
curl -b cookie.txt -X POST http://localhost:3000/api/tasks/1/subtasks \
  -H "Content-Type: application/json" \
  -d '{"title":"SHA-256 geçiş testini yaz"}'

curl -b cookie.txt -X PATCH http://localhost:3000/api/subtasks/1 \
  -H "Content-Type: application/json" \
  -d '{"isCompleted":true}'

# 5. Görev bağımlılığı kur (2 numaralı görev, 1 numaralı görev bitmeden başlamasın)
curl -b cookie.txt -X POST http://localhost:3000/api/tasks/2/dependencies \
  -H "Content-Type: application/json" \
  -d '{"dependsOnTaskId":1}'

# 6. Göreve 45 dakika elle süre ekle ve log dosyası yükle
curl -b cookie.txt -X POST http://localhost:3000/api/tasks/1/time \
  -H "Content-Type: application/json" \
  -d '{"minutes":45,"note":"Hata incelemesi"}'

curl -b cookie.txt -X POST "http://localhost:3000/api/tasks/1/attachments?name=hata.log" \
  -H "Content-Type: text/plain" \
  --data-binary @hata.log

# 7. Sorgu dili ile arama yap
curl -b cookie.txt --get http://localhost:3000/api/projects/1/search \
  --data-urlencode "q=etiket = #bug AND durum != Tamamlandı ORDER BY oncelik DESC"

# 8. Çıkış yap (yalnızca bu cookie.txt oturumunu geçersiz kılar)
curl -b cookie.txt -X POST http://localhost:3000/api/logout
```

### Node.js (`fetch`) ile Oturum, Alt Görev ve Bağımlılık Döngü Kontrolü Örneği

```js
const base = 'http://localhost:3000';
let cookie = '';

async function req(method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || res.statusText), { status: res.status, data });
  return data;
}

// 1. Giriş yap (7 günlük sid çerezi alınır; DB'de SHA-256 özeti tutulur)
await req('POST', '/api/login', { email: 'yonetici@demo.com', password: 'demo12345' });

// 2. İki görev oluştur ve alt görev / bağımlılık ekle
const project = await req('POST', '/api/projects', { name: 'Çekirdek', code: 'CORE' });
const meta = await req('GET', `/api/projects/${project.id}`);
const t1 = await req('POST', `/api/projects/${project.id}/tasks`, { title: 'Oturum katmanı' });
const t2 = await req('POST', `/api/projects/${project.id}/tasks`, { title: 'Yayın paketi' });

const sub = await req('POST', `/api/tasks/${t1.id}/subtasks`, { title: 'TTL denetimini ekle' });
await req('PATCH', `/api/subtasks/${sub.id}`, { isCompleted: true });

await req('POST', `/api/tasks/${t2.id}/dependencies`, { dependsOnTaskId: t1.id });
console.log('t2 engelli mi?', (await req('GET', `/api/tasks/${t2.id}`)).task.isBlocked); // true

// 3. Döngüsel bağımlılık denemesi sunucu tarafından 400 ile engellenir
try {
  await req('POST', `/api/tasks/${t1.id}/dependencies`, { dependsOnTaskId: t2.id });
} catch (err) {
  console.log('Beklenen engel:', err.status, err.message); // 400 Döngüsel görev bağımlılığı oluşturulamaz
}

// 4. t1 Tamamlandı sütununa taşınınca t2 engeli kalkar
const doneCol = meta.columns.find((c) => c.kind === 'done');
await req('POST', `/api/tasks/${t1.id}/move`, { columnId: doneCol.id });
console.log('t2 şimdi engelli mi?', (await req('GET', `/api/tasks/${t2.id}`)).task.isBlocked); // false

// 5. Güvenli çıkış
await req('POST', '/api/logout');
```
