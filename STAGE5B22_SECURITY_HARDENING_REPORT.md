# Stage 5B-22 — Security Hardening Report

**Date:** 2026-12-27  
**Baseline Checkpoint:** `6575c00` (tag `pre-stage-5b22-hardening`)  
**Target Stack:** Local `supabase_db_medical_system` (PostgreSQL `17.12`, port `55322`)  
**HIRGAL Stack Status:** Confirmed completely untouched (`supabase_db_hirgal_app`, port `54322`, `Up 6 hours (healthy)`).

---

## 1. Additive Migration Applied (`202612270003_rls_security_hardening.sql`)

Migrations `0001` and `0002` were preserved unmodified. All fixes were applied additively via `supabase/migrations/202612270003_rls_security_hardening.sql`:

| Audit Finding | Severity | Status | Exact Fix Implemented |
| :--- | :---: | :---: | :--- |
| **F-01** Over-broad grants (`anon` + `TRUNCATE`) | CRITICAL | **FIXED** | Revoked `ALL` table/sequence grants from `PUBLIC`, `anon`, and `authenticated`; granted `authenticated` strictly minimal DML per table (zero `TRUNCATE`, `TRIGGER`, `REFERENCES`; zero grants to `anon`; `audit_events` `SELECT` only). |
| **F-02** `current_actor_id()` & `app.current_user_id` | HIGH | **FIXED** | Dropped `public.current_actor_id()`. All 16 policies now use trusted Supabase `auth.uid()` directly and deny when `auth.uid() IS NULL`. Zero production use of `app.current_user_id`. |
| **F-03** `SECURITY DEFINER` `search_path` & RPC exposure | HIGH | **FIXED** | Created non-exposed schema `app_private` (excluded from `supabase/config.jsonc` `api.schemas`). Moved all 7 RLS helper functions into `app_private` with `SET search_path = ''`, explicit `public.`/`auth.` qualification, `REVOKE ALL FROM PUBLIC, anon`, and `GRANT EXECUTE TO authenticated`. Dropped all `public.*` helper functions (`0` functions remain in `public`). |
| **F-04** `classes` student/cross-tenant insert flaw | HIGH | **FIXED** | Updated `classes_manage_admin_or_teacher` (`USING` & `WITH CHECK`) to require `app_private.is_active_institution_admin(institution_id)` OR `(teacher_user_id = auth.uid() AND app_private.is_active_teacher_in_institution(institution_id))`. Also eliminated mutual RLS recursion between `classes` and `class_memberships` via `app_private.is_enrolled_in_class` and `app_private.is_active_teacher_of_class`. |
| **F-05** Cross-institution `learning_progress`/`assessment_attempts` & `audit_events` forgery | HIGH | **FIXED** | Enforced `(institution_id IS NULL OR institution_id = app_private.current_user_institution_id())` on `learning_progress` and `assessment_attempts` writes; removed `audit_events_insert_authenticated` policy and revoked client `INSERT` on `audit_events` (server-managed only). |
| **F-06** `{public}` policy scope & `FORCE RLS` | MEDIUM | **FIXED** | Bound all 16 user-facing policies explicitly `TO authenticated`; enabled `FORCE ROW LEVEL SECURITY` on all 9 tables (`postgres` and `service_role` retain `rolbypassrls = t` for migrations/trusted server ops). |

---

## 2. Supabase DB Lint Result (`npx --no-install supabase db lint --local`)

- **`public` schema:** **0 issues**
- **`app_private` schema:** **0 issues**
- **`extensions` schema:** **1 upstream Supabase system-image error** (`extensions.apply_pg_net_grants` → `function extensions.grant_pg_net_api_access(name, regprocedure[]) does not exist`, SQLSTATE `42883`, caused by `pg_net` not being installed in the stock image). Per policy, Supabase system schemas/functions were **not** altered, and this upstream issue is reported transparently.

---

## 3. Regression, Build & Checksum Verification

- **Live 12-Case JWT RLS Test Suite:** **12 / 12 PASS** (rolled back cleanly).
- **`npm test`:** **31 / 31 PASS** (`0` failures).
- **`npx tsc -b --noEmit`:** **0 errors**.
- **`npm run build`:** **PASS** (`13.70s`).
- **`stage4_checksum_verify.py`:** **Verified identical: 16 | Mismatched: 0**.

---

## 4. Remaining Security Limitations (Deferred to Phase 5B-23)

- `class_memberships` and `teacher_assignments` remain read-only (`SELECT` only) for `authenticated` clients; narrowly scoped write policies will be added in Phase 5B-23 alongside teacher/admin workflows.
- `audit_events` is strictly server-managed (`service_role` / future trusted triggers); no client-writable audit path exists.
- `profiles` creation on sign-up will require a trusted `auth.users` trigger in Phase 5B-23 when live local auth is enabled.
- Nothing was deployed, pushed to GitHub, or linked to a cloud Supabase project.
