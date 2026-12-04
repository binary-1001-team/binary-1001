# Ekip Çalışma Kuralları

Bu kurallar herkesin aynı şekilde çalışması ve birbirinin işini bozmaması için var. Takıldığınız an ekip grubuna yazın.

## Dallar

| Dal | Ne için |
| --- | --- |
| `main` | Teslim edilecek, sağlam kod. Doğrudan gönderim kapalı. |
| `develop` | Birleştirilmiş, geliştirilen kod. Doğrudan gönderim kapalı. |
| `feature/SCRUM-17-kisa-ad` | Herkesin kendi işi. Her Jira görevi için yeni dal. |

Akış:

1. `develop` dalını güncelle: `git checkout develop && git pull`
2. Kendi dalını aç: `git checkout -b feature/SCRUM-40-sure-takibi`
3. Çalış, sık sık commit at
4. Gönder: `git push -u origin feature/SCRUM-40-sure-takibi`
5. GitHub'da `develop`'a Pull Request (PR) aç, şablonu doldur
6. En az 1 kişi onaylasın ve CI yeşil olsun, sonra birleştir

## Commit mesajı

```
SCRUM-40: zaman sayacına durdurma butonu eklendi
```

Başta Jira numarası, sonra ne yaptığın. Kısa ve Türkçe olabilir.

## Yapay zeka kullanımı

- Anlamadığın kodu PR'a koyma. Anlamadığın satırı seçip "bunu açıkla" diye sor.
- Şifre, token, API anahtarı veya `.env` içeriğini yapay zekaya yapıştırma.
- Yapay zekaya hangi dosyalar üzerinde çalıştığını ve bu kuralları söyle.

## Veritabanı

- Tablo yapısındaki her değişiklik Hakan'dan geçer.
- Veritabanı dosyaları (`data/`, `*.db`) asla depoya girmez; `.gitignore` bunu engeller.

## Testler

- PR açmadan önce `npm test` çalıştır.
- Yeni bir özellik eklediysen `test/` klasörüne en az bir test ekle.
