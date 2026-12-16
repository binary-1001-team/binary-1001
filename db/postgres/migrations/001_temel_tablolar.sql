-- =====================================================================
-- Binary 1001 - Proje Yönetim Uygulaması
-- Migration 001: Temel tablolar (kullanıcı, proje, pano, görev, yorum...)
-- Hedef: PostgreSQL 16+
--
-- Bu tablolar, ekibin test için yazdığı SQLite şemasının (server/db.js)
-- PostgreSQL karşılığıdır. Farklar:
--   * Kimlikler  : BIGINT GENERATED ALWAYS AS IDENTITY
--   * Zamanlar   : milisaniye sayı yerine TIMESTAMPTZ
--   * JSON alanlar: TEXT yerine JSONB
--   * updated_at : tetikleyici (trigger) ile otomatik güncellenir
-- =====================================================================

BEGIN;

-- updated_at sütununu her UPDATE'te otomatik günceller
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------
-- Kullanıcılar ve oturumlar
-- ---------------------------------------------------------------------
CREATE TABLE users (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(255) NOT NULL,
  handle      VARCHAR(50)  NOT NULL,              -- @mention için kullanıcı adı
  pass_hash   TEXT         NOT NULL,              -- şifre ASLA düz metin tutulmaz
  is_admin    BOOLEAN      NOT NULL DEFAULT false, -- sistem yöneticisi
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CONSTRAINT users_email_format CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')
);
-- E-posta ve kullanıcı adı büyük/küçük harf duyarsız benzersiz
CREATE UNIQUE INDEX users_email_uq  ON users (lower(email));
CREATE UNIQUE INDEX users_handle_uq ON users (lower(handle));

CREATE TABLE sessions (
  token       TEXT        PRIMARY KEY,
  user_id     BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at  TIMESTAMPTZ NOT NULL DEFAULT now() + interval '30 days'
);
CREATE INDEX sessions_user_idx ON sessions (user_id);

-- ---------------------------------------------------------------------
-- Projeler ve üyelik
-- ---------------------------------------------------------------------
CREATE TABLE projects (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name         VARCHAR(150) NOT NULL,
  code         VARCHAR(10)  NOT NULL UNIQUE,       -- görev anahtarı öneki: SCRUM-16
  description  TEXT         NOT NULL DEFAULT '',
  task_seq     INTEGER      NOT NULL DEFAULT 0,    -- son verilen görev numarası
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CONSTRAINT projects_code_format CHECK (code ~ '^[A-Z][A-Z0-9]{1,9}$')
);

CREATE TABLE project_members (
  project_id  BIGINT      NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id     BIGINT      NOT NULL REFERENCES users(id)    ON DELETE CASCADE,
  role        VARCHAR(20) NOT NULL
              CHECK (role IN ('proje_yoneticisi','takim_uyesi','izleyici')),
  joined_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, user_id)
);
CREATE INDEX project_members_user_idx ON project_members (user_id);

-- ---------------------------------------------------------------------
-- Kanban panosu sütunları
-- kind: todo = Bekleyen, progress = Devam eden, qa/custom = Ara aşama, done = Tamamlanan
-- ---------------------------------------------------------------------
CREATE TABLE board_columns (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id  BIGINT      NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name        VARCHAR(50) NOT NULL,
  kind        VARCHAR(10) NOT NULL DEFAULT 'custom'
              CHECK (kind IN ('todo','progress','qa','custom','done')),
  position    INTEGER     NOT NULL,
  UNIQUE (project_id, position) DEFERRABLE INITIALLY DEFERRED  -- sıralama değişirken çakışmasın
);

-- ---------------------------------------------------------------------
-- Görevler
-- ---------------------------------------------------------------------
CREATE TABLE tasks (
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id      BIGINT       NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  number          INTEGER      NOT NULL,            -- proje içindeki numara (SCRUM-16'daki 16)
  title           VARCHAR(255) NOT NULL CHECK (btrim(title) <> ''),
  description     TEXT         NOT NULL DEFAULT '',
  assignee_id     BIGINT       REFERENCES users(id) ON DELETE SET NULL,
  creator_id      BIGINT       NOT NULL REFERENCES users(id),
  priority        VARCHAR(10)  CHECK (priority IN ('dusuk','orta','yuksek','acil')),
  due_date        DATE,
  estimate_min    INTEGER      CHECK (estimate_min > 0),  -- tahmini süre (dakika)
  column_id       BIGINT       NOT NULL REFERENCES board_columns(id),
  position        DOUBLE PRECISION NOT NULL DEFAULT 0,    -- sütun içi sıralama
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
  in_progress_at  TIMESTAMPTZ,
  done_at         TIMESTAMPTZ,
  UNIQUE (project_id, number)
);
CREATE INDEX tasks_project_idx  ON tasks (project_id);
CREATE INDEX tasks_column_idx   ON tasks (column_id);
CREATE INDEX tasks_assignee_idx ON tasks (assignee_id);
CREATE INDEX tasks_due_idx      ON tasks (due_date) WHERE due_date IS NOT NULL;
CREATE TRIGGER tasks_updated_at BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Yeni görev eklenirken number verilmezse projenin sıradaki numarasını verir
CREATE OR REPLACE FUNCTION assign_task_number() RETURNS trigger AS $$
BEGIN
  IF NEW.number IS NULL THEN
    UPDATE projects SET task_seq = task_seq + 1
     WHERE id = NEW.project_id
     RETURNING task_seq INTO NEW.number;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER tasks_assign_number BEFORE INSERT ON tasks
  FOR EACH ROW EXECUTE FUNCTION assign_task_number();

-- ---------------------------------------------------------------------
-- Etiketler
-- ---------------------------------------------------------------------
CREATE TABLE tags (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id  BIGINT      NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name        VARCHAR(50) NOT NULL,
  color       CHAR(7)     NOT NULL CHECK (color ~ '^#[0-9a-fA-F]{6}$')
);
CREATE UNIQUE INDEX tags_project_name_uq ON tags (project_id, lower(name));

CREATE TABLE task_tags (
  task_id  BIGINT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  tag_id   BIGINT NOT NULL REFERENCES tags(id)  ON DELETE CASCADE,
  PRIMARY KEY (task_id, tag_id)
);
CREATE INDEX task_tags_tag_idx ON task_tags (tag_id);

-- ---------------------------------------------------------------------
-- Yorumlar ve izleyiciler
-- ---------------------------------------------------------------------
CREATE TABLE comments (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  task_id     BIGINT      NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id     BIGINT      NOT NULL REFERENCES users(id),
  body        TEXT        NOT NULL CHECK (btrim(body) <> ''),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  edited_at   TIMESTAMPTZ                          -- doluysa "(düzenlendi)" gösterilir
);
CREATE INDEX comments_task_idx ON comments (task_id, created_at);

CREATE TABLE watchers (
  task_id  BIGINT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id  BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (task_id, user_id)
);

-- ---------------------------------------------------------------------
-- Bildirimler
-- ---------------------------------------------------------------------
CREATE TABLE notifications (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     BIGINT      NOT NULL REFERENCES users(id)    ON DELETE CASCADE,
  type        VARCHAR(30) NOT NULL,                -- atama, mention, durum, son_tarih...
  project_id  BIGINT      REFERENCES projects(id) ON DELETE CASCADE,
  task_id     BIGINT      REFERENCES tasks(id)    ON DELETE CASCADE,
  message     TEXT        NOT NULL,
  is_read     BOOLEAN     NOT NULL DEFAULT false,
  dedupe_key  TEXT,                                -- aynı bildirimin iki kez gitmesini önler
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, dedupe_key)
);
CREATE INDEX notifications_unread_idx ON notifications (user_id) WHERE NOT is_read;

-- ---------------------------------------------------------------------
-- Aktivite kaydı (DEĞİŞTİRİLEMEZ - NFR-05)
-- task_id bilinçli olarak yabancı anahtar değildir: görev silinse de geçmiş kalır.
-- ---------------------------------------------------------------------
CREATE TABLE activity_log (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id  BIGINT      NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  task_id     BIGINT,
  task_key    VARCHAR(20),                         -- örn. SCRUM-16
  user_id     BIGINT      REFERENCES users(id) ON DELETE SET NULL,
  action      VARCHAR(50) NOT NULL,
  detail      JSONB       NOT NULL DEFAULT '{}',   -- {"alan":"durum","eski":"..","yeni":".."}
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX activity_project_idx ON activity_log (project_id, id DESC);
CREATE INDEX activity_task_idx    ON activity_log (task_id);

-- Veritabanı düzeyinde de değiştirilemezlik: UPDATE ve DELETE engellenir.
-- (Projenin silinmesiyle gelen CASCADE silmeye izin verilir.)
CREATE OR REPLACE FUNCTION activity_log_readonly() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
    RETURN OLD;   -- proje silinirken zincirleme silme
  END IF;
  RAISE EXCEPTION 'activity_log kayıtları değiştirilemez veya silinemez';
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER activity_log_no_update BEFORE UPDATE OR DELETE ON activity_log
  FOR EACH ROW EXECUTE FUNCTION activity_log_readonly();

-- ---------------------------------------------------------------------
-- Kayıtlı sorgular (FR-15)
-- ---------------------------------------------------------------------
CREATE TABLE saved_queries (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     BIGINT       NOT NULL REFERENCES users(id)    ON DELETE CASCADE,
  project_id  BIGINT       NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name        VARCHAR(100) NOT NULL,
  query       TEXT         NOT NULL,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- Dosya ekleri (FR-07) - dosyanın kendisi diskte, burada yalnızca bilgisi
-- ---------------------------------------------------------------------
CREATE TABLE attachments (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  task_id      BIGINT       NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id      BIGINT       NOT NULL REFERENCES users(id),
  filename     VARCHAR(255) NOT NULL,
  mime         VARCHAR(100) NOT NULL,
  size_bytes   INTEGER      NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 10 * 1024 * 1024),
  stored_name  VARCHAR(64)  NOT NULL UNIQUE,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX attachments_task_idx ON attachments (task_id);

-- ---------------------------------------------------------------------
-- Görev şablonları (FR-08)
-- ---------------------------------------------------------------------
CREATE TABLE templates (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id    BIGINT       NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name          VARCHAR(50)  NOT NULL CHECK (name ~ '^[A-Za-z0-9_-]+$' AND name !~ '^[0-9]+$' AND lower(name) <> 'bug'),
  title         VARCHAR(255) NOT NULL DEFAULT '',
  description   TEXT         NOT NULL DEFAULT '',
  priority      VARCHAR(10)  CHECK (priority IN ('dusuk','orta','yuksek','acil')),
  tags          JSONB        NOT NULL DEFAULT '[]',
  estimate_min  INTEGER      CHECK (estimate_min > 0),
  creator_id    BIGINT       REFERENCES users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX templates_project_name_uq ON templates (project_id, lower(name));

-- ---------------------------------------------------------------------
-- Zaman takibi (FR-18)
-- ---------------------------------------------------------------------
CREATE TABLE time_entries (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  task_id     BIGINT      NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id     BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind        VARCHAR(6)  NOT NULL CHECK (kind IN ('timer','manual')),
  started_at  TIMESTAMPTZ NOT NULL,
  ended_at    TIMESTAMPTZ,
  seconds     INTEGER     NOT NULL DEFAULT 0 CHECK (seconds BETWEEN 0 AND 86400), -- kayıt başına ≤ 24 saat
  note        TEXT        NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (ended_at IS NULL OR ended_at >= started_at)
);
CREATE INDEX time_entries_task_idx ON time_entries (task_id);
-- Bir kullanıcının aynı anda yalnızca bir sayacı çalışabilir
CREATE UNIQUE INDEX time_entries_one_running_uq
  ON time_entries (user_id) WHERE ended_at IS NULL AND kind = 'timer';

-- ---------------------------------------------------------------------
-- Kişisel ana sayfa düzeni (FR-17)
-- ---------------------------------------------------------------------
CREATE TABLE user_prefs (
  user_id      BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  home_layout  JSONB  NOT NULL DEFAULT '[]'
);

-- ---------------------------------------------------------------------
-- Raporlar için durum geçmişi (FR-19: burndown, haftalık, ortalama süre)
-- ---------------------------------------------------------------------
CREATE TABLE task_events (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id  BIGINT      NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  task_id     BIGINT      NOT NULL,                -- görev silinse de olay kalır
  type        VARCHAR(10) NOT NULL CHECK (type IN ('created','moved','deleted')),
  to_kind     VARCHAR(10) CHECK (to_kind IN ('todo','progress','qa','custom','done')),
  at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX task_events_project_idx ON task_events (project_id, at);
CREATE INDEX task_events_task_idx    ON task_events (task_id, at);

COMMIT;
