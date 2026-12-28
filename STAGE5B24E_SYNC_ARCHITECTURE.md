# Stage 5B-24E — Durable Background Synchronization Architecture

**Date:** 2026-12-28  
**Phase:** Stage 5B-24, Subphase 5B-24E — Durable Background Synchronization  
**Previous Baseline:** `d8e5fea` (5B-24D, rollback tag `pre-stage-5b24e`)  
**Scope:** Durable local `sync_outbox` queueing, idempotent Supabase uploads, bounded exponential backoff, strict account ownership validation, and event-driven sync triggers (cross-device conflict resolution deferred to next subphase).

---

## 1. End-to-End Outbox Lifecycle

```text
Authenticated Learning Change (App.tsx)
  │
  ▼ (1) Local-First Atomic IndexedDB Write (`storageAdapter.writeProgress`)
  │     └── Persists into `learning_progress` + `assessment_records` (v1 schema untouched)
  │
  ▼ (2) Deterministic Outbox Enqueue (`enqueueLearningOutboxOperations`)
  │     ├── `progress:user:<id>:primary`       (clientRecordId: `primary:<id>`)
  │     └── `attempt:user:<id>:<attemptId>`    (clientRecordId: `attempt:<id>:<attemptId>`)
  │     └── Persisted in IndexedDB `sync_outbox` BEFORE status becomes `sync_pending`
  │
  ▼ (3) Event-Driven Sync Triggers (ZERO continuous polling!)
  │     ├── Application startup (when signed-in & pending > 0)
  │     ├── `window` `online` event
  │     ├── `document` `visibilitychange` (`visible`)
  │     ├── Service Worker `sync` event (`val-sync-outbox` -> `VAL_BACKGROUND_SYNC_TRIGGER`)
  │     └── Explicit manual `Sync` button in `AccountBackupPanel`
  │
  ▼ (4) Verified Owner & Session Gate (`processPendingOutbox`)
  │     ├── Single-flight mutex (`syncInFlight`) prevents concurrent upload races
  │     ├── Calls `supabase.auth.getSession()` and verifies `session.user.id === activeUserId`
  │     └── Re-checks `record.userScopeId === "user:" + verifiedUserId` on EVERY operation
  │
  ▼ (5) Idempotent Server Upsert & Post-Acknowledge Delete
        ├── `learning_progress`   upsert ON CONFLICT `(user_id, client_record_id)`
        ├── `assessment_attempts` upsert ON CONFLICT `(user_id, client_attempt_id)`
        └── Deletes outbox record ONLY after `res.ok === true`
```

---

## 2. Browser Compatibility & Background Sync Fallback

- **Chromium / Supported Browsers (`'SyncManager' in window`):** `registerBackgroundSyncIfSupported()` registers `val-sync-outbox` with the Service Worker. When the SW `sync` event fires, `public/sw.js` posts `{ type: 'VAL_BACKGROUND_SYNC_TRIGGER' }` to active window clients — keeping private auth tokens strictly outside the Service Worker and Cache Storage.
- **Safari / Firefox / Restricted Contexts (Background Sync unavailable):** `registerBackgroundSyncIfSupported()` returns `false` gracefully without throwing; synchronization runs reliably via startup, `online`, `visibilitychange`, and manual `Sync` triggers.

---

## 3. Remaining Limitations (Intentionally Out of Scope for 5B-24E)

- Cross-device reconciliation and multi-device conflict resolution are deferred to the next subphase.
- Background Sync cannot execute while all browser tabs are closed because Supabase JWTs are intentionally kept out of Service Worker / Cache Storage for security.
