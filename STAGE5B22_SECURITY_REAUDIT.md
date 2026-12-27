# Stage 5B-22 — Security Verification & Re-Audit Report (AUDIT ONLY)

**Date:** 2026-12-27  
**Working Directory:** `C:\src\projects\medical_system`  
**Audited Git Checkpoint:** `6575c00` (Phase 5B-22)  
**Mode:** **STRICT AUDIT ONLY** — Zero source files, migrations, configs, database records, or Docker containers were modified. The existing `hirgal_app` Supabase stack was not touched.

---

## 1. Executive Summary

An in-depth static and read-only live catalog audit of the Phase 5B-22 PostgreSQL schema, RLS policies, test suite, and local Supabase PostgreSQL `17.12` environment (`supabase_db_medical_system`, port `55322`) identified **5 confirmed high/critical security & correctness defects** and **4 medium/low hardening gaps** that MUST be corrected in a follow-up corrective migration before any live authentication or multi-user traffic is enabled.

> **Honest Test Status:** Live RLS policy enforcement tests (`supabase/tests/rls_security_tests.sql`) were **NOT executed** during this audit-only pass, and no security tests are claimed as passing.

---

## 2. Findings & Severity Matrix

| ID | Severity | Status | Area | Summary | Evidence |
| :--- | :---: | :---: | :--- | :--- | :--- |
| **F-01** | **CRITICAL** | Confirmed | Grants / RLS | `anon` and `authenticated` hold `TRUNCATE`, `DELETE`, `INSERT`, `UPDATE`, `REFERENCES`, `TRIGGER` on all 9 `public.*` tables (`TRUNCATE` bypasses PostgreSQL RLS!). | Live `information_schema.role_table_grants` on `supabase_db_medical_system`; `supabase/config.jsonc:22-26` |
| **F-02** | **HIGH** | Confirmed | Identity / PostgREST | `public.current_actor_id()` only checks legacy `request.jwt.claim.sub` and falls back to mutable custom GUC `app.current_user_id`; it does **not** read `request.jwt.claims` JSONB used by PostgREST v16.8 / `auth.uid()`, breaking real Supabase auth while creating a session-GUC spoofing surface. | `supabase/migrations/202612270002_rls_security_policies.sql:11-29`; live `auth.uid()` definition |
| **F-03** | **HIGH** | Confirmed | `SECURITY DEFINER` | Both `SECURITY DEFINER` functions (`is_active_institution_admin`, `is_authorized_teacher_for_student`) are owned by `postgres` (`rolbypassrls = t`), have **no `SET search_path`** (`proconfig` is `NULL`), and are directly executable via PostgREST RPC by `anon`, `authenticated`, and `PUBLIC` (tenant/student enumeration oracle). | `supabase/migrations/202612270002_rls_security_policies.sql:31-62`; live `pg_proc` catalog |
| **F-04** | **HIGH** | Confirmed | RLS Policy Logic | `classes_manage_admin_or_teacher` (`FOR ALL`) permits **any** user (including a student or cross-institution user) to `INSERT` a class into **any** `institution_id` simply by setting `teacher_user_id = current_actor_id()`, without checking `role = 'teacher'`, `membership_status = 'active'`, or matching `institution_id`. | `supabase/migrations/202612270002_rls_security_policies.sql:139-148` |
| **F-05** | **HIGH** | Confirmed | RLS Policy Logic | `audit_events_insert_authenticated` allows any authenticated user to forge `audit_events` with arbitrary `actor_user_id` and `institution_id`. Similarly, `learning_progress_write_own` and `assessment_attempts_insert_own` do not verify that `institution_id` matches the user's own `profiles.institution_id`. | `supabase/migrations/202612270002_rls_security_policies.sql:187-190, 214-217, 225-227` |
| **F-06** | **MEDIUM** | Confirmed | Policy Scope | All 17 policies are granted `TO public` instead of `TO authenticated`; `FORCE ROW LEVEL SECURITY` (`relforcerowsecurity`) is `false` on all 9 tables. | Live `pg_policies` & `pg_class` on `supabase_db_medical_system` |
| **F-07** | **MEDIUM** | Confirmed | Policy Completeness | Missing write policies for `class_memberships` and `teacher_assignments` (safe default-deny now, but incomplete for teacher/admin workflows); `profiles` lacks an institution-admin role-management path and relies on a self-referencing subquery in `profiles_update_own_safe`. | `supabase/migrations/202612270002_rls_security_policies.sql:88-96, 150-177` |
| **F-08** | **MEDIUM** | Confirmed | Test Validity | `rls_security_tests.sql` tests a synthetic `app_authenticated` role and `app.current_user_id` instead of real Supabase `authenticated`/`anon` roles and `request.jwt.claims`/`auth.uid()`, and omits 5 of 9 tables plus `INSERT`/`UPDATE`/`DELETE` cross-tenant tests. | `supabase/tests/rls_security_tests.sql:10-89` |
| **F-09** | **LOW / INFO** | Potential Risk | Local Env | `pg_net` (`0.20.4`) is available but not installed; `supabase_vector_medical_system` log forwarder is restarting (does not impact Postgres/PostgREST). | Live `pg_extension`, `pg_available_extensions`, `docker ps` |

---

## 3. Detailed Technical Audit

### A. Identity Security (`public.current_actor_id()` vs. `auth.uid()`)

- **File Evidence:** `supabase/migrations/202612270002_rls_security_policies.sql:11-29`.
- **Can `app.current_user_id` be set by ordinary users?**
  - **Yes at the SQL/connection level.** In PostgreSQL, any non-superuser role can execute `SET [LOCAL] app.current_user_id = '<any-uuid>';` because custom placeholder GUC parameters (`<prefix>.<name>`) require no superuser privilege.
  - Over PostgREST HTTP directly, clients cannot send arbitrary `SET` statements, so PostgREST itself does not expose `SET app.current_user_id`. However, **any** SQL function, pooled connection leak, or future direct DB connection could set it—making a custom GUC an untrustworthy identity boundary in production.
- **Trust Boundary of `request.jwt.claim.sub` vs. `request.jwt.claims`:**
  - Live inspection of `auth.uid()` on `supabase_db_medical_system` (PostgreSQL `17.12`, PostgREST `v16.8`) shows Supabase's built-in definition:
    ```sql
    coalesce(
      nullif(current_setting('request.jwt.claim.sub', true), ''),
      (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
    )::uuid
    ```
  - PostgREST `v16.8` populates `request.jwt.claims` (verified from the signed JWT by PostgREST before switching to `authenticated`/`anon`). Because `public.current_actor_id()` omits `request.jwt.claims`, **real Supabase JWTs will resolve to `NULL`**.
- **Safe Local Testing Without Production Spoofing:**
  - Remove `app.current_user_id` completely from production migrations.
  - Use `auth.uid()` directly in Supabase RLS policies (or a helper that reads strictly `auth.uid()`).
  - In local SQL tests, simulate PostgREST accurately by setting `SET LOCAL ROLE authenticated;` and `SET LOCAL request.jwt.claims = '{"sub":"<uuid>","role":"authenticated"}';` inside the test transaction.

---

### B. `SECURITY DEFINER` Functions Audit

- **File Evidence:** `supabase/migrations/202612270002_rls_security_policies.sql:31-62`.
- **Live `pg_proc` Evidence:**
  - `public.is_active_institution_admin(uuid)`: `owner = postgres` (`rolbypassrls = t`), `prosecdef = t`, `proconfig = NULL`, `proacl = {=X/postgres, ..., anon=X/postgres, authenticated=X/postgres}`.
  - `public.is_authorized_teacher_for_student(uuid)`: `owner = postgres` (`rolbypassrls = t`), `prosecdef = t`, `proconfig = NULL`, `proacl = {=X/postgres, ..., anon=X/postgres, authenticated=X/postgres}`.
- **Confirmed Risks:**
  1. **Missing `SET search_path`:** Without `SET search_path = ''` (or `pg_catalog, public`), a `SECURITY DEFINER` function owned by a `BYPASSRLS` role (`postgres`) violates PostgreSQL security best practices and triggers Supabase's `function_search_path_mutable` linter warning.
  2. **Exposed to `anon` and `PUBLIC` via PostgREST:** Because both functions live in the API-exposed `public` schema and have `EXECUTE` granted to `PUBLIC` and `anon`, they are exposed as `/rpc/is_active_institution_admin` and `/rpc/is_authorized_teacher_for_student`.
- **Recommended Fix:**
  - Place RLS helper functions in a non-API schema (e.g., `app_private`) OR at minimum `REVOKE ALL ON FUNCTION ... FROM PUBLIC, anon;` and `GRANT EXECUTE ... TO authenticated;`.
  - Add `SET search_path = ''` and fully qualify all tables and functions (`public.profiles`, `public.classes`, `public.class_memberships`, `auth.uid()`).

---

### C. RLS Policy Completeness Across All 9 Tables

Live `pg_class`, `pg_policies`, and `information_schema.role_table_grants` audit:

| Table | RLS Enabled | `FORCE RLS` | Grants to `anon` / `authenticated` | Policies Present | Gaps / Confirmed Issues |
| :--- | :---: | :---: | :--- | :--- | :--- |
| `institutions` | `t` | `f` | **ALL incl. `TRUNCATE`** | `SELECT`, `UPDATE` (`{public}`) | Over-broad `anon` & `TRUNCATE` grants; no `INSERT`/`DELETE` (OK default-deny). |
| `profiles` | `t` | `f` | **ALL incl. `TRUNCATE`** | `SELECT`, `UPDATE` (`{public}`) | Over-broad grants; `profiles_update_own_safe` uses self-subquery; no `INSERT` policy (requires trigger on `auth.users` or controlled RPC). |
| `departments` | `t` | `f` | **ALL incl. `TRUNCATE`** | `SELECT`, `ALL` (admin) (`{public}`) | Over-broad `anon` & `TRUNCATE` grants; policies target `{public}` instead of `authenticated`. |
| `classes` | `t` | `f` | **ALL incl. `TRUNCATE`** | `SELECT`, `ALL` (`{public}`) | **HIGH (F-04):** `classes_manage_admin_or_teacher` allows any user (even a student) to insert a class into any `institution_id` by setting `teacher_user_id = current_actor_id()`. |
| `class_memberships` | `t` | `f` | **ALL incl. `TRUNCATE`** | `SELECT` only (`{public}`) | Over-broad grants; `SELECT` does not verify teacher's `membership_status = 'active'` or matching `institution_id`; no admin/teacher write policies yet. |
| `teacher_assignments` | `t` | `f` | **ALL incl. `TRUNCATE`** | `SELECT` only (`{public}`) | Over-broad grants; no `INSERT`/`UPDATE`/`DELETE` policies for authorized teachers/admins yet. |
| `learning_progress` | `t` | `f` | **ALL incl. `TRUNCATE`** | `SELECT`, `INSERT`, `UPDATE` (`{public}`) | **HIGH (F-05):** `INSERT`/`UPDATE` do not enforce `institution_id` matches the user's own `profiles.institution_id` (or `NULL`). |
| `assessment_attempts` | `t` | `f` | **ALL incl. `TRUNCATE`** | `SELECT`, `INSERT` (`{public}`) | **HIGH (F-05):** `INSERT` does not enforce `institution_id` matches the user's own `profiles.institution_id` (or `NULL`), allowing cross-tenant analytics pollution. |
| `audit_events` | `t` | `f` | **ALL incl. `TRUNCATE`** | `SELECT` (admin), `INSERT` (`{public}`) | **HIGH (F-05):** Any authenticated user can insert forged `audit_events` for any `actor_user_id` and `institution_id`. Must revoke direct `INSERT` from `anon`/`authenticated`. |

---

### D. Existing Test Suite Validity (`supabase/tests/rls_security_tests.sql`)

1. **`app_authenticated` vs. Supabase `authenticated`:** Does **not** accurately model Supabase's `authenticated` or `anon` roles (it creates an ephemeral role with custom grants instead of testing actual `anon`/`authenticated` table privileges).
2. **JWT Identity Not Tested:** Uses `SET LOCAL app.current_user_id = '...'` rather than `SET LOCAL request.jwt.claims = '{"sub":"...","role":"authenticated"}'` + `auth.uid()`.
3. **Missing Test Coverage:** Does not test `anon` denial, `TRUNCATE` denial, `departments`, `class_memberships`, `teacher_assignments`, `assessment_attempts`, `audit_events` forgery denial, student attempting `INSERT` into `classes`, or cross-institution `institution_id` spoofing in `learning_progress`/`assessment_attempts`.
4. **Transaction Rollback:** Uses `BEGIN; ... ROLLBACK;` which safely leaves zero test data behind when run cleanly.

---

### E. Local Supabase Environment Audit

- **PostgreSQL Version:** Verified `PostgreSQL 17.12 on x86_64-pc-linux-gnu, compiled by gcc (GCC) 15.2.0, 64-bit` running in `supabase_db_medical_system` (`0.0.0.0:55322->5432/tcp`, healthy).
- **Isolated from `hirgal_app`:** `supabase_db_hirgal_app` (`54322`) and all `hirgal_app` containers remain completely untouched.
- **Installed Extensions (5):** `pg_stat_statements` (`1.11`, `extensions`), `pgcrypto` (`1.3`, `extensions`), `plpgsql` (`1.0`, `pg_catalog`), `supabase_vault` (`0.3.2`, `vault`), `uuid-ossp` (`1.1`, `extensions`).
- **`pg_net` Lint Warning Investigation:** `pg_net` (`0.20.4`) is present in `pg_available_extensions` with `installed_version = NULL` (not currently installed in `supabase_db_medical_system`). When `pg_net` is enabled in Supabase, the Supabase linter flags it if installed in `public` or due to its non-relocatable extension metadata. **Do not alter Supabase system functions or system extensions.**

---

## 4. Recommended Corrective Migration Design (`202612270003_rls_security_hardening.sql`)

When authorized in a future correction phase, apply an **additive corrective migration** (do not rewrite applied migrations):
1. **Least-Privilege Grants:**
   - `REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;`
   - `REVOKE TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public FROM authenticated;`
   - Grant only the exact minimal DML privileges (`SELECT`, `INSERT`, `UPDATE`, `DELETE` per table) to `authenticated`, and **revoke `INSERT`/`UPDATE`/`DELETE` on `public.audit_events` from `authenticated`**.
2. **Replace `current_actor_id()` with `auth.uid()`:**
   - Drop `public.current_actor_id()` (or update all policies to call `auth.uid()` directly) and remove `app.current_user_id` completely.
3. **Harden `SECURITY DEFINER` Helpers:**
   - Create private schema `app_private` (not exposed in `supabase/config.jsonc` `api.schemas`), move `is_active_institution_admin` and `is_authorized_teacher_for_student` there with `SET search_path = ''`, explicit `public.`/`auth.` qualification, `REVOKE ALL FROM PUBLIC, anon;`, `GRANT EXECUTE TO authenticated;`, and drop the `public.*` copies.
4. **Fix Confirmed Policy Defects:**
   - Bind all policies explicitly `TO authenticated`.
   - Fix `classes_manage_admin_or_teacher` so teachers can only insert/update/delete classes where they have an active `role = 'teacher'` profile in the **exact same `institution_id`**.
   - Enforce `institution_id IS NULL OR institution_id = (own active profile institution_id)` in `learning_progress` and `assessment_attempts` `WITH CHECK` clauses.
   - Remove `audit_events_insert_authenticated`; write audit rows strictly via server-side triggers / `service_role`.
   - Add `FORCE ROW LEVEL SECURITY` on all 9 tables where appropriate and add explicit teacher/admin write policies for `class_memberships` and `teacher_assignments` when Phase 5B-23 requires them.

---

## 5. Comprehensive Live RLS Test Plan (For Next Authorized Phase)

Run inside `BEGIN; ... ROLLBACK;` against `supabase_db_medical_system` using real Supabase `anon` and `authenticated` roles and `SET LOCAL request.jwt.claims`:
1. `anon` denied `SELECT`/`INSERT`/`UPDATE`/`DELETE`/`TRUNCATE` on all 9 tables.
2. `authenticated` with empty/null JWT denied on all 9 tables.
3. `authenticated` denied `TRUNCATE` on all 9 tables.
4. Student A1 reads/writes own `learning_progress` & `assessment_attempts`; denied Student A2's rows.
5. Student A1 denied self-escalating `profiles.role`, `membership_status`, or `institution_id`.
6. Student A1 denied inserting a row into `classes` (verifies F-04 fix).
7. Student A1 denied inserting `learning_progress` or `assessment_attempts` with Institution B's `institution_id` (verifies F-05 fix).
8. Student A1 denied inserting directly into `audit_events` (verifies F-05 fix).
9. Teacher A1 reads only enrolled Student A1's progress/attempts; denied unenrolled Student A2 and all Institution B data.
10. Revoked Teacher A1 (`membership_status = 'revoked'`) immediately loses access to Student A1 and classes.
11. Institution Admin A manages Institution A's departments/classes/audit_events; denied all Institution B rows.
12. Direct `EXECUTE` on `app_private.*` helpers denied to `anon`.

---

## 6. Safe Execution Order (When Authorized)

1. Review and approve this audit report (`STAGE5B22_SECURITY_REAUDIT.md`).
2. Author additive migration `202612270003_rls_security_hardening.sql` (do not edit `0001`/`0002` in place if already applied).
3. Update `supabase/tests/rls_security_tests.sql` to test real `anon`/`authenticated` roles and `request.jwt.claims` across all 9 tables.
4. Apply migration to `supabase_db_medical_system` only (never `hirgal_app`) and run the live RLS test suite inside a rolled-back transaction.
5. Run Supabase DB linter, `npm test`, `npx tsc -b --noEmit`, `npm run build`, and `stage4_checksum_verify.py`.

---

## 7. Explicit List of Changes That MUST NOT Be Made

- Do **NOT** touch, stop, reset, or query the `hirgal_app` Supabase stack (`supabase_*_hirgal_app`, port `54322`).
- Do **NOT** modify Supabase system schemas/functions (`auth.*`, `storage.*`, `extensions.*`, `pg_catalog.*`, `vault.*`).
- Do **NOT** modify any production 3D GLB assets, canonical anatomy IDs, or `localization_so.json`.
- Do **NOT** re-introduce `app.current_user_id` or any mutable custom GUC as a production identity source.
- Do **NOT** run `db reset`, `db push`, deploy, or push to GitHub without explicit authorization.
