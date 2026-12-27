# Reviewer Qualification Policy — Somali Anatomical Terminology

**Project:** Virtual Anatomy Lab  
**Phase:** 5B-6 — Somali Medical Terminology Research, Source Acquisition and Reviewer Onboarding  
**Policy Status:** Active Governance Policy (0 reviewers currently enrolled; zero fabricated credentials)

---

## 1. Purpose

This policy defines the four formal roles required to propose, medically validate, linguistically verify, and approve Somali anatomical terminology for Virtual Anatomy Lab.

No Somali anatomical term may transition to `reviewed_somali` or appear as an approved student-facing translation unless every role gate and qualification requirement defined below is satisfied and recorded in the audit trail.

> **Integrity Rule:** Real reviewer identities and qualifications may only be recorded after verified onboarding and written consent. Virtual Anatomy Lab never fabricates reviewer names, academic titles, or approval dates.

---

## 2. Four Defined Reviewer Roles

### Role 1 — Somali Medical Reviewer (`somali_medical_reviewer`)

- **Core Responsibility:** Verify that a proposed Somali anatomical term accurately denotes the exact anatomical structure represented by the `canonicalConceptId` (matching its TA2/FMA anatomical identity, boundaries, organ system, and clinical meaning) without introducing clinical ambiguity or lay conflation.
- **Minimum Qualifications:**
  - Recognized medical, dental, nursing, or anatomical sciences degree (e.g., MBBS, MD, MSc/PhD in Human Anatomy, or equivalent accredited clinical credential), **and**
  - Demonstrated professional fluency in both **Somali (Af-Soomaali)** and **English** medical terminology, **and**
  - Active or documented experience in clinical practice, medical education, or anatomical teaching in a Somali-speaking healthcare or university setting.
- **Required Evidence to Sign Off (`pending_medical_review → pending_language_review`):**
  - Verification of anatomical alignment against English preferred term + TA2/FMA context.
  - At least one inspectable evidence reference from `public/data/somali_terminology_sources.json` (published Somali medical dictionary, clinical patient-education publication, medical textbook, or documented clinical educator consensus).
  - Written clinical review note confirming no anatomical conflation (e.g., distinguishing *femur* from *thigh*, or *sternum* from *chest*).

---

### Role 2 — Somali Language Reviewer (`somali_language_reviewer`)

- **Core Responsibility:** Verify Somali orthography, grammar, morphological consistency, readability for students, and proper distinction between standard written Somali (*Af-Soomaali*) and regional dialectal variants.
- **Minimum Qualifications:**
  - Recognized qualification in Somali linguistics, Somali literature/education, medical translation/interpretation, or documented professional experience as a certified Somali medical interpreter/translator, **and**
  - Familiarity with standard Somali orthography (1972 Latin script conventions) and scientific/educational register.
- **Required Evidence to Sign Off (`pending_language_review → ready for final approval`):**
  - Orthographic and grammatical verification of `somaliProposedTerm` and `somaliExplanation`.
  - Verification that regional variants are properly separated into `regionalAlternatives[]` with accurate `regionNote` labels rather than overwriting the primary standardized term.
  - Confirmation that literal machine-translation or unnatural calques are rejected.

---

### Role 3 — Regional Terminology Contributor (`regional_terminology_contributor`)

- **Core Responsibility:** Document legitimate regional Somali anatomical terminology used across different Somali-speaking regions (e.g., northern, central, southern Somalia, Somaliland, Djibouti, Somali Region of Ethiopia, North Eastern Kenya, and diaspora clinical settings) so students recognize both standardized terms and regional clinical equivalents.
- **Minimum Qualifications:**
  - Healthcare practitioner, medical student/educator, community health worker, or bilingual Somali linguist with direct lived/professional knowledge of regional Somali clinical usage.
- **Permissions & Boundaries:**
  - May submit `draft_community` proposals and `regionalAlternatives` entries with source/context notes.
  - **Cannot** approve terms (`reviewed_somali`) or bypass medical or linguistic review.
  - Contributions are stored strictly in draft/review queues and never appear in student-facing search until approved through Roles 1, 2, and 4.

---

### Role 4 — Final Terminology Approver (`final_terminology_approver`)

- **Core Responsibility:** Perform final governance sign-off before a concept transitions to `reviewed_somali` and is promoted from `somali_terminology_review_queue.json` into student-facing `localization_so.json`.
- **Minimum Qualifications:**
  - Senior Somali medical educator, anatomist, or designated clinical terminology governance lead who meets **Role 1** qualifications and holds editorial governance authority for Virtual Anatomy Lab.
  - **Separation of Duties:** Where feasible, the Final Terminology Approver should not be the sole proposer of the term without independent review by Role 1 and Role 2.
- **Mandatory Pre-Approval Checklist:**
  1. Both Medical Review (Role 1) and Language Review (Role 2) completed and logged in `reviewHistory`.
  2. At least one valid, non-excluded evidence reference in `sourceReferences` pointing to a verified source/citation.
  3. Real `reviewerIdentity`, `reviewerQualification`, and ISO `reviewDate` documented.
  4. Confirmation that `reviewed_somali` approval does **not** alter `terminologyStatus` or `clinicalReviewStatus` in `terminology_registry.json`.
  5. Confirmation that Somali laterality labels (`Left`, `Right`, `Midline`) remain gated (`lateralityLabelsReviewed: false`) unless separately approved under the dedicated laterality protocol.

---

## 3. Summary Matrix

| Role | Primary Focus | Can Submit Drafts | Can Complete Medical Review | Can Complete Language Review | Can Grant Final `reviewed_somali` Approval |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Somali Medical Reviewer** | Anatomical & clinical accuracy | Yes | Yes | No (unless dual-qualified) | No (unless designated Role 4) |
| **Somali Language Reviewer** | Orthography, grammar & clarity | Yes | No (unless dual-qualified) | Yes | No |
| **Regional Terminology Contributor** | Regional & dialectal variants | Yes | No | No | No |
| **Final Terminology Approver** | Governance audit & release gate | Yes | Yes | Verification check | **Yes (only after Roles 1 & 2)** |

---

## 4. Independence of Verification Tracks

Approving a Somali translation (`reviewed_somali`) strictly verifies the **Somali linguistic and anatomical equivalence** of the displayed term. It **never** automatically upgrades:
- `terminologyStatus` (English/Latin TA2/FMA verification), or
- `clinicalReviewStatus` (clinical accuracy of English definitions).
