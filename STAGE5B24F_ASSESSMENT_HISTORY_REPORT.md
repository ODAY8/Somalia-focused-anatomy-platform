# Stage 5B-24F — Assessment History & Append-Only RLS Report

**Date:** 2026-12-29

---

## 1. Real Append-Only RLS Discovery & Fix

During live local Supabase testing (`CD1`), uploading to `public.assessment_attempts` with `Prefer: resolution=merge-duplicates` returned HTTP `403` because `202612270002_rls_security_policies.sql` intentionally enforces **append-only** immutability on submitted assessment attempts (students hold `INSERT` and `SELECT` privileges, never `UPDATE`, preventing tampering with completed exam scores).

- **Fix Applied (`src/services/platformService.ts`):** Updated both `upsertCloudProgress` and `upsertSingleAssessmentAttempt` to pass `{ onConflict: 'user_id,client_attempt_id', ignoreDuplicates: true }` (`INSERT ... ON CONFLICT DO NOTHING`).
- **Verified Live Result (`CD1` & `CD2`):** Upload returned `201 Created`, repeated retries remain 100% idempotent with zero duplicate rows, and Device B reconciled both Device A's `att_device_a_001` and Device B's `att_device_b_002` into `learning_progress` + `assessment_records` with `length === 2` (`0` duplicates).
