# Binary 1001 — Kapsamlı API Dokümantasyonu

Bu belge, Binary 1001 Proje Yönetim Uygulaması’nın (`server/app.js`, `server/db.js`, `server/reports.js`, `shared/parser.js`) sunduğu **51 HTTP REST ve SSE uç noktasını**, kimlik doğrulama ve oturum mekanizmasını, rol tabanlı yetkilendirme matrisini, veri modellerini, doğrulama sınırlarını ve hata yanıtlarını ayrıntılı örneklerle tanımlar.

---

## İçindekiler

1. [Genel Kurallar ve Mimari](#1-genel-kurallar-ve-mimari)
2. [Kimlik Doğrulama ve Oturum Yönetimi](#2-kimlik-doğrulama-ve-oturum-yönetimi)
3. [Yetkilendirme ve Rol Matrisi](#3-yetkilendirme-ve-rol-matrisi)
4. [Hata Biçimi ve HTTP Durum Kodları](#4-hata-biçimi-ve-http-durum-kodları)
5. [Ortak Veri Modelleri ve Veritabanı Özeti](#5-ortak-veri-modelleri-ve-veritabanı-özeti)
6. [Uç Noktalar (Endpoints)](#6-uç-noktalar-endpoints)
   - [6.1 Kimlik Doğrulama (`/api/register`, `/api/login`, `/api/logout`, `/api/me`)](#61-kimlik-doğrulama)
   - [6.2 Projeler ve Üyeler (`/api/projects`, `/members`)](#62-projeler-ve-üyeler)
   - [6.3 Etiketler (`/api/projects/:id/tags`)](#63-etiketler)
   - [6.4 Görevler ve Hızlı Komut Satırı (`/tasks`, `/quick`, `/move`)](#64-görevler-ve-hızlı-komut-satırı)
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
7. [Uçtan Uca İstek Akışı Örnekleri (curl & JavaScript)](#7-uçtan-uca-istek-akışı-örnekleri)

---

## 1. Genel Kurallar ve Mimari

- **Taban URL:** Varsayılan olarak `http://localhost:3000` (`PORT` ortam değişkeni ile değiştirilebilir).
- **Sunucu Yapısı:** Harici framework olmadan Node.js yerleşik `node:http` ve `node:sqlite` modülleriyle çalışır. `/api/*` dışındaki `GET`/`HEAD` istekleri `public/` ve `/shared/` altındaki statik dosyaları sunar (`GET`/`HEAD` dışındaki statik istekler `405` döner).
- **İstek Gövdesi (`Content-Type` ve Boyut Sınırı):**
  - Dosya yükleme (`POST /api/tasks/:id/attachments`) dışındaki tüm gövdeli `POST`, `PATCH`, `PUT` ve gövdeli `DELETE` isteklerinde `Content-Type: application/json` başlığı bulunmalıdır (aksi halde `415`).
  - Standart JSON gövdesi en fazla **1.000.000 bayt** (~1 MB) olabilir (aşılırsa `413`).
  - Dosya eki yüklemeleri ham ikili akış (`{ raw: true }`) kabul eder ve dosya başına üst sınır **10 MB** (`10 * 1024 * 1024` bayt) olarak uygulanır.
- **Yanıt Başlıkları:** Tüm JSON yanıtları `Content-Type: application/json; charset=utf-8`, `Cache-Control: no-store` ve `X-Content-Type-Options: nosniff` başlıklarıyla döner. Gövde döndürmeyen başarılı işlemler varsayılan olarak `{ "ok": true }` döndürür.
- **Tarih ve Zaman Damgaları:**
  - `createdAt`, `updatedAt`, `editedAt`, `at`, `startedAt`, `inProgressAt`, `doneAt` alanları **milisaniye cinsinden Unix epoch** tam sayısıdır (örn. `1796470000000`).
  - `dueDate`, `createdDate`, raporlardaki `from`/`to` ve zaman kaydındaki `date` alanları sunucunun `TZ` saat dilimine göre (varsayılan `Europe/Istanbul`) `YYYY-AA-GG` biçimindedir.

---

## 2. Kimlik Doğrulama ve Oturum Yönetimi

- **Oturum Çerezi:** Başarılı kayıt veya giriş sonrasında sunucu 32 baytlık kriptografik olarak rastgele (`crypto.randomBytes(32)`) bir token üretip `sessions` tablosuna yazar ve `Set-Cookie` başlığı ile döndürür:
  ```http
  Set-Cookie: sid=<64-hex-karakter>; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000
  ```
- **Şifre Güvenliği:** Şifreler `crypto.scryptSync` ve kullanıcı başına 16 baytlık rastgele tuz (`salt`) ile `salt:hash` biçiminde saklanır. Giriş doğrulaması sabit zamanlı `crypto.timingSafeEqual` ile yapılır; kullanıcı bulunamadığında bile sahte hash (`DUMMY_HASH`) üzerinden karşılaştırma yapılarak zamanlama saldırıları önlenir.
- **İlk Kullanıcı Kuralı:** `users` tablosu boşken kayıt olan ilk kullanıcı otomatik olarak Sistem Yöneticisi (`is_admin = 1`) olur.
- **Herkese Açık Uç Noktalar:** Yalnızca `POST /api/register`, `POST /api/login`, `POST /api/logout` ve `GET /api/me` oturum olmadan çağrılabilir. Diğer tüm `/api/*` uç noktaları geçerli `sid` çerezi gerektirir (yoksa `401 Oturum açmanız gerekiyor`).
- **Giriş Hız Sınırı (Rate Limiting):** `POST /api/login` için `istemci_IP|e-posta` anahtarı bazında **60 saniyede en fazla 10 deneme** kabul edilir; aşıldığında `429` döner.

---

## 3. Yetkilendirme ve Rol Matrisi

Sistemde genel `isAdmin` bayrağı ve proje içi `members.role` alanı birlikte değerlendirilir:

| Rol Kodu | Türkçe Adı | Kapsam |
| --- | --- | --- |
| `yonetici` | Yönetici | Sistem geneli (`is_admin = 1`). Tüm projelere otomatik olarak tam yetkiyle erişir; proje oluşturabilir ve silebilir. |
| `proje_yoneticisi` | Proje Yöneticisi | Proje içi rol. Üye ekleme/rol değiştirme, sütun düzenleme, görev silme ve Yönetici Panosu/Raporlar dahil proje içi tüm yetkilere sahiptir. |
| `takim_uyesi` | Takım Üyesi | Görev oluşturma, düzenleme, taşıma, yorum yazma, dosya/şablon/zaman ekleme yetkisine sahiptir. Yalnızca **kendi açtığı** görevleri silebilir; Yönetici Panosu ve Raporları göremez (`403`). |
| `izleyici` | İzleyici | Salt okunur üyedir. Görevleri, aramayı, aktiviteyi ve Yönetici Panosu/Raporları görebilir; oluşturma/düzenleme/silme yapamaz (`403`). |

### Uç Nokta Yetki Özeti

- **Yalnızca Yönetici (`isAdmin`):** `POST /api/projects`, `DELETE /api/projects/:id`
- **Yönetici veya Proje Yöneticisi:** `POST/PATCH .../members`, `POST/PATCH/DELETE .../columns`, herhangi bir görevi/dosyayı/şablonu/zaman kaydını silme
- **Yönetici, Proje Yöneticisi veya İzleyici:** `GET /api/projects/:id/dashboard`, `GET /api/projects/:id/reports`
- **Yönetici, Proje Yöneticisi veya Takım Üyesi:** Görev oluşturma/düzenleme/taşıma, yorum ekleme, etiket ekleme, dosya yükleme, şablon oluşturma, zaman sayacı başlatma, elle süre ekleme
- **Projenin Her Üyesi (veya Yönetici):** `GET /api/projects/:id`, görev/aktivite/arama/şablon listeleme, dosya indirme, `/api/stream?project=...`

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
| `400` | Geçersiz istek verisi, sözdizimi hatası veya iş kuralı ihlali |
| `401` | Oturum yok veya e-posta/şifre hatalı |
| `403` | Yetkisiz işlem veya kullanıcı projenin üyesi değil |
| `404` | İstenen kayıt veya uç nokta bulunamadı |
| `405` | Statik dosyalara `GET`/`HEAD` dışı yöntem |
| `409` | Tekillik veya durum çakışması (e-posta, proje kodu, sütun/şablon adı, çalışan sayaç, dolu sütun silme) |
| `413` | JSON gövdesi > 1 MB veya dosya eki > 10 MB |
| `415` | JSON gövde gönderilirken `Content-Type: application/json` eksik |
| `422` | Hızlı komut satırı (`/quick`) ayrıştırma/doğrulama hatası |
| `429` | Giriş deneme limiti aşıldı (1 dakika bekleme) |
| `500` | Beklenmeyen sunucu hatası |

---

## 5. Ortak Veri Modelleri ve Veritabanı Özeti

### SQLite Tablo Yapısı (`server/db.js`)

| Tablo | Amaç |
| --- | --- |
| `users`, `sessions` | Kullanıcı hesapları (`scrypt` şifre özeti, `handle`, `is_admin`) ve aktif oturum token'ları |
| `projects`, `members` | Projeler (`code`, `task_seq`) ve proje içi üyelik/rol ilişkileri |
| `board_columns` | Projeye özel Kanban sütunları (`name`, `kind`, `position`) |
| `tasks`, `tags`, `task_tags` | Görev kartları, renkli etiketler ve çoka-çok etiket ilişkisi |
| `subtasks`, `task_dependencies` | Görev içi alt görevler ve aynı projedeki görev bağımlılıkları |
| `comments`, `watchers`, `notifications` | Yorumlar, görev izleyicileri ve tekilleştirilmiş (`dedupe_key`) bildirimler |
| `activity` | Değiştirilemez işlem geçmişi (`task_id` FK değildir; görev silinse de kayıt korunur) |
| `saved_queries` | Kullanıcı ve projeye özel kayıtlı arama sorguları |
| `attachments` | Dosya eki üst verileri (`stored_name` diskte `data/uploads/` altındadır) |
| `templates` | Projeye özel görev şablonları |
| `time_entries` | Sayaç (`timer`) ve elle (`manual`) zaman kayıtları (kullanıcı başına en fazla 1 açık sayaç kısmi indeksi) |
| `user_prefs` | Kullanıcıya özel kişisel ana sayfa panel düzeni (`home_layout` JSON) |
| `task_events` | Burndown, haftalık tamamlama ve ortalama süre raporları için durum geçiş olayları |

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

---

## 6. Uç Noktalar (Endpoints)

### 6.1 Kimlik Doğrulama

#### `POST /api/register`
Yeni kullanıcı oluşturur, `handle` üretir (ilk kelimenin Türkçe karakterlerden arındırılmış hali; çakışmada `2`, `3`… eklenir) ve `sid` çerezi ayarlar.
- **Yetki:** Herkese açık (`public`)
- **İstek Gövdesi:**
  ```json
  { "name": "Ayşe Demir", "email": "ayse@demo.com", "password": "demo12345" }
  ```
  Kurallar: `name` 1–80 karakter; `email` geçerli biçim (küçük harfe çevrilir); `password` en az 8 karakter.
- **Yanıt (`200`):**
  ```json
  { "id": 2, "name": "Ayşe Demir", "email": "ayse@demo.com", "handle": "ayse", "isAdmin": false }
  ```
- **Hatalar:** `400` (eksik/geçersiz alan), `409` (`Bu e-posta ile zaten bir kayıt var`).

#### `POST /api/login`
Oturum açar ve `sid` çerezi döndürür. Dakikada en fazla 10 deneme kabul edilir.
- **Yetki:** Herkese açık (`public`)
- **İstek Gövdesi:** `{ "email": "ayse@demo.com", "password": "demo12345" }`
- **Yanıt (`200`):** `{ "id": 2, "name": "Ayşe Demir", "email": "ayse@demo.com", "handle": "ayse", "isAdmin": false }`
- **Hatalar:** `401` (`E-posta veya şifre hatalı`), `429`.

#### `POST /api/logout`
Sunucudaki oturumu siler ve `sid` çerezini geçersiz kılar (`Max-Age=0`).
- **Yetki:** Herkese açık (`public`)
- **Yanıt (`200`):** `{ "ok": true }`

#### `GET /api/me`
Geçerli oturumdaki kullanıcı bilgisini döndürür.
- **Yetki:** Herkese açık (`public`)
- **Yanıt (`200`):** `Me` nesnesi; oturum yoksa `401` (`Oturum açın`).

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
Projeyi, ilişkili tüm kayıtları ve diskteki dosya eklerini kalıcı olarak siler.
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

### 6.4 Görevler ve Hızlı Komut Satırı

#### `GET /api/projects/:id/tasks`
Projedeki tüm görevleri sütun ve kart pozisyonuna göre sıralı döndürür.
- **Yetki:** Proje üyesi veya Yönetici
- **Yanıt (`200`):** `Task[]`

#### `POST /api/projects/:id/tasks`
Yapılandırılmış JSON alanlarıyla yeni görev oluşturur; `task_created` aktivitesi, `created` raporu olayı ve varsa atanan kişiye bildirim üretir.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi`
- **İstek Gövdesi:**
  ```json
  {
    "title": "API dokümantasyonunu güncelle",
    "description": "Tüm faz 2 uç noktalarını ekle",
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
- **Yanıt (`200`):** Oluşturulan `Task` nesnesi.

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
Görevi ve diskteki eklerini siler; `task_deleted` aktivitesi ve `deleted` rapor olayı ekler.
- **Yetki:** `yonetici`, `proje_yoneticisi` herhangi bir görevi; `takim_uyesi` yalnızca kendi oluşturduğu (`creator_id === user.id`) görevi silebilir.
- **Yanıt (`200`):** `{ "ok": true }`

#### `POST /api/tasks/:id/move`
Görevi hedef sütuna taşır veya aynı sütun içinde yeniden sıralar.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi`
- **İstek Gövdesi:** `{ "columnId": 2, "beforeTaskId": 5 }` veya `{ "columnId": 2, "index": 0 }` (`beforeTaskId` / `index` verilmezse sona ekler)
- **Yan Etkiler:** Sütun değiştiyse `status_changed` aktivitesi, izleyenlere bildirim (`status`), `moved` olay kaydı (`task_events`) ve `inProgressAt`/`doneAt` güncellenir.
- **Yanıt (`200`):** Güncel `Task` nesnesi.

---

### 6.5 Yorumlar

#### `POST /api/tasks/:id/comments`
Göreve yorum ekler. Metindeki `@handle` ifadeleri proje üyeleriyle eşleşirse izleyiciye ekler ve `mention` bildirimi gönderir.
- **Yetki:** `yonetici`, `proje_yoneticisi`, `takim_uyesi`
- **İstek Gövdesi:** `{ "body": "Safari'de de tekrar ediyor mu @ayse?" }` (1–5000 karakter)
- **Yanıt (`200`):** `{ task, comments, activity, attachments, timeEntries }`

#### `PATCH /api/comments/:id`
Yorum metnini günceller (`editedAt` zaman damgasını set eder).
- **Yetki:** Yalnızca yorumu yazan kullanıcı
- **İstek Gövdesi:** `{ "body": "Güncellenmiş yorum" }`
- **Yanıt (`200`):** `{ task, comments, activity, attachments, timeEntries }`

#### `DELETE /api/comments/:id`
Yorumu siler.
- **Yetki:** Yalnızca yorumu yazan kullanıcı
- **Yanıt (`200`):** `{ task, comments, activity, attachments, timeEntries }`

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
- **Sınırlar:** En fazla **10 MB**, boş (`0` bayt) yüklemeler `400` ile reddedilir.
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
Sütun adını ve/veya türünü değiştirir. Tür değiştiyse sütundaki görevlerin zaman damgaları ve `task_events` kayıtları güncellenir.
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
  - `data: {"type":"changed","taskId":1}`
  - `data: {"type":"columns"}`
  - `data: {"type":"members"}`
  - `data: {"type":"notify"}`

---

## 7. Uçtan Uca İstek Akışı Örnekleri

### `curl` ile Giriş, Görev Oluşturma, Süre Ekleme ve Dosya Yükleme

```bash
# 1. Giriş yap ve oturum çerezini kaydet
curl -i -c cookie.txt -X POST http://localhost:3000/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"yonetici@demo.com","password":"demo12345"}'

# 2. Yeni proje aç (yalnızca Yönetici)
curl -b cookie.txt -X POST http://localhost:3000/api/projects \
  -H "Content-Type: application/json" \
  -d '{"name":"Mobil Uygulama","code":"MOB","description":"iOS ve Android"}'

# 3. Hızlı komut satırı ile görev oluştur
curl -b cookie.txt -X POST http://localhost:3000/api/projects/1/quick \
  -H "Content-Type: application/json" \
  -d '{"text":"Sepet ekranı hatası @ayse #bug !acil ^yarin ~3s","confirm":true}'

# 4. Göreve 45 dakika elle süre ekle
curl -b cookie.txt -X POST http://localhost:3000/api/tasks/1/time \
  -H "Content-Type: application/json" \
  -d '{"minutes":45,"note":"Hata incelemesi"}'

# 5. Göreve log dosyası yükle (ham akış)
curl -b cookie.txt -X POST "http://localhost:3000/api/tasks/1/attachments?name=hata.log" \
  -H "Content-Type: text/plain" \
  --data-binary @hata.log

# 6. Sorgu dili ile arama yap
curl -b cookie.txt --get http://localhost:3000/api/projects/1/search \
  --data-urlencode "q=etiket = #bug AND durum != Tamamlandı ORDER BY oncelik DESC"
```
