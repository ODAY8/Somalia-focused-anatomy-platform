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

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for architecture decisions, module boundaries, and backend integration plans.
