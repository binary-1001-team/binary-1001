# Ekip Standartları, AI Kullanım Kuralları ve Müşteri Demo Senaryosu

Bu belge, proje geliştirme sürecindeki kalite standartlarını, yapay zeka kullanım ilkelerini ve canlı demo akışını tanımlar.

---

## 1. Definition of Done (Bir iş ne zaman bitmiş sayılır?)

Bir görev veya kullanıcı hikayesinin (User Story) **Tamamlandı (Done)** olarak kabul edilebilmesi için aşağıdaki tüm kriterlerin eksiksiz sağlanması zorunludur:

- **Pull Request (PR):** İlgili iş için `develop` dalına yönelik Pull Request açılmış olmalıdır.
- **Kod İncelemesi (Code Review):** Code Owner (`@Yahya-Ali-Ahmed` veya `@ferhatinal`) tarafından incelenip onay (Approve) alınmış olmalıdır.
- **Sürekli Entegrasyon (CI):** GitHub Actions üzerinde çalışan otomatik test ve kontrol süreçleri hatasız (yeşil) tamamlanmış olmalıdır.
- **Birleştirme (Merge):** Onaylanan değişiklikler `develop` dalına sorunsuz bir şekilde birleştirilmiş olmalıdır.
- **Jira Dokümantasyonu:** İlgili Jira kartına açılan PR bağlantısı ve somut dosya/ekran görüntüsü kanıtı eklenmiş olmalıdır.

---

## 2. Yapay Zeka Kullanım Kuralları

Geliştirme hızını artırırken kod kalitesini ve veri güvenliğini korumak amacıyla ekip üyelerinin uyması gereken kurallar şunlardır:

- **Anlaşılabilirlik İlkesi:** Geliştirici tarafından satır satır anlaşılmayan, mantığı çözümlenmemiş hiçbir yapay zeka çıktısı doğrudan PR'a dahil edilmez.
- **Veri ve Güvenlik Gizliliği:** Şifreler, API tokenları, veritabanı bağlantı dizeleri ve gizli anahtarlar (Secret Keys) hiçbir koşulda yapay zeka araçlarına yapıştırılmaz.
- **Yerel Doğrulama:** Yapay zeka tarafından üretilen veya düzenlenen her kod parçası, uzak depoya gönderilmeden önce mutlaka yerel (local) ortamda çalıştırılarak test edilir.

---

## 3. Müşteri Demo Senaryosu (5 Dakikalık Canlı Akış)

Müşteri sunumlarında ürünün temel yeteneklerini uçtan uca ve akıcı şekilde göstermek için izlenecek 5 dakikalık canlı demo adımları:

1. **Kimlik Doğrulama (Kayıt / Giriş):** Kullanıcı hesabı oluşturma veya mevcut hesapla sisteme güvenli giriş yapma.
2. **Görsel İş Takibi (Kanban Sürükle-Bırak):** Görev kartlarını sütunlar arasında (*Yapılacaklar* → *Devam Ediyor* → *Tamamlandı*) sürükle-bırak yöntemiyle güncelleme.
3. **Hızlı Görev Oluşturma (`Ctrl + K`):** Komut paletini açarak tek satırlık sözdizimi ile anında görev oluşturma:
   ```text
   Login hatası @ayse #bug !yuksek ^cuma ~2s
   ```
4. **Alt Görevler ve Bağımlılıklar (FR-09):** Görev detay penceresinde alt görev ekleyip tamamlama, başka bir göreve bağımlılık tanımlama ve kart üzerindeki ilerleme/engelli rozetlerini gösterme.
5. **Gelişmiş Arama ve Sorgu Dili (FR-15):** Arama sekmesinde `etiket = #bug AND durum != Tamamlandı` sorgusuyla filtreleme ve kayıtlı sorguyu çalıştırma.
6. **Yönetici Panosu ve İlerleme Raporları (FR-16 / FR-19):** Proje ilerleme yüzdesi, ekip iş yükü, riskli görevler, burndown ve haftalık tamamlanan görev grafiklerini gösterme.
