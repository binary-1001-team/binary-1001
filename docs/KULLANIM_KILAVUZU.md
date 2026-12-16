# Binary 1001 — Kurulum ve Kullanım Kılavuzu (v3.0)

Binary 1001, yazılım ekipleri için geliştirilmiş Jira benzeri bir proje yönetim uygulamasıdır. Harici `npm` paketi gerektirmez; Node.js’in yerleşik modülleri (`node:http`, `node:sqlite`, `node:crypto`) ile çalışır. Kanban panosu, **alt görevler ve görev bağımlılıkları (FR-09)**, **Odak Modu (FR-20)**, **güçlendirilmiş oturum güvenliği (PR #3)**, Hızlı Komut Satırı (`Ctrl+K`), alan tabanlı Sorgu Dili, dosya ekleri, şablonlar, zaman takibi, Yönetici Panosu, ilerleme raporları ve sağlık kontrolü (`GET /api/health`) özelliklerini tek uygulamada sunar.

> **Canlı Demo Ortamı:**
> - **Uygulama:** https://binary-1001.onrender.com
> - **Sağlık Kontrolü:** https://binary-1001.onrender.com/api/health → `200 OK` (`status: ok`, `db: ok`)
> - **Demo Hesapları (`AUTO_SEED_DEMO=1`):** `yonetici@demo.com`, `ayse@demo.com`, `mehmet@demo.com`, `veli@demo.com` (Şifre: `demo12345`)

---

## İçindekiler

- [Bölüm 1: Kurulum ve İşletim Kılavuzu](#bölüm-1-kurulum-ve-işletim-kılavuzu)
  - [1.1 Sistem Gereksinimleri](#11-sistem-gereksinimleri)
  - [1.2 Sıfırdan Kurulum ve Çalıştırma](#12-sıfırdan-kurulum-ve-çalıştırma)
  - [1.3 Proje Klasör Mimarisi](#13-proje-klasör-mimarisi)
  - [1.4 Ortam Değişkenleri](#14-ortam-değişkenleri)
  - [1.5 Örnek (Demo) Verisi Yükleme](#15-örnek-demo-verisi-yükleme)
  - [1.6 Otomatik Testleri Çalıştırma](#16-otomatik-testleri-çalıştırma)
  - [1.7 Sürüm Yükseltme ve Otomatik Veritabanı Geçişleri](#17-sürüm-yükseltme-ve-otomatik-veritabanı-geçişleri)
  - [1.8 Güvenlik Mimarisi, Veritabanı ve Yedekleme](#18-güvenlik-mimarisi-veritabanı-ve-yedekleme)
  - [1.9 Sorun Giderme](#19-sorun-giderme)
- [Bölüm 2: Kullanım Kılavuzu](#bölüm-2-kullanım-kılavuzu)
  - [2.1 Örnek Başlangıç Senaryosu (5 Dakikada Kullanım)](#21-örnek-başlangıç-senaryosu-5-dakikada-kullanım)
  - [2.2 Giriş, Kayıt, Oturum Güvenliği ve Rol Yetki Matrisi](#22-giriş-kayıt-oturum-güvenliği-ve-rol-yetki-matrisi)
  - [2.3 Kişisel Ana Sayfa](#23-kişisel-ana-sayfa)
  - [2.4 Projeler ve Kanban Panosu](#24-projeler-ve-kanban-panosu)
  - [2.5 Sütun Özelleştirme](#25-sütun-özelleştirme)
  - [2.6 Hızlı Komut Satırı (Ctrl+K)](#26-hızlı-komut-satırı-ctrlk)
  - [2.7 Görev Detayı, Yorumlar, Dosya Ekleri ve Zaman Takibi](#27-görev-detayı-yorumlar-dosya-ekleri-ve-zaman-takibi)
  - [2.8 Alt Görevler ve Görev Bağımlılıkları (FR-09)](#28-alt-görevler-ve-görev-bağımlılıkları-fr-09)
  - [2.9 Görev Şablonları](#29-görev-şablonları)
  - [2.10 Gelişmiş Arama ve Sorgu Dili](#210-gelişmiş-arama-ve-sorgu-dili)
  - [2.11 Yönetici Panosu ve İlerleme Raporları](#211-yönetici-panosu-ve-ilerleme-raporları)
  - [2.12 Bildirimler ve Değiştirilemez Aktivite Akışı](#212-bildirimler-ve-değiştirilemez-aktivite-akışı)
  - [2.13 Odak Modu (FR-20)](#213-odak-modu-fr-20)
  - [2.14 Klavye Kısayolları Özeti](#214-klavye-kısayolları-özeti)

---

# Bölüm 1: Kurulum ve İşletim Kılavuzu

## 1.1 Sistem Gereksinimleri

| Bileşen | Gereksinim | Not |
| --- | --- | --- |
| **Node.js** | `>= 22.13` | Yerleşik `node:sqlite` modülü için zorunludur |
| **Harici Bağımlılık** | Yok | `npm install` gerektirmez; `node_modules` kullanılmaz |
| **Tarayıcı** | Modern masaüstü tarayıcı | ES modülleri (`<script type="module">`) ve `≥1280 px` ekran genişliği |

Node.js sürümünü kontrol etmek için:

```bash
node -v
```

---

## 1.2 Sıfırdan Kurulum ve Çalıştırma

1. **Depoyu klonlayın ve dizine girin:**
   ```bash
   git clone https://github.com/binary-1001-team/binary-1001.git
   cd binary-1001
   ```

2. **Sunucuyu başlatın:**
   ```bash
   npm start
   ```
   Terminalde şu çıktıyı görürsünüz:
   ```text
   Proje Yönetim Uygulaması çalışıyor → http://localhost:3000
   Veritabanı: data/app.db
   ```

3. **Tarayıcıdan açın:** `http://localhost:3000`

İlk çalıştırmada `data/` klasörü, `data/app.db` SQLite veritabanı, `data/uploads/` ek dosya klasörü ve `data/backups/` yedekleme klasörü otomatik olarak oluşturulur.

---

## 1.3 Proje Klasör Mimarisi

```text
server/
  index.js     Sunucu başlangıç noktası (HOST, PORT, DB_PATH, TZ, AUTO_SEED_DEMO okur)
  app.js       HTTP yönlendirici, 59 API uç noktası, oturum güvenliği, yetki matrisi, SSE ve yedekleme
  db.js        SQLite şeması (20 tablo, SCHEMA_VERSION = 3) ve otomatik sürüm geçişleri (v1 → v2 → v3)
  reports.js   Burndown, haftalık tamamlama ve ortalama süre hesaplayıcıları
public/
  index.html   Tek sayfalık uygulama kabuğu
  app.js       Ana arayüz, yönlendirme, Kanban panosu, alt görevler/bağımlılıklar, Odak Modu, Ctrl+K, arama
  phase2.js    Faz 2 modülleri (ekler, şablonlar, sütunlar, ana sayfa, sayaç, grafikler)
  style.css    Uygulama stilleri
shared/
  parser.js    Ön yüz ve arka uç tarafından ortak kullanılan komut + sorgu dili ayrıştırıcısı
  ui-rules.js  Arayüz görünürlük ve oturum denetim kuralları
scripts/
  demo-seed.js Örnek kullanıcılar, proje, görev, yorum ve ekleri yükleyen betik
  demo-data.js Paylaşılan demo veri tanımları
docs/
  API.md, KULLANIM_KILAVUZU.md, OZELLIKLER.md, TEST-PLANI.md, DOD-VE-DEMO.md,
  TASARIM.md, DOGRULAMA-MATRISI.md, YEDEKLEME-VE-VERITABANI.md, screenshots/
test/
  parser.test.js, reports.test.js, api.test.js, api2.test.js, auth-project.test.js,
  security.test.js, api3.test.js, backup.test.js, deploy.test.js, health.test.js, ui-rules.test.js
render.yaml    Render.com Blueprint canlı yayın yapılandırması
```

```mermaid
flowchart LR
  Browser["Tarayıcı (public/app.js + phase2.js)"] -->|REST JSON + SSE| Server["HTTP Sunucusu (server/app.js)"]
  Browser -.->|Aynı modül| Parser["shared/parser.js"]
  Server -->|Ayrıştırma| Parser
  Server -->|Hesaplama| Reports["server/reports.js"]
  Server -->|SQL + v1..v3 Geçişleri| SQLite[("data/app.db")]
  Server -->|Dosyalar| Uploads["data/uploads/"]
```

---

## 1.4 Ortam Değişkenleri

| Değişken | Varsayılan | Açıklama |
| --- | --- | --- |
| `HOST` | `0.0.0.0` | Sunucunun bağlanacağı ağ arayüzü |
| `PORT` | `3000` | Sunucunun dinleyeceği TCP portu |
| `DB_PATH` | `data/app.db` | SQLite veritabanı dosyasının konumu (`:memory:` testler içindir) |
| `TZ` | `Europe/Istanbul` | Günlük tarih sınırları, 24 saat kala bildirimleri ve yedek adları için saat dilimi |
| `AUTO_SEED_DEMO` | `0` | `1` veya `true` yapıldığında ve veritabanı boşsa (`users = 0`) açılışta demo verisini otomatik yükler |
| `BASE` | `http://localhost:3000` | Yalnızca `npm run demo` betiğinin bağlanacağı sunucu adresi |

**Linux / macOS:**
```bash
PORT=4000 DB_PATH=./data/ekip.db npm start
```

**Windows PowerShell:**
```powershell
$env:PORT = "4000"
$env:DB_PATH = "data\ekip.db"
npm start
```

---

## 1.5 Örnek (Demo) Verisi Yükleme

Uygulamayı hazır kullanıcılar, örnek bir proje, 6 görev, yorumlar, şablon, zaman kayıtları ve örnek bir `.log` dosya ekiyle denemek için:

1. **1. Terminal:** Sunucuyu başlatın:
   ```bash
   npm start
   ```
2. **2. Terminal:** Demo betiğini çalıştırın:
   ```bash
   npm run demo
   ```

Oluşturulan demo hesapları (tümünün şifresi **`demo12345`**):

| Kullanıcı | E-posta | Rol (Örnek Projede) |
| --- | --- | --- |
| Yönetici Demo | `yonetici@demo.com` | **Yönetici** (veritabanı boşsa ilk kullanıcı olarak atanır) |
| Ayşe Demir | `ayse@demo.com` | **Takım Üyesi** (`@ayse`) |
| Mehmet Kaya | `mehmet@demo.com` | **Proje Yöneticisi** (`@mehmet`) |
| Veli Can | `veli@demo.com` | **İzleyici** (`@veli`) |

> Sunucu farklı bir portta çalışıyorsa `BASE=http://localhost:4000 npm run demo` şeklinde çalıştırın.

---

## 1.6 Otomatik Testleri Çalıştırma

Ayrıştırıcı, rapor hesaplamaları, oturum güvenliği, alt görev/bağımlılıklar, yedekleme, sağlık kontrolü, yayın yapılandırması ve tüm API kabul kriterlerini kapsayan **82 otomatik test** bulunur:

```bash
npm test
```

| Test Dosyası | Test Sayısı | Kapsam |
| --- | :---: | --- |
| `test/parser.test.js` | 10 | Hızlı komut ve sorgu dili ayrıştırıcısı, tarih kuralları, Türkçe normalizasyon |
| `test/reports.test.js` | 7 | Burndown, haftalık tamamlama ve ortalama tamamlanma süresi hesapları |
| `test/api.test.js` | 14 | Faz 1 API kabul kriterleri (FR-01…06, 10, 12…16, NFR-01) |
| `test/api2.test.js` | 22 | Faz 2 API kabul kriterleri (FR-07, 08, 11, 17, 18, 19) ve `v0 → v1` geçişi |
| `test/auth-project.test.js` | 7 | Kayıt, giriş, çıkış ve proje doğrulama sınır testleri |
| `test/security.test.js` | 7 | **PR #3:** SHA-256 oturum özeti, sızdırılan özetin reddi, 7 günlük TTL, çoklu oturum çıkış izolasyonu, `v2` geçişi |
| `test/api3.test.js` | 3 | **PR #4 (FR-09):** Alt görev CRUD ve sayaçlar, bağımlılık/engel/çevrim engeli, yetkiler ve kademeli silme |
| `test/backup.test.js` | 2 | SQLite yedekleme (`VACUUM INTO`), geri yükleme bütünlüğü ve 14 günlük yedek döndürme |
| `test/deploy.test.js` | 4 | `render.yaml`, `.node-version` ve `AUTO_SEED_DEMO` açılış tohumlama kuralları |
| `test/health.test.js` | 2 | `GET /api/health` çerezsiz `200` yanıtı ve sağlık alanları |
| `test/ui-rules.test.js` | 4 | İzleyici hızlı görev düğmesi görünürlüğü ve oturum denetim kuralları |

Pull Request açmadan önce tüm testlerin yerelde çalıştırılması zorunludur (CI da aynı komutu çalıştırır).

---

## 1.7 Sürüm Yükseltme ve Otomatik Veritabanı Geçişleri

1. Yeni sürümü ayrı bir klasöre indirin.
2. Eski sürümdeki `data/` klasörünün bir yedeğini aldıktan sonra yeni klasörün içine kopyalayın.
3. Yeni klasörde `npm start` çalıştırın.

`server/db.js` içindeki `openDb()`, `PRAGMA user_version` değerini (`SCHEMA_VERSION = 3`) kontrol ederek eski veritabanlarını işlem bütünlüğü (`BEGIN ... COMMIT`) içinde otomatik günceller:

| Sürüm Geçişi | Kaynak | Veritabanında Yapılan İşlemler |
| --- | --- | --- |
| `v0 → v1` | Faz 2 | `attachments`, `templates`, `time_entries`, `user_prefs`, `task_events` tablolarını oluşturur ve mevcut görevlerin zaman damgalarından raporlar için yaklaşık olay geçmişi üretir (`backfillEvents`). |
| `v1 → v2` | **PR #3 (Oturum Güvenliği)** | 7 günden eski oturumları siler (`created_at < now - 7 gün`), geçerli durumdaki düz metin `sessions.token` değerlerini yerinde **SHA-256 ile özetler** (`migrateSessionsToHash`). Açık kullanıcı oturumları bozulmadan devam eder. |
| `v2 → v3` | **PR #4 (FR-09)** | `subtasks` ve `task_dependencies` tablolarını ve indekslerini (`idx_subtasks_task`, `idx_task_dependencies_depends_on`) oluşturur. |

---

## 1.8 Güvenlik Mimarisi, Veritabanı ve Yedekleme

### Güvenlik ve Oturum Politikası
- **Parola Saklama:** `crypto.scryptSync` + 16 baytlık kullanıcıya özel rastgele tuz (`salt:hash`); giriş doğrulaması `crypto.timingSafeEqual` ile sabit zamanlı yapılır.
- **Oturum Anahtarı Koruması (PR #3):** Tarayıcıya `HttpOnly; SameSite=Lax; Path=/; Max-Age=604800` nitelikleriyle 64 karakterlik rastgele hex anahtar verilir; veritabanında ise **yalnızca SHA-256 özeti** tutulur. Veritabanı dosyası ele geçirilse bile `sessions` tablosundaki özetle oturum açılamaz (`401`).
- **7 Günlük Oturum Ömrü:** Oturum süresi hem çerezde (`Max-Age=604800`) hem her istekte sunucu tarafında (`SESSION_TTL_MS`) denetlenir. Süresi dolan oturumlar yeni giriş/kayıtta otomatik temizlenir.
- **Hız Sınırı ve İçerik Güvenliği:** Girişte `IP|e-posta` başına dakikada 10 deneme sınırı (`429`) uygulanır. JSON yanıtları `Cache-Control: no-store` ve `X-Content-Type-Options: nosniff` başlıklarıyla; görsel dışı dosya ekleri (SVG/HTML dahil) indirmeye zorlanarak ve `Content-Security-Policy: default-src 'none'; sandbox` başlığıyla sunulur.
- **Üretim Ortamı Notu:** Dahili HTTP sunucusu yerel kullanım (`http://localhost:3000`) için tasarlandığından `Secure` çerez bayrağı koymaz. Uygulama şirket içi sunucuda HTTPS üzerinden açılacaksa TLS sonlandırma yapan ters vekil (Nginx/Caddy) arkasında çalıştırılmalıdır.

### Veritabanı, Yedekleme ve Geri Yükleme
- **Çalışma Modu:** SQLite `WAL` (`journal_mode = WAL`) ve `PRAGMA foreign_keys = ON`.
- **Otomatik Yedekleme:** Sunucu açılışta ve her 6 saatte bir `data/backups/app-YYYY-AA-GG.db` dosyası oluşturur (`VACUUM INTO`); son **14 günün** yedeğini saklar, daha eskilerini siler.
- **Yedekten Geri Yükleme:**
  1. Çalışan sunucuyu durdurun (`Ctrl+C`).
  2. Mevcut `data/app.db` (ve varsa `-wal`, `-shm` yan dosyalarını) yedekleyin veya kaldırın.
  3. Geri yüklemek istediğiniz `data/backups/app-YYYY-AA-GG.db` dosyasını `data/app.db` adıyla kopyalayın.
  4. `npm start` ile sunucuyu yeniden başlatın.
- **Dosya Ekleri:** Eklenen dosyalar `data/uploads/` altında rastgele 32 karakterli hex adlarla saklanır; sunucu yedeği alırken `data/uploads/` klasörünü de yedeklemeniz gerekir.

---

## 1.9 Sorun Giderme

| Belirti | Olası Neden | Çözüm |
| --- | --- | --- |
| `Cannot find module 'node:sqlite'` | Node.js sürümü `22.13` altında | Node.js `22.13+` sürümüne güncelleyin |
| `EADDRINUSE` hatası | `3000` portu başka işlem tarafından kullanılıyor | `PORT=3001 npm start` ile farklı port kullanın |
| "Yeni proje" düğmesi görünmüyor | Oturumdaki kullanıcı `Yönetici` değil | Sisteme ilk kayıt olan `Yönetici` hesabıyla giriş yapın |
| Oturum kendiliğinden kapanıyor / giriş ekranına yönlendiriyor | 7 günlük oturum süresi dolmuş veya bu oturumdan çıkış yapılmış | Tekrar giriş yapın; güvenlik nedeniyle oturumlar 7 gün sonra sunucu tarafında da sona erer |
| Girişte `429` hatası | 1 dakikada 10 giriş denemesi aşıldı | 60 saniye bekleyip tekrar deneyin |
| Görev bağımlılığı eklenemiyor | Kendine, başka projeye, zaten var olan bir bağa veya döngüsel zincire (`A → B → A`) bağlanmaya çalışıldı | Yalnızca aynı projede döngü oluşturmayan ve henüz eklenmemiş bir görev seçin |
| Kartta `⏳ Engelli` rozeti gitmiyor | Beklenen görevlerden en az biri henüz `Tamamlanan` (`done`) türünde bir sütuna taşınmamış | İlgili görevi `Tamamlandı` sütununa taşıyın veya bağımlılığı kaldırın |
| Dosya eki yüklenmiyor | Dosya 10 MB'tan büyük veya 0 bayt | 10 MB ve altı, boş olmayan dosya seçin |

---

# Bölüm 2: Kullanım Kılavuzu

## 2.1 Örnek Başlangıç Senaryosu (5 Dakikada Kullanım)

1. Uygulamayı başlatıp `http://localhost:3000` adresinde **Kayıt ol** sekmesinden ilk hesabınızı oluşturun (otomatik **Yönetici** olursunuz).
2. **Projeler** sayfasından **Yeni proje** ile proje oluşturun (ör. Ad: `Web Sitesi`, Kod: `WEB`).
3. Projenin **Üyeler** sekmesine girip sisteme kayıt olmuş ekip arkadaşlarınızı e-posta adresiyle davet edin ve rollerini seçin.
4. `Ctrl+K` tuşlarına basın ve şunu yazıp `Enter`’a basın:
   `Login hatası @ayse #bug !yuksek ^yarin ~4s`
5. Yeni görev **Yapılacak** sütununa düşer. Kartı sürükleyip **Devam Ediyor** sütununa bırakın.
6. Karta tıklayıp detay penceresinden **Alt görevler** bölümüne kontrol adımları ekleyin, gerekiyorsa **Beklediği görevler** listesinden ön koşul görevi seçin; ardından **Başlat** ile zaman sayacı açın, yorumda `@mehmet` yazıp `Ctrl+Enter` ile gönderin ve bir ekran görüntüsünü `Ctrl+V` ile yapıştırın.
7. **Yönetici Panosu** sekmesinden ekip iş yükünü, riskli görevleri ve **Burndown** grafiğini inceleyin.

---

## 2.2 Giriş, Kayıt, Oturum Güvenliği ve Rol Yetki Matrisi

- **Kayıt Kuralları:** Ad Soyad (1–80 karakter), benzersiz e-posta ve en az 8 karakterli şifre gerekir.
- **Kullanıcı Adı (`@handle`):** Adın ilk kelimesinden Türkçe karakterler sadeleştirilerek otomatik oluşturulur (örn. *Ayşe Demir* → `@ayse`).
- **Oturum Yaşam Döngüsü ve Güvenlik:**
  - Giriş veya kayıt yapıldığında oturumunuz **7 gün** boyunca geçerli kalır; süre yalnızca tarayıcıda değil sunucuda da denetlenir.
  - Oturum süresi dolduğunda veya oturum geçersizleştiğinde açık sekmeden yapılan ilk işlemde uygulama otomatik olarak giriş ekranına (`#/login`) yönlendirir.
  - Üst çubuktaki **Çıkış** düğmesine bastığınızda yalnızca o tarayıcıdaki/cihazdaki oturumunuz sonlandırılır; aynı hesapla başka bir cihazda veya tarayıcıda açtığınız oturumlar açık kalmaya devam eder.
  - Güvenlik nedeniyle art arda çok fazla hatalı giriş denemesinde (`10 deneme / 60 sn`) kısa süreli bekleme uygulanır.
- **Yetki Matrisi:** Hem arayüzde (yetkisiz alanlar kapatılır/gizlenir) hem sunucuda (`403`) zorlanır:

| İşlem | Yönetici | Proje Yöneticisi | Takım Üyesi | İzleyici |
| --- | :---: | :---: | :---: | :---: |
| Proje oluşturma / silme | ✓ | — | — | — |
| Üye davet etme, rol atama | ✓ | ✓ | — | — |
| Kanban sütunlarını düzenleme | ✓ | ✓ | — | — |
| Görev oluşturma ve düzenleme | ✓ | ✓ | ✓ | — |
| Görev silme | ✓ | ✓ | Yalnızca kendi açtığı | — |
| Görev durumunu değiştirme | ✓ | ✓ | ✓ | — |
| Alt görev ekleme / tamamlama / silme | ✓ | ✓ | ✓ | — |
| Görev bağımlılığı ekleme / kaldırma | ✓ | ✓ | ✓ | — |
| Yorum, dosya eki, şablon, zaman ekleme | ✓ | ✓ | ✓ | — |
| Yönetici Panosu ve Raporlar | ✓ | ✓ | — | ✓ |
| Projeyi, alt görevleri ve bağımlılıkları görüntüleme ve arama | ✓ | ✓ | ✓ | ✓ |

---

## 2.3 Kişisel Ana Sayfa

Üst menüdeki **Ana sayfa** (`#/home`), üye olduğunuz tüm projelerdeki görevleri birleştirir:
- **Bana Atanan Görevler:** Tüm projelerdeki tamamlanmamış açık görevleriniz.
- **Son Tarihi Yaklaşanlar:** Önümüzdeki 7 gün içinde teslimi yaklaşan veya gecikmiş görevleriniz.
- **Bildirimler:** Son bildirimler ve okunmamış sayısı.
- **Özelleştirme:** Düzenle modundan yeni panel (ör. herhangi bir projedeki **Kayıtlı Sorgu**) ekleyebilir, panelleri sıralayabilir veya kaldırabilirsiniz (en fazla 12 panel; kullanıcıya özel saklanır).

---

## 2.4 Projeler ve Kanban Panosu

- **Kart Üzerindeki Göstergeler:**
  - **Öncelik ve Etiketler:** Öncelik rozeti ve renkli etiketler. Herhangi bir etikete **tek tıklayarak** panoyu o etikete göre filtreleyebilirsiniz; aynı etikete tekrar tıklayarak veya üstteki filtre rozetinden filtreyi kaldırabilirsiniz.
  - **Alt Görev Sayacı (`tamamlanan/toplam`):** Alt görevi bulunan görev kartlarında ilerleme rozeti (örn. `1/3`) gösterilir.
  - **Engelli Rozeti (`⏳ Engelli`):** Beklediği görevlerden en az biri henüz "Tamamlanan" (`done`) türünde bir sütuna taşınmamış görev kartlarında **`⏳ Engelli`** uyarı rozeti görünür.
  - **Gecikme ve Süre Göstergeleri:** Son tarihi geçmiş açık görevlerde `Gecikmiş` uyarısı, harcanan/tahmini süre ve ek dosya sayısı rozetleri yer alır.
- **Sürükle-Bırak ve Canlı Eşzamanlama:** Kartları sütunlar arası veya sütun içi sürükleyerek sırayı ve durumu değiştirebilirsiniz. Alt görev, bağımlılık veya sütun güncellemeleri dahil tüm değişiklikler SSE üzerinden ekip arkadaşlarının ekranlarına anlık yansır.

---

## 2.5 Sütun Özelleştirme

Yönetici ve Proje Yöneticileri, Pano ekranındaki **⚙ Sütunlar** bölümünden sütunları yönetebilir:
- **Sütun Türleri:** `Bekleyen` (`todo`), `Devam eden` (`progress`), `Ara aşama` (`custom`), `Tamamlanan` (`done`).
- **Kısıtlamalar:**
  - En az **2**, en fazla **12** sütun bulunabilir.
  - Her projede en az **1 Tamamlanan (`done`)** sütunu kalmalıdır.
  - Yeni sütunlar (Tamamlanan hariç) otomatik olarak ilk "Tamamlanan" sütunundan önce eklenir.
  - İçinde görev bulunan bir sütunu silerken görevlerin aktarılacağı hedef sütun seçilir; görevlerin zaman damgaları ve rapor olayları yeni sütun türüne göre güncellenir.

---

## 2.6 Hızlı Komut Satırı (`Ctrl+K`)

Herhangi bir ekrandan **`Ctrl+K`** (macOS’ta `Cmd+K`) ile veya üst çubuktaki **⚡ Hızlı görev** butonundan açılır. Semboller başlık içinde herhangi bir sırayla yazılabilir:

| Sembol | Açıklama | Örnekler |
| --- | --- | --- |
| `@kişi` | Atanan kişi (`@` yazınca otomatik tamamlama açılır) | `@ayse`, `@mehmet` |
| `#etiket` | Etiket (`#` yazınca otomatik tamamlama açılır, çoklu eklenebilir) | `#bug #backend` |
| `!öncelik` | Öncelik seviyesi | `!dusuk`, `!orta`, `!yuksek`, `!acil` |
| `^tarih` | Son tarih (`^cuma` bir sonraki Cumayı seçer) | `^bugun`, `^yarin`, `^cuma`, `^+3`, `^+2g`, `^12.10`, `^12.10.2026` |
| `~süre` | Tahmini süre | `~2s`, `~1.5sa`, `~45d`, `~30dk` |
| `/sablon:ad` | Şablonu seçerek ön doldurmalı formu açar | `/sablon:bug`, `/sablon:toplanti` |

- **Önizleme ve Uyarılar:** Yazarken altta ayrıştırılan alanlar canlı gösterilir. Projede üye olmayan `@kullanıcı` kırmızı uyarıyla engellenir. Projede henüz bulunmayan yeni bir `#etiket` yazıldığında ilk `Enter` onay ister; ikinci `Enter` ile yeni etiket oluşturularak görev açılır.
- **Yılsız Tarih Kuralı:** `^12.10` gibi yılsız tarih bugünden geçmişte kalıyorsa komut satırında otomatik olarak gelecek yıla kaydırılır.

---

## 2.7 Görev Detayı, Yorumlar, Dosya Ekleri ve Zaman Takibi

- **Görev Düzenleme:** Başlık, açıklama, sütun, atanan kişi, öncelik, son tarih, tahmini süre ve etiketler görev penceresinden güncellenir. Beklediği görevi tamamlanmamış görevlerin pencere üst başlığında **`⏳ Engelli`** rozeti görünür; açıklamanın hemen altında **Alt görevler** ve **Beklediği görevler** bölümleri yer alır (bkz. [2.8 Alt Görevler ve Görev Bağımlılıkları](#28-alt-görevler-ve-görev-bağımlılıkları-fr-09)).
- **Yorumlar (`@mention`):** Yorum yazarken `@` ile proje üyelerinden bahsedebilirsiniz (`Ctrl+Enter` ile gönderilir). Kendi yorumunuzu düzenleyebilir (yanında *(düzenlendi)* etiketi görünür) veya silebilirsiniz.
- **Dosya Ekleri:**
  - Görev penceresinden dosya seçerek, **sürükle-bırak** yaparak veya **`Ctrl+V` ile panodaki ekran görüntüsünü yapıştırarak** yükleyebilirsiniz (maks. **10 MB/dosya**).
  - `PNG`, `JPEG`, `GIF`, `WebP` dosyaları küçük resim önizlemeli ve büyütülebilir olarak; diğer tüm dosyalar (log, PDF, SVG vb.) güvenlik için yalnızca indirilebilir olarak sunulur.
- **Zaman Takibi:**
  - **Canlı Sayaç:** Görev içinden başlatılır; kullanıcı başına aynı anda **en fazla 1 sayaç** çalışır. Başka görevde sayaç açıksa geçiş onayı sorulur. Çalışan sayaç üst çubukta her zaman görünür.
  - **Elle Süre Ekleme:** `1s30d`, `45d`, `2s` gibi değerler, geçmiş/bugün tarihi ve not ile eklenir (tek kayıtta en fazla 24 saat; gelecek tarih girilemez).
  - Harcanan süre tahmini süreyi aştığında görev kartında ve Yönetici Panosu iş yükünde uyarı gösterilir.

---

## 2.8 Alt Görevler ve Görev Bağımlılıkları (FR-09)

Görev detay penceresinde **Açıklama** alanının hemen altında iki bölüm yer alır. Bu yapı hem büyük görevleri küçük kontrol adımlarına bölmek hem de görevler arası sıralama/ön koşul ilişkilerini görünür kılmak için kullanılır.

```mermaid
flowchart LR
  T1["WEB-1: Oturum katmanı (Devam Ediyor)"] -->|"Bekliyor → Engelli"| T2["WEB-2: Yayın paketi (⏳ Engelli)"]
  T2 -->|"Bekliyor → Engelli"| T3["WEB-3: Canlıya geçiş (⏳ Engelli)"]
  T3 -.->|"Döngü yasak (400)"| T1
```

### Alt Görevler (`Alt görevler (tamamlanan/toplam)`)
- **Ekleme:** `Alt görev başlığı` kutusuna adım adını yazıp **Ekle** düğmesine basın (en fazla 200 karakter; baştaki ve sondaki boşluklar temizlenir).
- **Tamamlama / Geri Alma:** Her satırın solundaki onay kutusunu işaretlediğinizde alt görev metninin üzeri çizilir, bölüm başlığındaki `tamamlanan/toplam` sayısı ve Kanban kartındaki sayaç rozeti (`1/3`) anlık güncellenir.
- **Silme ve Kademeli Temizlik:** Satır sonundaki **Sil** düğmesiyle alt görevi kaldırabilirsiniz. Ana görev silindiğinde ona bağlı tüm alt görevler de otomatik olarak silinir.
- **Arayüz / API Notu:** Web arayüzünde alt görev ekleme, tamamlama işareti koyma/kaldırma ve silme işlemleri sunulur; mevcut bir alt görev başlığını değiştirmek isterseniz `PATCH /api/subtasks/:subtaskId` API uç noktası kullanılabilir.

### Görev Bağımlılıkları (`Beklediği görevler`)
- **Bağımlılık Kurma:** `Görev seç…` açılır listesinden aynı projedeki bir ön koşul görevini seçip **Ekle** düğmesine basın (*"bu görev, seçilen görev tamamlanmadan başlayamaz"*). Listede mevcut görevin kendisi ve halihazırda eklenmiş olan bağımlılıklar gösterilmez.
- **Engel ve Durum Takibi:**
  - Beklediği görevlerden en az biri henüz `Tamamlanan` (`done`) türünde bir sütuna taşınmamışsa o satırda **`Bekliyor`**, bölümün üstünde **`⏳ Engelli · Beklediği görev tamamlanmadı`**, görev başlığında ve Kanban kartında ise **`⏳ Engelli`** rozeti görünür.
  - Beklediği görev `Tamamlanan` sütununa taşındığında (veya silindiğinde) satırdaki etiket **`Tamamlandı`** olur ve engel uyarısı otomatik olarak kalkar.
- **Hızlı Geçiş ve Kaldırma:** Bağımlılık satırındaki görev adına tıklayarak doğrudan o beklenen görevin penceresine geçebilirsiniz; **Sil** düğmesiyle bağımlılığı kaldırabilirsiniz.

### Doğrulama Kuralları ve Kısıtlamalar

| Durum | Uygulama Davranışı |
| --- | --- |
| **Kendine bağımlılık** | Sunucu `400` ile engeller; arayüz listede görevin kendisini göstermez. |
| **Başka projeden görev** | Bağımlılık yalnızca aynı projedeki görevler arasında kurulabilir (`400`). |
| **Aynı bağı tekrar ekleme** | Aynı bağımlılık ikinci kez eklenemez (`409`). |
| **Döngüsel bağımlılık (`A → B → C → A`)** | Doğrudan veya dolaylı çevrim oluşturan bağlar sunucu tarafından engellenir (`400`). |
| **Engelli görevi sütuna taşıma** | `⏳ Engelli` rozeti bilgilendirme ve risk uyarısıdır; engelli kartların sürükle-bırak ile taşınması engellenmez. |
| **Yetki Sınırları** | `Yönetici`, `Proje Yöneticisi` ve `Takım Üyesi` alt görev/bağımlılık ekleyip kaldırabilir; `İzleyici` rolü yalnızca görüntüler. |

---

## 2.9 Görev Şablonları

**Şablonlar** sekmesinden yönetilir:
- **Hazır `Hata (Bug) Raporu` (`/sablon:bug`):** Tarayıcı, İşletim sistemi, Sürüm, Yeniden üretme adımları\*, Beklenen sonuç, Gerçekleşen sonuç\* alanlarından oluşur ve göreve dönüştürülürken düzenli Markdown başlıklarına çevrilir.
- **Özel Şablonlar:** Sıfırdan oluşturulabilir veya mevcut bir görevden **Şablon olarak kaydet** ile üretilebilir (proje başına en fazla 50 şablon; adında boşluk olamaz, yalnızca harf/rakam/`_`/`-` kullanılabilir).
- **Komutla Birlikte Kullanım:** `Ctrl+K` ile `Ödeme hatası @ayse !acil /sablon:bug` yazıldığında şablon formu başlık, atanan ve öncelik dolu açılır.

---

## 2.10 Gelişmiş Arama ve Sorgu Dili

**Arama** sekmesinde alan tabanlı sorgular yazılabilir:

### Alanlar ve Operatörler

| Alan | Açıklama | Operatörler |
| --- | --- | --- |
| `durum` | Sütun adı | `=`, `!=`, `~`, `IN`, `BOS` |
| `atanan` | Atanan kişi (`@handle` veya `ben()`) | `=`, `!=`, `~`, `IN`, `BOS` |
| `olusturan` | Görevi açan kişi | `=`, `!=`, `~`, `IN`, `BOS` |
| `etiket` | Etiket (`#bug` veya `bug`) | `=`, `!=`, `~`, `IN`, `BOS` |
| `oncelik` | `dusuk`, `orta`, `yuksek`, `acil` | `=`, `!=`, `>`, `<`, `>=`, `<=`, `IN`, `BOS` |
| `sonTarih` | Son tarih (`bugun()`, `yarin`, `GG.AA`, `GG.AA.YYYY`) | `=`, `!=`, `>`, `<`, `>=`, `<=`, `IN`, `BOS` |
| `olusturma` | Oluşturulma tarihi | `=`, `!=`, `>`, `<`, `>=`, `<=`, `IN`, `BOS` |
| `metin` | Anahtar (`WEB-1`), başlık ve açıklama | `~`, `=`, `!=` |

*(Not: Ayrıştırıcı `surum` alanını da söz dizimi olarak tanır ancak bu sürümde görevlerde sürüm alanı henüz kullanılmamaktadır.)*

### Örnek Sorgular

```text
atanan = ben() AND durum != Tamamlandı ORDER BY sonTarih ASC
etiket = #bug AND oncelik IN (yuksek, acil)
sonTarih < bugun() AND durum != Tamamlandı
metin ~ "giriş" AND (etiket = #frontend OR etiket = #mobil)
atanan BOS AND olusturma >= 01.10.2026
@ayse #bug
```

- **Mantıksal Bağlaçlar:** `AND`, `OR`, `NOT`, parantez `( )`, `NOT IN (...)`, `NOT BOS`. Bitişik terimlerde örtük `AND` uygulanır.
- **Serbest Metin ve Tırnak:** Yalnızca kelimelerden oluşan sorgu (`giriş`) serbest metin araması yapar. Alan adı olan bir kelimeyi (`durum` gibi) düz metin aramak için çift tırnak (`"durum"`) içine alın.
- **Hata Gösterimi:** Sözdizimi hatasında hatalı bölümün altı `^` ile işaretlenir.
- **Kayıtlı Sorgular:** Sık kullandığınız sorguları kaydedip tek tıkla çalıştırabilir veya Ana Sayfa paneli yapabilirsiniz.

---

## 2.11 Yönetici Panosu ve İlerleme Raporları

`Yönetici`, `Proje Yöneticisi` ve `İzleyici` rolleri **Yönetici Panosu** sekmesini görür:
- **Özet Kartları:** Genel ilerleme yüzdesi, sütun dağılımı, kişi iş yükü (açık görev, tahmini/harcanan süre), öncelik dağılımı, riskli görevler (yetkili roller satır içinde atanan ve son tarih değiştirebilir) ve son 10 aktivite.
- **Filtreler:** Etiket, kişi ve oluşturulma tarih aralığı seçilebilir; kart/grafik öğelerine tıklayarak filtrelenmiş görev listesine geçilebilir.
- **İlerleme Raporları (en fazla 366 günlük aralık):**
  - **Burndown:** Gün sonu kalan ve tamamlanan görev sayısı.
  - **Haftalık Tamamlanan:** Pazartesi başlayan haftalarda tamamlanan tekil görev sayısı.
  - **Ortalama Tamamlanma Süresi:** Görevin son kez "Devam Ediyor" türüne girişinden "Tamamlandı" türüne girişine kadar geçen süre ("Devam Ediyor"a hiç uğramadan tamamlanan görevler hariç tutulur ve sayısı belirtilir).
  - Tüm grafiklerin altında **Tablo olarak göster** görünümü bulunur.

---

## 2.12 Bildirimler ve Değiştirilemez Aktivite Akışı

- **Bildirimler (🔔):** Görev atama, yorumda `@mention`, izlenen görevde durum değişimi ve son tarihe 24 saatten az kalma (son gün boyunca) durumlarında bildirim oluşur; tek tek veya **Tümünü okundu say** ile yönetilir.
- **Aktivite Akışı:** Görev, üye/rol, sütun, şablon, dosya ve zaman değişikliklerini eski → yeni değerleriyle saklar. **Aktivite kayıtları değiştirilemez ve silinemez.** *(Not: Alt görev ve görev bağımlılığı değişiklikleri kart/pencere üzerinden SSE ile canlı güncellenir, aktivite akışına ayrı satır olarak yazılmaz.)*

---

## 2.13 Odak Modu (FR-20)

Tek bir göreve kesintisiz odaklanmak için görev detay penceresinin sağ üstündeki **🎯 Odak modu** düğmesine tıklayabilirsiniz:
- **Tam Ekran Odak Görünümü:** Yalnızca görev anahtarı, başlık, açıklama, alt görevler (tamamlama/ekleme/silme) ve büyük zaman sayacı (Başlat / Durdur) ekranda kalır.
- **Dikkat Dağıtıcıların Gizlenmesi:** Üst gezinme çubuğu, bildirim zili ve bilgi toast mesajları gizlenir (hata uyarıları görünür kalır); `Ctrl+K` hızlı komut satırı geçici olarak devre dışı bırakılır.
- **Çıkış:** Sağ üstteki **Odaktan çık** düğmesine tıklayarak veya `Esc` tuşuna basarak görev detay penceresine dönebilirsiniz.

---

## 2.14 Klavye Kısayolları Özeti

| Kısayol | Kapsam | İşlev |
| --- | --- | --- |
| `Ctrl+K` / `Cmd+K` | Genel | Hızlı görev komut satırını açar |
| `Esc` | Açık modal / komut satırı | Komut satırını veya görev/görsel penceresini kapatır |
| `Ctrl+Enter` / `Cmd+Enter` | Görev yorum kutusu | Yorumu gönderir |
| `Ctrl+V` / `Cmd+V` | Görev detay penceresi | Panodaki görseli dosya eki olarak yükler |
| `↑` / `↓`, `Enter` / `Tab` | `@` veya `#` otomatik tamamlama | Listeden kullanıcı veya etiket seçer |
| `Enter` | Alt görev / elle süre girişi | Alt görevi veya zaman kaydını ekler |
