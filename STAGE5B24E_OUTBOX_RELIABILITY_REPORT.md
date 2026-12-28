# Stage 5B-24E — Outbox Reliability & Idempotency Report

**Date:** 2026-12-28  
**IndexedDB Database:** `virtual_anatomy_lab_db` | **Version:** `1` (Zero schema migration required)

---

## 1. Deterministic Operation Identity & Duplicate Prevention

| Entity Type | Deterministic `outboxId` | Unique `clientRecordId` | Server Conflict Target |
|---|---|---|---|
| Learning Progress Snapshot | `progress:user:<userId>:primary` | `primary:<userId>` | `public.learning_progress` (`user_id,client_record_id`) |
| Assessment Attempt | `attempt:user:<userId>:<attemptId>` | `attempt:<userId>:<attemptId>` | `public.assessment_attempts` (`user_id,client_attempt_id`) |

- Re-enqueuing the same progress snapshot or assessment attempt overwrites/deduplicates cleanly by deterministic `outboxId` in IndexedDB (`sync_outbox`), verified in `STAGE5B24E_QA_RESULTS.json` (`B1`: writing Student A's progress and `att_a_101` twice resulted in exactly `2` Student A records, `0` duplicates).
- Anonymous users (`userScopeId === 'anonymous'`) **never** enqueue private operations into `sync_outbox` (`anonymousCount: 0`).

---

## 2. Interrupted Sync & Server-Confirmed Acknowledgement

- `idbDeleteOutboxRecord(rec.outboxId)` is executed **strictly inside `if (res.ok)`** after Supabase returns a confirmed non-error response.
- **Interrupted Request Recovery:** If the server commits an upsert (`learning_progress` or `assessment_attempts`) and the browser crashes or closes before the client deletes the outbox entry, retrying on next browser startup sends the exact same `client_record_id` / `client_attempt_id`. PostgreSQL's `UNIQUE (user_id, client_record_id)` and `UNIQUE (user_id, client_attempt_id)` constraints guarantee idempotent upsert with **zero duplicate rows**.
- **Full Browser Restart Survival:** Verified in real headless Chrome (`B2`) that killing and relaunching Chrome preserves all `3` pending `sync_outbox` records intact.
