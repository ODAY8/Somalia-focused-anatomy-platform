-- =============================================================================
-- Migration 0002: Virtual Anatomy Lab — Row-Level Security (RLS) Policies
-- Phase: 5B-22
--
-- SUPABASE AUTH INTEGRATION NOTE:
-- In Supabase, auth.uid() reads the authenticated JWT `sub` claim.
-- For portable local PostgreSQL testing (without Supabase GoTrue), the helper
-- public.current_actor_id() falls back to `current_setting('app.current_user_id', true)`.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.current_actor_id()
RETURNS uuid
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  jwt_sub text;
BEGIN
  -- Supabase JWT claim (when running under Supabase PostgREST/GoTrue)
  jwt_sub := NULLIF(current_setting('request.jwt.claim.sub', true), '');
  IF jwt_sub IS NOT NULL THEN
    RETURN jwt_sub::uuid;
  END IF;
  -- Portable PostgreSQL session variable fallback for local test harnesses
  jwt_sub := NULLIF(current_setting('app.current_user_id', true), '');
  IF jwt_sub IS NOT NULL THEN
    RETURN jwt_sub::uuid;
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_active_institution_admin(target_inst uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.user_id = public.current_actor_id()
      AND p.institution_id = target_inst
      AND p.role = 'institution_admin'
      AND p.membership_status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_authorized_teacher_for_student(target_student uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.classes c
    JOIN public.class_memberships cm ON cm.class_id = c.id
    JOIN public.profiles tp ON tp.user_id = public.current_actor_id()
    WHERE c.teacher_user_id = public.current_actor_id()
      AND cm.user_id = target_student
      AND cm.status = 'active'
      AND tp.role = 'teacher'
      AND tp.membership_status = 'active'
      AND tp.institution_id = c.institution_id
  );
$$;

-- Enable Default-Deny RLS on ALL 9 tables
ALTER TABLE public.institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_events ENABLE ROW LEVEL SECURITY;

-- 1. PROFILES: Users read own profile; cannot self-escalate role/membership_status
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT USING (
    public.current_actor_id() IS NOT NULL AND (
      user_id = public.current_actor_id()
      OR public.is_active_institution_admin(institution_id)
      OR public.is_authorized_teacher_for_student(user_id)
    )
  );

CREATE POLICY profiles_update_own_safe ON public.profiles
  FOR UPDATE USING (
    public.current_actor_id() IS NOT NULL AND user_id = public.current_actor_id()
  )
  WITH CHECK (
    user_id = public.current_actor_id()
    AND role = (SELECT p.role FROM public.profiles p WHERE p.user_id = public.current_actor_id())
    AND membership_status = (SELECT p.membership_status FROM public.profiles p WHERE p.user_id = public.current_actor_id())
    AND institution_id IS NOT DISTINCT FROM (SELECT p.institution_id FROM public.profiles p WHERE p.user_id = public.current_actor_id())
  );

-- 2. INSTITUTIONS: Active members can read own institution; Institution Admin can update own only
CREATE POLICY institutions_select_member ON public.institutions
  FOR SELECT USING (
    public.current_actor_id() IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = public.current_actor_id()
        AND p.institution_id = institutions.id
        AND p.membership_status = 'active'
    )
  );

CREATE POLICY institutions_update_admin ON public.institutions
  FOR UPDATE USING (public.is_active_institution_admin(id))
  WITH CHECK (public.is_active_institution_admin(id));

-- 3. DEPARTMENTS: Institution-scoped read; Institution Admin write
CREATE POLICY departments_select_inst ON public.departments
  FOR SELECT USING (
    public.current_actor_id() IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = public.current_actor_id()
        AND p.institution_id = departments.institution_id
        AND p.membership_status = 'active'
    )
  );

CREATE POLICY departments_manage_admin ON public.departments
  FOR ALL USING (public.is_active_institution_admin(institution_id))
  WITH CHECK (public.is_active_institution_admin(institution_id));

-- 4. CLASSES: Teachers see/manage own classes; enrolled students see own classes; Inst Admin sees own institution
CREATE POLICY classes_select_authorized ON public.classes
  FOR SELECT USING (
    public.current_actor_id() IS NOT NULL AND (
      teacher_user_id = public.current_actor_id()
      OR public.is_active_institution_admin(institution_id)
      OR EXISTS (
        SELECT 1 FROM public.class_memberships cm
        WHERE cm.class_id = classes.id
          AND cm.user_id = public.current_actor_id()
          AND cm.status = 'active'
      )
    )
  );

CREATE POLICY classes_manage_admin_or_teacher ON public.classes
  FOR ALL USING (
    public.is_active_institution_admin(institution_id)
    OR teacher_user_id = public.current_actor_id()
  )
  WITH CHECK (
    public.is_active_institution_admin(institution_id)
    OR teacher_user_id = public.current_actor_id()
  );

-- 5. CLASS MEMBERSHIPS: Scoped to own membership, class teacher, or institution admin
CREATE POLICY class_memberships_select_authorized ON public.class_memberships
  FOR SELECT USING (
    public.current_actor_id() IS NOT NULL AND (
      user_id = public.current_actor_id()
      OR public.is_active_institution_admin(institution_id)
      OR EXISTS (
        SELECT 1 FROM public.classes c
        WHERE c.id = class_memberships.class_id
          AND c.teacher_user_id = public.current_actor_id()
      )
    )
  );

-- 6. TEACHER ASSIGNMENTS: Authorized teachers, enrolled students, and institution admins only
CREATE POLICY assignments_select_authorized ON public.teacher_assignments
  FOR SELECT USING (
    public.current_actor_id() IS NOT NULL AND (
      created_by_user_id = public.current_actor_id()
      OR public.is_active_institution_admin(institution_id)
      OR EXISTS (
        SELECT 1 FROM public.class_memberships cm
        WHERE cm.class_id = teacher_assignments.class_id
          AND cm.user_id = public.current_actor_id()
          AND cm.status = 'active'
      )
    )
  );

-- 7. LEARNING PROGRESS: Strict student ownership + authorized class teacher read-only
CREATE POLICY learning_progress_select_authorized ON public.learning_progress
  FOR SELECT USING (
    public.current_actor_id() IS NOT NULL AND (
      user_id = public.current_actor_id()
      OR public.is_authorized_teacher_for_student(user_id)
    )
  );

CREATE POLICY learning_progress_write_own ON public.learning_progress
  FOR INSERT WITH CHECK (
    public.current_actor_id() IS NOT NULL AND user_id = public.current_actor_id()
  );

CREATE POLICY learning_progress_update_own ON public.learning_progress
  FOR UPDATE USING (
    public.current_actor_id() IS NOT NULL AND user_id = public.current_actor_id()
  )
  WITH CHECK (user_id = public.current_actor_id());

-- 8. ASSESSMENT ATTEMPTS: Strict student ownership + authorized class teacher / own inst admin read
CREATE POLICY assessment_attempts_select_authorized ON public.assessment_attempts
  FOR SELECT USING (
    public.current_actor_id() IS NOT NULL AND (
      user_id = public.current_actor_id()
      OR public.is_authorized_teacher_for_student(user_id)
      OR (institution_id IS NOT NULL AND public.is_active_institution_admin(institution_id))
    )
  );

CREATE POLICY assessment_attempts_insert_own ON public.assessment_attempts
  FOR INSERT WITH CHECK (
    public.current_actor_id() IS NOT NULL AND user_id = public.current_actor_id()
  );

-- 9. AUDIT EVENTS: Append-only; Institution Admins may read only their own institution's audit events
CREATE POLICY audit_events_select_admin ON public.audit_events
  FOR SELECT USING (
    institution_id IS NOT NULL AND public.is_active_institution_admin(institution_id)
  );

CREATE POLICY audit_events_insert_authenticated ON public.audit_events
  FOR INSERT WITH CHECK (public.current_actor_id() IS NOT NULL);
