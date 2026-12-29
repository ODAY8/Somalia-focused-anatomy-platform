# Phase 5B-24G-B1 — Account & Architecture Preservation Results

**Date:** 2026-12-29 | **Rollback Tag:** `pre-stage-5b24g-b1` (at `43bf0fd`)

---

## 1. Regression & Integrity Verification

| Check | Result | Evidence |
| :--- | :---: | :--- |
| Regression Suite (`npm test`) | **41 / 41 PASS** | Added Test 41 in `tests/verify.mjs` |
| Executable Runtime Unit Tests (`stage5b24gb1_unit.mjs`, Cases A–O) | **15 / 15 PASS** | Real TypeScript functions compiled & executed directly |
| Real Dual-Profile Chrome CDP + Live Local Supabase (`stage5b24gb1_qa.mjs`) | **4 / 4 PASS** | `B1-CD1`, `B1-CD2`, `B1-CD3`, `B1-CD4`; `0` runtime exceptions |
| TypeScript (`npx tsc -b --noEmit`) | **0 errors** | Clean compile |
| Production Build (`npm run build`) | **PASS** | Clean Vite production build |
| Stage 4 Protected Asset Checksums | **16 / 16 IDENTICAL** | `0` mismatched across all 12 production GLBs and metadata |

---

## 2. Strict Preservation Checklist

- **IndexedDB Schema:** Unchanged (`IDB_DATABASE_VERSION = 1`, all 4 object stores unchanged).
- **Supabase Migrations & RLS (`0001–0005`):** Unchanged; live RLS verified in `B1-CD4` (`stu2ProgRows: 0`, `stu2AsmtRows: 0`).
- **Anonymous Isolation:** Verified in `B1-CD3` (`anonLessons: ["lesson_b1_anon_only"]` completely separate from Student 1 after full Chrome restart).
- **Service Worker & Offline Caching:** Unchanged (`public/sw.js` untouched).
- **Anatomy GLBs, Canonical IDs, Terminology & BVH:** Unchanged (16/16 checksums identical).
- **HIRGAL Stack / Remote Push / Deployment:** Untouched; local commit only.

---

## 3. Remaining Findings (Scheduled for Phase 5B-24G-B2)

- `F-07`: `missedCountBySystem` & `lastVisited*` local-biased merge.
- `F-08`: Stale closure guard in `App.tsx` `writeProgress().then()`.
- `F-09`: Session & account-switch guards in `migrateAnonymousProgressToAccount()`.
- `F-10`: Cross-scope overwrite guard on IndexedDB `assessment_records`.
- `F-11`, `F-12`: Non-atomic batch upsert & defensive `try/catch` + SQL column fallbacks in `platformService.ts`.
- `F-13`–`F-16`: Empty schema version alignment (`1.7.0-stage5b20`), HTTP 409 handling, `memoryFallback` sign-out cleanup, and `attemptsByQuestionId` undercount documentation.
