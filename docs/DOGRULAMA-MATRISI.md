# Gereksinim Doğrulama Matrisi (SCRUM-58)

Sorumlu: Zeki Can Karadeniz · Kapsam: **FR-01 – FR-19** (12 Must + 6 Should + 1 Faz 3)

Bu belge, uygulamada çalışır durumda olan **12 Must** (`FR-01`–`FR-06`, `FR-10`, `FR-12`–`FR-16`), **6 Should** (`FR-07`, `FR-08`, `FR-11`, `FR-17`, `FR-18`, `FR-19`) ve **1 Faz 3** (`FR-09`) olmak üzere toplam **19 fonksiyonel gereksinimin** otomatik testler ve tarayıcı duman testi (smoke test) ile izlenebilirlik kanıtını sunar.

- **Test tarihi:** 13.12.2026
- **Otomatik testler:** `npm test` → **70 / 70 geçti** (7 test dosyası, 0 hata)
- **Tarayıcı duman testi:** `npm start` + `npm run demo` (`http://localhost:3000`), Google Chrome (`1440×900` masaüstü), `yonetici@demo.com`, `ayse@demo.com` ve `veli@demo.com` hesaplarıyla → **19 / 19 Geçti** (0 yakalanmamış JS hatası, 0 HTTP 5xx)
- **Kaynak belgeler:** `docs/OZELLIKLER.md`, `docs/TEST-PLANI.md`, `test/*.test.js`

---

## 1. Gereksinim Doğrulama Matrisi

| FR Kodu | Gereksinim | Otomatik Test Dosyası | Elle Deneme Sonucu (Geçti/Hata) | Not |
| --- | --- | --- | :---: | --- |
| **FR-01** | **Kayıt, giriş ve oturum güvenliği** *(Must)* — E-posta+şifre (scrypt, ≥8 karakter), tekrar eden e-posta engeli, genel hata mesajı, SHA-256 özetli 7 günlük oturum, çıkışta oturum sonlandırma | `test/api.test.js`, `test/auth-project.test.js`, `test/security.test.js` | Geçti | Ekran akışı: `#/login` giriş/kayıt sekmeleri. Hatalı şifrede `401` ve genel `"E-posta veya şifre hatalı"` mesajı doğrulandı; 3 demo hesapla giriş ve **Çıkış** sorunsuz çalıştı. *(Küçük not: çıkışta konsolda 2 kez `GET /api/me 401` oluşuyor; işlevsel etkisi yok.)* |
| **FR-02** | **Proje oluşturma ve yönetimi** *(Must)* — Proje kodu (`WEB-12` görev numaralama), yalnızca Yönetici oluşturabilir/silebilir, varsayılan 4 sütun, üye olmayan erişemez | `test/api.test.js`, `test/auth-project.test.js`, `test/api2.test.js` | Geçti | Ekran akışı: `#/projects`. Yönetici hesabında **Yeni proje** formu, demo proje (`Web Sitesi` / `WEB66`, 4 sütun) ve **Projeyi sil** göründü; Takım Üyesi ve İzleyici hesaplarında proje oluşturma/silme gizlendi. |
| **FR-03** | **Üye davet ve rol yetki matrisi** *(Must)* — Proje içi roller (Yönetici, Proje Yöneticisi, Takım Üyesi, İzleyici), yetkilerin sunucuda (`403`) ve arayüzde zorlanması, görev silme yetkisi, rol değişikliği aktivitesi | `test/api.test.js`, `test/api2.test.js`, `test/api3.test.js` | Geçti | Ekran akışı: **Üyeler** sekmesi ve rol bazlı gezinti. 4 demo üye, rol seçiciler ve yetki matrisi tablosu doğrulandı. Takım Üyesi için **Yönetici Panosu** / **⚙ Sütunlar** gizli; İzleyici tamamen salt okunur. *(Küçük not: İzleyici için üst çubukta `⚡ Hızlı görev` düğmesi görünüyor ancak tıklandığında/Ctrl+K ile yetki uyarısıyla engelleniyor.)* |
| **FR-04** | **Görev kartı oluşturma ve düzenleme** *(Must)* — Yalnızca başlık zorunlu; başlık, açıklama, atanan, öncelik, son tarih, tahmini süre ve gecikmiş görev işaretlemesi | `test/api.test.js` | Geçti | Ekran akışı: Pano `+ Görev ekle` → görev detay modalı. Yalnızca başlıkla görev açıldı (`WEB66-7`), alanlar düzenlenip kaydedildi; geçmiş tarih (`2026-12-01`) verilince `Gecikmiş` rozeti ve kırmızı kenarlık kart, modal ve riskli listede göründü. |
| **FR-05** | **Renkli çoklu etiketler ve tek tıkla filtre** *(Must)* — Görevlere birden fazla renkli etiket (renk + ad), etikete tek tıklamayla filtreleme ve filtreyi kaldırma | `test/api.test.js` | Geçti | Ekran akışı: Kanban kartı etiket rozeti. `#bug` etiketine tek tıkla pano yalnızca ilgili kartlara filtrelendi, sütun sayıları güncellendi ve `✕ Filtreyi kaldır` ile tüm kartlar geri geldi. |
| **FR-06** | **Hızlı komut satırı (`Ctrl+K`)** *(Must)* — `@kişi #etiket !öncelik ^tarih ~süre /sablon:` ayrıştırma, canlı önizleme, otomatik tamamlama, tanınmayan kullanıcı/yeni etiket uyarısı | `test/parser.test.js`, `test/api.test.js`, `test/api2.test.js` | Geçti | Ekran akışı: `Ctrl+K` modalı. `Duman testi görevi @ayse #bug !yuksek ^cuma ~2s` canlı önizleme rozetleriyle ayrışıp `Enter` ile panoda oluştu (`WEB66-8`). `@olmayankisi` için satır içi uyarı + `422` ile görev engellendi; `Esc` modalı kapattı. |
| **FR-07** | **Dosya ekleri ve güvenli önizleme** *(Should — Faz 2)* — Dosya seçici, sürükle-bırak veya `Ctrl+V` (≤10 MB); görsellerde küçük resim/büyütme, diğer dosyalar (log/SVG/HTML) yalnızca indirme; ekleyen/yönetici silme | `test/api2.test.js` | Geçti | Ekran akışı: Görev detay penceresi `EKLER` bölümü. `WEB66-1` üzerinde `hata-kaydi.log` (`83 B · Ayşe Demir`) indirme bağlantısı (`?download=1`), **Sil** düğmesi ve sürükle-bırak / `Ctrl+V` (maks. 10 MB) yükleme alanı doğrulandı. |
| **FR-08** | **Görev şablonları** *(Should — Faz 2)* — Hazır Hata (Bug) Raporu (`/sablon:bug`, zorunlu alanlar), görevden veya sekmeden özel şablon kaydetme, `Ctrl+K` ile ön doldurmalı form | `test/api2.test.js`, `test/parser.test.js` | Geçti | Ekran akışı: **Şablonlar** sekmesi + `Ctrl+K` `/sablon:bug`. Hazır `Hata (Bug) Raporu` ve `toplanti` şablonları listelendi. `Örnek hata @ayse !acil /sablon:bug` formu ön doldurmalı açtı; boş zorunlu alan uyarısı verip doldurulunca `WEB66-9` görevini oluşturdu. |
| **FR-09** | **Alt görevler ve görev bağımlılıkları** *(Faz 3)* — Alt görev ekleme/tamamlama/silme ve kart sayacı (`tamamlanan/toplam`); aynı projede "beklediği görev" bağı, `⏳ Engelli` rozeti, kendine/yinelenen/döngüsel bağ engeli | `test/api3.test.js` | Geçti | Ekran akışı: Görev detayı `Alt görevler` ve `Beklediği görevler` + Kanban kartı. `WEB66-1` görevine 2 alt görev eklenip ilki işaretlendi (`1/2`, üstü çizili); tamamlanmamış `WEB66-6` bağı eklenince hem modalda hem Kanban kartında `1/2` ve `⏳ Engelli` rozetleri göründü. |
| **FR-10** | **Kanban panosu, sürükle-bırak ve canlı eşzamanlama (SSE)** *(Must)* — Kartları sütunlar arasında sürükleyip bırakma, anlık güncelleme, İzleyici taşıma engeli | `test/api.test.js` | Geçti | Ekran akışı: **Pano** sekmesi. 4 varsayılan sütun görüntülendi; `WEB66-2` (`Haftalık sprint sunumu`) kartı `Yapılacak` sütunundan `Devam Ediyor` sütununa sürüklenip bırakıldı, sütun sayaçları güncellendi ve sayfa yenilenince kalıcılığı doğrulandı. |
| **FR-11** | **Kanban sütun özelleştirme** *(Should — Faz 2)* — `⚙ Sütunlar` üzerinden ekleme, yeniden adlandırma, sıralama, tür değiştirme, görev aktararak silme; en az 2 sütun ve 1 Tamamlanan kuralı | `test/api2.test.js` | Geçti | Ekran akışı: Pano `⚙ Sütunlar` modalı. `Kod İncelemesi` (`Ara aşama`) eklendi ve otomatik olarak `Tamamlandı` sütunundan önceye yerleşti; ardından onay penceresiyle sorunsuz silindi. |
| **FR-12** | **Görev yorumları ve `@mention`** *(Must)* — Yorum ekleme, `@mention` desteği, kendi yorumunu düzenleme (`(düzenlendi)` etiketi) ve silme, İzleyici engeli | `test/api.test.js` | Geçti | Ekran akışı: Görev detayı `Yorumlar`. Mevcut demo yorumu doğrulandı; `@ayse` içeren yeni yorum eklendi, düzenlenince `(düzenlendi)` etiketi göründü ve düzenle/sil kontrolleri yalnızca kullanıcının kendi yorumunda açıldı. |
| **FR-13** | **Bildirim sistemi** *(Must)* — Atama, `@mention`, izlenen görev durum değişimi ve 24 saat kala bildirimi; okunmamış sayacı ve tümünü okundu işaretleme | `test/api.test.js` | Geçti | Ekran akışı: Üst çubuk 🔔 bildirim menüsü (`ayse@demo.com`). Okunmamış rozeti (`7`) ve `@ayse`/atama bildirimleri görüntülendi; **Tümünü okundu işaretle** (`POST /api/notifications/read-all`) rozeti `0` yaptı. *(Küçük not: `#/home` üzerindeki `Son bildirimler` kartı sayfa yenilenene kadar eski sayıyı tuttu.)* |
| **FR-14** | **Değiştirilemez aktivite akışı** *(Must)* — Durum, alan, rol, sütun, dosya ve süre değişikliklerinin `eski → yeni` kaydı; kayıtların düzenlenememesi/silinememesi (NFR-05) | `test/api.test.js`, `test/api2.test.js` | Geçti | Ekran akışı: Görev detayı `AKTİVİTE` ve proje `Aktivite` sekmesi. `Yapılacak → Devam Ediyor`, alan, yorum, dosya ve sayaç kayıtları kronolojik ve salt okunur (`Kayıtlar değiştirilemez ve silinemez.`) doğrulandı. |
| **FR-15** | **Gelişmiş arama, sorgu dili ve kayıtlı sorgular** *(Must)* — `AND OR NOT ( ) = != > < >= <= ~ IN BOS ORDER BY ben() bugun()`, hata konumu (`^`), serbest metin ve kayıtlı sorgular | `test/parser.test.js`, `test/api.test.js` | Geçti | Ekran akışı: **Arama** sekmesi. `etiket = #bug AND durum != Tamamlandı` 4 açık hatayı döndürdü; bozuk sorgu `atanan = @ayse AND (` konum `20` altında `^` ile sözdizimi hatası gösterdi; `Açık Hatalar` kaydedilip tek tıkla tekrar çalıştırıldı. |
| **FR-16** | **Yönetici Proje Panosu** *(Must)* — İlerleme %, durum/öncelik dağılımı, iş yükü, riskli görevler (satır içi atanan/tarih düzenleme), son 10 aktivite, filtreler; Takım Üyesi `403`, İzleyici salt okunur | `test/api.test.js`, `test/api2.test.js` | Geçti | Ekran akışı: **Yönetici Panosu** sekmesi. Tüm özet kartları doğrulandı; `Etiket = bug` filtresi tüm metrikleri güncelledi; riskli görevde satır içi atanan değişikliği kaydedilip iş yükü ve aktiviteyi anında güncelledi. Takım Üyesinde gizli, İzleyicide salt okunur. |
| **FR-17** | **Kişisel Ana Sayfa** *(Should — Faz 2)* — Projeler arası bana atananlar, yaklaşanlar, bildirimler ve kayıtlı sorgu panelleri; panel ekle/kaldır/sırala düzeninin kullanıcıya özel saklanması | `test/api2.test.js` | Geçti | Ekran akışı: `#/home`. Varsayılan 3 panel görüntülendi; `✎ Düzenle` modunda paneller sıralandı, kaldırılıp geri eklendi ve sayfa yenilendikten sonra özel düzenin korunduğu doğrulandı. |
| **FR-18** | **Zaman takibi (canlı sayaç ve elle süre)** *(Should — Faz 2)* — Kullanıcı başına tek aktif sayaç (ikincisinde geçiş onayı, üst çubuk göstergesi), elle süre girişi, tahmini süre aşım uyarısı | `test/api2.test.js` | Geçti | Ekran akışı: Görev detayı `Zaman takibi` + üst çubuk. `WEB66-1` sayacı başlatılıp üst çubukta aktığı görüldü; `WEB66-2`'de ikinci sayaç başlatılınca `409` ile geçiş onayı soruldu; sayaç durdurulup `30d` elle süre eklendi. `WEB66-4` kartında `Süre aşıldı` uyarısı doğrulandı. |
| **FR-19** | **İlerleme raporları** *(Should — Faz 2)* — Yönetici Panosu altında burndown, haftalık tamamlanan görev sayısı, ortalama tamamlanma süresi; tarih aralığı seçimi ve her grafiğin tablo karşılığı | `test/reports.test.js`, `test/api2.test.js` | Geçti | Ekran akışı: **Yönetici Panosu** → `İlerleme raporları`. Burndown, haftalık tamamlanan ve ortalama tamamlanma süresi grafikleri, hazır aralıklar (`Son 7/30/90 gün`), özel tarih filtresi ve her iki **Tablo olarak göster** görünümü doğrulandı. |

---

## 2. Otomatik Test Paketi Dağılımı (`npm test`)

`npm test` (`node --no-warnings --test "test/*.test.js"`) komutu bellek içi SQLite (`:memory:`) ile çalıştırılmış ve **70 / 70** test hatasız geçmiştir:

| Test Dosyası | Test Sayısı | Kapsadığı Gereksinimler |
| --- | :---: | --- |
| `test/parser.test.js` | 10 | `FR-06`, `FR-08` (komut ayrıştırma), `FR-15` (sorgu dili, operatörler, hata konumu) |
| `test/reports.test.js` | 7 | `FR-19` (burndown, hafta başlangıcı, haftalık tamamlanan, ortalama tamamlanma süresi) |
| `test/api.test.js` | 14 | `FR-01`–`FR-06`, `FR-10`, `FR-12`–`FR-16`, `NFR-01`, `NFR-05` |
| `test/api2.test.js` | 22 | `FR-02` (proje silme ek temizliği), `FR-03`, `FR-07`, `FR-08`, `FR-11`, `FR-14`, `FR-16`, `FR-17`, `FR-18`, `FR-19`, Faz 1→2 geçişi |
| `test/api3.test.js` | 3 | `FR-03` (yetki sınırları), `FR-09` (alt görevler, bağımlılıklar, çevrim engeli, kademeli silme) |
| `test/auth-project.test.js` | 7 | `FR-01`, `FR-02` (sınır değer ve doğrulama testleri) |
| `test/security.test.js` | 7 | `FR-01` (SHA-256 oturum özeti, 7 günlük TTL, çıkış izolasyonu, v2 veritabanı geçişi) |
| **Toplam** | **70** | **FR-01 – FR-19 (tam kapsama)** |

---

## 3. Tarayıcı Duman Testi Ana Akış Özeti

Uygulama `npm start` + `npm run demo` ile yerel ortamda açılıp aşağıdaki 6 ana akış ve yardımcı ekranlar Google Chrome (`1440×900`) üzerinden uçtan uca doğrulanmıştır:

1. **Giriş ve Çıkış (`FR-01`, `FR-03`):** Hatalı şifre uyarısı, `yonetici@demo.com` / `ayse@demo.com` / `veli@demo.com` oturum açma, rol bazlı arayüz kısıtları ve çıkış akışı geçti.
2. **Kanban Sürükle-Bırak ve Kart Akışları (`FR-04`, `FR-05`, `FR-09`, `FR-10`, `FR-11`):** Kart sürükle-bırak kalıcılığı, `#bug` etiket filtresi, alt görev/bağımlılık rozetleri (`1/2`, `⏳ Engelli`) ve `⚙ Sütunlar` ekle/sil akışı geçti.
3. **`Ctrl+K` Hızlı Komut Satırı ve Şablonlar (`FR-06`, `FR-08`):** Canlı önizleme ile tek satırda görev oluşturma, tanınmayan kullanıcı reddi ve `/sablon:bug` ön doldurmalı hata raporu formu geçti.
4. **Sorgu Dili ve Kayıtlı Sorgular (`FR-15`):** Geçerli sorgu filtreleme, hatalı sorguda `^` konum göstergesi ve kayıtlı sorgu oluşturma/çalıştırma geçti.
5. **Süre Sayacı ve Elle Süre (`FR-18`):** Canlı sayaç başlatma, üst çubuk göstergesi, ikinci sayaçta geçiş onayı, durdurma, elle süre ekleme ve `Süre aşıldı` göstergesi geçti.
6. **Yönetici Panosu, Raporlar, Ana Sayfa ve Bildirimler (`FR-12`, `FR-13`, `FR-14`, `FR-16`, `FR-17`, `FR-19`):** Pano metrikleri, etiket filtresi, riskli görev satır içi atama, Burndown/haftalık/ortalama süre grafikleri ve tablo görünümleri, kişiselleştirilebilir Ana Sayfa, yorum düzenleme ve bildirim okundu işaretleme geçti.

---

## 4. Duman Testinde Gözlenen Küçük İyileştirme Notları (Engelleyici Olmayan)

Tarayıcı duman testinde hiçbir gereksinimi bozan veya hata veren bir bulgu çıkmamıştır; 4 küçük gözlem aşağıdadır. **Durum (SCRUM-49): dördü de giderildi** — demo betiği gecikmiş görevi dünün tarihiyle oluşturur, `Tümünü okundu işaretle` ana sayfa kartını anında yeniler, çıkışta tek istek yapılır, İzleyici'ye `⚡ Hızlı görev` gösterilmez.

1. **Demo veri son tarihi (`scripts/demo-seed.js` / `FR-04`):** Demo betiğindeki `^01.10` yılsız tarih kuralı nedeniyle Aralık ayında çalıştırıldığında gelecek yıla (`2027-10-01`) yuvarlanmaktadır; bu nedenle ilk açılışta gecikmiş demo görevi görünmemektedir (`Gecikmiş` durumu geçmiş tarihli görev oluşturularak ayrıca doğrulandı).
2. **Ana sayfa bildirim kartı anlık yenileme (`FR-13`):** Üst çubuktaki bildirim menüsünden **Tümünü okundu işaretle** tıklandığında zil sayacı anında sıfırlanmakta (`7 → 0`), ancak `#/home` sayfasındaki `Son bildirimler` kartı sayfa yenilenene veya başka ekrana geçilene kadar eski okunmamış sayısını göstermektedir.
3. **Çıkışta yinelenen `/api/me` isteği (`FR-01`):** **Çıkış** düğmesine basıldığında tarayıcı konsolunda iki kez `GET /api/me` (`401`) isteği kaydedilmektedir; oturum kapatma akışını etkilememektedir.
4. **İzleyici için üst çubuk `⚡ Hızlı görev` düğmesi (`FR-03`):** İzleyici rolünde pano içindeki `+ Görev ekle` gizlenirken üst çubuktaki `⚡ Hızlı görev` düğmesi görünür kalmaktadır; tıklandığında yetki uyarısıyla görev oluşturma doğru biçimde engellenmektedir.
