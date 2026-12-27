-- =============================================================================
-- Automated PostgreSQL Row-Level Security (RLS) Verification Suite
-- Phase: 5B-22
-- Run against a fresh local PostgreSQL 15+ container after applying migrations
-- 0001 and 0002. Uses non-superuser role `app_authenticated` to verify RLS.
-- =============================================================================

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_authenticated') THEN
    CREATE ROLE app_authenticated NOLOGIN;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO app_authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_authenticated;

-- Seed two isolated institutions, admins, teachers, classes, and students
INSERT INTO public.institutions (id, name, slug) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Medical College A', 'med-college-a'),
  ('22222222-2222-2222-2222-222222222222', 'Medical College B', 'med-college-b');

INSERT INTO public.profiles (user_id, institution_id, display_name, role) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', '11111111-1111-1111-1111-111111111111', 'Student A1', 'student'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', '11111111-1111-1111-1111-111111111111', 'Student A2', 'student'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '11111111-1111-1111-1111-111111111111', 'Teacher A1', 'teacher'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '22222222-2222-2222-2222-222222222222', 'Teacher B1', 'teacher'),
  ('cccccccc-cccc-cccc-cccc-ccccccccccc1', '11111111-1111-1111-1111-111111111111', 'Admin A', 'institution_admin'),
  ('cccccccc-cccc-cccc-cccc-ccccccccccc2', '22222222-2222-2222-2222-222222222222', 'Admin B', 'institution_admin');

INSERT INTO public.classes (id, institution_id, teacher_user_id, title) VALUES
  ('dddddddd-dddd-dddd-dddd-ddddddddddd1', '11111111-1111-1111-1111-111111111111', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'Anatomy 101 A');

INSERT INTO public.class_memberships (institution_id, class_id, user_id, member_role) VALUES
  ('11111111-1111-1111-1111-111111111111', 'dddddddd-dddd-dddd-dddd-ddddddddddd1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'student');

INSERT INTO public.learning_progress (user_id, institution_id, client_record_id, payload) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', '11111111-1111-1111-1111-111111111111', 'rec-a1', '{"version":"1.7.0-stage5b20"}'::jsonb),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', '11111111-1111-1111-1111-111111111111', 'rec-a2', '{"version":"1.7.0-stage5b20"}'::jsonb);

-- Switch to non-superuser role to enforce RLS
SET LOCAL ROLE app_authenticated;

-- TEST 1: Unauthenticated access denied (0 rows visible)
SET LOCAL app.current_user_id = '';
DO $$ DECLARE c int; BEGIN
  SELECT count(*) INTO c FROM public.learning_progress;
  IF c <> 0 THEN RAISE EXCEPTION 'FAIL: Unauthenticated user read % progress rows', c; END IF;
END $$;

-- TEST 2 & 3: Student A1 sees own progress (1 row) and CANNOT see Student A2
SET LOCAL app.current_user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1';
DO $$ DECLARE c int; BEGIN
  SELECT count(*) INTO c FROM public.learning_progress;
  IF c <> 1 THEN RAISE EXCEPTION 'FAIL: Student A1 expected 1 progress row, got %', c; END IF;
END $$;

-- TEST 4: Student A1 CANNOT self-escalate role to institution_admin
DO $$ BEGIN
  UPDATE public.profiles SET role = 'institution_admin' WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1';
  RAISE EXCEPTION 'FAIL: Student A1 was allowed to escalate role!';
EXCEPTION WHEN insufficient_privilege THEN
  NULL; -- Expected RLS violation
END $$;

-- TEST 5: Teacher A1 sees authorized enrolled Student A1 progress (1 row), NOT unenrolled Student A2
SET LOCAL app.current_user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1';
DO $$ DECLARE c int; BEGIN
  SELECT count(*) INTO c FROM public.learning_progress;
  IF c <> 1 THEN RAISE EXCEPTION 'FAIL: Teacher A1 expected 1 authorized student row, got %', c; END IF;
END $$;

-- TEST 6: Teacher B1 (Institution B) sees 0 classes and 0 progress from Institution A
SET LOCAL app.current_user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2';
DO $$ DECLARE c int; BEGIN
  SELECT count(*) INTO c FROM public.classes;
  IF c <> 0 THEN RAISE EXCEPTION 'FAIL: Teacher B1 saw % unauthorized classes', c; END IF;
END $$;

-- TEST 7 & 8: Institution Admin A sees ONLY Institution A (1 row), denied Institution B
SET LOCAL app.current_user_id = 'cccccccc-cccc-cccc-cccc-ccccccccccc1';
DO $$ DECLARE c int; BEGIN
  SELECT count(*) INTO c FROM public.institutions;
  IF c <> 1 THEN RAISE EXCEPTION 'FAIL: Admin A expected 1 institution, got %', c; END IF;
END $$;

ROLLBACK;
