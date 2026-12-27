# Stage 5B-22 — Database Privilege, RLS & Function Audit (Before vs. After)

**Date:** 2026-12-27  
**Target Database:** `supabase_db_medical_system` (PostgreSQL `17.12`, port `55322`)

---

## 1. Table Privileges (Before vs. After Migration `0003`)

| Table | Before (`anon`) | After (`anon`) | Before (`authenticated`) | After (`authenticated`) | RLS Enabled / Forced |
| :--- | :--- | :---: | :--- | :--- | :---: |
| `institutions` | ALL (incl. `TRUNCATE`) | **NONE** | ALL (incl. `TRUNCATE`) | `SELECT, UPDATE` | `t` / `t` |
| `profiles` | ALL (incl. `TRUNCATE`) | **NONE** | ALL (incl. `TRUNCATE`) | `SELECT, UPDATE` | `t` / `t` |
| `departments` | ALL (incl. `TRUNCATE`) | **NONE** | ALL (incl. `TRUNCATE`) | `SELECT, INSERT, UPDATE, DELETE` | `t` / `t` |
| `classes` | ALL (incl. `TRUNCATE`) | **NONE** | ALL (incl. `TRUNCATE`) | `SELECT, INSERT, UPDATE, DELETE` | `t` / `t` |
| `class_memberships` | ALL (incl. `TRUNCATE`) | **NONE** | ALL (incl. `TRUNCATE`) | `SELECT` | `t` / `t` |
| `teacher_assignments` | ALL (incl. `TRUNCATE`) | **NONE** | ALL (incl. `TRUNCATE`) | `SELECT` | `t` / `t` |
| `learning_progress` | ALL (incl. `TRUNCATE`) | **NONE** | ALL (incl. `TRUNCATE`) | `SELECT, INSERT, UPDATE` | `t` / `t` |
| `assessment_attempts` | ALL (incl. `TRUNCATE`) | **NONE** | ALL (incl. `TRUNCATE`) | `SELECT, INSERT` | `t` / `t` |
| `audit_events` | ALL (incl. `TRUNCATE`) | **NONE** | ALL (incl. `TRUNCATE`) | `SELECT` | `t` / `t` |

---

## 2. `SECURITY DEFINER` Function Audit (After Migration `0003`)

- **Functions remaining in `public`:** **0** (all legacy `public.current_actor_id`, `public.is_active_institution_admin`, and `public.is_authorized_teacher_for_student` dropped).
- **Functions in non-exposed `app_private` schema (7 total):**
  - `current_user_institution_id`
  - `is_active_institution_admin`
  - `is_active_teacher_in_institution`
  - `is_active_teacher_of_class`
  - `is_authorized_teacher_for_student`
  - `is_enrolled_in_class`
  - `is_own_profile_immutable_fields_unchanged`
- **Verified Attributes (all 7):** `owner = postgres`, `prosecdef = t`, `proconfig = {"search_path=\"\""}`, `proacl = {postgres=X/postgres,authenticated=X/postgres}` (zero `PUBLIC`, zero `anon`).

---

## 3. Policy Inventory Summary (16 Policies, 100% `TO authenticated`)

All 16 active policies in `public` target `{authenticated}` exclusively (down from 17 `{public}` policies after removing `audit_events_insert_authenticated`).
