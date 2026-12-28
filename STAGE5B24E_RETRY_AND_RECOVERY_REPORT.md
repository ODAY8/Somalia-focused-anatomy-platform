# Stage 5B-24E — Retry, Backoff & Recovery Policy Report

**Date:** 2026-12-28

---

## 1. Bounded Exponential Backoff Policy (`src/services/backgroundSyncService.ts`)

- **Base Delay:** `2,000 ms` (`BASE_RETRY_DELAY_MS`)
- **Progression:** `2s → 4s → 8s → 16s → 32s → 64s → 128s` capped at **`300,000 ms` (5 minutes)** (`MAX_RETRY_DELAY_MS`)
- **Retry Limit:** `MAX_SYNC_RETRY_ATTEMPTS = 6`
- **Exhausted Retries:** Record transitions to `status: 'needs_attention'` and is **preserved (never deleted)** so student progress is never lost.

---

## 2. Error Classification & Failure Handling

| Failure Class | Detection Criteria (`classifySyncError`) | Behaviour |
|---|---|---|
| `auth_required` | HTTP `401`/`403`, `jwt`, `expired`, `auth session`, `row-level security`, or `getSession()` mismatch | Stops sync loop immediately; **never retries indefinitely**; retains all queued records; sets UI status to **`Authentication required`** |
| `permanent` | HTTP `400`/`404`/`422`, constraint/input syntax error | Marks record `status: 'needs_attention'`; preserves record; surfaces **`Synchronization failed`** |
| `transient` | Network timeout, offline drop, HTTP `5xx` | Increments `retryCount`, schedules `nextRetryAt` via bounded exponential backoff, retains record as `pending` |

---

## 3. Honest UI Status Mapping (`AccountBackupPanel.tsx` & `offlineStatus.ts`)

- `local_only` → **Saved locally**
- `sync_pending` → **Synchronization pending (`N`)**
- `syncing` → **Synchronizing…**
- `synced` → **Synchronized** (displayed **only** after server confirms all writes)
- `sync_failed` → **Synchronization failed**
- `auth_required` → **Authentication required**
- `offline` → **Offline**
