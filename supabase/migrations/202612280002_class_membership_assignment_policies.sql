-- =============================================================================
-- Migration 202612280002: Narrowly Scoped Class Membership, Assignment &
-- Institution Member Management Policies
-- Phase: 5B-23C / 5B-23D / 5B-23E
--
-- Preserves all Phase 5B-22 hardening:
--   - Zero grants to anon
--   - Zero TRUNCATE / REFERENCES / TRIGGER grants to authenticated
--   - audit_events remains strictly server-managed (SELECT only for own Inst Admin)
--   - All SECURITY DEFINER helpers use SET search_path = '' & full qualification
-- =============================================================================

BEGIN;

-- Helper: verify a target user belongs to the specified institution
CREATE OR REPLACE FUNCTION app_private.user_belongs_to_institution(
  target_user uuid,
  target_inst uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT target_user IS NOT NULL
    AND target_inst IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.user_id = target_user
        AND p.institution_id = target_inst
    );
$$;

REVOKE ALL ON FUNCTION app_private.user_belongs_to_institution(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION app_private.user_belongs_to_institution(uuid, uuid) TO authenticated;

-- Narrowly scoped DML grants for authorized teacher/admin workflows (no TRUNCATE/TRIGGER/REFERENCES)
GRANT INSERT, UPDATE, DELETE ON TABLE public.class_memberships TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.teacher_assignments TO authenticated;

-- 1. CLASS MEMBERSHIPS: Only active Institution Admin (own inst) or active Teacher of that class
--    may enroll/update/remove members belonging to the SAME institution. Students are DENIED.
DROP POLICY IF EXISTS class_memberships_manage_admin_or_teacher ON public.class_memberships;
CREATE POLICY class_memberships_manage_admin_or_teacher ON public.class_memberships
  FOR ALL TO authenticated
  USING (
    auth.uid() IS NOT NULL AND (
      app_private.is_active_institution_admin(institution_id)
      OR app_private.is_active_teacher_of_class(class_id, institution_id)
    )
  )
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND app_private.user_belongs_to_institution(user_id, institution_id)
    AND (
      app_private.is_active_institution_admin(institution_id)
      OR app_private.is_active_teacher_of_class(class_id, institution_id)
    )
  );

-- 2. TEACHER ASSIGNMENTS: Only active Institution Admin (own inst) or active Teacher of that class
--    may create/edit/delete assignments for that class. Students and unauthorized teachers are DENIED.
DROP POLICY IF EXISTS assignments_manage_admin_or_teacher ON public.teacher_assignments;
CREATE POLICY assignments_manage_admin_or_teacher ON public.teacher_assignments
  FOR ALL TO authenticated
  USING (
    auth.uid() IS NOT NULL AND (
      app_private.is_active_institution_admin(institution_id)
      OR (
        created_by_user_id = auth.uid()
        AND app_private.is_active_teacher_of_class(class_id, institution_id)
      )
    )
  )
  WITH CHECK (
    auth.uid() IS NOT NULL AND (
      app_private.is_active_institution_admin(institution_id)
      OR (
        created_by_user_id = auth.uid()
        AND app_private.is_active_teacher_of_class(class_id, institution_id)
      )
    )
  );

-- 3. TRUSTED ROLE MANAGEMENT RPC (Institution Admin managing own institution's students/teachers)
--    Never allows granting institution_admin or platform_admin from a client call.
--    Automatically records an immutable server-side row in public.audit_events.
CREATE OR REPLACE FUNCTION public.admin_manage_institution_member(
  target_user_id uuid,
  new_role text,
  new_membership_status text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  caller_id uuid := auth.uid();
  caller_inst uuid;
  target_inst uuid;
BEGIN
  IF caller_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  IF new_role NOT IN ('student', 'teacher') THEN
    RAISE EXCEPTION 'Institution administrators may only assign student or teacher roles' USING ERRCODE = '42501';
  END IF;

  IF new_membership_status NOT IN ('active', 'invited', 'revoked') THEN
    RAISE EXCEPTION 'Invalid membership status' USING ERRCODE = '22023';
  END IF;

  SELECT p.institution_id INTO caller_inst
  FROM public.profiles p
  WHERE p.user_id = caller_id
    AND p.role = 'institution_admin'
    AND p.membership_status = 'active';

  IF caller_inst IS NULL THEN
    RAISE EXCEPTION 'Active institution administrator role required' USING ERRCODE = '42501';
  END IF;

  SELECT p.institution_id INTO target_inst
  FROM public.profiles p
  WHERE p.user_id = target_user_id;

  IF target_inst IS DISTINCT FROM caller_inst THEN
    RAISE EXCEPTION 'Cross-institution member management is forbidden' USING ERRCODE = '42501';
  END IF;

  IF target_user_id = caller_id THEN
    RAISE EXCEPTION 'Administrators cannot modify their own role via this endpoint' USING ERRCODE = '42501';
  END IF;

  UPDATE public.profiles
  SET role = new_role,
      membership_status = new_membership_status,
      updated_at = now()
  WHERE user_id = target_user_id
    AND institution_id = caller_inst;

  INSERT INTO public.audit_events (
    actor_user_id,
    institution_id,
    action,
    target_table,
    target_id,
    details
  )
  VALUES (
    caller_id,
    caller_inst,
    'admin_manage_institution_member',
    'profiles',
    target_user_id::text,
    jsonb_build_object('new_role', new_role, 'new_membership_status', new_membership_status)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_manage_institution_member(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_manage_institution_member(uuid, text, text) TO authenticated;

COMMIT;
