-- =====================================================================
-- Migration 003: Yönetici geri bildirimi (SCRUM-16 incelemesi)
--   1. Sabit değerler İngilizce (kodda İngilizce, arayüzde Türkçe)
--   2. sessions: refresh token'ın hash'i saklanır, 7 gün geçerli
--   3. Görev araması için tam metin indeksi (FR-15)
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- 1. Sabit değerler İngilizce
--    Öncelik: low / medium / high / urgent
--    Proje rolü: project_manager / member / viewer
--    Arayüzdeki Türkçe karşılıkları (Düşük, Orta, Proje yöneticisi...) frontend'de çevrilir.
-- ---------------------------------------------------------------------
ALTER TABLE tasks DROP CONSTRAINT tasks_priority_check;
UPDATE tasks SET priority = CASE priority
    WHEN 'dusuk' THEN 'low' WHEN 'orta' THEN 'medium'
    WHEN 'yuksek' THEN 'high' WHEN 'acil' THEN 'urgent' ELSE priority END
 WHERE priority IS NOT NULL;
ALTER TABLE tasks ADD CONSTRAINT tasks_priority_check
  CHECK (priority IN ('low','medium','high','urgent'));

ALTER TABLE templates DROP CONSTRAINT templates_priority_check;
UPDATE templates SET priority = CASE priority
    WHEN 'dusuk' THEN 'low' WHEN 'orta' THEN 'medium'
    WHEN 'yuksek' THEN 'high' WHEN 'acil' THEN 'urgent' ELSE priority END
 WHERE priority IS NOT NULL;
ALTER TABLE templates ADD CONSTRAINT templates_priority_check
  CHECK (priority IN ('low','medium','high','urgent'));

ALTER TABLE project_members DROP CONSTRAINT project_members_role_check;
UPDATE project_members SET role = CASE role
    WHEN 'proje_yoneticisi' THEN 'project_manager'
    WHEN 'takim_uyesi' THEN 'member'
    WHEN 'izleyici' THEN 'viewer' ELSE role END;
ALTER TABLE project_members ADD CONSTRAINT project_members_role_check
  CHECK (role IN ('project_manager','member','viewer'));

COMMENT ON COLUMN notifications.type IS
  'İngilizce, snake_case: assigned, mentioned, status_changed, due_soon, comment_added... Liste ortak tiplerle (shared types) aynı olmalı.';
COMMENT ON COLUMN activity_log.action IS
  'İngilizce, snake_case: task_created, status_changed, task_deleted... detail anahtarları da İngilizce: {"field","from","to"}';

-- Aktivite kaydı değiştirilemez, ancak kullanıcı silinince user_id'nin boşaltılmasına
-- (ON DELETE SET NULL) izin verilir: kayıt kalır, yalnızca kişi bilgisi kalkar.
-- Önceden bu güncelleme de engellendiği için aktivitesi olan kullanıcı silinemiyordu.
CREATE OR REPLACE FUNCTION activity_log_readonly() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
    RETURN OLD;   -- proje silinirken zincirleme silme
  END IF;
  IF TG_OP = 'UPDATE' AND pg_trigger_depth() > 1
     AND OLD.user_id IS NOT NULL AND NEW.user_id IS NULL
     AND (NEW.id, NEW.project_id, NEW.task_id, NEW.task_key, NEW.action, NEW.detail, NEW.created_at)
         IS NOT DISTINCT FROM
         (OLD.id, OLD.project_id, OLD.task_id, OLD.task_key, OLD.action, OLD.detail, OLD.created_at) THEN
    RETURN NEW;   -- kullanıcı silinirken user_id boşaltma
  END IF;
  RAISE EXCEPTION 'activity_log kayıtları değiştirilemez veya silinemez';
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------
-- 2. Oturumlar
--    Access token (15 dk) JWT'dir ve veritabanında tutulmaz.
--    Refresh token (7 gün) yalnızca SHA-256 hash'i (64 hex karakter) olarak saklanır;
--    veritabanı sızsa bile token'ın kendisi ele geçirilemez.
--    Eski tablodaki oturumlar geçersizdir: tablo yeniden oluşturulur, kullanıcılar tekrar giriş yapar.
-- ---------------------------------------------------------------------
DROP TABLE sessions;

CREATE TABLE sessions (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  CHAR(64)    NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at  TIMESTAMPTZ NOT NULL DEFAULT now() + interval '7 days',
  revoked_at  TIMESTAMPTZ,                         -- çıkış yapıldı / token yenilendi
  CHECK (expires_at > created_at)
);
CREATE INDEX sessions_user_idx ON sessions (user_id);

-- ---------------------------------------------------------------------
-- 3. Tam metin arama (FR-15)
--    Başlık (ağırlık A) ve açıklama (ağırlık B), Türkçe kök bulma ile.
--    Sorgu örneği:
--      SELECT * FROM tasks
--       WHERE search_vector @@ websearch_to_tsquery('turkish', 'veritabanı tablo')
--       ORDER BY ts_rank(search_vector, websearch_to_tsquery('turkish', 'veritabanı tablo')) DESC;
-- ---------------------------------------------------------------------
ALTER TABLE tasks ADD COLUMN search_vector tsvector GENERATED ALWAYS AS (
  setweight(to_tsvector('turkish', coalesce(title, '')), 'A') ||
  setweight(to_tsvector('turkish', coalesce(description, '')), 'B')
) STORED;
CREATE INDEX tasks_search_idx ON tasks USING GIN (search_vector);

COMMIT;
