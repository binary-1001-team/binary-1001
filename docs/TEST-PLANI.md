# Test Planı (SCRUM-24)

Sorumlu: Zeki Can Karadeniz · Kapsam: FR-01 (kayıt/giriş), FR-02 (proje) ve genel test süreci

## 1. Amaç
Bir kişinin değişikliği başkasının işini bozmasın. Otomatik testler her PR'da çalışır; kırmızıysa birleştirilmez.

## 2. Araçlar
| Ne | Araç |
|---|---|
| Birim + entegrasyon (API) | Node.js yerleşik `node:test` + `node:assert/strict` + `fetch` (dış bağımlılık yok) |
| Çalıştırma | `npm test` → `node --no-warnings --test "test/*.test.js"` |
| CI | `.github/workflows/ci.yml` (her PR ve main/develop push) |
| Tarayıcı E2E (ileride, gerekirse) | Playwright |

Testler `createApp({ dbPath: ':memory:' })` ile bellek içi veritabanında çalışır; gerçek veriye dokunmaz.

## 3. Neyi otomatik, neyi elle test ederiz
| Otomatik (`test/`) | Elle (tarayıcı) |
|---|---|
| Ayrıştırıcı (`parser.test.js`), rapor hesapları (`reports.test.js`) — birim | Arayüz görünümü, sürükle-bırak hissi |
| API: durum kodları, yetki (403), doğrulama (400/409), veri kaydı (`api*.test.js`, `auth-project.test.js`) — entegrasyon | Ctrl+K komut satırı kullanımı, canlı önizleme |
| Güvenlik: şifre hash, SVG/HTML satır içi sunulmaz | Farklı ekran boyutu (≥1280 px) kontrolü |

## 4. Testler ne zaman çalışır
1. Geliştirici PR açmadan önce yerelde `npm test`.
2. Her PR'da ve `main`/`develop` push'unda CI otomatik.
3. Release öncesi: elle duman testi (bölüm 7).

## 5. Hata kaydı kuralı (Jira Bug)
Zorunlu alanlar; biri eksikse Bug "Hazır" sayılmaz:
1. **Başlık** — kısa ve net ("Kayıt: 7 karakterlik şifre kabul ediliyor")
2. **Hatayı oluşturma adımları** — numaralı
3. **Beklenen sonuç**
4. **Gerçekleşen sonuç**
5. **Ekran görüntüsü** (varsa log/ortam: tarayıcı, işletim sistemi, sürüm)

Uygulamadaki `/sablon:bug` şablonu aynı alanları içerir.

## 6. Senaryo tabloları

Gerçek davranış: kayıt/giriş/proje oluşturma başarıda `200` döner (201 değil); oturum `sid` HttpOnly çerezidir.

### FR-01 Kayıt / Giriş
| # | Senaryo | Adımlar | Beklenen sonuç | Otomatik test |
|---|---|---|---|---|
| 1.1 | Geçerli kayıt | `POST /api/register` ad, e-posta, 8+ karakter şifre | 200, kullanıcı döner, şifre/hash dönmez; ilk kullanıcı Yönetici | api.test, auth-project |
| 1.2 | Kısa şifre | Şifre 7 karakter | 400, kullanıcı oluşmaz | api.test, auth-project |
| 1.3 | Şifre sınırı | Şifre tam 8 karakter | 200 | auth-project |
| 1.4 | Geçersiz e-posta / eksik alan | e-posta `gecersiz`, boş ad, şifresiz | 400 | auth-project |
| 1.5 | Tekrar eden e-posta | Aynı e-posta (büyük/küçük harf farklı) | 409 | api.test |
| 1.6 | Başarılı giriş | `POST /api/login` doğru bilgi | 200, `sid` çerezi; `GET /api/me` kullanıcıyı döner | auth-project |
| 1.7 | Hatalı giriş | Yanlış şifre / kayıtsız e-posta | 401, ikisinde aynı genel mesaj | api.test |
| 1.8 | Girişsiz erişim | Çerezsiz `GET /api/projects`, `/api/me` | 401 | api.test, auth-project |
| 1.9 | Çıkış | `POST /api/logout` sonra `GET /api/projects` | 401 | auth-project |
| 1.10 | Şifre saklama | Veritabanındaki `pass_hash` | Düz metin yok (scrypt) | api.test (NFR-01) |
| 1.11 | Deneme sınırı | 1 dakikada 10+ giriş denemesi | 429 | **eksik** (öneri) |

### FR-02 Proje
| # | Senaryo | Adımlar | Beklenen sonuç | Otomatik test |
|---|---|---|---|---|
| 2.1 | Proje oluşturma | Yönetici `POST /api/projects` ad + kod | 200, kod büyük harf, 4 varsayılan sütun | auth-project |
| 2.2 | Yetkisiz oluşturma | Yönetici olmayan kullanıcı | 403 | api.test, auth-project |
| 2.3 | Geçersiz ad/kod | Boş ad, kod `1A` veya `A` | 400 | auth-project |
| 2.4 | Tekrar eden kod | Aynı kod ikinci kez | 409 | api.test, auth-project |
| 2.5 | Üye olmayan erişimi | Üye olmayan `GET /api/projects/:id` | 403; listede görünmez | api.test, auth-project |
| 2.6 | Olmayan proje | `GET/DELETE /api/projects/99999` | 404 | auth-project |
| 2.7 | Üye ekleme ve rol | Proje yöneticisi e-posta + rol ekler; üye ekleyemez | 200 / takım üyesi 403; bilinmeyen e-posta 404 | api.test |
| 2.8 | Rol değişikliği kaydı | Rol değiştir | Aktivitede "eski → yeni" | api.test |
| 2.9 | Proje silme | Yönetici siler; diğerleri | 200 + tüm veri temizlenir / 403 | api.test |

Not: Proje düzenleme (`PATCH /api/projects/:id`) uç noktası yok; kapsam dışı.

## 7. Elle duman testi (release öncesi)
Kayıt → giriş → proje oluştur → üye ekle → görev oluştur → sürükle → çıkış. Hata bulunursa bölüm 5 kuralıyla Bug açılır.

## 8. Bilinen sorun
`api2.test.js` içindeki "FR-07: dosya başına en fazla 10 MB" testi Windows'ta `ECONNRESET` ile düşebilir (sunucu büyük yüklemede bağlantıyı keser). CI (Ubuntu) üzerinde sonucu izlenmeli; Windows'ta kalırsa ayrı Bug açılır.

## 9. Bitti sayılma ölçütü
- Test planı ve hata kaydı kuralı ekiple paylaşıldı
- FR-01/FR-02 tabloları hazır
- Kayıt/giriş için ≥4 otomatik test var ve PR'da çalışıyor (şu an 11+)
