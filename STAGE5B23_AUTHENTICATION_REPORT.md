# Stage 5B-23 — Authentication Report

**Date:** 2026-12-28  
**Live Test Evidence:** `asset_evaluation/stage5b23/STAGE5B23_LIVE_AUTH_RESULTS.json`

---

## 1. Configuration & Security Boundaries

- Uses official `@supabase/supabase-js` with `VITE_SUPABASE_URL` (`http://127.0.0.1:55321`) and public `VITE_SUPABASE_ANON_KEY` in gitignored `.env.local`.
- Zero `service_role` keys, database passwords, or secret credentials exist in frontend code or Git history.
- `AuthProvider` maintains a single `supabase.auth.onAuthStateChange` subscription and restores persisted sessions via `supabase.auth.getSession()` on browser refresh.
- Public registration (`signUp`) sends only `display_name` metadata and never exposes role or institution selection.

## 2. Live Local Supabase Auth E2E Test Results (`9 / 9 PASS`)

Executed live against `http://127.0.0.1:55321` via `node asset_evaluation/stage5b23/scripts/stage5b23_live_auth_test.mjs`:

| Test | Result | Verified Evidence |
| :--- | :---: | :--- |
| Live Registration (with spoofed `role: platform_admin` metadata) | **PASS** | User created; trigger ignored spoofed metadata |
| Invalid Credentials Rejected | **PASS** | `Invalid login credentials` error returned |
| Valid Login & JWT Session | **PASS** | Valid access token issued |
| Auto-Provisioned Profile Check | **PASS** | `role: "student"`, `membership_status: "active"`, `institution_id: null` |
| Role Self-Escalation via PostgREST | **PASS** | Blocked with PostgreSQL RLS error `42501` |
| Own `display_name` Update | **PASS** | Permitted by `profiles_update_own_safe` |
| Cloud `learning_progress` Upsert & Read-Back | **PASS** | Deduplicated upsert (`user_id, client_record_id`) succeeded |
| Password Reset Request | **PASS** | `resetPasswordForEmail` accepted by local GoTrue/Mailpit |
| Sign Out & Session Clearing | **PASS** | Session cleared cleanly; ephemeral test user deleted |
