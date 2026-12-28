# Stage 5B-23 — Multi-User Platform Architecture Report

**Date:** 2026-12-28  
**Pre-Phase Baseline:** `8e1f4b2` (tag `pre-stage-5b23`)  
**Target Stack:** Local Supabase `medical_system` stack ONLY (API `http://127.0.0.1:55321`, DB port `55322`).  
**HIRGAL Stack Status:** Confirmed completely untouched (`supabase_db_hirgal_app` port `54322`, `Up 7 hours (healthy)`).

---

## 1. Subphases Completed

- **5B-23A (Authentication Foundation):** Installed `@supabase/supabase-js`, configured `.env.local` (gitignored) & `.env.example` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` only, implemented `src/services/supabaseClient.ts`, `src/contexts/AuthContext.tsx` (single `onAuthStateChange` listener + session restoration), and live Sign In / Register / Password Reset / Sign Out UI in `src/components/AccountBackupPanel.tsx`.
- **5B-23B (Trusted Profile Provisioning):** Applied additive migration `supabase/migrations/202612280001_auth_profile_provisioning.sql` creating `app_private.handle_new_auth_user()` trigger on `auth.users`.
- **5B-23C/D/E (Institutions, Classes, Enrollment & Assignments):** Applied additive migration `supabase/migrations/202612280002_class_membership_assignment_policies.sql` adding least-privilege RLS policies for `class_memberships`, `teacher_assignments`, and audited `public.admin_manage_institution_member()` RPC, plus `src/services/platformService.ts`.
- **5B-23F (Local-First Account Migration):** Implemented `src/services/accountSyncService.ts` preserving `virtual_anatomy_lab_study_progress_v1` and `virtual_anatomy_lab_db`, with explicit user preview/confirmation before merging anonymous progress into an authenticated account and 6 explicit `SyncStatus` states.
- **5B-23G (Role-Based Dashboards):** Implemented `src/components/RolePlatformDashboard.tsx` for Student, Teacher, and Institution Admin roles (intentionally excluding any public Platform Admin dashboard), while preserving full anonymous offline 3D Anatomy Lab access.

## 2. Files Created & Modified

- **Migrations (Additive — `0001`, `0002`, `0003` untouched):**
  - `supabase/migrations/202612280001_auth_profile_provisioning.sql`
  - `supabase/migrations/202612280002_class_membership_assignment_policies.sql`
- **Frontend Services, Context, Types & Components:**
  - `src/vite-env.d.ts`, `src/types/platform.ts`, `src/services/supabaseClient.ts`, `src/services/platformService.ts`, `src/services/accountSyncService.ts`, `src/contexts/AuthContext.tsx`, `src/components/RolePlatformDashboard.tsx`
- **Modified:** `src/components/AccountBackupPanel.tsx`, `src/App.tsx`, `src/main.tsx`, `.gitignore`, `.env.example`, `supabase/tests/rls_security_tests.sql`, `tests/verify.mjs`, `package.json`.
