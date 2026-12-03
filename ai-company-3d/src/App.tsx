import { useCallback, useEffect, useRef } from "react";
import type { EventSource } from "./mock/EventSource";
import { MockSimulator } from "./mock/MockSimulator";
import { OfficeScene } from "./scene/OfficeScene";
import { useCompanyStore } from "./store/useCompanyStore";
import { EmployeeDashboard } from "./ui/EmployeeDashboard";
import { EventLogPanel } from "./ui/EventLogPanel";

export function App() {
  const sourceRef = useRef<EventSource | null>(null);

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
      <EmployeeDashboard />
      <EventLogPanel
        onTogglePlay={handleTogglePlay}
        onReset={handleReset}
        onSpeedChange={handleSpeedChange}
      />
    </main>
  );
}

export default App;
