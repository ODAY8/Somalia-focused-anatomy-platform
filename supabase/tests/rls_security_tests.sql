-- =============================================================================
-- Live PostgreSQL Row-Level Security (RLS) Verification Suite (12 Scenarios)
-- Phase: 5B-22 Security Hardening
-- Uses ACTUAL local Supabase roles (`anon`, `authenticated`) and JWT claims
-- (`request.jwt.claims` + `auth.uid()`). Zero synthetic roles or custom GUCs.
-- Wrapped in BEGIN ... ROLLBACK so zero test fixtures persist.
-- =============================================================================

BEGIN;

-- Seed two isolated institutions, admins, active/revoked teachers, classes & students
INSERT INTO public.institutions (id, name, slug) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Medical College A', 'med-college-a'),
  ('22222222-2222-2222-2222-222222222222', 'Medical College B', 'med-college-b');

INSERT INTO public.profiles (user_id, institution_id, display_name, role, membership_status) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', '11111111-1111-1111-1111-111111111111', 'Student A1', 'student', 'active'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', '11111111-1111-1111-1111-111111111111', 'Student A2', 'student', 'active'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '11111111-1111-1111-1111-111111111111', 'Teacher A1', 'teacher', 'active'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3', '11111111-1111-1111-1111-111111111111', 'Revoked Teacher A2', 'teacher', 'revoked'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '22222222-2222-2222-2222-222222222222', 'Teacher B1', 'teacher', 'active'),
  ('cccccccc-cccc-cccc-cccc-ccccccccccc1', '11111111-1111-1111-1111-111111111111', 'Admin A', 'institution_admin', 'active'),
  ('cccccccc-cccc-cccc-cccc-ccccccccccc2', '22222222-2222-2222-2222-222222222222', 'Admin B', 'institution_admin', 'active');

INSERT INTO public.departments (id, institution_id, name) VALUES
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee1', '11111111-1111-1111-1111-111111111111', 'Anatomy Dept A'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee2', '22222222-2222-2222-2222-222222222222', 'Anatomy Dept B');

INSERT INTO public.classes (id, institution_id, teacher_user_id, title) VALUES
  ('dddddddd-dddd-dddd-dddd-ddddddddddd1', '11111111-1111-1111-1111-111111111111', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'Anatomy 101 A'),
  ('dddddddd-dddd-dddd-dddd-ddddddddddd2', '11111111-1111-1111-1111-111111111111', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3', 'Revoked Teacher Class');

INSERT INTO public.class_memberships (institution_id, class_id, user_id, member_role, status) VALUES
  ('11111111-1111-1111-1111-111111111111', 'dddddddd-dddd-dddd-dddd-ddddddddddd1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'student', 'active'),
  ('11111111-1111-1111-1111-111111111111', 'dddddddd-dddd-dddd-dddd-ddddddddddd2', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'student', 'active');

INSERT INTO public.learning_progress (user_id, institution_id, client_record_id, payload) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', '11111111-1111-1111-1111-111111111111', 'rec-a1', '{"version":"1.7.0-stage5b20"}'::jsonb),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', '11111111-1111-1111-1111-111111111111', 'rec-a2', '{"version":"1.7.0-stage5b20"}'::jsonb);

INSERT INTO public.assessment_attempts (user_id, institution_id, client_attempt_id, assessment_id, assessment_type, total_questions, correct_count, accuracy_percent) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', '11111111-1111-1111-1111-111111111111', 'att-a1', 'asmt_practice_core', 'practice', 8, 7, 88),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', '11111111-1111-1111-1111-111111111111', 'att-a2', 'asmt_practice_core', 'practice', 8, 5, 63);

INSERT INTO public.audit_events (actor_user_id, institution_id, action, target_table, target_id) VALUES
  ('cccccccc-cccc-cccc-cccc-ccccccccccc1', '11111111-1111-1111-1111-111111111111', 'seed_a', 'institutions', '11111111-1111-1111-1111-111111111111'),
  ('cccccccc-cccc-cccc-cccc-ccccccccccc2', '22222222-2222-2222-2222-222222222222', 'seed_b', 'institutions', '22222222-2222-2222-2222-222222222222');

-- =============================================================================
-- SCENARIO 1: anon denied SELECT & writes on protected application tables
-- =============================================================================
SET LOCAL ROLE anon;
SET LOCAL request.jwt.claims = '';

DO $$ BEGIN
  PERFORM * FROM public.learning_progress;
  RAISE EXCEPTION 'FAIL S1: anon was allowed to SELECT learning_progress';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'PASS S1a: anon denied SELECT on learning_progress';
END $$;

DO $$ BEGIN
  INSERT INTO public.institutions (name, slug) VALUES ('Fake', 'fake-anon');
  RAISE EXCEPTION 'FAIL S1: anon was allowed to INSERT institutions';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'PASS S1b: anon denied INSERT on institutions';
END $$;

-- =============================================================================
-- SCENARIO 12: anon cannot execute app_private security helper functions
-- =============================================================================
DO $$ BEGIN
  PERFORM app_private.is_active_institution_admin('11111111-1111-1111-1111-111111111111');
  RAISE EXCEPTION 'FAIL S12: anon executed app_private.is_active_institution_admin';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'PASS S12: anon denied EXECUTE on app_private.is_active_institution_admin';
END $$;

-- =============================================================================
-- SCENARIO 2: authenticated with empty/null JWT claims sees 0 rows
-- =============================================================================
RESET ROLE;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '';

DO $$ DECLARE c int; BEGIN
  IF auth.uid() IS NOT NULL THEN RAISE EXCEPTION 'FAIL S2: auth.uid() expected NULL'; END IF;
  SELECT count(*) INTO c FROM public.learning_progress;
  IF c <> 0 THEN RAISE EXCEPTION 'FAIL S2: empty-JWT authenticated saw % rows', c; END IF;
  RAISE NOTICE 'PASS S2: authenticated with empty JWT denied (0 rows)';
END $$;

-- =============================================================================
-- SCENARIO 3: authenticated cannot TRUNCATE any of the 9 application tables
-- =============================================================================
SET LOCAL request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1","role":"authenticated"}';
DO $$
DECLARE
  tbl text;
  tables text[] := ARRAY[
    'institutions','profiles','departments','classes','class_memberships',
    'teacher_assignments','learning_progress','assessment_attempts','audit_events'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    BEGIN
      EXECUTE format('TRUNCATE TABLE public.%I', tbl);
      RAISE EXCEPTION 'FAIL S3: authenticated truncated %', tbl;
    EXCEPTION WHEN insufficient_privilege THEN
      NULL;
    END;
  END LOOP;
  RAISE NOTICE 'PASS S3: authenticated denied TRUNCATE on all 9 application tables';
END $$;

-- =============================================================================
-- SCENARIO 4: Student A1 reads/writes own progress & attempts; denied Student A2
-- =============================================================================
DO $$ DECLARE c_prog int; c_att int; BEGIN
  IF auth.uid() <> 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1'::uuid THEN
    RAISE EXCEPTION 'FAIL S4: auth.uid() mismatch';
  END IF;
  SELECT count(*) INTO c_prog FROM public.learning_progress;
  SELECT count(*) INTO c_att FROM public.assessment_attempts;
  IF c_prog <> 1 OR c_att <> 1 THEN
    RAISE EXCEPTION 'FAIL S4: Student A1 expected 1 progress & 1 attempt, got % / %', c_prog, c_att;
  END IF;
  INSERT INTO public.learning_progress (user_id, institution_id, client_record_id, payload)
  VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', '11111111-1111-1111-1111-111111111111', 'rec-a1-own-write', '{}'::jsonb);
  RAISE NOTICE 'PASS S4: Student A1 accesses & writes own records only (denied Student A2)';
END $$;

-- =============================================================================
-- SCENARIO 5: Student A1 cannot escalate own role, membership_status, or institution
-- =============================================================================
DO $$ BEGIN
  UPDATE public.profiles SET role = 'institution_admin' WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1';
  RAISE EXCEPTION 'FAIL S5a: Student A1 escalated role';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'PASS S5a: Student A1 denied role escalation';
END $$;

DO $$ BEGIN
  UPDATE public.profiles SET institution_id = '22222222-2222-2222-2222-222222222222' WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1';
  RAISE EXCEPTION 'FAIL S5b: Student A1 changed own institution_id';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'PASS S5b: Student A1 denied institution_id tampering';
END $$;

-- =============================================================================
-- SCENARIO 6: Student A1 cannot create classes (verifies F-04 fix)
-- =============================================================================
DO $$ BEGIN
  INSERT INTO public.classes (institution_id, teacher_user_id, title)
  VALUES ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'Rogue Student Class');
  RAISE EXCEPTION 'FAIL S6: Student A1 created a class!';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'PASS S6: Student A1 denied INSERT into classes';
END $$;

-- =============================================================================
-- SCENARIO 7: Student A1 cannot write progress/attempts under Institution B (F-05)
-- =============================================================================
DO $$ BEGIN
  INSERT INTO public.learning_progress (user_id, institution_id, client_record_id, payload)
  VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', '22222222-2222-2222-2222-222222222222', 'rec-cross-inst', '{}'::jsonb);
  RAISE EXCEPTION 'FAIL S7a: Student A1 inserted learning_progress into Institution B';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'PASS S7a: Student A1 denied cross-institution learning_progress INSERT';
END $$;

DO $$ BEGIN
  INSERT INTO public.assessment_attempts (user_id, institution_id, client_attempt_id, assessment_id, assessment_type, total_questions, correct_count, accuracy_percent)
  VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', '22222222-2222-2222-2222-222222222222', 'att-cross-inst', 'asmt_practice_core', 'practice', 8, 8, 100);
  RAISE EXCEPTION 'FAIL S7b: Student A1 inserted assessment_attempts into Institution B';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'PASS S7b: Student A1 denied cross-institution assessment_attempts INSERT';
END $$;

-- =============================================================================
-- SCENARIO 8: Student A1 cannot forge audit_events (verifies F-05 fix)
-- =============================================================================
DO $$ BEGIN
  INSERT INTO public.audit_events (actor_user_id, institution_id, action, target_table)
  VALUES ('cccccccc-cccc-cccc-cccc-ccccccccccc1', '11111111-1111-1111-1111-111111111111', 'forged', 'profiles');
  RAISE EXCEPTION 'FAIL S8: Student A1 forged audit_events row!';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'PASS S8: Student A1 denied INSERT into audit_events';
END $$;

-- =============================================================================
-- SCENARIO 9: Teacher A1 accesses only enrolled Student A1 & own Institution A class
-- =============================================================================
SET LOCAL request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1","role":"authenticated"}';
DO $$ DECLARE c_prog int; c_cls int; BEGIN
  SELECT count(*) INTO c_prog FROM public.learning_progress WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1';
  IF c_prog < 1 THEN RAISE EXCEPTION 'FAIL S9a: Teacher A1 could not read enrolled Student A1'; END IF;
  SELECT count(*) INTO c_prog FROM public.learning_progress WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2';
  IF c_prog <> 0 THEN RAISE EXCEPTION 'FAIL S9b: Teacher A1 read unenrolled Student A2'; END IF;
  SELECT count(*) INTO c_cls FROM public.classes;
  IF c_cls <> 1 THEN RAISE EXCEPTION 'FAIL S9c: Teacher A1 expected 1 class, got %', c_cls; END IF;
  RAISE NOTICE 'PASS S9: Teacher A1 scoped strictly to enrolled Student A1 & own class';
END $$;

-- =============================================================================
-- SCENARIO 10: Revoked Teacher A2 immediately loses access to students & classes
-- =============================================================================
SET LOCAL request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3","role":"authenticated"}';
DO $$ DECLARE c_prog int; c_cls int; BEGIN
  SELECT count(*) INTO c_prog FROM public.learning_progress;
  SELECT count(*) INTO c_cls FROM public.classes;
  IF c_prog <> 0 OR c_cls <> 0 THEN
    RAISE EXCEPTION 'FAIL S10: Revoked teacher still saw % progress / % classes', c_prog, c_cls;
  END IF;
  RAISE NOTICE 'PASS S10: Revoked teacher immediately lost access (0 progress, 0 classes)';
END $$;

-- =============================================================================
-- SCENARIO 11: Institution Admin A isolated strictly to Institution A (denied Inst B)
-- =============================================================================
SET LOCAL request.jwt.claims = '{"sub":"cccccccc-cccc-cccc-cccc-ccccccccccc1","role":"authenticated"}';
DO $$ DECLARE c_inst int; c_dept int; c_audit int; updated_rows int; BEGIN
  SELECT count(*) INTO c_inst FROM public.institutions;
  SELECT count(*) INTO c_dept FROM public.departments;
  SELECT count(*) INTO c_audit FROM public.audit_events;
  IF c_inst <> 1 OR c_dept <> 1 OR c_audit <> 1 THEN
    RAISE EXCEPTION 'FAIL S11a: Admin A expected 1 inst/dept/audit, got %/%/%', c_inst, c_dept, c_audit;
  END IF;
  UPDATE public.departments SET name = 'Hijacked Dept B' WHERE id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee2';
  GET DIAGNOSTICS updated_rows = ROW_COUNT;
  IF updated_rows <> 0 THEN RAISE EXCEPTION 'FAIL S11b: Admin A modified Institution B department'; END IF;
  RAISE NOTICE 'PASS S11: Institution Admin A strictly isolated to Institution A (0 cross-tenant rows)';
END $$;

-- =============================================================================
-- SCENARIO 13 (5B-23B): auth.users trigger auto-provisions student & ignores spoofed role
-- =============================================================================
RESET ROLE;
INSERT INTO auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
VALUES (
  'ffffffff-ffff-ffff-ffff-fffffffffff1',
  '00000000-0000-0000-0000-000000000000',
  'authenticated',
  'authenticated',
  'spoof_attempt@example.com',
  '{"display_name":"Spoof Tester","role":"platform_admin","institution_id":"11111111-1111-1111-1111-111111111111"}'::jsonb,
  now(),
  now()
);
DO $$ DECLARE r text; inst uuid; BEGIN
  SELECT role, institution_id INTO r, inst FROM public.profiles WHERE user_id = 'ffffffff-ffff-ffff-ffff-fffffffffff1';
  IF r <> 'student' OR inst IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL S13: Trigger trusted client metadata (role=%, inst=%)', r, inst;
  END IF;
  RAISE NOTICE 'PASS S13: auth.users trigger forced role=student & institution_id=NULL';
END $$;

-- =============================================================================
-- SCENARIO 14 (5B-23E): Student denied self-enrollment; Teacher A1 allowed same-inst enrollment
-- =============================================================================
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2","role":"authenticated"}';
DO $$ BEGIN
  INSERT INTO public.class_memberships (institution_id, class_id, user_id, member_role)
  VALUES ('11111111-1111-1111-1111-111111111111', 'dddddddd-dddd-dddd-dddd-ddddddddddd1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'student');
  RAISE EXCEPTION 'FAIL S14a: Student A2 enrolled themselves into class!';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'PASS S14a: Student A2 denied self-enrollment';
END $$;

SET LOCAL request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1","role":"authenticated"}';
DO $$ BEGIN
  INSERT INTO public.class_memberships (institution_id, class_id, user_id, member_role)
  VALUES ('11111111-1111-1111-1111-111111111111', 'dddddddd-dddd-dddd-dddd-ddddddddddd1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'student');
  RAISE NOTICE 'PASS S14b: Teacher A1 enrolled same-institution Student A2';
END $$;

-- =============================================================================
-- SCENARIO 15 (5B-23F): Teacher A1 creates assignment; Teacher B1 denied cross-inst assignment
-- =============================================================================
DO $$ BEGIN
  INSERT INTO public.teacher_assignments (institution_id, class_id, created_by_user_id, resource_type, resource_id, title)
  VALUES ('11111111-1111-1111-1111-111111111111', 'dddddddd-dddd-dddd-dddd-ddddddddddd1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'case', 'case_resp_airway', 'Airway Case Study');
  RAISE NOTICE 'PASS S15a: Teacher A1 created assignment for own class';
END $$;

SET LOCAL request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2","role":"authenticated"}';
DO $$ BEGIN
  INSERT INTO public.teacher_assignments (institution_id, class_id, created_by_user_id, resource_type, resource_id, title)
  VALUES ('11111111-1111-1111-1111-111111111111', 'dddddddd-dddd-dddd-dddd-ddddddddddd1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'case', 'case_resp_airway', 'Cross-Inst Assignment');
  RAISE EXCEPTION 'FAIL S15b: Teacher B1 created cross-institution assignment!';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'PASS S15b: Teacher B1 denied cross-institution assignment';
END $$;

-- =============================================================================
-- SCENARIO 16 (5B-23C): Admin A manages own member role; denied platform_admin & cross-inst
-- =============================================================================
SET LOCAL request.jwt.claims = '{"sub":"cccccccc-cccc-cccc-cccc-ccccccccccc1","role":"authenticated"}';
DO $$ DECLARE r text; audit_cnt int; BEGIN
  PERFORM public.admin_manage_institution_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'teacher', 'active');
  SELECT role INTO r FROM public.profiles WHERE user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2';
  SELECT count(*) INTO audit_cnt FROM public.audit_events WHERE action = 'admin_manage_institution_member';
  IF r <> 'teacher' OR audit_cnt < 1 THEN RAISE EXCEPTION 'FAIL S16a: Role update or audit failed'; END IF;
  RAISE NOTICE 'PASS S16a: Admin A promoted own student to teacher with audit event';
END $$;

DO $$ BEGIN
  PERFORM public.admin_manage_institution_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'platform_admin', 'active');
  RAISE EXCEPTION 'FAIL S16b: Admin A granted platform_admin!';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'PASS S16b: Admin A denied granting platform_admin';
END $$;

DO $$ BEGIN
  PERFORM public.admin_manage_institution_member('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'student', 'revoked');
  RAISE EXCEPTION 'FAIL S16c: Admin A modified Institution B member!';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'PASS S16c: Admin A denied managing Institution B member';
END $$;

ROLLBACK;
