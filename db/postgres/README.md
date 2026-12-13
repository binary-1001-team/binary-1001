# Binary 1001 – Veritabanı (PostgreSQL)

Bu şema **üretim (canlı) ortamı için** tasarlandı. Uygulama şu an `server/db.js` içindeki SQLite ile çalışıyor;
backend PostgreSQL'e geçtiğinde bu klasördeki migration'lar kullanılacak. Sorumlu: Hakan Gürsoy (SCRUM-16).

## FR-09 uyum notu (SQLite → PostgreSQL)

SQLite'a FR-09 ile eklenen iki tablonun bu şemadaki karşılığı:

| SQLite (`server/db.js`) | PostgreSQL (bu klasör) |
|---|---|
| `subtasks(task_id, title, is_completed, position)`: ayrı kontrol listesi tablosu | Ayrı tablo yok: alt görev `tasks` satırıdır (`type='subtask'`, `parent_id` = üst görev). `title` → `title`, `position` → `position`, `is_completed=1` → görevin sütunu `kind='done'` (`done_at` dolu). Alt görevin alt görevi olamaz. |
| `task_dependencies(id, task_id, depends_on_task_id)` | `task_dependencies(predecessor_id, successor_id, type, lag_days)`: `depends_on_task_id` → `predecessor_id`, `task_id` → `successor_id`, varsayılan `type='FS'`, `lag_days=0` (SQLite'taki "bekliyor" anlamı). Kendine bağımlılık, döngü ve projeler arası bağ veritabanında da engellenir. |

**Geçişte karar gereken iki fark:** (1) SQLite'taki alt görev yalnızca başlık + tamamlandı bilgisi; PostgreSQL'de
atanan kişi, sütun ve story point'i olan tam görev. API (`subtaskTotal`, `subtaskCompleted`) `parent_id` ile sayılabilir.
(2) `DELETE /api/tasks/:id/dependencies/:depId` tekil `id` kullanıyor; PostgreSQL'de anahtar
`(predecessor_id, successor_id)` çifti. Ya API çift ile siler ya da `004_...sql` ile `id` sütunu eklenir.
Backend ekibiyle netleştirilecek.

## Klasör yapısı

```
migrations/
  001_temel_tablolar.sql           kullanıcı, proje, pano, görev, yorum, bildirim, ek, zaman... (18 tablo)
  002_sprint_epic_bagimlilik.sql   sprint, epic, alt görev, görev bağımlılığı (Gantt) + v_tasks görünümü
  003_ingilizce_degerler_oturum_arama.sql
                                   İngilizce sabit değerler, hash'li refresh token, tam metin arama indeksi
seed/demo_veri.sql                 geliştirme için örnek veri (5 kullanıcı, 2 proje, 30 görev)
test/kurallar_testi.sql            veritabanı kurallarının otomatik testi (28 test)
docs/erd.dbml, docs/erd.png       ER diyagramı (dbdiagram.io kaynağı ve görseli)
drizzle/                           backend için schema.ts (drizzle-kit pull ile üretilir; generate/push kullanılmaz)
kurulum.bat                        Windows'ta hepsini sırayla çalıştırır
docker-compose.yml, .env.example   (isteğe bağlı) Docker ile çalıştırma; şifre .env'den okunur
```

> **Kural:** Bir migration dosyası ekip arkadaşlarına ulaştıktan sonra **değiştirilmez**.
> Şemada değişiklik gerekiyorsa yeni bir dosya eklenir: `003_...sql`, `004_...sql`.

## Kurulum (Windows)

1. PostgreSQL'i indirin: <https://www.postgresql.org/download/windows/> → "Download the installer" (**18**; ekip olarak 18 kullanıyoruz).
2. Kurulumda **PostgreSQL Server**, **pgAdmin 4** ve **Command Line Tools** seçili kalsın.
   `postgres` kullanıcısı için bir şifre belirleyin ve unutmayın. Port: `5432`.
3. Bu klasördeki **`kurulum.bat`** dosyasına çift tıklayın. Şifre sorulursa 2. adımdaki şifreyi girin
   (birkaç kez sorabilir). Son ekranda `28 | 28` görüyorsanız her şey çalışıyor.
   Şifreyi her seferinde girmemek için `%APPDATA%\postgresql\pgpass.conf` dosyasına
   `localhost:5432:*:postgres:ŞİFRENİZ` satırını yazabilirsiniz (bu dosya yalnızca sizin bilgisayarınızda kalır).

> **Türkçe Windows notu:** EDB kurucusu `locale name "Turkish_Türkiye.1254" contains non-ASCII characters`
> hatasıyla veritabanı kümesini oluşturamayabilir (kurulum "tamamlandı" der ama servis yoktur).
> Çözüm (yönetici PowerShell):
> ```
> & "C:\Program Files\PostgreSQL\18\bin\initdb.exe" -D "C:\Program Files\PostgreSQL\18\data" -U postgres -E UTF8 --locale=C --locale-provider=builtin --builtin-locale=C.UTF-8 --auth=scram-sha-256 -W
> icacls "C:\Program Files\PostgreSQL\18\data" /grant "NT AUTHORITY\NetworkService:(OI)(CI)F" /T
> & "C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe" register -N postgresql-x64-18 -U "NT AUTHORITY\NetworkService" -D "C:\Program Files\PostgreSQL\18\data" -S auto
> Start-Service postgresql-x64-18
> ```
> Türkçe (tr-TR) collation bilerek seçilmez: `lower('I')` → `ı` olur ve e-posta benzersizliğini bozar.
4. pgAdmin 4'ü açın → Servers → PostgreSQL → Databases → `binary1001` → Schemas → public → Tables.

`kurulum.bat` her çalıştığında veritabanını **silip yeniden** kurar; yalnızca geliştirme için kullanın.

**Docker ile (alternatif):** `.env.example` dosyasını `.env` adıyla kopyalayıp şifreyi değiştirin, sonra
`docker compose up -d` → bağlantı: `localhost:5432`, kullanıcı `postgres`, şifre `.env`'deki değer.

## Backend bağlantı bilgisi

```
postgresql://postgres:<şifre>@localhost:5432/binary1001
```

Şifreyi koda yazmayın; `.env` dosyasında tutun (`.env` git'e gönderilmez).

## Tasarım kararları

| Konu | Karar |
|---|---|
| Kimlikler | `BIGINT GENERATED ALWAYS AS IDENTITY` |
| Zamanlar | `TIMESTAMPTZ` (saat dilimli); yalnızca gün gereken yerde `DATE` |
| Görev numarası | `SCRUM-16`: projenin `code` + görevin proje içi `number` alanı. `number` boş bırakılırsa tetikleyici sıradakini verir |
| Durumlar / roller | `CHECK` kısıtı ile sabit değer listesi (ENUM yerine; değiştirmesi daha kolay) |
| Sabit değerler | **Kodda İngilizce, arayüzde Türkçe.** Öncelik: `low / medium / high / urgent`; rol: `project_manager / member / viewer`; işlem ve bildirim tipleri `snake_case` İngilizce. Liste ortak tiplerle (shared types) aynı olmalı |
| Oturum | Access token (15 dk) JWT, veritabanında tutulmaz. Refresh token (7 gün) yalnızca **SHA-256 hash'i** olarak `sessions.token_hash`'te; çıkışta `revoked_at` doldurulur |
| Arama | `tasks.search_vector` (başlık A, açıklama B ağırlıklı, Türkçe kök bulma) + GIN indeksi. Sorgu: `search_vector @@ websearch_to_tsquery('turkish', '...')` |
| E-posta | Büyük/küçük harf duyarsız benzersiz (`lower(email)` indeksi) |
| Şifre | Yalnızca hash (`pass_hash`), hiçbir zaman düz metin |
| Aktivite kaydı | Değiştirilemez: `UPDATE`/`DELETE` tetikleyiciyle engellenir (NFR-05) |
| Sprint | Bir projede aynı anda tek aktif sprint; `sprint_id` boş görev = backlog |
| Alt görev | `type='subtask'` ⇔ `parent_id` dolu; alt görevin alt görevi olmaz |
| Bağımlılık | FS / SS / FF / SF + `lag_days`; döngü (A→B→A) ve projeler arası bağımlılık engellenir |
| Silme | Proje silinince her şey zincirleme silinir (aktivite kaydı dahil). Kullanıcı silinince atandığı görevler "atanmamış" olur, aktivite kayıtları kalır ama kişi bilgisi boşalır. Görev açmış / yorum yazmış kullanıcı silinemez (`NO ACTION`, RESTRICT değil; proje silinirken zincirleme silmeyi engellemez) |
| Şema kaynağı | SQL migration'lar ana kaynaktır. Backend'in `schema.ts` dosyası `drizzle-kit pull` ile veritabanından üretilir; `drizzle-kit generate/push` **kullanılmaz** (tetikleyicileri bozar) |

## Varlık-ilişki (ER) diyagramı

```mermaid
erDiagram
    users ||--o{ sessions : "oturum"
    users ||--o{ project_members : "üyelik"
    projects ||--o{ project_members : "üyeler"
    projects ||--o{ board_columns : "sütunlar"
    projects ||--o{ sprints : ""
    projects ||--o{ epics : ""
    projects ||--o{ tags : ""
    projects ||--o{ tasks : ""
    projects ||--o{ templates : ""
    projects ||--o{ saved_queries : ""
    projects ||--o{ activity_log : ""
    projects ||--o{ task_events : ""
    board_columns ||--o{ tasks : "durum"
    sprints |o--o{ tasks : "sprint"
    epics |o--o{ tasks : "epic"
    tasks |o--o{ tasks : "alt görev"
    users |o--o{ tasks : "atanan"
    tasks ||--o{ task_tags : ""
    tags ||--o{ task_tags : ""
    tasks ||--o{ task_dependencies : "öncül"
    tasks ||--o{ task_dependencies : "ardıl"
    tasks ||--o{ comments : ""
    tasks ||--o{ watchers : ""
    tasks ||--o{ attachments : ""
    tasks ||--o{ time_entries : ""
    users ||--o{ notifications : ""
    users ||--o{ saved_queries : ""
    users ||--o| user_prefs : ""

    users {
        bigint id PK
        varchar name
        varchar email UK
        varchar handle UK
        text pass_hash
        boolean is_admin
    }
    projects {
        bigint id PK
        varchar name
        varchar code UK "SCRUM"
        int task_seq
    }
    project_members {
        bigint project_id PK,FK
        bigint user_id PK,FK
        varchar role "project_manager / member / viewer"
    }
    board_columns {
        bigint id PK
        bigint project_id FK
        varchar name
        varchar kind "todo / progress / qa / custom / done"
        int position
    }
    sprints {
        bigint id PK
        bigint project_id FK
        varchar name
        date start_date
        date end_date
        varchar status "planned / active / closed"
    }
    epics {
        bigint id PK
        bigint project_id FK
        varchar code "E1"
        varchar name
    }
    tasks {
        bigint id PK
        bigint project_id FK
        int number "SCRUM-16"
        varchar title
        varchar type "story / task / bug / subtask"
        varchar priority "low / medium / high / urgent"
        smallint story_points
        date start_date
        date due_date
        bigint assignee_id FK
        bigint column_id FK
        bigint sprint_id FK
        bigint epic_id FK
        bigint parent_id FK
        tsvector search_vector "tam metin arama"
    }
    sessions {
        bigint id PK
        bigint user_id FK
        char token_hash UK "SHA-256"
        timestamptz expires_at "7 gün"
        timestamptz revoked_at
    }
    task_dependencies {
        bigint predecessor_id PK,FK
        bigint successor_id PK,FK
        varchar type "FS / SS / FF / SF"
        int lag_days
    }
    tags {
        bigint id PK
        bigint project_id FK
        varchar name
        char color
    }
    task_tags {
        bigint task_id PK,FK
        bigint tag_id PK,FK
    }
    comments {
        bigint id PK
        bigint task_id FK
        bigint user_id FK
        text body
    }
    time_entries {
        bigint id PK
        bigint task_id FK
        bigint user_id FK
        varchar kind "timer / manual"
        int seconds
    }
    activity_log {
        bigint id PK
        bigint project_id FK
        bigint task_id
        varchar action
        jsonb detail
    }
```

Diyagramda yer kazanmak için bazı sütunlar gösterilmedi (`watchers`, `notifications`,
`attachments`, `templates`, `saved_queries`, `user_prefs`, `task_events` tablolarının ayrıntıları);
tam tanımlar migration dosyalarındadır. GitHub bu diyagramı otomatik çizer.

## Faydalı sorgular

```sql
-- Panodaki tüm görevler, anahtarlarıyla
SELECT task_key, title, column_name, assignee_name, sprint_name FROM v_tasks ORDER BY number;

-- Aktif sprintin story point özeti
SELECT column_kind, sum(story_points) FROM v_tasks
 WHERE sprint_id = (SELECT id FROM sprints WHERE status = 'active') GROUP BY column_kind;

-- Bir görevi bekleyen tüm görevler (bağımlılık zinciri)
WITH RECURSIVE zincir AS (
  SELECT successor_id FROM task_dependencies WHERE predecessor_id = 2
  UNION SELECT d.successor_id FROM task_dependencies d JOIN zincir z ON d.predecessor_id = z.successor_id
) SELECT t.task_key, t.title FROM zincir JOIN v_tasks t ON t.id = zincir.successor_id;
```
