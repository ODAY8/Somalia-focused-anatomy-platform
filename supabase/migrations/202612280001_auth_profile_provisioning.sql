-- =============================================================================
-- Migration 202612280001: Trusted Profile Provisioning Trigger on auth.users
-- Phase: 5B-23B
--
-- Automatically creates a public.profiles row whenever a new user is inserted
-- into auth.users. Hardcodes role = 'student', membership_status = 'active',
-- and institution_id = NULL — completely ignoring any privileged role or
-- institution_id supplied in untrusted client registration metadata.
-- =============================================================================

BEGIN;

CREATE OR REPLACE FUNCTION app_private.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  safe_display_name text;
BEGIN
  safe_display_name := COALESCE(
    NULLIF(left(trim(NEW.raw_user_meta_data ->> 'display_name'), 80), ''),
    NULLIF(left(split_part(COALESCE(NEW.email, ''), '@', 1), 80), ''),
    'Student'
  );

  INSERT INTO public.profiles (
    user_id,
    institution_id,
    display_name,
    preferred_language,
    role,
    membership_status
  )
  VALUES (
    NEW.id,
    NULL,
    safe_display_name,
    'en',
    'student',
    'active'
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Never allow direct RPC execution by any client role
REVOKE ALL ON FUNCTION app_private.handle_new_auth_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created_provision_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_provision_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION app_private.handle_new_auth_user();

COMMIT;
