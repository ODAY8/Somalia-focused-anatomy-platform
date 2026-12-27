# Somali Anatomical Terminology Review Protocol

**Project:** Virtual Anatomy Lab  
**Phase:** 5B-6 — Somali Medical Terminology Research, Source Acquisition and Reviewer Onboarding

---

## 1. Workflow State Machine (Strict Ordering)

Every canonical concept in `public/data/somali_terminology_review_queue.json` follows a strict, auditable review lifecycle:

```
untranslated
   │
   ▼
draft_community  (optional initial proposal or regional suggestion)
   │
   ▼
pending_medical_review  (Stage 1: Role 1 — Somali Medical Reviewer)
   │
   ├──► rejected  (anatomically inaccurate, conflated, or unsupported)
   │
   ▼
pending_language_review  (Stage 2: Role 2 — Somali Language Reviewer)
   │
   ├──► rejected  (orthographic/grammatical error or machine-translation calque)
   │
   ▼
reviewed_somali  (Stage 3: Role 4 — Final Terminology Approver gate)
```

### Hard Enforcement Rules
- **No stage skipping:** A concept cannot jump directly from `untranslated` or `draft_community` to `reviewed_somali`.
- **Student visibility gate:** Only `reviewed_somali` concepts with valid `sourceReferences`, `reviewerIdentity`, `reviewerQualification`, and `reviewDate` may be promoted to `public/data/localization_so.json` and indexed in student-facing Somali search.
- **Fallback preservation:** All non-approved concepts (`untranslated`, `draft_community`, `pending_medical_review`, `pending_language_review`, `rejected`) continue displaying the English preferred term and `Translation under review`.

---

## 2. Stage-by-Stage Review Procedures

### Stage 1 — Medical Review (`pending_medical_review`)
Performed by a **Somali Medical Reviewer (Role 1)**:
1. Inspect the 3D structure in Virtual Anatomy Lab (male and female where bound) to confirm the exact anatomical entity.
2. Check English preferred name, parent concept, granularity (`individual`, `sub_part`, `group`), and TA2/FMA context.
3. Verify that the proposed Somali term accurately denotes **this exact structure** and does not conflate distinct clinical structures (e.g., *trachea* vs. *esophagus*, *femur* vs. *lower limb*, *heart* vs. *chest*).
4. Verify that every cited source in `sourceReferences` is real, inspectable, and not an excluded unverified community wordlist.
5. Decide:
   - **Pass to Language Review** (`pending_language_review`), recording a concise clinical note in `reviewHistory`, **or**
   - **Reject** (`rejected`) with a specific `rejectionReason`.

### Stage 2 — Somali Linguistic Review (`pending_language_review`)
Performed by a **Somali Language Reviewer (Role 2)**:
1. Verify standard Somali spelling (1972 Latin orthography, correct vowel length `aa/ee/ii/oo/uu` and consonant doubling `bb/dd/gg/ll/mm/nn/rr`).
2. Verify grammatical well-formedness and clarity of `somaliExplanation` for health-sciences students.
3. Confirm that the term is natural Somali clinical usage rather than an unverified literal English calque.
4. Review `regionalAlternatives[]` to ensure regional labels are accurate, respectful, and clearly separated from the standardized display term.
5. Decide:
   - **Endorse for Final Approval**, logging linguistic sign-off in `reviewHistory`, **or**
   - **Return/Reject** (`rejected`) with a clear `rejectionReason`.

### Stage 3 — Regional Alternatives Handling
- When two or more legitimate Somali terms exist across regions (e.g., northern vs. southern Somalia, Djibouti, Somaliland, Somali Region of Ethiopia, diaspora clinics):
  - Select the most widely recognized standardized clinical term as `somaliProposedTerm` / `somaliDisplayName`.
  - Record all verified regional equivalents in `regionalAlternatives[]` with a clear `regionNote`.
  - Do **not** erase regional clinical vocabulary; preserving verified alternatives improves student comprehension across all Somali-speaking communities.

---

## 3. Disagreement Handling & Escalation

If a Medical Reviewer and Language Reviewer (or two Medical Reviewers) disagree on a proposed term:

1. **Hold Status:** Keep the concept in `pending_medical_review` or `pending_language_review` — **never** approve a contested term prematurely.
2. **Evidence Comparison:** Document both candidate terms, their cited sources, and clinical/linguistic rationale in `reviewNotes` and `reviewHistory`.
3. **Second Opinion:** Escalate to a second independent Somali Medical Reviewer or Language Reviewer.
4. **Resolution Options:**
   - **Consensus primary + regional alternative:** Adopt the highest-evidence clinical term as primary and list the secondary term in `regionalAlternatives[]`.
   - **Defer as untranslated:** If no reliable, clinically safe Somali equivalent exists (common for highly specific micro-anatomical Latin terms such as individual carpal ligaments or small bursae), leave the concept `untranslated` so students see the honest `Translation under review` / English + Latin fallback rather than a coined neologism.

---

## 4. Rejection & Re-Submission Protocol

- Any rejected entry transitions to `rejected` with a mandatory non-empty `rejectionReason` and an append-only `reviewHistory` entry.
- Rejected terms are **never** silently deleted from history (preserving institutional memory so the same erroneous translation is not re-proposed repeatedly).
- A rejected concept may re-enter the pipeline only with new evidence and a new `reviewHistory` entry resetting status to `draft_community` or `pending_medical_review`.

---

## 5. Dedicated Laterality Review Gate

Somali laterality labels (`Left`, `Right`, `Midline`) are governed **separately** from individual anatomical concepts in `lateralityReview`:
- `lateralityLabelsReviewed` must remain `false` until all three laterality labels complete Role 1 (Medical), Role 2 (Language), and Role 4 (Final Approver) review, including verification of Somali grammatical modifier order (noun + adjective agreement).
- No automated prefix/suffix concatenation is permitted while `lateralityLabelsReviewed === false`.

---

## 6. Version Control & Release Promotion

1. All review transitions are tracked in Git via pull requests with automated test validation (`npm test`, `npx tsc -b --noEmit`, `npm run build`).
2. Promotion from `somali_terminology_review_queue.json` to `localization_so.json` occurs only during an explicitly approved release stage after Final Terminology Approver (Role 4) sign-off.
3. Increment the `version` field on every modified concept record and record the exact commit hash in release reports.
