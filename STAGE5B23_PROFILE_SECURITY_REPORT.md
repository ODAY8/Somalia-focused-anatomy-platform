# Stage 5B-23 — Profile Provisioning & Role Security Report

**Date:** 2026-12-28  
**Migration:** `supabase/migrations/202612280001_auth_profile_provisioning.sql` & `202612280002_class_membership_assignment_policies.sql`

---

## 1. Trusted `auth.users` Trigger Provisioning

- Function: `app_private.handle_new_auth_user()` (`SECURITY DEFINER`, `SET search_path = ''`, owner `postgres`, `REVOKE ALL FROM PUBLIC, anon, authenticated`).
- Trigger: `on_auth_user_created_provision_profile` (`AFTER INSERT ON auth.users FOR EACH ROW`).
- Hardcodes `role = 'student'`, `membership_status = 'active'`, `institution_id = NULL`, and uses `ON CONFLICT (user_id) DO NOTHING` to prevent duplicates safely.
- Verified in both live SQL Scenario 13 and live Supabase Auth E2E that supplying `{"role":"platform_admin","institution_id":"..."}` in `raw_user_meta_data` is completely ignored.

## 2. Trusted Role Management (`public.admin_manage_institution_member`)

- `SECURITY DEFINER` with `SET search_path = ''`, executable only by `authenticated` (`REVOKE ALL FROM PUBLIC, anon`).
- Verifies caller is an active `institution_admin` of the **exact same `institution_id`** as `target_user_id`, denies self-modification, restricts `new_role` strictly to `('student', 'teacher')` (cannot grant `institution_admin` or `platform_admin`), and writes an immutable server-side row into `public.audit_events`.
- Platform Admin remains strictly server-provisioned with no public dashboard or client escalation path.
