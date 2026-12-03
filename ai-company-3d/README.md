# AI Company 3D — Private Department Rooms & Employee Dashboard

A browser-based 3D visualization of a one-person AI company driven by a typed event stream (`MockSimulator` + interactive manual task controls, no real LLM or network calls).

- **Figures & Private Rooms:** **22 total** (1 central executive CEO hub + 21 seated workers inside **7 private glass-partitioned department rooms**).
- **Employee Dashboard:** Filter by department room, inspect any employee's live status and active task, assign new tasks, trigger cross-department handoffs with live 3D curved flying task cards, and click rooms or employees in 3D to focus the camera.
- **UI Language:** Vietnamese (`vi-VN`) for all user-visible labels, controls, and event log lines; English for code, comments, and filenames.
- **Stack:** Vite + React 19 + TypeScript, `three@0.186.1`, `@react-three/fiber` 9, `@react-three/drei` 10, `zustand`, plain HTML/CSS overlay. `WebGLRenderer` only.

## How to Run

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`).

To type-check and build for production:

```bash
npm run build
```

## Folder Structure

```text
/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── README.md
└── src/
    ├── main.tsx                 # React entry point
    ├── App.tsx                  # Wires MockSimulator -> Zustand -> 3D Scene, EmployeeDashboard & EventLogPanel
    ├── index.css                # Base layout & HTML portal styles
    ├── store/
    │   ├── types.ts             # Event stream, AgentStatus, TaskStatus, Department types
    │   ├── roster.ts            # 7 private room layouts + 22 seated workstations & VI labels
    │   └── useCompanyStore.ts   # Single Zustand store consuming typed CompanyEvent stream
    ├── scene/
    │   ├── sharedAssets.ts      # Shared furniture, room glass/wall & role materials + ref-counted disposal
    │   ├── OfficeScene.tsx      # WebGLRenderer Canvas (shadows="percentage", dpr={[1,2]}), CameraController
    │   ├── DepartmentZones.tsx  # 7 private glass-walled department rooms with doorways & clickable signboards
    │   ├── OrchestratorHub.tsx  # Central CEO executive dual-monitor desk + glowing floor ring
    │   ├── AgentFigure.tsx      # Seated worker workstation, typing & status animations, click-to-select
    │   └── TaskFlows.tsx        # Curved QuadraticBezierCurve3 task cards + fading link lines
    ├── ui/
    │   ├── EmployeeDashboard.tsx # Vietnamese employee manager: filter, live task inspector, assign & handoff
    │   ├── EventLogPanel.tsx     # Vietnamese event log overlay + Play/Pause, Speed, Reset controls
    │   └── ui.css                # Plain CSS responsive glassmorphism (375px & 1440px)
    ├── mock/
    │   ├── EventSource.ts       # Interchangeable interface (MockSimulator now, LiveAdapter later)
    │   ├── scenario.ts          # Scripted "Promote product A" scenario exercising every visual status
    │   └── MockSimulator.ts     # Timer-driven EventSource emitting typed events
    └── adapters/                # Reserved empty folder for future LiveAdapter
```

## Event Schema

Every state change (automated mock events and manual dashboard assignments/handoffs) flows through one typed event shape in `src/store/types.ts`:

```ts
export interface CompanyEvent {
  id: string;
  ts: number;
  type: EventType;
  from: string;
  to: string | null;
  taskId: string | null;
  department: DepartmentId;
  cost: number;
  riskLevel: "low" | "medium" | "high";
  requiresHuman: boolean;
  payload: Record<string, unknown>;
}
```
