# Virtual Anatomy Lab — Architecture Decision Record (Milestone 01: Foundation)

## 1. System Overview

Virtual Anatomy Lab is a 3D human anatomy and physiology learning platform built for medical students and lecturers, initially targeting a medical college in Somalia.

This foundation milestone establishes a modular **React + TypeScript + Vite + Three.js / React Three Fiber + Tailwind CSS** frontend structured for clean future integration with a **Python / FastAPI + PostgreSQL + Supabase** backend.

---

## 2. Key Architectural Decisions

### ADR-01: Feature-Sliced Modular Directory Structure
- **Decision:** Organize `frontend/src/` into `app/`, `components/`, `features/`, `pages/`, `hooks/`, `services/`, `types/`, `data/`, `assets/`, and `styles/`, with dedicated feature boundaries for all 10 planned modules.
- **Rationale:** Keeps domain logic, 3D rendering concerns, UI primitives, and route composition decoupled so independent teams or milestones can evolve body-system modules, physiology content, and assessments without tight coupling.

### ADR-02: Token-First Medical Design System (Tailwind CSS v4)
- **Decision:** Define all colors, typography, spacing dimensions, radii, elevation, and motion timings as CSS custom properties in `frontend/src/styles/tokens.css`, bound to Tailwind CSS v4 utilities via `@theme inline` in `frontend/src/styles/globals.css`.
- **Rationale:** Guarantees palette consistency (`#101C2C` Deep Navy, `#2563EB` Medical Blue, `#EAF2FF` Soft Blue, `#F7F9FC` Background, `#FFFFFF` White, `#172033` Primary Text, `#68758A` Secondary Text), prevents raw hex sprawl across components, and ensures accessible contrast and reduced-motion compliance.

### ADR-03: Scientific Integrity in the 3D Anatomy Engine
- **Decision:** Implement the full WebGL/R3F workstation (`AnatomyViewer`, `AnatomyScene`, `AnatomyCamera`, `AnatomyControls`, `BodySystemSelector`, `AnatomyLayerManager`, `AnatomyStructureInfo`, and `AnatomyModelLoader`) with zero placeholder anatomical geometry and zero invented anatomical records.
- **Rationale:** Representing primitive shapes as human anatomy compromises clinical education credibility. The engine currently renders a calibrated metric 3D stage (`1 unit = 1 meter`) with neutral clinical lighting, orbital presets, and a `useGLTF` loader boundary ready to ingest licensed, scientifically verified GLB/glTF assets as soon as `AnatomyModel.sourceUrl` is populated.

### ADR-04: Route-Level Code Splitting for WebGL Dependencies
- **Decision:** Lazy-load `AnatomyExplorerPage` (`React.lazy` + `Suspense`) and configure manual Vite vendor chunks (`vendor-three`, `vendor-r3f`, `vendor-router`).
- **Rationale:** Keeps initial page loads lightweight on campus or limited-bandwidth connections, downloading Three.js/R3F only when a student enters the 3D Anatomy Explorer.

### ADR-05: Bilingual Educational Content Schema (English + Somali)
- **Decision:** Model all educational text fields with `LocalizedText` (`{ en: string; so?: string }`) and `LocalizedList`, resolved via `resolveLocalizedText()` with automatic fallback to English.
- **Rationale:** Enables immediate English deployment while allowing Somali medical terminology and faculty explanations to be introduced incrementally without breaking UI layouts or requiring schema migrations.

### ADR-06: Backend-Ready Service Contracts Without Premature Coupling
- **Decision:** Provide `HttpClient`, `apiConfig`, `anatomyService`, and `contentService` backed by typed REST response interfaces (`ApiResponse<T>`, `PaginatedResponse<T>`, `ApiClientError`) and non-secret Vite env variables (`VITE_API_BASE_URL`, `VITE_ASSET_BASE_URL`).
- **Rationale:** Allows frontend features to consume clean service interfaces today and switch seamlessly to FastAPI + PostgreSQL + Supabase Storage/Auth endpoints in subsequent milestones without refactoring UI components.
