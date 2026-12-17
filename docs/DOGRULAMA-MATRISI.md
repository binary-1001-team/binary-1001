# Gereksinim Doğrulama Matrisi — Final v3.0 (SCRUM-44)

Sorumlu: Zeki Can Karadeniz (Test) · Jira: **SCRUM-44** *(Üst Öğe: SCRUM-13)* · Kapsam: **FR-01 – FR-20** (12 Must + 6 Should + 2 Faz 3: `FR-09`, `FR-20`) + NFR Performans/Kalite Ölçümleri + Canlı HTTPS E2E Doğrulaması

Bu belge, Binary 1001 Proje Yönetim Uygulaması'nın final `v3.0` sürümündeki tüm **20 fonksiyonel gereksinimin**, **fonksiyonel olmayan kalite/performans ölçütlerinin (NFR)** ve **canlı Render HTTPS ortamı uçtan uca (E2E) doğrulamasının** izlenebilirlik kanıtıdır.

- **Final doğrulama tarihi:** 17.12.2026 *(ilk duman testi: 13.12.2026, `SCRUM-58`)*
- **Canlı HTTPS ortamı (Render):** <https://binary-1001.onrender.com> · `GET /api/health` → `200 OK` (`{"status":"ok","db":"ok","version":"2.0.0"}`)
- **Otomatik testler:** `npm test` → **82 / 82 geçti** (11 test dosyası, 0 hata)
- **Canlı E2E + Final Regresyon:** Google Chrome DevTools (`Performance` + `Network`, `1440×900`, `1024×768`, `375×812`) üzerinde canlı Render HTTPS ve güncel `develop` yereli (`http://localhost:3000`) → **20 / 20 FR Geçti**, **4 / 4 önceki duman testi bulgusu çözüldü**, **0 yakalanmamış JS hatası**, **0 beklenmeyen HTTP 5xx**
- **İlgili belgeler:** [OZELLIKLER.md](OZELLIKLER.md) · [TEST-PLANI.md](TEST-PLANI.md) · [TASARIM.md](TASARIM.md) · [UI-IYILESTIRME-LISTESI.md](UI-IYILESTIRME-LISTESI.md) · [UAT-ONAY.md](UAT-ONAY.md) · [YEDEKLEME-VE-VERITABANI.md](YEDEKLEME-VE-VERITABANI.md)

---

## 1. Gereksinim Doğrulama Matrisi (`FR-01` – `FR-20`)

| FR Kodu | Gereksinim | Otomatik Test Dosyası | Elle Deneme Sonucu (Geçti/Hata) | Not |
| --- | --- | --- | :---: | --- |
| **FR-01** | **Kayıt, giriş ve oturum güvenliği** *(Must)* — E-posta+şifre (scrypt, ≥8 karakter), tekrar eden e-posta engeli, genel hata mesajı, SHA-256 özetli 7 günlük oturum, çıkışta oturum sonlandırma | `test/api.test.js`, `test/auth-project.test.js`, `test/security.test.js`, `test/ui-rules.test.js` | Geçti | Canlı Render + yerel doğrulandı: hatalı şifrede `401` ve genel mesaj; `yonetici@demo.com`, `ayse@demo.com`, `veli@demo.com` giriş/çıkış sorunsuz. **Regresyon (`SCRUM-49`):** 3 çıkışta da fazladan `GET /api/me 401` oluşmadı (`0` ek istek). |
| **FR-02** | **Proje oluşturma ve yönetimi** *(Must)* — Proje kodu (`WEB-12` görev numaralama), yalnızca Yönetici oluşturabilir/silebilir, varsayılan 4 sütun, üye olmayan erişemez | `test/api.test.js`, `test/auth-project.test.js`, `test/api2.test.js` | Geçti | Canlı Render'da geçici `Final E2E Test` (`E2E99`) projesi 4 varsayılan sütunla oluşturuldu ve test sonunda `#/projects` üzerinden **Projeyi sil** ile temizlendi. Takım Üyesi ve İzleyici için proje oluşturma/silme gizli. |
| **FR-03** | **Üye davet ve rol yetki matrisi** *(Must)* — Proje içi roller (Yönetici, Proje Yöneticisi, Takım Üyesi, İzleyici), yetkilerin sunucuda (`403`) ve arayüzde zorlanması, görev silme yetkisi, rol değişikliği aktivitesi | `test/api.test.js`, `test/api2.test.js`, `test/api3.test.js`, `test/ui-rules.test.js` | Geçti | Canlı Render'da `ayse@demo.com` (Takım Üyesi) ve `veli@demo.com` (İzleyici) davet edildi. **Regresyon (`SCRUM-49`):** İzleyici rolünde `#quick-task-btn` (`⚡ Hızlı görev`) hem `#/home`, hem `#/projects`, hem proje panosunda DOM'dan tamamen gizli. |
| **FR-04** | **Görev kartı oluşturma ve düzenleme** *(Must)* — Yalnızca başlık zorunlu; başlık, açıklama, atanan, öncelik, son tarih, tahmini süre ve gecikmiş görev işaretlemesi | `test/api.test.js`, `test/ui-rules.test.js` | Geçti | Canlı Render + yerel doğrulandı: başlıkla görev açma, detay modalından alan güncelleme. **Regresyon (`SCRUM-49`):** Demo verisindeki `Ödeme ekranı hata veriyor` (`WEB77-4` / `WEB56-4`) doğrudan dünün tarihiyle (`2026-12-16`) oluşup `Gecikmiş` rozeti gösterdi. |
| **FR-05** | **Renkli çoklu etiketler ve tek tıkla filtre** *(Must)* — Görevlere birden fazla renkli etiket (renk + ad), etikete tek tıklamayla filtreleme ve filtreyi kaldırma | `test/api.test.js` | Geçti | Kanban kartında `#bug` etiketine tek tıkla filtreleme, sütun sayaçlarının güncellenmesi ve `✕ Filtreyi kaldır` ile tüm kartlara dönüş doğrulandı. |
| **FR-06** | **Hızlı komut satırı (`Ctrl+K`)** *(Must)* — `@kişi #etiket !öncelik ^tarih ~süre /sablon:` ayrıştırma, canlı önizleme, otomatik tamamlama, tanınmayan kullanıcı/yeni etiket uyarısı | `test/parser.test.js`, `test/api.test.js`, `test/api2.test.js` | Geçti | Canlı Render'da `Ctrl+K` ile `Performans testi @ayse #bug !yuksek ^yarin ~2s` canlı önizleme ve yeni `#bug` etiketi onayıyla oluşturuldu (`POST /api/projects/2/quick`, `200 OK`); tanınmayan kullanıcı engeli (`422`) ve `Esc` doğrulandı. |
| **FR-07** | **Dosya ekleri ve güvenli önizleme** *(Should — Faz 2)* — Dosya seçici, sürükle-bırak veya `Ctrl+V` (≤10 MB); görsellerde küçük resim/büyütme, diğer dosyalar (log/SVG/HTML) yalnızca indirme; ekleyen/yönetici silme | `test/api2.test.js` | Geçti | Görev detayı `EKLER` bölümünde `hata-kaydi.log` indirme bağlantısı (`?download=1`), silme yetkisi, sürükle-bırak / `Ctrl+V` (≤10 MB) ve SVG/HTML satır içi sunmama güvenliği doğrulandı. |
| **FR-08** | **Görev şablonları** *(Should — Faz 2)* — Hazır Hata (Bug) Raporu (`/sablon:bug`, zorunlu alanlar), görevden veya sekmeden özel şablon kaydetme, `Ctrl+K` ile ön doldurmalı form | `test/api2.test.js`, `test/parser.test.js` | Geçti | **Şablonlar** sekmesi (`Hata (Bug) Raporu` + `toplanti`) ve `Ctrl+K` `/sablon:bug` ön doldurmalı form, zorunlu alan doğrulaması ve görev üretimi doğrulandı. |
| **FR-09** | **Alt görevler ve görev bağımlılıkları** *(Faz 3)* — Alt görev ekleme/tamamlama/silme ve kart sayacı (`tamamlanan/toplam`); aynı projede "beklediği görev" bağı, `⏳ Engelli` rozeti, kendine/yinelenen/döngüsel bağ engeli | `test/api3.test.js` | Geçti | Canlı Render'da 2 alt görev eklenip 1'i tamamlandı (`1/2`, üstü çizili); tamamlanmamış görev bağıyla hem modalda hem Kanban kartında `⏳ Engelli` rozeti doğrulandı. |
| **FR-10** | **Kanban panosu, sürükle-bırak ve canlı eşzamanlama (SSE)** *(Must)* — Kartları sütunlar arasında sürükleyip bırakma, SSE ile diğer kullanıcılara anlık yansıma, İzleyici taşıma engeli | `test/api.test.js` | Geçti | Canlı Render'da 2 yan yana sekmede `GET /api/stream?project=2` (`200`) üzerinden sürükle-bırak ve kart oluşturma anında senkronize oldu (3 denemede sunucu SSE itimi **~0 ms**, uçtan uca DOM güncellemesi ort. **1.249 ms**). |
| **FR-11** | **Kanban sütun özelleştirme** *(Should — Faz 2)* — `⚙ Sütunlar` üzerinden ekleme, yeniden adlandırma, sıralama, tür değiştirme, görev aktararak silme; en az 2 sütun ve 1 Tamamlanan kuralı | `test/api2.test.js` | Geçti | `⚙ Sütunlar` modalında `Kod İncelemesi` (`Ara aşama`) eklendi (`Tamamlandı` öncesine yerleşti) ve onay ile silindi; kural doğrulamaları otomatik testlerle güvencede. |
| **FR-12** | **Görev yorumları ve `@mention`** *(Must)* — Yorum ekleme, `@mention` desteği, kendi yorumunu düzenleme (`(düzenlendi)` etiketi) ve silme, İzleyici engeli | `test/api.test.js` | Geçti | Görev detayı `Yorumlar` bölümünde `@ayse` bahsetmeli yorum ekleme, kendi yorumunu düzenleyip `(düzenlendi)` rozetini görme ve yetki sınırları doğrulandı. |
| **FR-13** | **Bildirim sistemi** *(Must)* — Atama, `@mention`, izlenen görev durum değişimi ve 24 saat kala bildirimi; okunmamış sayacı ve tümünü okundu işaretleme | `test/api.test.js` | Geçti | Canlı Render'da `ayse@demo.com` ile `#/home` üzerindeyken üst çubuktaki **Tümünü okundu işaretle** tıklandı. **Regresyon (`SCRUM-49`):** hem zil sayacı hem `#/home` `Son bildirimler` kartı (`5 okunmamış` → `0`) sayfa yenilenmeden anında güncellendi. |
| **FR-14** | **Değiştirilemez aktivite akışı** *(Must)* — Durum, alan, rol, sütun, dosya ve süre değişikliklerinin `eski → yeni` kaydı; kayıtların düzenlenememesi/silinememesi (`NFR-05`) | `test/api.test.js`, `test/api2.test.js` | Geçti | Görev detayı `AKTİVİTE` ve proje `Aktivite` sekmesinde `eski → yeni`, yorum, dosya ve Odak Modu sayaç kayıtları (`Sayaçla 21 sn harcadı`) salt okunur olarak doğrulandı. |
| **FR-15** | **Gelişmiş arama, sorgu dili ve kayıtlı sorgular** *(Must)* — `AND OR NOT ( ) = != > < >= <= ~ IN BOS ORDER BY ben() bugun()`, hata konumu (`^`), serbest metin ve kayıtlı sorgular | `test/parser.test.js`, `test/api.test.js` | Geçti | Canlı Render'da `etiket = #bug AND durum != Tamamlandı` (**270 ms**) ve `atanan = @ayse ORDER BY oncelik DESC` (**281 ms**) doğrulandı; bozuk sorgu `atanan = @ayse AND (` istemcide **0 ms** içinde konum `20` altında `^` gösterdi. |
| **FR-16** | **Yönetici Proje Panosu** *(Must)* — İlerleme %, durum/öncelik dağılımı, iş yükü, riskli görevler (satır içi atanan/tarih düzenleme), son 10 aktivite, filtreler; Takım Üyesi `403`, İzleyici salt okunur | `test/api.test.js`, `test/api2.test.js` | Geçti | Özet kartları, etiket/kişi filtreleri, satır içi riskli görev güncelleme ve rol sınırları (Takım Üyesi gizli / `403`, İzleyici salt okunur) doğrulandı. |
| **FR-17** | **Kişisel Ana Sayfa** *(Should — Faz 2)* — Projeler arası bana atananlar, yaklaşanlar, bildirimler ve kayıtlı sorgu panelleri; panel ekle/kaldır/sırala düzeninin kullanıcıya özel saklanması | `test/api2.test.js` | Geçti | `#/home` üzerinde 3 varsayılan panel, `✎ Düzenle` modunda sıralama/ekleme/kaldırma ve sayfa yenileme sonrası düzen kalıcılığı doğrulandı. |
| **FR-18** | **Zaman takibi (canlı sayaç ve elle süre)** *(Should — Faz 2)* — Kullanıcı başına tek aktif sayaç (ikincisinde geçiş onayı, üst çubuk göstergesi), elle süre girişi, tahmini süre aşım uyarısı | `test/api2.test.js` | Geçti | Canlı sayaç başlatma/durdurma, tek sayaç geçiş onayı (`409`), elle süre (`30d`) ve `WEB77-4` / `WEB56-4` üzerinde `Süre aşıldı (+40 dk)` uyarısı doğrulandı. |
| **FR-19** | **İlerleme raporları** *(Should — Faz 2)* — Yönetici Panosu altında burndown, haftalık tamamlanan görev sayısı, ortalama tamamlanma süresi; tarih aralığı seçimi ve her grafiğin tablo karşılığı | `test/reports.test.js`, `test/api2.test.js` | Geçti | Burndown ve haftalık tamamlanan SVG grafikleri, ortalama tamamlanma süresi, `Son 7/30/90 gün` + özel tarih aralığı ve **Tablo olarak göster** görünümleri doğrulandı. |
| **FR-20** | **Odak Modu** *(Faz 3 — `SCRUM-49`)* — Görev detayından **🎯 Odak modu** ile tam ekranda yalnızca başlık, açıklama, alt görevler ve büyük sayaç; üst çubuk, bildirim zili, bilgi toast'ları ve `Ctrl+K` kapalı; `Esc` / **Odaktan çık** ile dönüş | `test/api2.test.js` *(sayaç API)*, `test/api3.test.js` *(alt görev API)* · *UI akışı E2E doğrulandı* | Geçti | Canlı Render'da `E2E99-1` üzerinde doğrulandı: `body.focus-mode` üst çubuğu ve açılır pencereleri gizledi, `Ctrl+K` kapalı kaldı, yeşil büyük sayaç aktı (`00:00:21` → `Sayaçla 21 sn harcadı`), alt görev işaretlendi (`1/2`), hem `Esc` hem **Odaktan çık** görev penceresine döndü. |

---

## 2. Otomatik Test Paketi Dağılımı (`npm test`)

`npm test` (`node --no-warnings --test "test/*.test.js"`) komutu güncel `develop` dalında çalıştırılmış ve **11 dosyada 82 / 82** test hatasız geçmiştir:

| Test Dosyası | Test Sayısı | Kapsadığı Gereksinimler / Alanlar |
| --- | :---: | --- |
| `test/parser.test.js` | 10 | `FR-06`, `FR-08` (komut ayrıştırma), `FR-15` (sorgu dili, operatörler, hata konumu) |
| `test/reports.test.js` | 7 | `FR-19` (burndown, hafta başlangıcı, haftalık tamamlanan, ortalama tamamlanma süresi) |
| `test/api.test.js` | 14 | `FR-01`–`FR-06`, `FR-10`, `FR-12`–`FR-16`, `NFR-01`, `NFR-05` |
| `test/api2.test.js` | 22 | `FR-02`, `FR-03`, `FR-07`, `FR-08`, `FR-11`, `FR-14`, `FR-16`, `FR-17`, `FR-18`, `FR-19`, `FR-20` *(sayaç)*, Faz 1→2 geçişi |
| `test/api3.test.js` | 3 | `FR-03` (yetki sınırları), `FR-09` (alt görevler, bağımlılıklar, çevrim engeli, kademeli silme), `FR-20` *(alt görev)* |
| `test/auth-project.test.js` | 7 | `FR-01`, `FR-02` (sınır değer ve doğrulama testleri) |
| `test/security.test.js` | 7 | `FR-01`, `NFR-01` (SHA-256 oturum özeti, 7 günlük TTL, çıkış izolasyonu, v2 veritabanı geçişi) |
| `test/ui-rules.test.js` | 4 | `FR-01`, `FR-03`, `FR-04` (`SCRUM-49` regresyon kuralları: İzleyici hızlı görev gizleme, çıkış sonrası `/api/me`, demo gecikmiş tarih) |
| `test/health.test.js` | 2 | `GET /api/health` (çerezsiz `200 OK`, sağlık JSON şeması) |
| `test/deploy.test.js` | 4 | Canlı yayın (`render.yaml`, `.node-version`, `AUTO_SEED_DEMO` idempotent demo yükleme) |
| `test/backup.test.js` | 2 | `NFR-05` (SQLite `VACUUM INTO` yedekleme/geri yükleme, 14 günlük rotasyon) |
| **Toplam** | **82** | **FR-01 – FR-20 + NFR + Sağlık/Yayın/Yedekleme (tam kapsama)** |

---

## 3. NFR Performans & Kalite Ölçümleri (Chrome DevTools)

Ölçümler 17.12.2026 tarihinde Google Chrome DevTools **Performance Trace** (`ignoreCache: true`) ve **Network** paneli üzerinden hem canlı Render HTTPS ortamında (`https://binary-1001.onrender.com`, HTTP/3 `h3` + Brotli `br`) hem yerel `develop` ortamında (`http://localhost:3000`, SQLite) alınmıştır.

### 3.1 Sağlık Kontrolü, Sayfa Yüklenme ve API Yanıt Süreleri

| Ölçüm Kalemi | Uç Nokta / Akış | Canlı Render (HTTPS) | Yerel `develop` | Durum / Not |
| --- | --- | --- | --- | --- |
| **Canlı Sağlık Kontrolü** | `GET /api/health` | `200 OK` · 3 sıcak deneme: **279 / 302 / 414 ms** (ort. **332 ms** TTFB) | `200 OK` · **8 ms** TTFB | Yanıt: `{"status":"ok","uptimeSec":5,"db":"ok","version":"2.0.0"}`. Render free plan uyku sonrası ilk soğuk uyanma (`503 → 200`): **~13 sn**. |
| **İlk Sayfa Yüklenme** (`1440×900`, sıcak önbelleksiz) | `/` → `style.css` → `app.js` → `parser.js` → `ui-rules.js` → `phase2.js` → `/api/me` | TTFB **285 ms** · Kritik yol **1.112 ms** · LCP **1.142 ms** · CLS `0.00` (7 istek) | TTFB **13 ms** · Kritik yol **84 ms** · LCP **117 ms** · CLS `0.00` | Sıfır harici kütüphane sayesinde tam giriş ekranı canlı HTTPS'de ~1,1 sn içinde çiziliyor. |
| **Görev Oluşturma** | `POST /api/projects/:id/quick` (`Ctrl+K` / `+ Görev ekle`) | **270 ms** / **301 ms** *(yeni `#bug` etiketi + bildirim içeren ilk çağrı: **821 ms**)* | **6,9 ms** | `200 OK` · `Ctrl+K` ve `+ Görev ekle` ortak hızlı ayrıştırıcıyı kullanır. |
| **Görev Taşıma (Sürükle-Bırak)** | `POST /api/tasks/:id/move` | **265 ms** / **272 ms** (ort. **269 ms**) | **5,5 ms** | `200 OK` · Sütun sayacı ve `task_events` anında güncellenir. |
| **Sorgu Dili Arama** | `GET /api/projects/:id/search?q=...` | **270 ms** (`etiket=#bug...`) / **281 ms** (`atanan=@ayse...`) · İlk boş arama **415 ms** | **5,1 ms** | `200 OK` · Sözdizimi hatası (`atanan = @ayse AND (`) istemci ayrıştırıcısında **0 ms**'de (ağ isteği olmadan) `^` ile gösterilir. |
| **Yönetici Panosu / Raporlar** | `GET /dashboard`, `GET /reports` | *(UAT + E2E doğrulandı, `200 OK`)* | **16,3 ms** / **22,8 ms** | `200 OK` · SVG grafikler ve tablo görünümleri akıcı. |

### 3.2 Canlı SSE Güncelleme Gecikmesi (İki Sekme Yan Yana — Canlı Render HTTPS)

Aynı canlı proje panosuna (`https://binary-1001.onrender.com/#/p/2/board`) bağlı iki yan yana sekmede (`GET /api/stream?project=2`, `200`) 3 canlı işlem ölçülmüştür:

| Deneme | Sekme 1 İşlemi | Sekme 1 API (ms) | SSE Sunucu İtimi (API `200`'e göre) | API `200` → Sekme 2 DOM Güncelleme | Toplam (Tetik → Sekme 2 DOM) | Sekme 2 Doğrulanan Durum |
| :---: | --- | :---: | :---: | :---: | :---: | --- |
| **1** | `E2E99-1` sürükle → `Devam Ediyor` | 265 ms | **+2 ms** (`267 ms`) | 899 ms | **1.164 ms** | `E2E99-1: Devam Ediyor` |
| **2** | `E2E99-1` sürükle → `Test (QA)` | 272 ms | **-2 ms** (`271 ms`) | 1.204 ms | **1.477 ms** | `E2E99-1: Test (QA)` |
| **3** | `E2E99-3` yeni görev oluşturma | 301 ms | **-1 ms** (`299 ms`) | 807 ms | **1.107 ms** | `E2E99-3: Yapılacak` |
| **Ortalama** | — | **279 ms** | **~0 ms** | **970 ms** | **1.249 ms** | **3 / 3 anlık senkronize** |

> *Gecikme kırılımı:* Sunucu, SSE olayını Sekme 1'in `HTTP 200` yanıtıyla eşzamanlı (**~0 ms**) yayınlar. Sekme 2'deki ek ~807–1.204 ms süre, istemcideki kasıtlı `150 ms` debounce + 2 ardışık HTTPS veri tazelemesi (`GET /api/projects/:id` ve `GET /api/projects/:id/tasks`) + ~1 ms DOM yeniden çiziminden oluşur.

### 3.3 NFR Güvenlik, Güvenilirlik ve Kararlılık Özeti

| NFR Alanı | Doğrulama Yöntemi | Sonuç |
| --- | --- | :---: |
| **Güvenlik (`NFR-01`)** | `scrypt` parola hash, SHA-256 özetli 7 günlük `HttpOnly` oturum, hız sınırı (`429`), SVG/HTML dosya eklerinde `attachment` + CSP `sandbox` (`test/api.test.js`, `test/api2.test.js`, `test/security.test.js`) | **Geçti** |
| **Veri Bütünlüğü ve Yedekleme (`NFR-05`)** | Değiştirilemez aktivite akışı, `VACUUM INTO` günlük yedekleme + 14 günlük rotasyon + geri yükleme (`test/api.test.js`, `test/backup.test.js`) | **Geçti** |
| **Çalışma Zamanı Kararlılığı** | Canlı Render + yerel oturum boyunca konsol ve ağ izlemesi: **0** JS istisnası, **0** beklenmeyen HTTP `5xx` (Render uyku sonrası ilk soğuk uyanma `503` hariç) | **Geçti** |
| **Görsel Kararlılık ve Erişilebilirlik** | CLS `0.00`; `:focus-visible { outline: 2px solid #6366f1; outline-offset: 2px; }` (`PR #18`) | **Geçti** |

---

## 4. Final Regresyon Kontrolü — Önceki 4 Duman Testi Bulgusu (`SCRUM-49` / `PR #17`)

13.12.2026 tarihli ilk duman testinde raporlanan 4 küçük bulgunun tamamı `PR #17` ile giderilmiş ve 17.12.2026 final regresyonunda canlı Render + yerel ortamda doğrulanmıştır:

| # | Önceki Bulgu (13.12.2026) | Yapılan Düzeltme (`PR #17`) | Otomatik Test | Canlı + Yerel Doğrulama |
| :---: | --- | --- | --- | :---: |
| **1** | Demo verisinde `^01.10` tarihinin sonraki yıla yuvarlanıp gecikmiş görev üretmemesi (`FR-04`) | `scripts/demo-data.js` gecikmiş görevi her çalıştırmada dünün tarihiyle oluşturur | `test/ui-rules.test.js` | **Çözüldü · Geçti** (`WEB77-4` ve `WEB56-4`: `2026-12-16`, `Gecikmiş` rozeti aktif) |
| **2** | `#/home` üzerindeki `Son bildirimler` kartının "Tümünü okundu işaretle" sonrası anında yenilenmemesi (`FR-13`) | `drawNotifPop` sonrası `state.view?.onNotify?.()` ile ana sayfa kartı anında yenilenir | E2E doğrulandı | **Çözüldü · Geçti** (`ayse@demo.com` `#/home`: `5 okunmamış` → `0`, sayfa yenilemesiz) |
| **3** | Çıkış işleminde konsolda fazladan 2× `GET /api/me 401` isteği oluşması (`FR-01`) | `goLogin()` ve `needsSessionCheck()` ile çıkış sonrası tekrar `/api/me` sorulmaz | `test/ui-rules.test.js` | **Çözüldü · Geçti** (3 hesapta çıkışta `0` ek `GET /api/me 401`) |
| **4** | İzleyici rolünde üst çubuktaki `⚡ Hızlı görev` düğmesinin görünür kalması (`FR-03`) | `canShowQuickTask()` ile yalnızca İzleyici rolündeki kullanıcıda düğme gizlenir | `test/ui-rules.test.js` | **Çözüldü · Geçti** (`veli@demo.com`: `#quick-task-btn` `#/home`, `#/projects` ve panoda DOM'da yok) |

---

## 5. Yeni Tasarım Sistemi (`PR #18`) ve Responsive UI Kontrolü

### 5.1 Yeni Tasarım Sistemi Doğrulaması (`PR #18` / `docs/TASARIM.md`)
Yerel `develop` dalında (`public/style.css`) tüm `TASARIM.md` görsel iyileştirmeleri doğrulandı (**Geçti**):
- **Slate + Indigo renk paleti:** Açık tema (`--bg: #f8fafc`, `--surface-2: #f1f5f9`, `--border: #e2e8f0`, `--accent: #4f46e5`, `--danger: #be123c`) ve koyu tema (`--bg: #0f172a`, `--surface: #202c40`, `--accent: #6366f1`, `scrollbar-color`).
- **Kanban sütun durum noktaları (`.col-head::before`, `8×8 px`):** `Yapılacak` (`#94a3b8`), `Devam Ediyor` (`#6366f1`), `Test (QA)` (`#d97706`), `Tamamlandı` (`#10b981`).
- **Kart, modal ve erişilebilirlik:** `.card-foot` üst çizgisi, kart hover gölgesi, görev modalı sağ `.side` panel kutusu (`--surface-2` + kenarlık) ve `:focus-visible` (`2px solid #6366f1`).

### 5.2 Responsive Ölçüm Tablosu (`1440 px`, `1024 px`, `375 px`)

| Çözünürlük | Ekran | `innerWidth` | `docScrollWidth` | Yatay Taşma | Durum | Gözlenen Etki |
| --- | --- | :---: | :---: | :---: | :---: | --- |
| **`1440×900`** *(Hedef masaüstü)* | `#/home`, Pano, Görev Modalı, Yönetici Panosu | `1440` | `1440` *(Pano/Modal)* / `1425` *(Yönetici)* | **0 px** | **Geçti** | Tüm 4 sütun, üst çubuk düğmeleri (`Çıkış`, `✎ Düzenle`), 2 sütunlu modal (`530px 280px`) ve grafikler taşmasız sığıyor. |
| **`1024×768`** *(Küçük dizüstü)* | `#/home`, Pano, Yönetici Panosu | `1024` | `1100` | **+76 px** | **Kısmi (Masaüstü Kısıtı)** | `body { min-width: 1100px; }` (`public/style.css:22`) nedeniyle üst çubuktaki `Çıkış`, `✎ Düzenle` ve Pano sağ düğmeleri 76 px taşıyor. Sabit konumlu görev modalı (`880 px`) kendi içinde taşmıyor (`0 px`). |
| **`375×812`** *(Mobil)* | `#/home`, Pano, Yönetici Panosu | `375` | `1100` | **+725 px** | **Kapsam Dışı (Masaüstü Kısıtı)** | `@media` kırılımı bulunmadığından üst çubuk öğeleri, sekmeler ve tablolar sağa taşıyor; panoda çift yatay kaydırma oluşuyor. |
| **`375×812`** *(Mobil)* | Görev Detay Modalı | `375` | `1100` *(modal `305→440`)* | **+135 px (modal)** | **Kapsam Dışı (Masaüstü Kısıtı)** | `.modal-body { grid-template-columns: 1fr 280px; }` tek sütuna dönmediğinden sol alan `114 px`'e sıkışıyor ve sağ `.side` paneli kesiliyor. |

---

## 6. Yayın Öncesi Notlar (Engelleyici Olmayan)

1. **Canlı Render — `develop → main` Eşitleme Hatırlatması:** `render.yaml` yapılandırması `main` dalını dağıttığından `https://binary-1001.onrender.com` üzerinde şu an `PR #18` (`public/style.css` yeni tasarım sistemi), `PR #20` ve `PR #21` öncesindeki `main` dalı çalışmaktadır (`--bg: #f4f5f8`, sütun noktaları yok). Bu PR birleştikten sonra yapılacak final `develop → main` birleştirmesiyle `PR #18` yeni arayüzü otomatik olarak canlıya geçecektir.
2. **Masaüstü Çalışma Ortamı Kısıtı (`≥1280 px`):** [OZELLIKLER.md](OZELLIKLER.md) gereği mevcut sürüm yalnızca masaüstü Türkçe web arayüzünü (`≥1280 px`) hedefler ve `1440×900` çözünürlükte `0 px` taşma ile kusursuz çalışır. Tablet/mobil (`1024 px` / `375 px`) uyumluluğu için [UI-IYILESTIRME-LISTESI.md](UI-IYILESTIRME-LISTESI.md) Madde 1 (`min-width: 1100px` kaldırılması ve `@media` kuralları) sonraki sürüm iyileştirmesi olarak takip edilebilir.
3. **Canlı Ortam Temizliği:** E2E ve NFR testleri için canlı Render'da oluşturulan geçici `Final E2E Test` (`E2E99`) projesi test sonunda silinmiş; canlı demo ortamı yalnızca varsayılan `Web Sitesi` (`WEB77`) projesiyle temiz bırakılmıştır.
