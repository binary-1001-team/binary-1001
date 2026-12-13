# Arayüz İyileştirme Listesi (SCRUM-56)

Gelecek hafta Kaan ile uygulanacak 5 arayüz iyileştirmesi. Liste, `develop` dalındaki uygulama (`npm start` + `npm run demo`, `yonetici@demo.com`) tarayıcıda denenerek çıkarıldı. İncelenen ekranlar: giriş, ana sayfa, projeler, Kanban panosu, görev detayı, `Ctrl+K` hızlı görev ve Yönetici Panosu. Denenen genişlikler: 1024 px ve 375 px (mobil).

Renk, kart iç boşluğu, sütun başlığı noktaları ve `:focus-visible` gibi konular [TASARIM.md](TASARIM.md)'de zaten var; bu liste onları tekrarlamıyor, onlara ek.

| # | Ekran | Sorun | Öneri | Öncelik |
| --- | --- | --- | --- | --- |
| 1 | Tümü | Dar ekranda sayfa taşıyor | Esnek yerleşim (`min-width` kaldır) | Yüksek |
| 2 | Görev detayı | "Sil" butonu kapatma butonunun yanında | Silmeyi menüye taşı | Yüksek |
| 3 | Projeler | Silme butonu ve yeni proje formu sürekli açık | "+ Yeni proje" penceresi, silme menüde | Orta |
| 4 | Görev detayı | Süre kaydı alanlarının etiketi yok | Etiket ekle, başlığı sabitle | Orta |
| 5 | Yönetici Panosu | Dağılım çubuklarında sayı yok | Çubuk sonuna sayı ve yüzde yaz | Orta |

---

## 1. Dar ekran ve mobil: sayfa 1100 px'ten küçülmüyor

**Gözlem:** `public/style.css` içinde `body { min-width: 1100px; }` var ve hiç ekran genişliği kuralı (`@media`) yok.
- 1024 px'lik bir dizüstünde sayfa yana kayıyor: üst bardaki **"Çıkış"** butonu ve Ana Sayfa'daki **"Düzenle"** butonu ekranın dışında kalıyor. Yönetici Panosu'ndaki "Riskli görevler" tablosunun son sütunu da kesiliyor.
- Telefonda (375 px) tarayıcı sayfayı 1100 px olarak çizip küçültüyor; yazılar okunamayacak kadar küçülüyor.

**Öneri:**
- `body`'deki `min-width: 1100px` kaldırılsın.
- `@media (max-width: 1024px)`: üst bardaki "Hızlı görev" butonunda yalnızca simge kalsın; kullanıcı adı ve rolü avatar menüsüne taşınsın.
- `@media (max-width: 768px)`: Kanban panosu kendi kutusu içinde yana kaysın (`overflow-x: auto; scroll-snap-type: x mandatory`), sütun genişliği `85vw` olsun. Sayfanın kendisi yana kaymasın.
- Kabul: 1024 px ve 375 px'te `document.documentElement.scrollWidth === innerWidth`.

## 2. Görev detayı: "Sil" butonu kapatma (×) butonunun hemen yanında

**Gözlem:** Görev penceresinin sağ üst köşesinde kırmızı **"Sil"** butonu ile **×** (kapat) butonu yan yana duruyor. Pencereyi kapatmak isteyen kullanıcı yanlışlıkla silmeye basabilir. Onay tarayıcının kendi `confirm()` kutusuyla soruluyor; bu kutu uygulamanın görünümüne uymuyor.

**Öneri:**
- Sağ üste "⋯" (daha fazla) menüsü konsun, "Görevi sil" bu menünün en altında kırmızı yazıyla dursun. × butonu tek başına kalsın.
- `confirm()` yerine uygulamanın kendi onay penceresi kullanılsın: başlık "WEB26-1 silinsin mi?", açıklama "Alt görevler, yorumlar ve ekler de silinir. Bu işlem geri alınamaz.", butonlar "Vazgeç" (varsayılan odak) ve kırmızı "Sil".
- Aynı onay penceresi proje, yorum, şablon, sütun ve süre kaydı silmede de kullanılsın (şu an hepsi `confirm()`).

## 3. Projeler sayfası: silme butonu her kartta açıkta, yeni proje formu sürekli açık

**Gözlem:**
- Her proje kartında kırmızı **"Projeyi sil"** butonu sürekli görünüyor. Projeyi silmek nadir ve geri alınamaz bir işlem olduğu halde kartın en dikkat çeken öğesi bu.
- "Yeni proje" formu sayfanın üstünde hep açık duruyor; alanlar dar olduğu için yer tutucu metinler kesiliyor ("KISA KOD (ÖRN. WEB…"). Sağdaki "Oluştur" butonu 1024 px'te ekran dışında kalıyor.

**Öneri:**
- Sayfa başlığının sağına birincil **"+ Yeni proje"** butonu gelsin; form bir pencerede açılsın (ad, kısa kod, açıklama alanları alt alta ve etiketli).
- "Projeyi sil" kartın "⋯" menüsüne taşınsın ve 2. maddedeki onay penceresini kullansın.
- Kartın tamamı tıklanabilir olsun, üzerine gelince hafif gölge çıksın.

## 4. Görev detayı: süre kaydı alanlarının etiketi yok, uzun pencerede başlık kayboluyor

**Gözlem:**
- "Zaman takibi" bölümündeki elle süre ekleme formunda üç alan alt alta duruyor: `örn. 1s30d, 45d, 2s`, bir tarih ve `Not (isteğe bağlı)`. Alanların etiketi yok, yalnızca yer tutucu metin var. Yazmaya başlayınca yer tutucu kayboluyor ve alanın ne olduğu anlaşılmıyor. Ekran okuyucular da alanın adını okuyamıyor.
- Pencere uzun (açıklama, alt görevler, bekleyen görevler, ekler, yorumlar). Aşağı kaydırınca görev numarası, başlık ve kapat butonu görünmez oluyor.

**Öneri:**
- Üç alana görünür etiket eklensin: **Süre**, **Tarih**, **Not**. Süre ve tarih yan yana, not altta dursun. Süre biçimi alanın altında küçük yardım metni olarak kalsın.
- "+ Elle süre ekle" butonu ikincil (çerçeveli) stilde olsun; "Sayacı başlat" birincil kalsın.
- Pencerenin üst satırı (görev numarası, başlık, ⋯ ve ×) `position: sticky; top: 0` ile sabitlensin.

## 5. Yönetici Panosu: dağılım çubuklarında sayı yok

**Gözlem:** "Durum dağılımı" ve "Öncelik dağılımı" kutularında yalnızca renkli çubuklar var; kaç görev olduğu yazmıyor. Darboğazı görmek için çubuk uzunluklarını gözle karşılaştırmak gerekiyor. "Ekip iş yükü" çubuklarında da ölçek belli değil.

**Öneri:**
- Her çubuğun sağına sayı ve yüzde yazılsın, ör. `3 · %50`. Sayılar `font-variant-numeric: tabular-nums` ile hizalı olsun.
- Görevi olmayan satırlar ("Düşük", "Belirsiz") boş çubuk yerine soluk `0` göstersin.
- "Ekip iş yükü"nde çubuğun neyi gösterdiği (açık görev sayısı mı, tahmini süre mi) başlıkta ya da çubuğun üzerine gelince açıklansın.

---

### Ek gözlemler (sonraki sprint için)

- Koyu temada Kanban panosunun yatay kaydırma çubuğu açık gri/beyaz görünüyor; `scrollbar-color: var(--border) transparent` ile temaya uydurulabilir.
- `Ctrl+K` penceresindeki yardım satırı iki satıra bölünüyor ("Enter oluştur · Esc kapat" ikinci satıra düşüyor); kısayollar ayrı bir alt satırda toplanabilir.
- Giriş ekranında uygulama logosu yok (üst bardaki logo burada da kullanılabilir) ve şifreyi göster/gizle düğmesi yok.
