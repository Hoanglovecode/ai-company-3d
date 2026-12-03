import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { EventSource } from "./mock/EventSource";
import { MockSimulator } from "./mock/MockSimulator";
import { OfficeScene } from "./scene/OfficeScene";
import { AGENTS } from "./store/roster";
import { useCompanyStore } from "./store/useCompanyStore";
import { EmployeeDashboard } from "./ui/EmployeeDashboard";
import { EventLogPanel } from "./ui/EventLogPanel";

function IconBuilding() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 20v-6h6v6" />
      <path d="M8 9h.01M12 9h.01M16 9h.01" />
    </svg>
  );
}

function IconCompass() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
    </svg>
  );
}

function IconPanelLeft() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M9 3v18" />
    </svg>
  );
}

function IconPanelRight() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M15 3v18" />
    </svg>
  );
}

export function App() {
  const sourceRef = useRef<EventSource | null>(null);
  const [showEmployees, setShowEmployees] = useState(true);
  const [showLog, setShowLog] = useState(true);

  const agentsRuntime = useCompanyStore((s) => s.agents);
  const resetCameraFocus = useCompanyStore((s) => s.resetCameraFocus);
  const selectAgent = useCompanyStore((s) => s.selectAgent);

  const activeCount = useMemo(
    () =>
      Object.values(agentsRuntime).filter(
        (a) => a.status === "working" || a.status === "thinking",
      ).length,
    [agentsRuntime],
  );

  useEffect(() => {
    const simulator: EventSource = new MockSimulator();
    sourceRef.current = simulator;

    const unsubEvents = simulator.onEvent((event) => {
      useCompanyStore.getState().dispatchEvent(event);
    });
    const unsubPlayback = simulator.onPlaybackChange((playback) => {
      useCompanyStore.getState().setPlayback(playback);
    });

    simulator.start();

    return () => {
      unsubEvents();
      unsubPlayback();
      simulator.dispose();
      sourceRef.current = null;
    };
  }, []);

  const handleTogglePlay = useCallback(() => {
    const source = sourceRef.current;
    if (!source) return;
    const { playback, resetStore } = useCompanyStore.getState();

    if (playback === "playing") {
      source.pause();
    } else if (playback === "completed") {
      resetStore();
      source.start();
    } else {
      source.resume();
    }
  }, []);

  const handleReset = useCallback(() => {
    const source = sourceRef.current;
    if (!source) return;
    source.reset();
    useCompanyStore.getState().resetStore();
    source.start();
  }, []);

  const handleSpeedChange = useCallback((nextSpeed: number) => {
    useCompanyStore.getState().setSpeed(nextSpeed);
    sourceRef.current?.setSpeed(nextSpeed);
  }, []);

  return (
    <main className="app-root">
      <OfficeScene />

      {/* Top-Center Spatial Command Dock (UI/UX Pro Max) */}
      <nav className="command-dock" aria-label="Thanh điều hướng nhanh văn phòng 3D">
        <div className="command-dock__brand">
          <span className="command-dock__logo">
            <IconBuilding />
          </span>
          <span className="command-dock__title">AI Company 3D</span>
          <span className="command-dock__live">
            <span className="command-dock__pulse" />
            {activeCount}/{AGENTS.length}
          </span>
        </div>

        <div className="command-dock__divider" />

        <button
          type="button"
          className="dock-btn"
          onClick={resetCameraFocus}
        >
          <IconCompass />
          <span>Toàn cảnh</span>
        </button>

        <button
          type="button"
          className="dock-btn"
          onClick={() => selectAgent("orchestrator")}
        >
          <span>Phòng CEO</span>
        </button>

        <div className="command-dock__divider" />

        <button
          type="button"
          className={`dock-btn ${showEmployees ? "dock-btn--active" : ""}`}
          onClick={() => setShowEmployees((v) => !v)}
          aria-pressed={showEmployees}
        >
          <IconPanelLeft />
          <span>Nhân sự</span>
        </button>

        <button
          type="button"
          className={`dock-btn ${showLog ? "dock-btn--active" : ""}`}
          onClick={() => setShowLog((v) => !v)}
          aria-pressed={showLog}
        >
          <IconPanelRight />
          <span>Nhật ký</span>
        </button>
      </nav>

      {showEmployees && (
        <EmployeeDashboard onClose={() => setShowEmployees(false)} />
      )}

      {showLog && (
        <EventLogPanel
          onTogglePlay={handleTogglePlay}
          onReset={handleReset}
          onSpeedChange={handleSpeedChange}
          onClose={() => setShowLog(false)}
        />
      )}
    </main>
  );
}

export default App;
