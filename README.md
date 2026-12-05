# Binary 1001 – Proje Yönetim Uygulaması

Yazılım ekipleri için Jira benzeri bir proje yönetim uygulaması. Kanban panosu, alt görevler ve görev bağımlılıkları, etiketler, yorumlar, bildirimler, süre takibi ve yönetici panosu içerir.

**Özgünlük noktaları:**

- **Hızlı komut satırı:** `Ctrl+K` ile tek satırda görev açma, ör. `Login hatası @ayse #bug !yuksek ^cuma ~2s`
- **Sorgu dili:** `atanan = ben() AND durum != Tamamlandı` gibi alan tabanlı arama

İkisi aynı ayrıştırıcıyı (`shared/parser.js`) paylaşır.

## Hızlı başlangıç

Gerekli: **Node.js 22.13 veya üstü**. Başka kurulum gerekmez; veritabanı (SQLite) Node'un içinde gelir.

```bash
npm start          # uygulama: http://localhost:3000
npm run demo       # (başka terminalde) örnek kullanıcı, proje ve görev ekler
npm test           # tüm testleri çalıştırır
```

Demo girişi: `yonetici@demo.com` / `demo12345`

Veritabanı ilk çalıştırmada `data/` klasöründe kendiliğinden oluşur. Bu klasör depoya gönderilmez.

## Klasör yapısı

```
server/      arka uç: API, yetkiler, veritabanı şeması, raporlar
public/      ön yüz: tek sayfalık arayüz
shared/      komut satırı ve sorgu dili ayrıştırıcısı (ön yüz ve arka uç ortak)
test/        otomatik testler
scripts/     demo verisi yükleme
docs/        özellik listesi, API dokümantasyonu ve kullanım kılavuzu
```

- Özellik listesi ve tasarım kararları: [docs/OZELLIKLER.md](docs/OZELLIKLER.md)
- API dokümantasyonu: [docs/API.md](docs/API.md)
- Kurulum ve kullanım kılavuzu: [docs/KULLANIM_KILAVUZU.md](docs/KULLANIM_KILAVUZU.md)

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
