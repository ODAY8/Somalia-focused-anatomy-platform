# Stage 5B-22 — Live RLS Security Test Results (12 Scenarios)

**Date:** 2026-12-27  
**Test File:** `supabase/tests/rls_security_tests.sql`  
**Target Database:** `supabase_db_medical_system` (PostgreSQL `17.12`, port `55322`)  
**Roles Tested:** Real Supabase `anon` and `authenticated` roles + `SET LOCAL request.jwt.claims` + `auth.uid()` (zero synthetic roles, zero `app.current_user_id`).  
**Cleanup:** Executed inside `BEGIN; ... ROLLBACK;` — zero test fixtures persisted.

---

## Results Summary: **12 / 12 Executed & Passed (0 Skipped, 0 Failed)**

| # | Scenario | Role / JWT Context | Measured Result | Status |
| :---: | :--- | :--- | :--- | :---: |
| **1** | `anon` denied SELECT & writes on protected tables | `anon` / empty JWT | `insufficient_privilege` raised on `SELECT learning_progress` & `INSERT institutions` | **PASS** |
| **2** | `authenticated` with empty/null JWT denied | `authenticated` / `''` | `auth.uid() IS NULL`; `0` rows returned from `learning_progress` | **PASS** |
| **3** | `authenticated` denied `TRUNCATE` on all 9 tables | `authenticated` / Student A1 | `insufficient_privilege` raised on all 9 tables | **PASS** |
| **4** | Student accesses/writes own progress & attempts; denied Student A2 | `authenticated` / Student A1 | `1` progress row, `1` attempt row visible; own `INSERT` succeeded | **PASS** |
| **5** | Student denied role, status & institution self-escalation | `authenticated` / Student A1 | `insufficient_privilege` raised on `role` and `institution_id` `UPDATE` | **PASS** |
| **6** | Student denied creating classes (F-04) | `authenticated` / Student A1 | `insufficient_privilege` raised on `INSERT INTO public.classes` | **PASS** |
| **7** | Student denied writing progress/attempts under Institution B (F-05) | `authenticated` / Student A1 | `insufficient_privilege` raised on cross-tenant `learning_progress` & `assessment_attempts` `INSERT` | **PASS** |
| **8** | Student denied forging `audit_events` (F-05) | `authenticated` / Student A1 | `insufficient_privilege` raised on `INSERT INTO public.audit_events` | **PASS** |
| **9** | Teacher A1 accesses only enrolled Student A1 & own class | `authenticated` / Teacher A1 | Read Student A1 (`>=1`), Student A2 (`0`), `classes` (`1`) | **PASS** |
| **10** | Revoked Teacher A2 immediately loses access | `authenticated` / Revoked Teacher A2 | `0` progress rows, `0` classes visible | **PASS** |
| **11** | Institution Admin A isolated strictly to Institution A | `authenticated` / Admin A | `1` institution, `1` dept, `1` audit event; `0` rows affected updating Inst B dept | **PASS** |
| **12** | `anon` denied `EXECUTE` on `app_private` helper functions | `anon` / empty JWT | `insufficient_privilege` raised on `app_private.is_active_institution_admin` | **PASS** |
