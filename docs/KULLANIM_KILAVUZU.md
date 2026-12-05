# Binary 1001 — Kurulum ve Kullanım Kılavuzu

Binary 1001, yazılım ekipleri için geliştirilmiş Jira benzeri bir proje yönetim uygulamasıdır. Harici `npm` paketi gerektirmez; Node.js’in yerleşik modülleri (`node:http`, `node:sqlite`, `node:crypto`) ile çalışır. Kanban panosu, Hızlı Komut Satırı (`Ctrl+K`), alan tabanlı Sorgu Dili, dosya ekleri, şablonlar, zaman takibi, Yönetici Panosu ve ilerleme raporlarını tek uygulamada sunar.

---

## İçindekiler

- [Bölüm 1: Kurulum ve İşletim Kılavuzu](#bölüm-1-kurulum-ve-işletim-kılavuzu)
  - [1.1 Sistem Gereksinimleri](#11-sistem-gereksinimleri)
  - [1.2 Sıfırdan Kurulum ve Çalıştırma](#12-sıfırdan-kurulum-ve-çalıştırma)
  - [1.3 Proje Klasör Mimarisi](#13-proje-klasör-mimarisi)
  - [1.4 Ortam Değişkenleri](#14-ortam-değişkenleri)
  - [1.5 Örnek (Demo) Verisi Yükleme](#15-örnek-demo-verisi-yükleme)
  - [1.6 Otomatik Testleri Çalıştırma](#16-otomatik-testleri-çalıştırma)
  - [1.7 Faz 1’den Faz 2’ye Yükseltme](#17-faz-1den-faz-2ye-yükseltme)
  - [1.8 Veritabanı, Yedekleme ve Geri Yükleme](#18-veritabanı-yedekleme-ve-geri-yükleme)
  - [1.9 Sorun Giderme](#19-sorun-giderme)
- [Bölüm 2: Kullanım Kılavuzu](#bölüm-2-kullanım-kılavuzu)
  - [2.1 Örnek Başlangıç Senaryosu (5 Dakikada Kullanım)](#21-örnek-başlangıç-senaryosu-5-dakikada-kullanım)
  - [2.2 Giriş, Kayıt ve Rol Yetki Matrisi](#22-giriş-kayıt-ve-rol-yetki-matrisi)
  - [2.3 Kişisel Ana Sayfa](#23-kişisel-ana-sayfa)
  - [2.4 Projeler ve Kanban Panosu](#24-projeler-ve-kanban-panosu)
  - [2.5 Sütun Özelleştirme](#25-sütun-özelleştirme)
  - [2.6 Hızlı Komut Satırı (Ctrl+K)](#26-hızlı-komut-satırı-ctrlk)
  - [2.7 Görev Detayı, Yorumlar, Dosya Ekleri ve Zaman Takibi](#27-görev-detayı-yorumlar-dosya-ekleri-ve-zaman-takibi)
  - [2.8 Görev Şablonları](#28-görev-şablonları)
  - [2.9 Gelişmiş Arama ve Sorgu Dili](#29-gelişmiş-arama-ve-sorgu-dili)
  - [2.10 Yönetici Panosu ve İlerleme Raporları](#210-yönetici-panosu-ve-ilerleme-raporları)
  - [2.11 Bildirimler ve Değiştirilemez Aktivite Akışı](#211-bildirimler-ve-değiştirilemez-aktivite-akışı)
  - [2.12 Klavye Kısayolları Özeti](#212-klavye-kısayolları-özeti)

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
  index.js     Sunucu başlangıç noktası (PORT, DB_PATH, TZ okur)
  app.js       HTTP yönlendirici, 51 API uç noktası, yetki matrisi, SSE ve yedekleme
  db.js        SQLite şeması (13 tablo) ve Faz 1 → Faz 2 otomatik veri geçişi
  reports.js   Burndown, haftalık tamamlama ve ortalama süre hesaplayıcıları
public/
  index.html   Tek sayfalık uygulama kabuğu
  app.js       Ana arayüz, yönlendirme, Kanban panosu, Ctrl+K komut paleti, arama
  phase2.js    Faz 2 modülleri (ekler, şablonlar, sütunlar, ana sayfa, sayaç, grafikler)
  style.css    Uygulama stilleri
shared/
  parser.js    Ön yüz ve arka uç tarafından ortak kullanılan komut + sorgu dili ayrıştırıcısı
scripts/
  demo-seed.js Örnek kullanıcılar, proje, görev, yorum ve ekleri yükleyen betik
test/
  parser.test.js, reports.test.js, api.test.js, api2.test.js
```

```mermaid
flowchart LR
  Browser["Tarayıcı (public/app.js + phase2.js)"] -->|REST JSON + SSE| Server["HTTP Sunucusu (server/app.js)"]
  Browser -.->|Aynı modül| Parser["shared/parser.js"]
  Server -->|Ayrıştırma| Parser
  Server -->|Hesaplama| Reports["server/reports.js"]
  Server -->|SQL| SQLite[("data/app.db")]
  Server -->|Dosyalar| Uploads["data/uploads/"]
```

---

## 1.4 Ortam Değişkenleri

| Değişken | Varsayılan | Açıklama |
| --- | --- | --- |
| `PORT` | `3000` | Sunucunun dinleyeceği TCP portu |
| `DB_PATH` | `data/app.db` | SQLite veritabanı dosyasının konumu (`:memory:` testler içindir) |
| `TZ` | `Europe/Istanbul` | Günlük tarih sınırları, 24 saat kala bildirimleri ve yedek adları için saat dilimi |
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

Ayrıştırıcı, rapor hesaplamaları ve tüm API kabul kriterlerini kapsayan 53 test bulunur:

```bash
npm test
```

Çalıştırılan dosyalar: `test/parser.test.js`, `test/reports.test.js`, `test/api.test.js`, `test/api2.test.js`. Pull Request açmadan önce testlerin çalıştırılması zorunludur.

---

## 1.7 Faz 1’den Faz 2’ye Yükseltme

1. Yeni sürümü ayrı bir klasöre indirin.
2. Eski sürümdeki `data/` klasörünü yeni klasörün içine kopyalayın.
3. Yeni klasörde `npm start` çalıştırın.

`server/db.js` içindeki `openDb()` veritabanı sürümünü (`PRAGMA user_version`) kontrol eder; Faz 2 tablolarını (`attachments`, `templates`, `time_entries`, `user_prefs`, `task_events`) oluşturur ve mevcut görevlerin zaman damgalarından raporlar için geçmiş olaylarını otomatik doldurur.

---

## 1.8 Veritabanı, Yedekleme ve Geri Yükleme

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
| Girişte 429 hatası | 1 dakikada 10 hatalı deneme aşıldı | 60 saniye bekleyip tekrar deneyin |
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
6. Karta tıklayıp detay penceresinden **Başlat** ile zaman sayacı açın, yorumda `@mehmet` yazıp `Ctrl+Enter` ile gönderin ve bir ekran görüntüsünü `Ctrl+V` ile yapıştırın.
7. **Yönetici Panosu** sekmesinden ekip iş yükünü, riskli görevleri ve **Burndown** grafiğini inceleyin.

---

## 2.2 Giriş, Kayıt ve Rol Yetki Matrisi

- **Kayıt Kuralları:** Ad Soyad (1–80 karakter), benzersiz e-posta ve en az 8 karakterli şifre gerekir.
- **Kullanıcı Adı (`@handle`):** Adın ilk kelimesinden Türkçe karakterler sadeleştirilerek otomatik oluşturulur (örn. *Ayşe Demir* → `@ayse`).
- **Yetki Matrisi:** Hem arayüzde hem sunucuda zorlanır:

| İşlem | Yönetici | Proje Yöneticisi | Takım Üyesi | İzleyici |
| --- | :---: | :---: | :---: | :---: |
| Proje oluşturma / silme | ✓ | — | — | — |
| Üye davet etme, rol atama | ✓ | ✓ | — | — |
| Kanban sütunlarını düzenleme | ✓ | ✓ | — | — |
| Görev oluşturma ve düzenleme | ✓ | ✓ | ✓ | — |
| Görev silme | ✓ | ✓ | Yalnızca kendi açtığı | — |
| Görev durumunu değiştirme | ✓ | ✓ | ✓ | — |
| Yorum, dosya eki, şablon, zaman ekleme | ✓ | ✓ | ✓ | — |
| Yönetici Panosu ve Raporlar | ✓ | ✓ | — | ✓ |
| Projeyi görüntüleme ve arama | ✓ | ✓ | ✓ | ✓ |

---

## 2.3 Kişisel Ana Sayfa

Üst menüdeki **Ana sayfa** (`#/home`), üye olduğunuz tüm projelerdeki görevleri birleştirir:
- **Bana Atanan Görevler:** Tüm projelerdeki tamamlanmamış açık görevleriniz.
- **Son Tarihi Yaklaşanlar:** Önümüzdeki 7 gün içinde teslimi yaklaşan veya gecikmiş görevleriniz.
- **Bildirimler:** Son bildirimler ve okunmamış sayısı.
- **Özelleştirme:** Düzenle modundan yeni panel (ör. herhangi bir projedeki **Kayıtlı Sorgu**) ekleyebilir, panelleri sıralayabilir veya kaldırabilirsiniz (en fazla 12 panel; kullanıcıya özel saklanır).

---

## 2.4 Projeler ve Kanban Panosu

- **Etiket Filtreleme:** Görev kartı üzerindeki renkli etikete **tek tıklayarak** panoyu o etikete göre filtreleyebilirsiniz; aynı etikete tekrar tıklayarak veya üstteki filtre rozetinden filtreyi kaldırabilirsiniz.
- **Sürükle-Bırak ve Canlı Eşzamanlama:** Kartları sütunlar arası veya sütun içi sürükleyerek sırayı ve durumu değiştirebilirsiniz. Tüm ekip arkadaşlarının ekranları SSE üzerinden otomatik güncellenir.
- **Gecikme Göstergesi:** Son tarihi bugünden önce olan ve "Tamamlanan" sütununda bulunmayan görevler kart üzerinde gecikmiş olarak vurgulanır.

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

- **Görev Düzenleme:** Başlık, açıklama, sütun, atanan kişi, öncelik, son tarih, tahmini süre ve etiketler görev penceresinden güncellenir.
- **Yorumlar (`@mention`):** Yorum yazarken `@` ile proje üyelerinden bahsedebilirsiniz (`Ctrl+Enter` ile gönderilir). Kendi yorumunuzu düzenleyebilir (yanında *(düzenlendi)* etiketi görünür) veya silebilirsiniz.
- **Dosya Ekleri:**
  - Görev penceresinden dosya seçerek, **sürükle-bırak** yaparak veya **`Ctrl+V` ile panodaki ekran görüntüsünü yapıştırarak** yükleyebilirsiniz (maks. **10 MB/dosya**).
  - `PNG`, `JPEG`, `GIF`, `WebP` dosyaları küçük resim önizlemeli ve büyütülebilir olarak; diğer tüm dosyalar (log, PDF, SVG vb.) güvenlik için yalnızca indirilebilir olarak sunulur.
- **Zaman Takibi:**
  - **Canlı Sayaç:** Görev içinden başlatılır; kullanıcı başına aynı anda **en fazla 1 sayaç** çalışır. Başka görevde sayaç açıksa geçiş onayı sorulur. Çalışan sayaç üst çubukta her zaman görünür.
  - **Elle Süre Ekleme:** `1s30d`, `45d`, `2s` gibi değerler, geçmiş/bugün tarihi ve not ile eklenir (tek kayıtta en fazla 24 saat; gelecek tarih girilemez).
  - Harcanan süre tahmini süreyi aştığında görev kartında ve Yönetici Panosu iş yükünde uyarı gösterilir.

---

## 2.8 Görev Şablonları

**Şablonlar** sekmesinden yönetilir:
- **Hazır `Hata (Bug) Raporu` (`/sablon:bug`):** Tarayıcı, İşletim sistemi, Sürüm, Yeniden üretme adımları\*, Beklenen sonuç, Gerçekleşen sonuç\* alanlarından oluşur ve göreve dönüştürülürken düzenli Markdown başlıklarına çevrilir.
- **Özel Şablonlar:** Sıfırdan oluşturulabilir veya mevcut bir görevden **Şablon olarak kaydet** ile üretilebilir (proje başına en fazla 50 şablon; adında boşluk olamaz, yalnızca harf/rakam/`_`/`-` kullanılabilir).
- **Komutla Birlikte Kullanım:** `Ctrl+K` ile `Ödeme hatası @ayse !acil /sablon:bug` yazıldığında şablon formu başlık, atanan ve öncelik dolu açılır.

---

## 2.9 Gelişmiş Arama ve Sorgu Dili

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

*(Not: Ayrıştırıcı `surum` alanını da söz dizimi olarak tanır ancak Faz 2 görevlerinde sürüm alanı henüz kullanılmamaktadır.)*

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

## 2.10 Yönetici Panosu ve İlerleme Raporları

`Yönetici`, `Proje Yöneticisi` ve `İzleyici` rolleri **Yönetici Panosu** sekmesini görür:
- **Özet Kartları:** Genel ilerleme yüzdesi, sütun dağılımı, kişi iş yükü (açık görev, tahmini/harcanan süre), öncelik dağılımı, riskli görevler (yetkili roller satır içinde atanan ve son tarih değiştirebilir) ve son 10 aktivite.
- **Filtreler:** Etiket, kişi ve oluşturulma tarih aralığı seçilebilir; kart/grafik öğelerine tıklayarak filtrelenmiş görev listesine geçilebilir.
- **İlerleme Raporları (en fazla 366 günlük aralık):**
  - **Burndown:** Gün sonu kalan ve tamamlanan görev sayısı.
  - **Haftalık Tamamlanan:** Pazartesi başlayan haftalarda tamamlanan tekil görev sayısı.
  - **Ortalama Tamamlanma Süresi:** Görevin son kez "Devam Ediyor" türüne girişinden "Tamamlandı" türüne girişine kadar geçen süre ("Devam Ediyor"a hiç uğramadan tamamlanan görevler hariç tutulur ve sayısı belirtilir).
  - Tüm grafiklerin altında **Tablo olarak göster** görünümü bulunur.

---

## 2.11 Bildirimler ve Değiştirilemez Aktivite Akışı

- **Bildirimler (🔔):** Görev atama, yorumda `@mention`, izlenen görevde durum değişimi ve son tarihe 24 saatten az kalma (son gün boyunca) durumlarında bildirim oluşur; tek tek veya **Tümünü okundu say** ile yönetilir.
- **Aktivite Akışı:** Tüm görev, üye/rol, sütun, şablon, dosya ve zaman değişikliklerini eski → yeni değerleriyle saklar. **Aktivite kayıtları değiştirilemez ve silinemez.**

---

## 2.12 Klavye Kısayolları Özeti

| Kısayol | Kapsam | İşlev |
| --- | --- | --- |
| `Ctrl+K` / `Cmd+K` | Genel | Hızlı görev komut satırını açar |
| `Esc` | Açık modal / komut satırı | Komut satırını veya görev/görsel penceresini kapatır |
| `Ctrl+Enter` / `Cmd+Enter` | Görev yorum kutusu | Yorumu gönderir |
| `Ctrl+V` / `Cmd+V` | Görev detay penceresi | Panodaki görseli dosya eki olarak yükler |
| `↑` / `↓`, `Enter` / `Tab` | `@` veya `#` otomatik tamamlama | Listeden kullanıcı veya etiket seçer |
| `Enter` | Elle süre girişi | Zaman kaydını ekler |
