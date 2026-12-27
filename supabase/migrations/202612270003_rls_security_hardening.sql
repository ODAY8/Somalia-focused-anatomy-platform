-- =============================================================================
-- Migration 0003: Virtual Anatomy Lab — RLS & Privilege Security Hardening
-- Phase: 5B-22 Security Hardening (Additive Correction Migration)
-- Target: Local medical_system PostgreSQL 17.12 / Supabase stack (port 55322)
--
-- Fixes confirmed defects from STAGE5B22_SECURITY_REAUDIT.md:
--   F-01: Revoke ALL grants from anon; revoke TRUNCATE/REFERENCES/TRIGGER/excess DML
--   F-02: Remove public.current_actor_id() & app.current_user_id; use auth.uid() directly
--   F-03: Move SECURITY DEFINER helpers to non-exposed app_private schema with SET search_path = ''
--   F-04: Enforce active teacher role & matching institution_id in classes policies
--   F-05: Enforce tenant institution_id check on learning_progress & assessment_attempts;
--         revoke client INSERT on audit_events (server-managed only)
--   F-06: Bind all user-facing policies explicitly TO authenticated + FORCE ROW LEVEL SECURITY
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Private Non-Exposed Schema for SECURITY DEFINER RLS Helpers
--    (supabase/config.jsonc api.schemas = ["public", "graphql_public"] — NOT app_private)
-- -----------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS app_private;
REVOKE ALL ON SCHEMA app_private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA app_private TO authenticated;

CREATE OR REPLACE FUNCTION app_private.is_active_institution_admin(target_inst uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL
    AND target_inst IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.institution_id = target_inst
        AND p.role = 'institution_admin'
        AND p.membership_status = 'active'
    );
$$;

CREATE OR REPLACE FUNCTION app_private.is_active_teacher_in_institution(target_inst uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL
    AND target_inst IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.institution_id = target_inst
        AND p.role = 'teacher'
        AND p.membership_status = 'active'
    );
$$;

CREATE OR REPLACE FUNCTION app_private.is_authorized_teacher_for_student(target_student uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL
    AND target_student IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.classes c
      JOIN public.class_memberships cm ON cm.class_id = c.id
      JOIN public.profiles tp ON tp.user_id = auth.uid()
      WHERE c.teacher_user_id = auth.uid()
        AND cm.user_id = target_student
        AND cm.status = 'active'
        AND cm.institution_id = c.institution_id
        AND tp.role = 'teacher'
        AND tp.membership_status = 'active'
        AND tp.institution_id = c.institution_id
    );
$$;

CREATE OR REPLACE FUNCTION app_private.current_user_institution_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.institution_id
  FROM public.profiles p
  WHERE p.user_id = auth.uid()
    AND p.membership_status = 'active'
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION app_private.is_own_profile_immutable_fields_unchanged(
  new_role text,
  new_membership_status text,
  new_institution_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.role = new_role
        AND p.membership_status = new_membership_status
        AND p.institution_id IS NOT DISTINCT FROM new_institution_id
    );
$$;

CREATE OR REPLACE FUNCTION app_private.is_enrolled_in_class(
  target_class uuid,
  target_inst uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL
    AND target_class IS NOT NULL
    AND target_inst IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.class_memberships cm
      WHERE cm.class_id = target_class
        AND cm.institution_id = target_inst
        AND cm.user_id = auth.uid()
        AND cm.status = 'active'
    );
$$;

CREATE OR REPLACE FUNCTION app_private.is_active_teacher_of_class(
  target_class uuid,
  target_inst uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL
    AND target_class IS NOT NULL
    AND target_inst IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.classes c
      JOIN public.profiles tp ON tp.user_id = auth.uid()
      WHERE c.id = target_class
        AND c.institution_id = target_inst
        AND c.teacher_user_id = auth.uid()
        AND tp.role = 'teacher'
        AND tp.membership_status = 'active'
        AND tp.institution_id = target_inst
    );
$$;

REVOKE ALL ON FUNCTION app_private.is_active_institution_admin(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION app_private.is_active_teacher_in_institution(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION app_private.is_authorized_teacher_for_student(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION app_private.current_user_institution_id() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION app_private.is_own_profile_immutable_fields_unchanged(text, text, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION app_private.is_enrolled_in_class(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION app_private.is_active_teacher_of_class(uuid, uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION app_private.is_active_institution_admin(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION app_private.is_active_teacher_in_institution(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION app_private.is_authorized_teacher_for_student(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION app_private.current_user_institution_id() TO authenticated;
GRANT EXECUTE ON FUNCTION app_private.is_own_profile_immutable_fields_unchanged(text, text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION app_private.is_enrolled_in_class(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION app_private.is_active_teacher_of_class(uuid, uuid) TO authenticated;

-- -----------------------------------------------------------------------------
-- 2. Drop Old 0002 Policies & Legacy Public Helper Functions
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
DROP POLICY IF EXISTS profiles_select_authenticated ON public.profiles;
DROP POLICY IF EXISTS profiles_update_own_safe ON public.profiles;
DROP POLICY IF EXISTS institutions_select_member ON public.institutions;
DROP POLICY IF EXISTS institutions_update_admin ON public.institutions;
DROP POLICY IF EXISTS departments_select_inst ON public.departments;
DROP POLICY IF EXISTS departments_manage_admin ON public.departments;
DROP POLICY IF EXISTS classes_select_authorized ON public.classes;
DROP POLICY IF EXISTS classes_manage_admin_or_teacher ON public.classes;
DROP POLICY IF EXISTS class_memberships_select_authorized ON public.class_memberships;
DROP POLICY IF EXISTS assignments_select_authorized ON public.teacher_assignments;
DROP POLICY IF EXISTS learning_progress_select_authorized ON public.learning_progress;
DROP POLICY IF EXISTS learning_progress_write_own ON public.learning_progress;
DROP POLICY IF EXISTS learning_progress_insert_own ON public.learning_progress;
DROP POLICY IF EXISTS learning_progress_update_own ON public.learning_progress;
DROP POLICY IF EXISTS assessment_attempts_select_authorized ON public.assessment_attempts;
DROP POLICY IF EXISTS assessment_attempts_insert_own ON public.assessment_attempts;
DROP POLICY IF EXISTS audit_events_select_admin ON public.audit_events;
DROP POLICY IF EXISTS audit_events_insert_authenticated ON public.audit_events;

DROP FUNCTION IF EXISTS public.is_active_institution_admin(uuid);
DROP FUNCTION IF EXISTS public.is_authorized_teacher_for_student(uuid);
DROP FUNCTION IF EXISTS public.current_actor_id();

-- -----------------------------------------------------------------------------
-- 3. Least-Privilege Table & Sequence Grants (Fixes F-01)
-- -----------------------------------------------------------------------------
REVOKE ALL ON TABLE
  public.institutions,
  public.profiles,
  public.departments,
  public.classes,
  public.class_memberships,
  public.teacher_assignments,
  public.learning_progress,
  public.assessment_attempts,
  public.audit_events
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON SEQUENCE public.audit_events_id_seq FROM PUBLIC, anon, authenticated;

-- Grant strictly minimal DML privileges to `authenticated` (ZERO grants to `anon`, ZERO TRUNCATE/TRIGGER/REFERENCES)
GRANT SELECT, UPDATE ON TABLE public.institutions TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.departments TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.classes TO authenticated;
GRANT SELECT ON TABLE public.class_memberships TO authenticated;
GRANT SELECT ON TABLE public.teacher_assignments TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.learning_progress TO authenticated;
GRANT SELECT, INSERT ON TABLE public.assessment_attempts TO authenticated;
GRANT SELECT ON TABLE public.audit_events TO authenticated;

-- -----------------------------------------------------------------------------
-- 4. Enable & Force Row-Level Security on All 9 Tables
--    (postgres & service_role retain rolbypassrls = t for migrations/trusted ops)
-- -----------------------------------------------------------------------------
ALTER TABLE public.institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institutions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments FORCE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes FORCE ROW LEVEL SECURITY;
ALTER TABLE public.class_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_memberships FORCE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_assignments FORCE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress FORCE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_attempts FORCE ROW LEVEL SECURITY;
ALTER TABLE public.audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_events FORCE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 5. Hardened RLS Policies (Explicit TO authenticated, auth.uid() only)
-- -----------------------------------------------------------------------------

-- 1. PROFILES
CREATE POLICY profiles_select_authenticated ON public.profiles
  FOR SELECT TO authenticated
  USING (
    auth.uid() IS NOT NULL AND (
      user_id = auth.uid()
      OR app_private.is_active_institution_admin(institution_id)
      OR app_private.is_authorized_teacher_for_student(user_id)
    )
  );

CREATE POLICY profiles_update_own_safe ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL AND user_id = auth.uid())
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND user_id = auth.uid()
    AND app_private.is_own_profile_immutable_fields_unchanged(role, membership_status, institution_id)
  );

-- 2. INSTITUTIONS
CREATE POLICY institutions_select_member ON public.institutions
  FOR SELECT TO authenticated
  USING (
    auth.uid() IS NOT NULL
    AND id = app_private.current_user_institution_id()
  );

CREATE POLICY institutions_update_admin ON public.institutions
  FOR UPDATE TO authenticated
  USING (app_private.is_active_institution_admin(id))
  WITH CHECK (app_private.is_active_institution_admin(id));

-- 3. DEPARTMENTS
CREATE POLICY departments_select_inst ON public.departments
  FOR SELECT TO authenticated
  USING (
    auth.uid() IS NOT NULL
    AND institution_id = app_private.current_user_institution_id()
  );

CREATE POLICY departments_manage_admin ON public.departments
  FOR ALL TO authenticated
  USING (app_private.is_active_institution_admin(institution_id))
  WITH CHECK (app_private.is_active_institution_admin(institution_id));

-- 4. CLASSES (Fixes F-04: active teacher role + matching institution; zero mutual recursion)
CREATE POLICY classes_select_authorized ON public.classes
  FOR SELECT TO authenticated
  USING (
    auth.uid() IS NOT NULL AND (
      (teacher_user_id = auth.uid() AND app_private.is_active_teacher_in_institution(institution_id))
      OR app_private.is_active_institution_admin(institution_id)
      OR app_private.is_enrolled_in_class(id, institution_id)
    )
  );

CREATE POLICY classes_manage_admin_or_teacher ON public.classes
  FOR ALL TO authenticated
  USING (
    auth.uid() IS NOT NULL AND (
      app_private.is_active_institution_admin(institution_id)
      OR (teacher_user_id = auth.uid() AND app_private.is_active_teacher_in_institution(institution_id))
    )
  )
  WITH CHECK (
    auth.uid() IS NOT NULL AND (
      app_private.is_active_institution_admin(institution_id)
      OR (teacher_user_id = auth.uid() AND app_private.is_active_teacher_in_institution(institution_id))
    )
  );

-- 5. CLASS MEMBERSHIPS (Read-only for authenticated; writes deferred to Phase 5B-23)
CREATE POLICY class_memberships_select_authorized ON public.class_memberships
  FOR SELECT TO authenticated
  USING (
    auth.uid() IS NOT NULL AND (
      user_id = auth.uid()
      OR app_private.is_active_institution_admin(institution_id)
      OR app_private.is_active_teacher_of_class(class_id, institution_id)
    )
  );

-- 6. TEACHER ASSIGNMENTS (Read-only for authenticated; writes deferred to Phase 5B-23)
CREATE POLICY assignments_select_authorized ON public.teacher_assignments
  FOR SELECT TO authenticated
  USING (
    auth.uid() IS NOT NULL AND (
      (created_by_user_id = auth.uid() AND app_private.is_active_teacher_in_institution(institution_id))
      OR app_private.is_active_institution_admin(institution_id)
      OR app_private.is_enrolled_in_class(class_id, institution_id)
    )
  );

-- 7. LEARNING PROGRESS (Fixes F-05: enforce user ownership AND tenant institution_id)
CREATE POLICY learning_progress_select_authorized ON public.learning_progress
  FOR SELECT TO authenticated
  USING (
    auth.uid() IS NOT NULL AND (
      user_id = auth.uid()
      OR app_private.is_authorized_teacher_for_student(user_id)
    )
  );

CREATE POLICY learning_progress_insert_own ON public.learning_progress
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND user_id = auth.uid()
    AND (institution_id IS NULL OR institution_id = app_private.current_user_institution_id())
  );

CREATE POLICY learning_progress_update_own ON public.learning_progress
  FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL AND user_id = auth.uid())
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND user_id = auth.uid()
    AND (institution_id IS NULL OR institution_id = app_private.current_user_institution_id())
  );

-- 8. ASSESSMENT ATTEMPTS (Fixes F-05: enforce user ownership AND tenant institution_id)
CREATE POLICY assessment_attempts_select_authorized ON public.assessment_attempts
  FOR SELECT TO authenticated
  USING (
    auth.uid() IS NOT NULL AND (
      user_id = auth.uid()
      OR app_private.is_authorized_teacher_for_student(user_id)
      OR (institution_id IS NOT NULL AND app_private.is_active_institution_admin(institution_id))
    )
  );

CREATE POLICY assessment_attempts_insert_own ON public.assessment_attempts
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND user_id = auth.uid()
    AND (institution_id IS NULL OR institution_id = app_private.current_user_institution_id())
  );

-- 9. AUDIT EVENTS (Fixes F-05: server-managed inserts only; own-institution admin SELECT only)
CREATE POLICY audit_events_select_admin ON public.audit_events
  FOR SELECT TO authenticated
  USING (
    auth.uid() IS NOT NULL
    AND institution_id IS NOT NULL
    AND app_private.is_active_institution_admin(institution_id)
  );

COMMIT;
