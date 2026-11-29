# Technical Architecture — TAB AI Company Command Center

## 1. Layered Architecture
The application strictly separates **3D Rendering (`src/office3d/`)**, **Domain State & Event Store (`src/stores/`)**, **Business/Orchestration Services (`src/services/`)**, and **Presentation UI (`src/components/`, `src/features/`)**.

```
src/
├── types/                  # Strict TypeScript domain models & DB-aligned entities
├── data/                   # Canonical 8 AI employee profiles, 4 room specs, initial demo dataset
├── stores/                 # Zustand event-driven store with localStorage persistence
├── services/
│   ├── ai/                 # Provider-agnostic AI adapter interface & Demo/Live router
│   └── simulation/         # Deterministic Demo Mode orchestrator & event emitter
├── office3d/
│   ├── scene/              # WebGLRenderer (with isSoftwareGl guard), RoomEnvironment, lights, OfficeEngine
│   ├── rooms/              # 2x2 floorplan builder, adaptive cutaway walls, room plaques
│   ├── furniture/          # Composite 3-12 part procedural furniture & CanvasTexture screens
│   ├── characters/         # 8 articulated low-poly human avatars with identity outfits & hair
│   ├── animations/         # 12-state procedural animation controller (zero-GC loop)
│   ├── indicators/         # Interactive 3D notification bubbles, approval !, urgent desk glow
│   └── controls/           # OrthographicCamera, OrbitControls, damped focus presets
├── features/               # Modular workspace views (Command Center, Tasks, Chat, Reports, etc.)
└── components/             # Topbar, Sidebar, Right Contextual Drawer, Dock, Activity Feed
```

## 2. 3D Engine & Performance Design
- **Renderer Guard:** Detects software WebGL (`SwiftShader|llvmpipe|softpipe`) to automatically tune pixel ratio, shadow maps, and `afterDraw` pacing without altering scene content.
- **Zero-Allocation Loop:** Reusable `THREE.Vector3` and `THREE.Color` scratch objects at module scope.
- **Adaptive Cutaway Walls:** Outer walls smoothly attenuate when positioned between the camera and room interiors.
- **Quality Presets:** `LOW` (no shadows, 1x DPR), `MEDIUM` (basic shadows), `HIGH` (soft shadows + environment reflections), `ULTRA` (max shadow resolution & ambient lighting detail).

## 3. Security & Governance by Design
- Zero API keys embedded in frontend source code.
- High-risk actions (financial transactions, external comms, access changes, deletions) enforce human approval gates in the Decision Approval System.
- Every state mutation and CEO decision is permanently logged in the Audit Log.
