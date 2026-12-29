# Phase 5B-24G-B1 — Spaced-Repetition Consistency & Replay Report (F-03, F-05, F-06)

**Date:** 2026-12-29 | **Rollback Tag:** `pre-stage-5b24g-b1` (at `43bf0fd`)  
**Modified Files:** `src/types/anatomyRevision.ts`, `src/utils/anatomyRevisionEngine.ts`, `src/services/progressBackup.ts`, `src/services/crossDeviceSyncService.ts`

---

## 1. Canonical Ordering, Event Identity & Deterministic Replay

- **Canonical `reviewHistory` Ordering:** **Newest-first** (`reviewedAt` descending) uniformly across `scheduleNextRevision()`, `replayRevisionHistory()`, `mergeRevisionRecord()`, and `mergeProgressBackup()`.
- **Lossless Retention:** Removed `.slice(0, 30)` from `scheduleNextRevision()` so >30 revision events are retained without discarding newest or oldest history.
- **Stable Event Identity (`getRevisionEventKey`):** Uses optional `eventId` when present; otherwise falls back to the immutable tuple `ts:${reviewedAt}|${rating}` (explicitly excluding derived `previousIntervalDays`/`nextIntervalDays` so repeated imports of pre-replay backups produce **0 duplicates** — a real edge case caught and fixed by Unit Case K!).
- **Commutative Tie-Breaking (`compareRevisionEventsAsc`):** Orders ascending by `reviewedAt`, then rating rank (`again < difficult < good < easy`), then `eventId ?? ''`. Guarantees `mergeRevisionRecord(A, B) === mergeRevisionRecord(B, A)` even on identical timestamps.
- **Deterministic Replay (`replayRevisionHistory`):** Replays all valid merged events sequentially through the **existing** `scheduleNextRevision()` engine (no invented SM-2 formula, no fabricated timestamps or grades). Preserves any malformed/unreplayable legacy events verbatim without fabricating a schedule, preserves earliest `firstStudiedAt`, and preserves monotonic counts (`Math.max`) when pre-B1 records had counts exceeding retained history.
- **Unified Backup & Anonymous Migration (`F-06`):** `mergeProgressBackup()` now routes `revisionRecords` through canonical `mergeRevisionRecord()` instead of whole-record `lastReviewedAt` replacement, preserving both review histories across backup imports and `migrateAnonymousProgressToAccount()`.

---

## 2. Verification Evidence

- **Executable Unit Tests (`stage5b24gb1_unit.mjs`):**
  - **Cases F, G, H, I, J, K, L, M (8 / 8 PASS):** Verified canonical newest-first order, deduplication, commutative equal-timestamp tie-breaking (`ab === ba`), interleaved offline replay (`3` events → `consecutiveCorrectCount = 3`, `currentIntervalDays = 7`), strict idempotency, backup import of interleaved `(A, C)` + `(B, D)` → `4` events on 1st import and `4` events on repeated import (`0` duplicates), anonymous migration history preservation, and `35` (>30) retained revision events.
- **Real Dual-Profile Chrome CDP + Live Local Supabase (`B1-CD2`, `B1-CD3` — PASS):**
  - Device A (`Dec 20` + `Dec 22` `good`) + Device B (`Dec 20` + `Dec 21` `good`) reconciled live to `heartReviewCount: 3`, `heartConsecutive: 3`, `heartIntervalDays: 7`, `heartNewestFirstTs: ["2026-12-22T10:00:00.000Z", "2026-12-21T10:00:00.000Z", "2026-12-20T09:00:00.000Z"]`, and survived full Chrome restart identically.

---

## 3. Documented Limitations

- Pre-B1 records whose `reviewHistory` was previously truncated at 30 events cannot reconstruct the missing >30th-oldest individual review events; monotonic baseline counts (`reviewCount`, `correctRecallCount`, `incorrectRecallCount`) are preserved via `Math.max`.
- Two distinct offline reviews occurring in the exact same millisecond with the exact same rating and no `eventId` will deduplicate as identical under the fallback key `ts:${reviewedAt}|${rating}`.
