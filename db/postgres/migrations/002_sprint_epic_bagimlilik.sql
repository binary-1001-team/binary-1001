-- =====================================================================
-- Migration 002: Sprint, Epic, alt görev ve görev bağımlılıkları
--   * Jira tarafı   : sprint, epic, story point, görev türü
--   * ProjectLibre  : başlangıç tarihi, alt görev, bağımlılık (Gantt)
-- Test şemasında olmayan, yeni tasarlanan tablolardır.
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- Sprintler
-- ---------------------------------------------------------------------
CREATE TABLE sprints (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id  BIGINT       NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name        VARCHAR(100) NOT NULL,               -- "Sprint 1"
  goal        TEXT         NOT NULL DEFAULT '',    -- sprint hedefi
  start_date  DATE,
  end_date    DATE,
  status      VARCHAR(10)  NOT NULL DEFAULT 'planned'
              CHECK (status IN ('planned','active','closed')),
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
  closed_at   TIMESTAMPTZ,
  UNIQUE (project_id, name),
  CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date),
  CHECK (status <> 'active' OR (start_date IS NOT NULL AND end_date IS NOT NULL))
);
-- Bir projede aynı anda yalnızca bir aktif sprint olabilir
CREATE UNIQUE INDEX sprints_one_active_uq ON sprints (project_id) WHERE status = 'active';

-- ---------------------------------------------------------------------
-- Epicler (büyük iş paketleri: "[E1] Altyapı" gibi)
-- ---------------------------------------------------------------------
CREATE TABLE epics (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id   BIGINT       NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  code         VARCHAR(10)  NOT NULL,              -- "E1"
  name         VARCHAR(150) NOT NULL,
  description  TEXT         NOT NULL DEFAULT '',
  color        CHAR(7)      NOT NULL DEFAULT '#8B5CF6' CHECK (color ~ '^#[0-9a-fA-F]{6}$'),
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
  UNIQUE (project_id, code)
);

-- ---------------------------------------------------------------------
-- Görevlere yeni alanlar
-- ---------------------------------------------------------------------
ALTER TABLE tasks
  ADD COLUMN type          VARCHAR(10) NOT NULL DEFAULT 'task'
                           CHECK (type IN ('story','task','bug','subtask')),
  ADD COLUMN story_points  SMALLINT    CHECK (story_points BETWEEN 0 AND 100),
  ADD COLUMN start_date    DATE,                   -- Gantt için
  ADD COLUMN sprint_id     BIGINT REFERENCES sprints(id) ON DELETE SET NULL,  -- NULL = backlog
  ADD COLUMN epic_id       BIGINT REFERENCES epics(id)   ON DELETE SET NULL,
  ADD COLUMN parent_id     BIGINT REFERENCES tasks(id)   ON DELETE CASCADE,   -- alt görev ise üst görev
  ADD CONSTRAINT tasks_dates_order   CHECK (due_date IS NULL OR start_date IS NULL OR due_date >= start_date),
  ADD CONSTRAINT tasks_subtask_parent CHECK ((type = 'subtask') = (parent_id IS NOT NULL));

CREATE INDEX tasks_sprint_idx ON tasks (sprint_id);
CREATE INDEX tasks_epic_idx   ON tasks (epic_id);
CREATE INDEX tasks_parent_idx ON tasks (parent_id);

-- Sprint, epic ve üst görev, görevle aynı projede olmalı; alt görevin alt görevi olmaz
CREATE OR REPLACE FUNCTION check_task_relations() RETURNS trigger AS $$
DECLARE
  p BIGINT;
  parent_type VARCHAR(10);
BEGIN
  IF NEW.sprint_id IS NOT NULL THEN
    SELECT project_id INTO p FROM sprints WHERE id = NEW.sprint_id;
    IF p <> NEW.project_id THEN
      RAISE EXCEPTION 'Sprint (%) bu görevin projesine ait değil', NEW.sprint_id;
    END IF;
  END IF;
  IF NEW.epic_id IS NOT NULL THEN
    SELECT project_id INTO p FROM epics WHERE id = NEW.epic_id;
    IF p <> NEW.project_id THEN
      RAISE EXCEPTION 'Epic (%) bu görevin projesine ait değil', NEW.epic_id;
    END IF;
  END IF;
  IF NEW.parent_id IS NOT NULL THEN
    SELECT project_id, type INTO p, parent_type FROM tasks WHERE id = NEW.parent_id;
    IF p <> NEW.project_id THEN
      RAISE EXCEPTION 'Üst görev (%) başka bir projede', NEW.parent_id;
    END IF;
    IF parent_type = 'subtask' THEN
      RAISE EXCEPTION 'Alt görevin altına alt görev eklenemez';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER tasks_check_relations BEFORE INSERT OR UPDATE OF sprint_id, epic_id, parent_id, project_id ON tasks
  FOR EACH ROW EXECUTE FUNCTION check_task_relations();

-- ---------------------------------------------------------------------
-- Görev bağımlılıkları (ProjectLibre / Gantt)
--   FS: öncül bitmeden ardıl başlayamaz (en yaygın)
--   SS: öncül başlamadan ardıl başlayamaz
--   FF: öncül bitmeden ardıl bitemez
--   SF: öncül başlamadan ardıl bitemez
-- lag_days: aradaki gecikme (negatif = örtüşme)
-- ---------------------------------------------------------------------
CREATE TABLE task_dependencies (
  predecessor_id  BIGINT     NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  successor_id    BIGINT     NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  type            VARCHAR(2) NOT NULL DEFAULT 'FS' CHECK (type IN ('FS','SS','FF','SF')),
  lag_days        INTEGER    NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (predecessor_id, successor_id),
  CHECK (predecessor_id <> successor_id)
);
CREATE INDEX task_dependencies_successor_idx ON task_dependencies (successor_id);

-- Döngü engeli: A→B→C→A gibi bir zincir kurulamaz; iki görev aynı projede olmalı
CREATE OR REPLACE FUNCTION check_dependency() RETURNS trigger AS $$
BEGIN
  IF (SELECT project_id FROM tasks WHERE id = NEW.predecessor_id)
     <> (SELECT project_id FROM tasks WHERE id = NEW.successor_id) THEN
    RAISE EXCEPTION 'Bağımlılık yalnızca aynı projedeki görevler arasında kurulabilir';
  END IF;
  IF EXISTS (
    WITH RECURSIVE chain(id) AS (
      SELECT NEW.successor_id
      UNION
      SELECT d.successor_id FROM task_dependencies d JOIN chain c ON d.predecessor_id = c.id
    )
    SELECT 1 FROM chain WHERE id = NEW.predecessor_id
  ) THEN
    RAISE EXCEPTION 'Bu bağımlılık bir döngü oluşturur (% → %)', NEW.predecessor_id, NEW.successor_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER task_dependencies_check BEFORE INSERT OR UPDATE ON task_dependencies
  FOR EACH ROW EXECUTE FUNCTION check_dependency();

-- ---------------------------------------------------------------------
-- Hazır görünüm: görev anahtarıyla birlikte görev listesi (SCRUM-16 gibi)
-- ---------------------------------------------------------------------
CREATE VIEW v_tasks AS
SELECT t.*,
       p.code || '-' || t.number AS task_key,
       c.name  AS column_name,
       c.kind  AS column_kind,
       u.name  AS assignee_name,
       s.name  AS sprint_name,
       e.code || ' ' || e.name AS epic_name,
       (t.due_date < CURRENT_DATE AND c.kind <> 'done') AS is_overdue
  FROM tasks t
  JOIN projects p      ON p.id = t.project_id
  JOIN board_columns c ON c.id = t.column_id
  LEFT JOIN users u    ON u.id = t.assignee_id
  LEFT JOIN sprints s  ON s.id = t.sprint_id
  LEFT JOIN epics e    ON e.id = t.epic_id;

COMMIT;
