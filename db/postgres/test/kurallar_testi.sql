-- =====================================================================
-- Veritabanı kurallarının testi. Migration 001-003 ve demo_veri.sql yüklendikten sonra çalıştırın.
-- Olumsuz testler yasak bir işlemi dener ve veritabanının bunu BEKLENEN hata koduyla
-- (SQLSTATE) reddettiğini doğrular; ilgisiz bir hata testi geçirmez.
--   23505 = benzersizlik ihlali, 23514 = CHECK ihlali, 23503 = yabancı anahtar ihlali,
--   P0001 = tetikleyicinin verdiği hata
-- Hiçbir değişiklik kalıcı olmaz (sonunda ROLLBACK).
-- =====================================================================

BEGIN;

CREATE TEMP TABLE sonuc (no SERIAL, test TEXT, durum TEXT);

-- Görev anahtarından (SCRUM-2) görev kimliği
CREATE FUNCTION pg_temp.g(kod TEXT, num INT) RETURNS BIGINT AS $$
  SELECT t.id FROM tasks t JOIN projects p ON p.id = t.project_id
   WHERE p.code = kod AND t.number = num
$$ LANGUAGE sql STABLE;

CREATE PROCEDURE pg_temp.reddedilmeli(ad TEXT, beklenen TEXT, sql TEXT) AS $$
BEGIN
  BEGIN
    EXECUTE sql;
    INSERT INTO sonuc(test, durum) VALUES (ad, 'BAŞARISIZ (kabul edildi)');
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO sonuc(test, durum) VALUES (ad,
      CASE WHEN SQLSTATE = beklenen THEN 'GEÇTİ'
           ELSE 'BAŞARISIZ (' || SQLSTATE || ': ' || SQLERRM || ')' END);
  END;
END;
$$ LANGUAGE plpgsql;

CREATE PROCEDURE pg_temp.dogru_olmali(ad TEXT, kosul BOOLEAN) AS $$
BEGIN
  INSERT INTO sonuc(test, durum) VALUES (ad, CASE WHEN kosul THEN 'GEÇTİ' ELSE 'BAŞARISIZ' END);
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------
-- Kullanıcı ve üyelik
-- ---------------------------------------------------------------------
CALL pg_temp.reddedilmeli('Aynı e-posta (büyük harfle) ikinci kez kaydolamaz', '23505',
  $q$INSERT INTO users(name,email,handle,pass_hash) VALUES('X','HAKAN@demo.com','x1','h')$q$);
CALL pg_temp.reddedilmeli('Geçersiz e-posta biçimi', '23514',
  $q$INSERT INTO users(name,email,handle,pass_hash) VALUES('X','gecersiz','x2','h')$q$);
CALL pg_temp.reddedilmeli('Geçersiz proje rolü', '23514',
  $q$UPDATE project_members SET role='patron' WHERE role='viewer'$q$);
CALL pg_temp.reddedilmeli('Eski Türkçe rol değeri (proje_yoneticisi) artık geçersiz', '23514',
  $q$UPDATE project_members SET role='proje_yoneticisi' WHERE role='viewer'$q$);
CALL pg_temp.reddedilmeli('Görev açmış kullanıcı silinemez (NO ACTION)', '23503',
  $q$DELETE FROM users WHERE handle='mehmet'$q$);

-- ---------------------------------------------------------------------
-- Oturumlar
-- ---------------------------------------------------------------------
CALL pg_temp.reddedilmeli('Oturum token''ı düz metin saklanamaz (yalnızca SHA-256 hash)', '23514',
  $q$INSERT INTO sessions(user_id,token_hash)
     SELECT id, rpad('duz-metin-token', 64, 'x') FROM users WHERE handle='ferhat'$q$);

-- ---------------------------------------------------------------------
-- Görevler
-- ---------------------------------------------------------------------
CALL pg_temp.reddedilmeli('Eski Türkçe öncelik değeri (acil) artık geçersiz', '23514',
  $q$UPDATE tasks SET priority='acil' WHERE id = pg_temp.g('SCRUM',2)$q$);
CALL pg_temp.reddedilmeli('Boş görev başlığı', '23514',
  $q$UPDATE tasks SET title='   ' WHERE id = pg_temp.g('SCRUM',1)$q$);
CALL pg_temp.reddedilmeli('Bitiş tarihi başlangıçtan önce olamaz', '23514',
  $q$UPDATE tasks SET due_date = start_date - 1 WHERE id = pg_temp.g('SCRUM',2)$q$);
CALL pg_temp.reddedilmeli('Alt görevin altına alt görev', 'P0001',
  $q$INSERT INTO tasks(project_id,title,type,parent_id,creator_id,column_id)
     SELECT project_id,'x','subtask',id,creator_id,column_id FROM tasks WHERE id = pg_temp.g('SCRUM',18)$q$);
CALL pg_temp.reddedilmeli('Alt görev türünde olup üst görevi olmayan kayıt', '23514',
  $q$INSERT INTO tasks(project_id,title,type,creator_id,column_id)
     SELECT project_id,'x','subtask',creator_id,column_id FROM tasks WHERE id = pg_temp.g('SCRUM',1)$q$);
CALL pg_temp.reddedilmeli('Görev başka projenin sprintine eklenemez', 'P0001',
  $q$UPDATE tasks SET sprint_id = (SELECT s.id FROM sprints s JOIN projects p ON p.id = s.project_id
                                    WHERE p.code='KAMP' LIMIT 1)
      WHERE id = pg_temp.g('SCRUM',9)$q$);

-- ---------------------------------------------------------------------
-- Sprint ve bağımlılıklar
-- ---------------------------------------------------------------------
CALL pg_temp.reddedilmeli('Aynı projede ikinci aktif sprint', '23505',
  $q$UPDATE sprints SET status='active' WHERE name='Sprint 3'$q$);
-- Kendine bağımlılığı CHECK'ten önce döngü tetikleyicisi (BEFORE) yakalar → P0001
CALL pg_temp.reddedilmeli('Görev kendine bağımlı olamaz', 'P0001',
  $q$INSERT INTO task_dependencies(predecessor_id,successor_id) VALUES (pg_temp.g('SCRUM',1), pg_temp.g('SCRUM',1))$q$);
CALL pg_temp.reddedilmeli('Bağımlılık döngüsü (4 → 1, zincir 1→2→3→4 varken)', 'P0001',
  $q$INSERT INTO task_dependencies(predecessor_id,successor_id) VALUES (pg_temp.g('SCRUM',4), pg_temp.g('SCRUM',1))$q$);
CALL pg_temp.reddedilmeli('Projeler arası bağımlılık kurulamaz', 'P0001',
  $q$INSERT INTO task_dependencies(predecessor_id,successor_id) VALUES (pg_temp.g('SCRUM',5), pg_temp.g('KAMP',4))$q$);

-- ---------------------------------------------------------------------
-- Zaman, ek, şablon
-- ---------------------------------------------------------------------
CALL pg_temp.reddedilmeli('Kullanıcı başına ikinci çalışan sayaç', '23505',
  $q$INSERT INTO time_entries(task_id,user_id,kind,started_at)
     SELECT t.id, u.id, 'timer', now() FROM users u,
            (VALUES (pg_temp.g('SCRUM',2)), (pg_temp.g('SCRUM',13))) AS t(id)
      WHERE u.handle='hakan'$q$);
CALL pg_temp.reddedilmeli('24 saatten uzun zaman kaydı', '23514',
  $q$INSERT INTO time_entries(task_id,user_id,kind,started_at,seconds)
     SELECT id,assignee_id,'manual',now(),90000 FROM tasks WHERE id = pg_temp.g('SCRUM',2)$q$);
CALL pg_temp.reddedilmeli('10 MB üstü dosya eki', '23514',
  $q$INSERT INTO attachments(task_id,user_id,filename,mime,size_bytes,stored_name)
     SELECT id,assignee_id,'a.zip','application/zip',20000000,'abc' FROM tasks WHERE id = pg_temp.g('SCRUM',2)$q$);
CALL pg_temp.reddedilmeli('"bug" adlı şablon (ayrılmış ad)', '23514',
  $q$INSERT INTO templates(project_id,name) SELECT id,'Bug' FROM projects WHERE code='SCRUM'$q$);

-- ---------------------------------------------------------------------
-- Aktivite kaydı (NFR-05)
-- ---------------------------------------------------------------------
CALL pg_temp.reddedilmeli('Aktivite kaydı güncellenemez', 'P0001',
  $q$UPDATE activity_log SET action='changed'$q$);
CALL pg_temp.reddedilmeli('Aktivite kaydı silinemez', 'P0001',
  $q$DELETE FROM activity_log$q$);
CALL pg_temp.reddedilmeli('Aktivite kaydında kullanıcı elle boşaltılamaz', 'P0001',
  $q$UPDATE activity_log SET user_id = NULL$q$);

-- Aktivitesi olan kullanıcı silinebilir; kayıt kalır, user_id boşalır
DO $$
DECLARE uid BIGINT; aid BIGINT; ok BOOLEAN;
BEGIN
  INSERT INTO users(name,email,handle,pass_hash) VALUES('Geçici','gecici@demo.com','gecici','h') RETURNING id INTO uid;
  INSERT INTO activity_log(project_id,user_id,action) SELECT id, uid, 'project_viewed' FROM projects WHERE code='KAMP'
    RETURNING id INTO aid;
  DELETE FROM users WHERE id = uid;
  SELECT user_id IS NULL INTO ok FROM activity_log WHERE id = aid;
  CALL pg_temp.dogru_olmali('Kullanıcı silinince aktivite kaydı kalır, kişi bilgisi boşalır', coalesce(ok, false));
EXCEPTION WHEN OTHERS THEN
  INSERT INTO sonuc(test, durum) VALUES ('Kullanıcı silinince aktivite kaydı kalır',
    'BAŞARISIZ (' || SQLSTATE || ': ' || SQLERRM || ')');
END $$;

-- ---------------------------------------------------------------------
-- Olumlu testler: izin verilmesi / çalışması gerekenler
-- ---------------------------------------------------------------------
INSERT INTO sonuc(test, durum)
SELECT 'Tam metin arama: "tablo" araması SCRUM-2''yi bulur (tablolarını → tablo)',
       CASE WHEN EXISTS (SELECT 1 FROM tasks WHERE id = pg_temp.g('SCRUM',2)
                            AND search_vector @@ websearch_to_tsquery('turkish', 'tablo'))
            THEN 'GEÇTİ' ELSE 'BAŞARISIZ' END;
INSERT INTO sonuc(test, durum)
SELECT 'Tam metin arama: ilgisiz görev bulunmaz',
       CASE WHEN NOT EXISTS (SELECT 1 FROM tasks WHERE id = pg_temp.g('SCRUM',1)
                                AND search_vector @@ websearch_to_tsquery('turkish', 'tablo'))
            THEN 'GEÇTİ' ELSE 'BAŞARISIZ' END;

-- Proje silme: içinde görev, alt görev, bağımlılık, yorum, zaman kaydı, bildirim ve
-- aktivite kaydı olan SCRUM projesi silinir. Hepsi zincirleme silinmeli; KAMP projesi etkilenmemeli.
DO $$
DECLARE
  pid BIGINT;
  once_aktivite INT;
  kalan INT;
  kamp_once INT;
  kamp_sonra INT;
BEGIN
  SELECT id INTO pid FROM projects WHERE code = 'SCRUM';
  SELECT count(*) INTO once_aktivite FROM activity_log WHERE project_id = pid;
  SELECT count(*) INTO kamp_once FROM tasks t JOIN projects p ON p.id = t.project_id WHERE p.code = 'KAMP';

  DELETE FROM projects WHERE id = pid;

  SELECT (SELECT count(*) FROM tasks          WHERE project_id = pid)
       + (SELECT count(*) FROM activity_log   WHERE project_id = pid)
       + (SELECT count(*) FROM task_events    WHERE project_id = pid)
       + (SELECT count(*) FROM notifications  WHERE project_id = pid)
       + (SELECT count(*) FROM board_columns  WHERE project_id = pid)
       + (SELECT count(*) FROM sprints        WHERE project_id = pid)
       + (SELECT count(*) FROM comments c  WHERE NOT EXISTS (SELECT 1 FROM tasks t WHERE t.id = c.task_id))
       + (SELECT count(*) FROM time_entries e WHERE NOT EXISTS (SELECT 1 FROM tasks t WHERE t.id = e.task_id))
       + (SELECT count(*) FROM task_dependencies d WHERE NOT EXISTS (SELECT 1 FROM tasks t WHERE t.id = d.predecessor_id))
    INTO kalan;
  SELECT count(*) INTO kamp_sonra FROM tasks t JOIN projects p ON p.id = t.project_id WHERE p.code = 'KAMP';

  CALL pg_temp.dogru_olmali(
    format('Proje silinince görevler, aktivite (%s kayıt) ve diğer kayıtlar zincirleme silinir', once_aktivite),
    once_aktivite > 0 AND kalan = 0);
  CALL pg_temp.dogru_olmali('Proje silinince başka projenin görevleri etkilenmez',
    kamp_once = 10 AND kamp_sonra = 10);
EXCEPTION WHEN OTHERS THEN
  INSERT INTO sonuc(test, durum) VALUES ('Proje silme', 'BAŞARISIZ (' || SQLSTATE || ': ' || SQLERRM || ')');
END $$;

SELECT no, test, durum FROM sonuc ORDER BY no;
SELECT count(*) FILTER (WHERE durum = 'GEÇTİ') AS gecen, count(*) AS toplam FROM sonuc;

ROLLBACK;
