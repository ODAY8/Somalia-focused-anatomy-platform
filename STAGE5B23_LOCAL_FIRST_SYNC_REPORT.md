# Stage 5B-23 — Local-First Account Migration & Sync Report

**Date:** 2026-12-28  
**Implementation:** `src/services/accountSyncService.ts`, `src/services/storageAdapter.ts`, `src/components/AccountBackupPanel.tsx`, `src/App.tsx`

---

## 1. Preserved Local-First Foundations
- Preserves legacy `localStorage` key `virtual_anatomy_lab_study_progress_v1`, IndexedDB `virtual_anatomy_lab_db`, `LocalFirstStorageAdapter`, and JSON Export/Import backup workflows.
- Anonymous offline users continue using the full 3D Anatomy Lab without signing in.
- Signing out clears the Supabase auth session while **retaining** local progress and user-scoped IndexedDB records (`user:<id>` vs `anonymous`), preventing cross-account data leakage.

## 2. Safe Anonymous-to-Authenticated Migration Protocol
1. On sign-in, `App.tsx` reads `anonymous` local progress and computes `previewAnonymousProgress()`.
2. If local anonymous data exists, `AccountBackupPanel` displays an explicit preview (`anonymous-migration-prompt`) asking the user to **Merge & Sync to Account** or **Keep Separate**.
3. On confirmation, `migrateAnonymousProgressToAccount()`:
   - Stores an immutable pre-migration backup (`virtual_anatomy_lab_pre_account_backup_<uid8>`).
   - Fetches existing cloud account progress (`fetchCloudProgress`) so older anonymous data **never** overwrites newer account data.
   - Deterministically merges via `mergeProgressBackup()` (Set Union for concepts/lessons, deduplicated `attemptId` for assessments, latest `lastReviewedAt` for spaced repetition).
   - Writes to user-scoped IndexedDB (`user:<id>`) and upserts to Supabase (`learning_progress` + `assessment_attempts` with `ON CONFLICT` deduplication).
4. **Honest Sync States:** Displays `Local only`, `Sync pending`, `Syncing…`, `Synced` (ONLY after server confirms HTTP 2xx upsert), `Sync failed`, or `Offline`.
