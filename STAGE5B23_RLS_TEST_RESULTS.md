# Stage 5B-23 — Live PostgreSQL RLS Test Results (16 Scenarios)

**Date:** 2026-12-28  
**Test Suite:** `supabase/tests/rls_security_tests.sql`  
**Target Database:** `supabase_db_medical_system` (PostgreSQL `17.12`, port `55322`)  
**Roles Used:** Actual local Supabase `anon` and `authenticated` roles + `request.jwt.claims` + `auth.uid()` (rolled back cleanly via `BEGIN; ... ROLLBACK;`).

---

## Results Summary: **16 / 16 Executed & Passed (0 Failed, 0 Skipped)**

- **Scenarios 1–12 (Phase 5B-22 Hardening Regression):** All **12 / 12 PASS** (`anon` denial, empty-JWT denial, `TRUNCATE` denial on all 9 tables, student isolation, role/institution escalation denial, student class creation denial, cross-institution progress/attempt denial, `audit_events` forgery denial, teacher class scoping, revoked teacher immediate loss of access, institution admin tenant isolation, `anon` denied `app_private` execution).
- **Scenario 13 (5B-23B Profile Provisioning Trigger):** **PASS** — Inserting into `auth.users` with spoofed `{"role":"platform_admin","institution_id":"..."}` metadata still provisioned `public.profiles` with `role = 'student'` and `institution_id = NULL`.
- **Scenario 14 (5B-23E Class Memberships):** **PASS** — Student A2 denied self-enrollment (`insufficient_privilege`); authorized Teacher A1 enrolled same-institution Student A2.
- **Scenario 15 (5B-23F Teacher Assignments):** **PASS** — Authorized Teacher A1 created an assignment for own class; cross-institution Teacher B1 denied creating an assignment in Institution A (`insufficient_privilege`).
- **Scenario 16 (5B-23C Trusted Role Management RPC):** **PASS** — Institution Admin A promoted own-institution Student A2 to `teacher` and recorded a server-side `audit_events` row; denied granting `platform_admin` (`insufficient_privilege`); denied modifying Institution B's member (`insufficient_privilege`).
