# Binary 1001 – Proje Yönetim Uygulaması (v3.0)

Yazılım ekipleri için geliştirilmiş, sıfır harici bağımlılıklı (Node.js yerleşik `node:http`, `node:sqlite`, `node:crypto`) Jira benzeri proje yönetim uygulaması. Kanban panosu, alt görevler ve görev bağımlılıkları (`FR-09`), Odak Modu (`FR-20`), etiketler, yorumlar (`@mention`), dosya ekleri, şablonlar, bildirimler, süre takibi ve yönetici panosu/ilerleme raporlarını tek uygulamada sunar.

## Canlı Demo (Render)

- **Canlı Adres:** https://binary-1001.onrender.com
- **Sağlık Kontrolü:** https://binary-1001.onrender.com/api/health → `200 OK` (`status: ok`, `db: ok`)
- **Demo Giriş Bilgileri (`AUTO_SEED_DEMO=1`):**
  - `yonetici@demo.com` (Yönetici)
  - `ayse@demo.com` (Takım Üyesi · `@ayse`)
  - `mehmet@demo.com` (Proje Yöneticisi · `@mehmet`)
  - `veli@demo.com` (İzleyici · `@veli`)
  - **Şifre (tümü için):** `demo12345`

## Öne Çıkan Özellikler ve Özgünlük Noktaları

- **Hızlı komut satırı (`Ctrl+K`):** Tek satırda görev açma — ör. `Login hatası @ayse #bug !yuksek ^cuma ~2s` (otomatik tamamlama ve canlı önizleme)
- **Alan tabanlı sorgu dili:** `atanan = ben() AND durum != Tamamlandı ORDER BY sonTarih ASC` gibi sorgular ve kayıtlı sorgular (`shared/parser.js` ön yüz ve arka uçta ortak kullanılır)
- **Kanban Panosu ve Canlı Eşzamanlama (SSE):** Sürükle-bırak kart yönetimi, özelleştirilebilir sütunlar, alt görev sayacı ve `⏳ Engelli` bağımlılık rozetleri
- **Alt Görevler ve Görev Bağımlılıkları (`FR-09`):** Görev içi kontrol listeleri, ön koşul görevleri ve döngüsel bağımlılık (`A → B → A`) engellemesi
- **Odak Modu (`FR-20`):** Görev detayında **🎯 Odak modu** ile dikkat dağıtıcıları gizleyen tam ekran çalışma görünümü (`Esc` ile çıkış)
- **Zaman Takibi ve Raporlar:** Canlı sayaç, elle süre girişi, Yönetici Panosu, Burndown, haftalık tamamlama ve ortalama tamamlanma süresi grafikleri
- **Güvenlik ve Otomatik Yedekleme:** `scrypt` parola özetleme, veritabanında SHA-256 ile özetlenmiş 7 günlük oturumlar, 6 saatte bir `VACUUM INTO` SQLite yedeği

## Ekran Görüntüleri

| Kişisel Ana Sayfa | Kanban Panosu |
| :---: | :---: |
| ![Kişisel Ana Sayfa](docs/screenshots/01-ana-sayfa.png) | ![Kanban Panosu](docs/screenshots/02-kanban-panosu.png) |

| Hızlı Komut Satırı (`Ctrl+K`) | Görev Detayı (Alt Görev & Bağımlılıklar) |
| :---: | :---: |
| ![Hızlı Komut Satırı](docs/screenshots/03-hizli-komut.png) | ![Görev Detayı](docs/screenshots/04-gorev-detay.png) |

| Odak Modu (`FR-20`) | Yönetici Panosu ve Raporlar |
| :---: | :---: |
| ![Odak Modu](docs/screenshots/05-odak-modu.png) | ![Yönetici Panosu ve Raporlar](docs/screenshots/06-yonetici-panosu.png) |

## Hızlı Başlangıç

Gerekli: **Node.js 22.13 veya üstü**. Başka kurulum gerekmez (`npm install` gerektirmez); SQLite (`node:sqlite`) Node.js içinde yerleşik gelir.

```bash
npm start          # uygulama: http://localhost:3000
npm run demo       # (başka terminalde) örnek kullanıcı, proje ve görev ekler
npm test           # 82 otomatik testi çalıştırır
```

İlk çalıştırmada veritabanı `data/app.db` konumunda kendiliğinden oluşur (`AUTO_SEED_DEMO=1` ile açılışta boş veritabanına demo verisi otomatik yüklenebilir). `data/` klasörü depoya gönderilmez.

## Klasör Yapısı ve Dokümantasyon

```text
server/      arka uç: HTTP yönlendirici (59 uç nokta), yetkiler, SQLite şeması, raporlar
public/      ön yüz: tek sayfalık arayüz (Kanban, Odak Modu, Ctrl+K, grafikler)
shared/      komut satırı, sorgu dili ayrıştırıcısı ve arayüz kuralları (ortak)
test/        82 otomatik test (birim, API, güvenlik, yedekleme, sağlık, yayın)
scripts/     demo verisi yükleme
docs/        kapsamlı dokümantasyon ve ekran görüntüleri
```

- Kurulum ve kullanım kılavuzu (v3.0): [docs/KULLANIM_KILAVUZU.md](docs/KULLANIM_KILAVUZU.md)
- Kapsamlı API dokümantasyonu (v3.0): [docs/API.md](docs/API.md)
- Özellik listesi ve tasarım kararları: [docs/OZELLIKLER.md](docs/OZELLIKLER.md)
- Gereksinim doğrulama matrisi: [docs/DOGRULAMA-MATRISI.md](docs/DOGRULAMA-MATRISI.md)
- Yedekleme ve veritabanı notları: [docs/YEDEKLEME-VE-VERITABANI.md](docs/YEDEKLEME-VE-VERITABANI.md)

## Ekip

| Kişi | Rol |
| --- | --- |
| Yahya Ali Ahmed | Proje Yöneticisi, DevOps |
| Ferhat İnal | Scrum Master, Arka uç |
| Berat Işık | Müşteri Temsilcisi |
| Yunusemre Mutlu | Arka uç |
| Zeki Can Karadeniz | Test |
| Baran Özbey | Dokümantasyon, Arka uç |
| Baran Can Odlyurt | Raporlama |
| Hakan Gürsoy | Veritabanı |
| Kaan Gectin | UI/UX Tasarım |
| Harun Özarslan | Ön yüz |

Görev takibi: Jira projesi **Binary 1001 (SCRUM)**

## Katkı

Dal açma, commit, Pull Request ve yapay zeka kuralları: [CONTRIBUTING.md](CONTRIBUTING.md)
