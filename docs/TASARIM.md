# Arayüz Tasarım Rehberi (SCRUM-23)

Bu belge, `public/style.css` üzerindeki mevcut arayüzün ve yeni tasarım taslağının (Slate + Indigo) birleştirilmesiyle oluşturulmuş renk paletini ve **Kanban Panosu + Görev Detay Penceresi** için uygulanabilir görsel iyileştirme önerilerini içerir. CSS uygulaması bir sonraki sprintte bu rehbere göre yapılacaktır.

---

## 1. Renk Paleti

### Ana Renkler ve Yüzeyler
| Kullanım | CSS Değişkeni | Açık Tema (Hex) | Koyu Tema (Hex) |
| :--- | :--- | :--- | :--- |
| Sayfa Arka Planı | `--bg` | `#F8FAFC` | `#0F172A` |
| Kart / Modal Yüzeyi | `--surface` | `#FFFFFF` | `#202C40` |
| Sütun / İkincil Yüzey | `--surface-2` | `#F1F5F9` | `#172135` |
| Kenarlık / Ayırıcı | `--border` | `#E2E8F0` | `#384861` |
| Ana Metin | `--text` | `#0F172A` | `#F1F5F9` |
| İkincil / Soluk Metin | `--muted` | `#64748B` | `#BDC9DA` |

### Vurgu Renkleri
| Kullanım | CSS Değişkeni | Açık Tema (Hex) | Koyu Tema (Hex) |
| :--- | :--- | :--- | :--- |
| Ana Vurgu (Buton, Aktif Sekme) | `--accent` | `#4F46E5` | `#6366F1` |
| Vurgu Hover | `--accent-hover` | `#4338CA` | `#4F46E5` |
| Yumuşak Vurgu (Seçili Alan) | `--accent-soft` | `#E8E7FF` | `#37306A` |
| Vurgu Üzeri Metin | `--accent-text` | `#FFFFFF` | `#E0DEFF` |

### Öncelik Renkleri
| Öncelik | Sınıf | Metin (Açık) | Arka Plan (Açık) | Metin (Koyu) | Arka Plan (Koyu) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Acil** | `.p-acil` | `#BE123C` | `#FFE4E6` | `#FF6B81` | `#3A1F27` |
| **Yüksek** | `.p-yuksek` | `#B45309` | `#FEF3C7` | `#F0B95A` | `#3A2F17` |
| **Orta** | `.p-orta` | `#4338CA` | `#E8E7FF` | `#E0DEFF` | `#37306A` |
| **Düşük** | `.p-dusuk` | `#64748B` | `#F1F5F9` | `#BDC9DA` | `#172135` |

### Başarı, Uyarı ve Hata Renkleri
| Durum | CSS Değişkeni | Metin / İkon (Açık) | Yumuşak Arka Plan (Açık) | Metin (Koyu) | Arka Plan (Koyu) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Başarı** | `--ok` / `--ok-soft` | `#047857` | `#D1FAE5` | `#4CC58F` | `#173326` |
| **Uyarı** | `--warn` / `--warn-soft` | `#B45309` | `#FEF3C7` | `#F0B95A` | `#3A2F17` |
| **Hata** | `--danger` / `--danger-soft` | `#BE123C` | `#FFE4E6` | `#FF6B81` | `#3A1F27` |

---

## 2. Kanban Kartı ve Görev Detay Penceresi İyileştirme Önerileri

1. **Kanban Kartı İç Boşluk ve Alt Bilgi Ayrımı:**
   Mevcut `.card` iç boşluğu (`10px 11px`) biraz sıkışıktır. İç boşluğun `12px 14px` yapılması ve `.card-foot` (alt görev, yorum, tarih, atanan kişi) satırının üstten `1px solid var(--border)` ince çizgi + `10px` boşlukla ayrılması kart içi taranabilirliği belirgin şekilde artırır.

2. **Kart Etkileşim Hissi ve Tipografi Hiyerarşisi:**
   Kart başlıklarında (`14px`, `font-weight: 600`, `line-height: 1.45`) tutarlı satır yüksekliği ve `Inter` yazı tipi kullanılması okunabilirliği iyileştirir. Hover durumunda yalnızca kenarlık rengi yerine yumuşak gölge (`0 5px 14px rgba(15, 23, 42, 0.08)`) ve `#A5B4FC` kenarlık geçişi eklenmelidir.

3. **Sütun Başlıklarında Durum Göstergesi:**
   Kanban sütun başlıklarına (`.col-head`) duruma göre renkli `8px` durum noktaları (Yapılacak: `#94A3B8`, Devam Ediyor: `#6366F1`, İncelemede: `#D97706`, Tamamlandı: `#10B981`) eklenerek sütunların ilk bakışta ayrışması sağlanabilir.

4. **Görev Detay Penceresinde Sağ Panel Ayrımı:**
   `.modal-body` içindeki `280px` sağ özellikler sütununa (`.side`) `background: var(--surface-2)`, `border: 1px solid var(--border)`, `border-radius: 10px` ve `padding: 14px` uygulanarak açıklama/yorum akışı ile görev meta alanları (durum, öncelik, atanan, son tarih) net biçimde ayrılmalıdır.

5. **Modal Ferahlığı ve Klavye Odağı (Erişilebilirlik):**
   Modal üst başlık (`.modal-head`) ile gövde arasındaki boşluk `18px 24px` düzeyine çıkarılarak nefes alma alanı oluşturulmalı; tüm buton, giriş alanı ve kartlarda `:focus-visible { outline: 2px solid #6366F1; outline-offset: 2px; }` standardı uygulanmalıdır.
