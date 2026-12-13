-- =====================================================================
-- Örnek (demo) veri - yalnızca geliştirme/test içindir, canlıda çalıştırmayın.
-- 5 kullanıcı, 2 proje, 30 görev (SCRUM: 20, KAMP: 10).
-- Migration 001-003 yüklendikten sonra çalıştırılır.
-- pass_hash değerleri gerçek hash DEĞİLDİR; bu kullanıcılarla giriş yapılamaz.
-- Sabit değerler İngilizcedir (öncelik, rol, işlem adları); arayüz Türkçe gösterir.
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- Kullanıcılar
-- ---------------------------------------------------------------------
INSERT INTO users (name, email, handle, pass_hash, is_admin) VALUES
  ('Hakan Gürsoy', 'hakan@demo.com',  'hakan',  'demo-hash', true),
  ('Ferhat İnal',  'ferhat@demo.com', 'ferhat', 'demo-hash', false),
  ('Baran Yılmaz', 'baran@demo.com',  'baran',  'demo-hash', false),
  ('Ayşe Demir',   'ayse@demo.com',   'ayse',   'demo-hash', false),
  ('Mehmet Kaya',  'mehmet@demo.com', 'mehmet', 'demo-hash', false);

INSERT INTO user_prefs (user_id, home_layout)
SELECT id, '["my_tasks","active_sprint","notifications"]'::jsonb FROM users WHERE handle = 'hakan';

-- ---------------------------------------------------------------------
-- Projeler, üyeler, pano sütunları
-- ---------------------------------------------------------------------
INSERT INTO projects (name, code, description) VALUES
  ('Binary 1001', 'SCRUM', 'Jira / ProjectLibre benzeri proje yönetim uygulaması'),
  ('Kampüs Etkinlik Uygulaması', 'KAMP', 'Öğrenci kulüplerinin etkinliklerini duyurduğu mobil uygulama');

INSERT INTO project_members (project_id, user_id, role)
SELECT p.id, u.id, m.role
  FROM (VALUES ('SCRUM','hakan','project_manager'), ('SCRUM','ferhat','member'),
               ('SCRUM','baran','member'),          ('SCRUM','ayse','member'),
               ('SCRUM','mehmet','viewer'),
               ('KAMP','mehmet','project_manager'), ('KAMP','ayse','member'),
               ('KAMP','baran','member'),           ('KAMP','hakan','viewer')
       ) AS m(code, handle, role)
  JOIN projects p ON p.code = m.code
  JOIN users u    ON u.handle = m.handle;

INSERT INTO board_columns (project_id, name, kind, position)
SELECT p.id, c.name, c.kind, c.pos
  FROM (VALUES ('SCRUM','To Do','todo',0), ('SCRUM','In Progress','progress',1),
               ('SCRUM','In Review','qa',2), ('SCRUM','Done','done',3),
               ('KAMP','Yapılacak','todo',0), ('KAMP','Yapılıyor','progress',1),
               ('KAMP','Bitti','done',2)
       ) AS c(code, name, kind, pos)
  JOIN projects p ON p.code = c.code;

-- ---------------------------------------------------------------------
-- Sprintler ve epicler
-- ---------------------------------------------------------------------
INSERT INTO sprints (project_id, name, goal, start_date, end_date, status, closed_at)
SELECT p.id, s.name, s.goal, s.sd, s.ed, s.status, s.closed
  FROM (VALUES
          ('SCRUM','Sprint 1','Altyapı: depo, veritabanı, ortak tipler', DATE '2026-11-02', DATE '2026-11-15', 'closed', TIMESTAMPTZ '2026-11-15 18:00+03'),
          ('SCRUM','Sprint 2','Kimlik doğrulama ve proje yönetimi',      DATE '2026-11-16', DATE '2026-11-29', 'active', NULL),
          ('SCRUM','Sprint 3','Pano, arama ve sprint ekranları',         DATE '2026-11-30', DATE '2026-12-13', 'planned', NULL),
          ('KAMP', 'Sprint 1','Etkinlik listesi ve kayıt',               DATE '2026-11-23', DATE '2026-12-06', 'active', NULL)
       ) AS s(code, name, goal, sd, ed, status, closed)
  JOIN projects p ON p.code = s.code;

INSERT INTO epics (project_id, code, name, color)
SELECT p.id, e.ecode, e.name, e.color
  FROM (VALUES ('SCRUM','E1','Altyapı: kod deposu ve veritabanı', '#A855F7'),
               ('SCRUM','E2','Kimlik, Proje ve Üyelik',           '#3B82F6'),
               ('SCRUM','E3','Pano ve Görevler',                  '#10B981'),
               ('SCRUM','E4','Sprint ve Raporlar',                '#F59E0B'),
               ('SCRUM','E5','Gantt ve Bağımlılıklar',            '#EF4444'),
               ('KAMP', 'E1','MVP: etkinlik akışı',               '#8B5CF6')
       ) AS e(code, ecode, name, color)
  JOIN projects p ON p.code = e.code;

INSERT INTO tags (project_id, name, color)
SELECT p.id, t.name, t.color
  FROM (VALUES ('SCRUM','Must','#DC2626'), ('SCRUM','Sprint0_devir','#F59E0B'),
               ('SCRUM','backend','#2563EB'), ('SCRUM','frontend','#DB2777'),
               ('SCRUM','veritabani','#16A34A'),
               ('KAMP','mobil','#0EA5E9'), ('KAMP','tasarim','#A855F7')
       ) AS t(code, name, color)
  JOIN projects p ON p.code = t.code;

-- ---------------------------------------------------------------------
-- Görevler. number tetikleyiciyle verilir; ORDER BY ord sayesinde sıra sabittir
-- (SCRUM-1..17, ardından alt görevler SCRUM-18..20; KAMP-1..10).
-- ---------------------------------------------------------------------
INSERT INTO tasks (project_id, title, description, type, priority, story_points,
                   start_date, due_date, assignee_id, creator_id, column_id, sprint_id, epic_id,
                   in_progress_at, done_at)
SELECT p.id, v.title, v.descr, v.type, v.priority, v.sp, v.sd, v.dd,
       (SELECT id FROM users WHERE handle = v.assignee),
       (SELECT id FROM users WHERE handle = v.creator),
       (SELECT id FROM board_columns WHERE project_id = p.id AND kind = v.col),
       (SELECT id FROM sprints WHERE project_id = p.id AND name = v.sprint),
       (SELECT id FROM epics   WHERE project_id = p.id AND code = v.epic),
       CASE WHEN v.col IN ('progress','qa','done') THEN v.sd::timestamptz + interval '9 hours' END,
       CASE WHEN v.col = 'done' THEN v.dd::timestamptz + interval '17 hours' END
  FROM (VALUES
    -- ord, proje, başlık, açıklama, tür, öncelik, SP, başlangıç, bitiş, atanan, oluşturan, sütun, sprint, epic
    ( 1,'SCRUM','Git deposunu ve proje iskeletini oluştur','Monorepo, lint ve CI ayarları','task','medium',2, DATE '2026-11-02', DATE '2026-11-03','ferhat','hakan','done','Sprint 1','E1'),
    ( 2,'SCRUM','Veritabanı tablolarını tasarla ve oluştur','PostgreSQL şeması, ER diyagramı, migration dosyaları','task','urgent',5, DATE '2026-11-03', DATE '2026-11-14','hakan','hakan','qa','Sprint 1','E1'),
    ( 3,'SCRUM','Kullanıcı kaydı ve girişini yap (arka uç)','JWT access token ve refresh token ile oturum','story','urgent',5, DATE '2026-11-16', DATE '2026-11-22','ferhat','hakan','progress','Sprint 2','E2'),
    ( 4,'SCRUM','Proje oluşturma ve projeye üye ekleme','Proje yöneticisi üye davet eder ve rol verir','story','high',3, DATE '2026-11-23', DATE '2026-11-28','ayse','hakan','todo','Sprint 2','E2'),
    ( 5,'SCRUM','Ortak tipleri tanımla','Öncelik, rol ve durum listeleri backend ile frontend arasında ortak','task','high',2, DATE '2026-11-04', DATE '2026-11-07','baran','hakan','done','Sprint 1','E1'),
    ( 6,'SCRUM','Kanban panosu ekranı','Sütunlar ve görev kartları','story','high',5, DATE '2026-11-18', DATE '2026-11-27','ayse','hakan','progress','Sprint 2','E3'),
    ( 7,'SCRUM','Görevi sürükle-bırak ile başka sütuna taşı','Sütun değişince aktivite kaydı ve görev olayı yazılır','story','medium',3, NULL, NULL,'ayse','hakan','todo','Sprint 3','E3'),
    ( 8,'SCRUM','Sprint oluşturma ve başlatma','Projede aynı anda tek aktif sprint','story','high',3, NULL, NULL,'baran','hakan','todo','Sprint 3','E4'),
    ( 9,'SCRUM','Backlog ekranı','Sprinte alınmamış görevlerin listesi','story','medium',3, NULL, NULL,'mehmet','hakan','todo',NULL,'E4'),
    (10,'SCRUM','Gantt şeması görünümü','Başlangıç-bitiş tarihleri ve bağımlılık okları','story','medium',8, NULL, NULL,'mehmet','hakan','todo',NULL,'E5'),
    (11,'SCRUM','Görev bağımlılığı ekleme','FS, SS, FF, SF türleri ve gecikme günü','story','medium',5, NULL, NULL,'hakan','hakan','todo',NULL,'E5'),
    (12,'SCRUM','Giriş ekranında boş şifreyle hata mesajı çıkmıyor','Şifre alanı boşken form gönderilince sayfa donuyor','bug','low',1, DATE '2026-11-24', DATE '2026-11-25','baran','ayse','qa','Sprint 2','E2'),
    (13,'SCRUM','Görev arama (tam metin)','Başlık ve açıklamada Türkçe arama','story','medium',3, NULL, NULL,'hakan','hakan','todo','Sprint 3','E3'),
    (14,'SCRUM','Bildirim sistemi','Atama, bahsetme ve son tarih bildirimleri','story','low',5, NULL, NULL,'ferhat','hakan','todo',NULL,NULL),
    (15,'SCRUM','Dosya eki yükleme','Görev başına en fazla 10 MB dosya','story','low',3, NULL, NULL,'mehmet','hakan','todo',NULL,'E3'),
    (16,'SCRUM','Zaman takibi sayacı','Başlat / durdur ve elle süre girişi','story','medium',3, NULL, NULL,'ayse','hakan','todo',NULL,'E3'),
    (17,'SCRUM','Burndown raporu','Sprint boyunca kalan story point grafiği','story','low',5, NULL, NULL,'baran','hakan','todo',NULL,'E4'),
    ( 1,'KAMP','Etkinlik listesi ekranı','Yaklaşan etkinlikler tarih sırasıyla','story','high',5, DATE '2026-11-23', DATE '2026-11-28','ayse','mehmet','done','Sprint 1','E1'),
    ( 2,'KAMP','Etkinlik detay sayfası','Yer, saat, kontenjan ve açıklama','story','high',3, DATE '2026-11-25', DATE '2026-12-01','ayse','mehmet','progress','Sprint 1','E1'),
    ( 3,'KAMP','Etkinliğe kayıt olma','Kontenjan dolunca kayıt kapanır','story','urgent',5, DATE '2026-11-27', DATE '2026-12-04','baran','mehmet','progress','Sprint 1','E1'),
    ( 4,'KAMP','Kulüp profili','Kulübün açıklaması ve etkinlikleri','story','medium',3, NULL, NULL,'baran','mehmet','todo','Sprint 1','E1'),
    ( 5,'KAMP','Bildirim izni ekranı','Mobil bildirim izni istenir','task','low',1, NULL, NULL,'ayse','mehmet','todo',NULL,NULL),
    ( 6,'KAMP','Uygulama ikonu ve açılış ekranı','Logo ve renk paleti','task','low',2, DATE '2026-11-23', DATE '2026-11-24','mehmet','mehmet','done','Sprint 1',NULL),
    ( 7,'KAMP','Tarih seçici yanlış saat dilimini gösteriyor','Etkinlik saati 3 saat geri görünüyor','bug','high',2, DATE '2026-11-28', DATE '2026-11-30','baran','ayse','todo','Sprint 1','E1'),
    ( 8,'KAMP','Etkinlik arama ve filtreleme','Kategori ve tarihe göre filtre','story','medium',3, NULL, NULL,'ayse','mehmet','todo',NULL,'E1'),
    ( 9,'KAMP','Admin paneli: etkinlik onayı','Kulüp etkinlikleri yayından önce onaylanır','story','medium',5, NULL, NULL,'mehmet','mehmet','todo',NULL,NULL),
    (10,'KAMP','Kullanıcı geri bildirim formu','Uygulama içinden öneri gönderme','task','low',1, NULL, NULL,NULL,'mehmet','todo',NULL,NULL)
  ) AS v(ord, code, title, descr, type, priority, sp, sd, dd, assignee, creator, col, sprint, epic)
  JOIN projects p ON p.code = v.code
 ORDER BY v.code DESC, v.ord;   -- SCRUM önce, sonra KAMP

-- Alt görevler (SCRUM-18..20, üst görev SCRUM-2)
INSERT INTO tasks (project_id, title, type, parent_id, assignee_id, creator_id, column_id, sprint_id, estimate_min, done_at)
SELECT t.project_id, s.title, 'subtask', t.id,
       (SELECT id FROM users WHERE handle = 'hakan'), t.creator_id,
       (SELECT id FROM board_columns WHERE project_id = t.project_id AND kind = s.col),
       t.sprint_id, s.est,
       CASE WHEN s.col = 'done' THEN TIMESTAMPTZ '2026-11-10 17:00+03' END
  FROM tasks t
  JOIN projects p ON p.id = t.project_id AND p.code = 'SCRUM',
       (VALUES (1,'ER diyagramını çiz','done',120),
               (2,'001-003 migration dosyalarını yaz','done',240),
               (3,'Demo veri betiğini hazırla','qa',60)) AS s(ord, title, col, est)
 WHERE t.number = 2
 ORDER BY s.ord;

-- ---------------------------------------------------------------------
-- Bağımlılıklar (görev anahtarıyla: SCRUM-1 → SCRUM-2 ...)
-- ---------------------------------------------------------------------
INSERT INTO task_dependencies (predecessor_id, successor_id, type, lag_days)
SELECT a.id, b.id, d.type, d.lag
  FROM (VALUES ('SCRUM',1,2,'FS',0), ('SCRUM',2,3,'FS',0), ('SCRUM',3,4,'FS',0),
               ('SCRUM',6,7,'FS',0), ('SCRUM',11,10,'SS',2), ('SCRUM',8,17,'FS',0),
               ('KAMP',1,2,'FS',0),  ('KAMP',2,3,'SS',1)
       ) AS d(code, pre, suc, type, lag)
  JOIN projects p ON p.code = d.code
  JOIN tasks a ON a.project_id = p.id AND a.number = d.pre
  JOIN tasks b ON b.project_id = p.id AND b.number = d.suc;

-- ---------------------------------------------------------------------
-- Etiketler, izleyiciler, yorumlar
-- ---------------------------------------------------------------------
INSERT INTO task_tags (task_id, tag_id)
SELECT t.id, g.id
  FROM (VALUES ('SCRUM',2,'veritabani'), ('SCRUM',2,'Sprint0_devir'), ('SCRUM',3,'backend'),
               ('SCRUM',3,'Must'), ('SCRUM',5,'backend'), ('SCRUM',5,'frontend'),
               ('SCRUM',6,'frontend'), ('SCRUM',6,'Must'), ('SCRUM',12,'frontend'),
               ('SCRUM',13,'veritabani'), ('KAMP',1,'mobil'), ('KAMP',2,'mobil'),
               ('KAMP',6,'tasarim'), ('KAMP',7,'mobil')
       ) AS x(code, num, tag)
  JOIN projects p ON p.code = x.code
  JOIN tasks t ON t.project_id = p.id AND t.number = x.num
  JOIN tags g  ON g.project_id = p.id AND g.name = x.tag;

INSERT INTO watchers (task_id, user_id)
SELECT t.id, u.id
  FROM (VALUES ('SCRUM',2,'ferhat'), ('SCRUM',2,'baran'), ('SCRUM',3,'hakan'),
               ('SCRUM',6,'baran'), ('KAMP',3,'mehmet')) AS x(code, num, handle)
  JOIN projects p ON p.code = x.code
  JOIN tasks t ON t.project_id = p.id AND t.number = x.num
  JOIN users u ON u.handle = x.handle;

INSERT INTO comments (task_id, user_id, body, created_at)
SELECT t.id, u.id, x.body, x.at
  FROM (VALUES
    ('SCRUM',2,'ferhat','@hakan sessions tablosu hazır olunca giriş uç noktasına başlıyorum.', TIMESTAMPTZ '2026-11-05 10:12+03'),
    ('SCRUM',2,'hakan', '@ferhat refresh token artık hash olarak tutuluyor, 003 migration''ına bak.', TIMESTAMPTZ '2026-11-30 09:40+03'),
    ('SCRUM',3,'baran', 'Öncelik değerleri ortak tiplerde low/medium/high/urgent.', TIMESTAMPTZ '2026-11-17 14:05+03'),
    ('SCRUM',12,'ayse', 'Chrome''da tekrar ediyor, Firefox''ta sorun yok.', TIMESTAMPTZ '2026-11-24 16:30+03'),
    ('KAMP',3,'mehmet', 'Kontenjan dolunca buton gri olsun.', TIMESTAMPTZ '2026-11-27 11:00+03')
  ) AS x(code, num, handle, body, at)
  JOIN projects p ON p.code = x.code
  JOIN tasks t ON t.project_id = p.id AND t.number = x.num
  JOIN users u ON u.handle = x.handle;

-- ---------------------------------------------------------------------
-- Zaman kayıtları (elle girilmiş; çalışan sayaç yok)
-- ---------------------------------------------------------------------
INSERT INTO time_entries (task_id, user_id, kind, started_at, ended_at, seconds, note)
SELECT t.id, u.id, 'manual', x.st, x.st + make_interval(secs => x.sec), x.sec, x.note
  FROM (VALUES ('SCRUM',2,'hakan',  TIMESTAMPTZ '2026-11-03 10:00+03', 9000,  'Tablo taslağı'),
               ('SCRUM',2,'hakan',  TIMESTAMPTZ '2026-11-10 13:00+03', 14400, 'Migration ve testler'),
               ('SCRUM',3,'ferhat', TIMESTAMPTZ '2026-11-18 09:30+03', 10800, 'Giriş uç noktası'),
               ('SCRUM',6,'ayse',   TIMESTAMPTZ '2026-11-19 14:00+03', 7200,  'Pano bileşeni'),
               ('KAMP',1,'ayse',    TIMESTAMPTZ '2026-11-24 10:00+03', 5400,  'Liste ekranı')
       ) AS x(code, num, handle, st, sec, note)
  JOIN projects p ON p.code = x.code
  JOIN tasks t ON t.project_id = p.id AND t.number = x.num
  JOIN users u ON u.handle = x.handle;

-- ---------------------------------------------------------------------
-- Şablon, kayıtlı sorgu, bildirimler
-- ---------------------------------------------------------------------
INSERT INTO templates (project_id, name, title, description, priority, tags, creator_id)
SELECT p.id, 'hata-raporu', '[Hata] ', E'Adımlar:\n1. \n\nBeklenen:\n\nGerçekleşen:\n', 'medium',
       '["frontend"]'::jsonb, (SELECT id FROM users WHERE handle = 'hakan')
  FROM projects p WHERE p.code = 'SCRUM';

INSERT INTO saved_queries (user_id, project_id, name, query)
SELECT u.id, p.id, 'Benim açık görevlerim', 'assignee = me AND status != done'
  FROM users u, projects p WHERE u.handle = 'hakan' AND p.code = 'SCRUM';

INSERT INTO notifications (user_id, type, project_id, task_id, message, is_read, dedupe_key)
SELECT u.id, x.type, p.id, t.id, x.msg, x.is_read, x.type || ':' || t.id
  FROM (VALUES ('hakan', 'mentioned',      'SCRUM',2,  'Ferhat İnal sizden SCRUM-2''de bahsetti', true),
               ('ferhat','mentioned',      'SCRUM',2,  'Hakan Gürsoy sizden SCRUM-2''de bahsetti', false),
               ('baran', 'assigned',       'SCRUM',12, 'SCRUM-12 size atandı', true),
               ('ayse',  'due_soon',       'SCRUM',4,  'SCRUM-4''ün bitiş tarihi yaklaşıyor', false),
               ('mehmet','status_changed', 'KAMP',1,   'KAMP-1 Bitti sütununa taşındı', false)
       ) AS x(handle, type, code, num, msg, is_read)
  JOIN users u    ON u.handle = x.handle
  JOIN projects p ON p.code = x.code
  JOIN tasks t    ON t.project_id = p.id AND t.number = x.num;

-- ---------------------------------------------------------------------
-- Aktivite kaydı ve rapor olayları
-- ---------------------------------------------------------------------
INSERT INTO activity_log (project_id, task_id, task_key, user_id, action, detail, created_at)
SELECT p.id, t.id, p.code || '-' || t.number, u.id, x.action, x.detail::jsonb, x.at
  FROM (VALUES
    ('SCRUM',2,'hakan', 'status_changed','{"field":"status","from":"To Do","to":"In Progress"}', TIMESTAMPTZ '2026-11-03 09:00+03'),
    ('SCRUM',2,'hakan', 'status_changed','{"field":"status","from":"In Progress","to":"In Review"}', TIMESTAMPTZ '2026-11-29 18:00+03'),
    ('SCRUM',1,'ferhat','status_changed','{"field":"status","from":"In Progress","to":"Done"}', TIMESTAMPTZ '2026-11-03 17:00+03'),
    ('SCRUM',12,'ayse', 'task_created',  '{}', TIMESTAMPTZ '2026-11-24 16:20+03'),
    ('KAMP',1,'ayse',   'status_changed','{"field":"status","from":"In Progress","to":"Done"}', TIMESTAMPTZ '2026-11-28 17:00+03')
  ) AS x(code, num, handle, action, detail, at)
  JOIN projects p ON p.code = x.code
  JOIN tasks t    ON t.project_id = p.id AND t.number = x.num
  JOIN users u    ON u.handle = x.handle;

-- Her görev için "created" olayı; tamamlananlar için "moved → done"
INSERT INTO task_events (project_id, task_id, type, to_kind, at)
SELECT project_id, id, 'created', 'todo', created_at FROM tasks;
INSERT INTO task_events (project_id, task_id, type, to_kind, at)
SELECT project_id, id, 'moved', 'done', done_at FROM tasks WHERE done_at IS NOT NULL;

COMMIT;
