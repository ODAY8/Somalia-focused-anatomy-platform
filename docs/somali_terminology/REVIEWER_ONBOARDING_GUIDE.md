# Reviewer Onboarding Guide — Somali Anatomical Terminology

**Project:** Virtual Anatomy Lab  
**Phase:** 5B-6 — Somali Medical Terminology Research, Source Acquisition and Reviewer Onboarding  
**Current Infrastructure Mode:** Internal read-only preparation console (no public self-registration or unauthenticated approval endpoints)

---

## 1. How Reviewers Join the Process

Because Virtual Anatomy Lab prioritizes anatomical safety and prevents unauthorized or unverified medical translations, reviewer onboarding is **invitation- and verification-based**:

1. **Initial Outreach or Expression of Interest:**
   - Prospective reviewers (Somali physicians, anatomists, nurses, university medical faculty, medical interpreters, or Somali linguists) contact the Virtual Anatomy Lab project maintainer or respond to institutional outreach (e.g., Somali university faculties of medicine or clinical associations).
2. **Role Selection & Credential Verification:**
   - The candidate identifies their target role under `REVIEWER_QUALIFICATION_POLICY.md`:
     - Somali Medical Reviewer
     - Somali Language Reviewer
     - Regional Terminology Contributor
     - Final Terminology Approver
   - The project maintainer verifies the candidate's professional qualification (degree, institutional affiliation, or translation certification) through direct documentation or institutional confirmation.
3. **Orientation & Protocol Acknowledgment:**
   - Onboarded reviewers read:
     - `docs/somali_terminology/REVIEWER_QUALIFICATION_POLICY.md`
     - `docs/somali_terminology/TERMINOLOGY_REVIEW_PROTOCOL.md`
     - `public/data/somali_terminology_sources.json`
   - Reviewers confirm adherence to the core safety rules: **never invent Somali anatomical terms**, **never approve literal machine translations**, and **always cite inspectable evidence**.
4. **Assignment of a Research Batch:**
   - Reviewers start with structured batches drawn from `asset_evaluation/stage5b6/STAGE5B6_RESEARCH_PRIORITY_LIST.json` (the first 100 high-priority active anatomical concepts across major organ systems).

---

## 2. How Terms Are Proposed (Current Git/PR Preparation Workflow)

Until an authenticated reviewer backend is built in a later stage, proposals are submitted through controlled, auditable repository workflows (pull requests or structured JSON review sheets):

1. **Locate the Exact Canonical Concept:**
   - Open the internal **Somali Terminology Review Queue** (`SomaliReviewModal`) or inspect `public/data/somali_terminology_review_queue.json`.
   - Use the exact existing `canonicalConceptId` (never create a new ID or duplicate left/right structures that share one canonical concept).
   - Confirm `lifecycleStatus === "active"` (do **not** work on the 24 `archived_rollback` Écorché concepts).
2. **Check the Anatomical Context First:**
   - Verify the 3D mesh bindings, anatomical domain group, laterality, and English/TA2 meaning before proposing any Somali term.
3. **Attach Evidence:**
   - Cite at least one verified source from `public/data/somali_terminology_sources.json` (and `public/data/citations.json` where linked), including exact page/section/URL locator.
   - If a widely used clinical term comes from documented consensus of qualified Somali clinicians rather than a printed dictionary, record `category: "qualified_clinician_educator"` and document the clinical context in `reviewNotes`.
4. **Set Proposal Status:**
   - New proposals enter as `draft_community` or `pending_medical_review` — **never** directly as `reviewed_somali`.
   - Record any legitimate regional dialectal terms in `regionalAlternatives[]` with a `regionNote`.

---

## 3. Evidence Requirements Summary

| Evidence Tier | Examples | Permitted Use |
| :--- | :--- | :--- |
| **Authoritative Nomenclature (Anchor)** | TA2 (FIPAT 2019), FMA 5.0 (UW) | Anchor exact anatomical concept & boundaries |
| **Published Somali Medical References** | Published Somali medical dictionaries (e.g., Diiriye print dictionary once acquired), peer-reviewed Somali medical papers | Primary linguistic/clinical evidence |
| **Clinical Patient-Education Publications** | EthnoMed (*Jirkayga*), MedlinePlus Somali, MDH Somali, OAA Somali leaflets | Verified clinical communication evidence |
| **Qualified Somali Clinician / Educator Consensus** | Documented review by onboarded Role 1 medical reviewers | Clinical usage evidence when no print glossary entry exists |
| **Unverified Internet Lists** | Scribd, Reddit, Preply, anonymous blogs | **Prohibited** as approval evidence |

---

## 4. Version Control & Audit Trail

- Every proposal and status change must be submitted as a version-controlled change (Git commit / pull request) that preserves:
  - `version` field on the review record
  - Append-only `reviewHistory[]` entries (`timestamp`, `actor`, `fromStatus`, `toStatus`, `note`)
  - Automated CI/local verification via `npm test` (schema, citation, no-fabricated-reviewer, and approval-gate checks)
- No direct manual edits to `public/data/localization_so.json` are permitted without a matching `reviewed_somali` record in `public/data/somali_terminology_review_queue.json`.

---

## 5. Reviewer Privacy & Attribution

- Reviewers choose how their identity is displayed in public attribution records:
  - **Full professional attribution** (e.g., Name, Credential, Institution), **or**
  - **Pseudonymous verified reviewer ID** publicly (e.g., `SMR-001 (Verified Somali Physician, MD)`), with real identity verified and stored offline by the project governance lead.
- Personal contact information (private email addresses, phone numbers, license numbers) is **never** committed to the Git repository or exposed in `public/data/*.json`.
- Reviewers may request updates to their attribution preference at any time while preserving the immutable audit record of when and by what qualification level a term was reviewed.
