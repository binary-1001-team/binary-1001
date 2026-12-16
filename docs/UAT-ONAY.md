# Canlı Sürüm Müşteri Kabul Testi ve Onay Belgesi (UAT)

**Uygulama:** Binary 1001 — Proje Yönetim Uygulaması (`v2.0.0`)  
**Canlı Yayın Adresi:** <https://binary-1001.onrender.com>  
**Test Tarihi:** 16.12.2026  
**Yedek Demo Videosu:** [`docs/demo-video.mp4`](demo-video.mp4) (`1440×900`, H.264 MP4, 3 dk 41 sn)  
**İlgili Belgeler:** [DOD-VE-DEMO.md](DOD-VE-DEMO.md) · [DOGRULAMA-MATRISI.md](DOGRULAMA-MATRISI.md) · [TEST-PLANI.md](TEST-PLANI.md) · [YEDEKLEME-VE-VERITABANI.md](YEDEKLEME-VE-VERITABANI.md)

---

## 1. Test Ortamı ve Ön Koşul Kontrolleri

Canlı sürüm kabul testleri, Render üzerinde yayında olan `main` dalı (`v2.0.0`) üzerinde gerçek tarayıcı (Google Chrome / Chromium `1440×900`, DevTools izleme açık) ve HTTP API doğrulamalarıyla uçtan uca yürütülmüştür.

| Kontrol | Yöntem | Gözlenen Sonuç | Durum |
| --- | --- | --- | :---: |
| **Canlı Sağlık Kontrolü** | `GET https://binary-1001.onrender.com/api/health` | HTTP `200 OK` · `{"status":"ok","db":"ok","version":"2.0.0"}` | **Geçti** |
| **Otomatik Test Paketi** | Yerel `npm test` (11 test dosyası, bellek içi SQLite) | **82 / 82** test geçti, 0 hata | **Geçti** |
| **Tarayıcı Konsol & Ağ Sağlığı** | Tüm UAT akışı boyunca `console.error`, JS istisnası ve HTTP `5xx` izlemesi | **0** konsol hatası · **0** yakalanmamış istisna · **0** HTTP `5xx` | **Geçti** |
| **Canlı Demo Veri Durumu** | `yonetici@demo.com`, `ayse@demo.com`, `veli@demo.com` | Varsayılan `Web Sitesi` (`WEB97`) projesi, 6 demo görevi ve 4 üyesi ile aktif | **Geçti** |

---

## 2. Canlı Sürüm Müşteri Kabul Senaryoları (`UAT-01` – `UAT-10`)

Canlı demo verisini bozmamak için proje oluşturma, sürükle-bırak, ek yükleme, bağımlılık ve silme testleri canlı sunucuda geçici bir UAT projesi üzerinde yürütülmüş; test sonunda geçici proje silinerek canlı demo ortamı temiz bırakılmıştır.

| UAT Kodu | Senaryo ve Kapsam (`FR`) | Uygulanan Adımlar | Gözlemlenen Sonuç | Durum |
| --- | --- | --- | --- | :---: |
| **UAT-01** | **Canlı Erişim ve Sağlık Kontrolü** | `GET /api/health` sorgulandı ve tarayıcıdan `#/login` açıldı. | `/api/health` `200 OK` (`db: "ok"`, `version: "2.0.0"`) döndü; giriş ekranı (`Proje Yönetimi`) hatasız yüklendi. | **Geçti** |
| **UAT-02** | **Kimlik Doğrulama ve Oturum Güvenliği** (`FR-01`) | Hatalı şifre ile giriş denendi; ardından `yonetici@demo.com` ile giriş yapıldı ve `POST /api/logout` sonrası `/api/me` sorgulandı. | Yanlış şifrede `401` ve `"E-posta veya şifre hatalı"` mesajı göründü; geçerli giriş `#/home` (`Ana Sayfa`) ekranını açtı; çıkış sonrası oturum çerezi `/api/me` isteğinde `401` döndü. | **Geçti** |
| **UAT-03** | **Proje Oluşturma ve Üye Daveti** (`FR-02`, `FR-03`) | `#/projects` üzerinden `UAT Kabul Testi Projesi` oluşturuldu; **Üyeler** sekmesinden `ayse@demo.com` (Takım Üyesi) ve `veli@demo.com` (İzleyici) davet edildi. | Proje 4 varsayılan sütunla (`Yapılacak`, `Devam Ediyor`, `Test (QA)`, `Tamamlandı`) açıldı; üyeler ve yetki matrisi tablosu doğru listelendi. | **Geçti** |
| **UAT-04** | **`Ctrl+K` Hızlı Komut, Şablonlar ve Etiket Filtresi** (`FR-05`, `FR-06`, `FR-08`) | `Ödeme API zaman aşımı @ayse #bug !yuksek ^yarin ~2s` komutu canlı önizleme ve yeni etiket onayıyla oluşturuldu; `/sablon:bug` formu doldurulup 2. görev eklendi; `#bug` etiketine tıklandı. | Canlı rozetler (`📝`, `👤 @ayse`, `🏷 #bug`, `△ Yüksek`, `📅`, `⏱ 2 sa`) ayrıştırıldı; `/sablon:bug` zorunlu alanlı formu çalıştı; `#bug` filtresi ve `✕ Filtreyi kaldır` doğrulandı. | **Geçti** |
| **UAT-05** | **Kanban Sürükle-Bırak ve Sütun Özelleştirme** (`FR-10`, `FR-11`) | İlk görev kartı `Yapılacak` sütunundan `Devam Ediyor` sütununa sürüklenip sayfa yenilendi; `⚙ Sütunlar` içinden `Kod İncelemesi` (`Ara aşama`) eklenip silindi. | Kart durumu sayfa yenileme (`Page.reload`) sonrasında `Devam Ediyor` sütununda kalıcı oldu; özel sütun ekleme ve silme sorunsuz çalıştı. | **Geçti** |
| **UAT-06** | **Alt Görevler, Bağımlılık ve Odak Modu** (`FR-09`, `FR-20`) | Görev penceresinde 2 alt görev eklenip 1'i işaretlendi; 2. göreve bağımlılık tanımlandı; **🎯 Odak modu** açılarak zaman sayacı başlatılıp durduruldu ve `Esc` ile çıkıldı. | `Alt görevler (1/2)` ve `⏳ Engelli` rozetleri göründü; Odak Modu tam ekranda yalnızca başlık, açıklama, alt görevler ve sayacı gösterdi; `Esc` görev penceresine döndürdü. | **Geçti** |
| **UAT-07** | **Dosya Ekleri Güvenliği, Zaman Takibi, Yorumlar ve Aktivite** (`FR-07`, `FR-12`, `FR-14`, `FR-18`) | Göreve `.log` ve `.svg` ekleri yüklendi; `30d` elle süre girildi; `@ayse` içeren yorum eklendi ve düzenlendi; **Aktivite** sekmesi incelendi. | Ek yükleme `200 OK`; `.svg` dosyası güvenlik gereği satır içi sunulmadı (`Content-Disposition: attachment`); `30 dk` ve `(düzenlendi)` etiketi göründü; aktivite akışının salt okunur (`Kayıtlar değiştirilemez ve silinemez.`) olduğu doğrulandı. | **Geçti** |
| **UAT-08** | **Sorgu Dili, Yönetici Panosu, Raporlar ve Kişisel Ana Sayfa** (`FR-15`, `FR-16`, `FR-17`, `FR-19`) | Bozuk sorgu (`atanan = @ayse AND (`) ve geçerli sorgu (`etiket = #bug AND durum != Tamamlandı`) çalıştırıldı; **Yönetici Panosu** ve `#/home` incelendi. | Bozuk sorguda `^` konum göstergesi çıktı; geçerli sorgu `2 görev bulundu` döndü; Yönetici Panosunda ilerleme, dağılımlar, SVG grafikler ve `Tablo olarak göster` açıldı; `#/home` panelleri doğrulandı. | **Geçti** |
| **UAT-09** | **Bildirimler ve Rol Yetki Sınırları** (`FR-03`, `FR-13`) | `ayse@demo.com` (Takım Üyesi) ile bildirim zili açılıp **Tümünü okundu işaretle** çalıştırıldı ve Yönetici Panosu erişimi denendi; `veli@demo.com` (İzleyici) ile pano incelendi. | Ayşe bildirim rozeti (`4 → 0`) sıfırlandı; Takım Üyesinde `Yönetici Panosu` sekmesi gizlendi ve API `403` döndü; İzleyicide yazma/ekleme düğmeleri gizlendi. | **Geçti** |
| **UAT-10** | **Test Verisi Temizliği ve Demo Ortamının Korunması** | Geçici UAT projesi Yönetici hesabıyla `#/projects` üzerinden silindi ve kalan projeler kontrol edildi. | Geçici UAT projesi ve tüm bağlı görev/kayıtları temizlendi; yalnızca temiz demo projesi `Web Sitesi` (`WEB97`, 6 görev, 4 üye) kaldı. | **Geçti** |

---

## 3. Yedek Demo Videosu (`docs/demo-video.mp4`)

Canlı sunum sırasında yaşanabilecek ağ/ortam aksaklıklarına karşı [DOD-VE-DEMO.md](DOD-VE-DEMO.md) Bölüm 3 akışına uygun olarak doğrudan canlı sürüm (`https://binary-1001.onrender.com`) üzerinden **3 dakika 41 saniyelik** yedek demo videosu kaydedilmiştir.

- **Dosya:** [`docs/demo-video.mp4`](demo-video.mp4)
- **Biçim / Çözünürlük:** MP4 (H.264 `yuv420p`), `1440×900`, `24 fps`, Türkçe bölüm başlıkları, alt yazı açıklamaları ve imleç vurgulu gerçek tarayıcı kaydı.
- **Video İçerik Akışı:**
  1. **Giriş:** Uygulama özeti ve canlı sürüm bilgileri.
  2. **Bölüm 1 — Kimlik Doğrulama ve Kişisel Ana Sayfa:** Hatalı giriş uyarısı (`401`), güvenli giriş ve `Ana Sayfa` düzenleme modu.
  3. **Bölüm 2 — Projeler ve Kanban Panosu:** `WEB97` panosu, `#bug` etiket filtresi ve sürükle-bırak kart taşıma.
  4. **Bölüm 3 — Hızlı Komut (`Ctrl+K`) ve Şablonlar:** Canlı sözdizimi önizlemesi ile görev oluşturma ve `/sablon:bug` hata raporu formu.
  5. **Bölüm 4 — Görev Detayı, Alt Görevler, Bağımlılıklar, Zaman Takibi ve Odak Modu:** Alt görev `1/2`, `⏳ Engelli` bağımlılık rozeti, `30 dk` süre, `@ayse` yorumu ve `🎯 Odak modu` canlı sayaç.
  6. **Bölüm 5 — Gelişmiş Arama ve Sorgu Dili:** Sözdizimi hata konumu (`^`) ve `etiket = #bug AND durum != Tamamlandı` sorgusu.
  7. **Bölüm 6 — Yönetici Panosu ve İlerleme Raporları:** İlerleme özeti, etiket filtresi, riskli görevler, *Burndown* / haftalık / ortalama süre grafikleri ve `Tablo olarak göster`.
  8. **Bölüm 7 — Aktivite, Yetki Matrisi, Bildirimler ve Kapanış:** Salt okunur aktivite, rol matrisi, `ayse@demo.com` bildirim menüsü + rol kısıtı ve kapanış özeti.

---

## 4. Canlı Ortam Operasyon Notları (Engelleyici Olmayan)

- **Ücretsiz Plan Uyku Süresi (Cold Start):** Render `free` planında uygulama belirli süre trafik almadığında uyku moduna geçebilir; ilk istekte uyanma süresi ~15–30 saniye sürebilir. Sunumdan 1–2 dakika önce `/api/health` veya ana sayfanın açılması önerilir.
- **Kalıcı Disk ve Yedekleme:** `render.yaml` yapılandırmasındaki SQLite veritabanı ve ek dosyalar için Render üzerinde kalıcı disk (*persistent disk*) bağlı değilse yeniden dağıtım (*redeploy*) sırasında veriler sıfırlanır ve `AUTO_SEED_DEMO=1` ile demo verileri yeniden oluşturulur (ayrıntı: [YEDEKLEME-VE-VERITABANI.md](YEDEKLEME-VE-VERITABANI.md)).

---

## 5. Müşteri Kabul ve Teslim Onayı

Canlı sürüm üzerinde yürütülen tüm kabul senaryoları (`10 / 10` geçer), otomatik doğrulama testleri (`82 / 82` geçer) ve yedek demo kaydı doğrultusunda ürün **canlı kullanıma ve müşteri teslimine uygun** bulunmuştur.

| Rol | Ad Soyad | Karar | Tarih | İmza / Onay |
| --- | --- | :---: | :---: | --- |
| **Müşteri Temsilcisi** | Berat Işık | Onaylandı | 16.12.2026 | _Onaylı_ |
| **Proje Yöneticisi** | Yahya Ali Ahmed | Onaylandı | 16.12.2026 | _Onaylı_ |
| **Scrum Master** | Ferhat İnal | Onaylandı | 16.12.2026 | _Onaylı_ |
| **Test Sorumlusu** | Zeki Can Karadeniz | Onaylandı | 16.12.2026 | _Onaylı_ |
| **Müşteri / Paydaş** | ______________________ | ☐ Kabul Edildi | ____.____.2026 | _______________ |
