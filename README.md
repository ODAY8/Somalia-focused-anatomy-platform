# Virtual Anatomy Lab

Interactive 3D human anatomy and physiology learning platform designed for medical students and lecturers.

## Current Milestone: Project Foundation

This repository currently contains the **frontend technical foundation** inside `frontend/`, architected for future integration with licensed GLB/glTF anatomical datasets and a Python / FastAPI + PostgreSQL + Supabase backend.

### Technology Stack (Frontend)
- React 19 + TypeScript (strict mode)
- Vite
- Three.js + React Three Fiber + React Three Drei
- React Router
- Tailwind CSS v4 (design-token driven)
- Lucide React

### Getting Started

```bash
cd frontend
npm install
npm run dev
```

### Verification Commands

```bash
cd frontend
npm run typecheck
npm run build
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for platform architecture decisions, [docs/MUSCULAR_SYSTEM_ARCHITECTURE.md](docs/MUSCULAR_SYSTEM_ARCHITECTURE.md) for the muscular 3D & metadata architecture, and [docs/ANATOMICAL_REPRESENTATION_ARCHITECTURE.md](docs/ANATOMICAL_REPRESENTATION_ARCHITECTURE.md) for Male, Female, and Comparative Anatomy support.

### 3D Asset Licensing & Attribution

Both the integrated human skeletal model (`frontend/public/models/skeletal.glb`) and human muscular model (`frontend/public/models/muscular.glb`) are derived from **Z-Anatomy** (CC BY-SA 4.0) and **BodyParts3D**, © The Database Center for Life Science (CC BY-SA 2.1 Japan), and distributed under **CC BY-SA 4.0**. See [docs/LICENSING_AND_ATTRIBUTION.md](docs/LICENSING_AND_ATTRIBUTION.md) for full provenance, SHA-256 hashes, and ShareAlike compliance obligations.
