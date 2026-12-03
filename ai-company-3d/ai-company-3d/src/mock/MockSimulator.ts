import type { CompanyEvent, SimPlaybackState } from "../store/types";
import type { EventListener, EventSource, PlaybackListener } from "./EventSource";
import { PROMOTE_PRODUCT_A_SCENARIO, type ScenarioStep } from "./scenario";

export class MockSimulator implements EventSource {
  private readonly steps: ScenarioStep[];
  private readonly eventListeners = new Set<EventListener>();
  private readonly playbackListeners = new Set<PlaybackListener>();

  private currentIndex = 0;
  private speed = 1;
  private playback: SimPlaybackState = "idle";
  private timeoutId: number | null = null;
  private seq = 0;

  constructor(steps: ScenarioStep[] = PROMOTE_PRODUCT_A_SCENARIO) {
    this.steps = steps;
  }

  public start(): void {
    this.clearTimer();
    this.currentIndex = 0;
    this.seq = 0;
    this.setPlayback("playing");
    this.scheduleNext();
  }

  public pause(): void {
    if (this.playback !== "playing") return;
    this.clearTimer();
    this.setPlayback("paused");
  }

  public resume(): void {
    if (this.playback === "completed") {
      this.start();
      return;
    }
    if (this.playback === "playing") return;
    this.setPlayback("playing");
    this.scheduleNext();
  }

  public reset(): void {
    this.clearTimer();
    this.currentIndex = 0;
    this.seq = 0;
    this.setPlayback("idle");
  }

  public setSpeed(multiplier: number): void {
    const safeSpeed = Math.max(0.25, Math.min(4, multiplier));
    this.speed = safeSpeed;
    if (this.playback === "playing") {
      this.clearTimer();
      this.scheduleNext();
    }
  }

  public onEvent(listener: EventListener): () => void {
    this.eventListeners.add(listener);
    return () => {
      this.eventListeners.delete(listener);
    };
  }

  public onPlaybackChange(listener: PlaybackListener): () => void {
    this.playbackListeners.add(listener);
    return () => {
      this.playbackListeners.delete(listener);
    };
  }

  public dispose(): void {
    this.clearTimer();
    this.eventListeners.clear();
    this.playbackListeners.clear();
  }

  private scheduleNext(): void {
    if (this.currentIndex >= this.steps.length) {
      this.setPlayback("completed");
      return;
    }

    const step = this.steps[this.currentIndex];
    const scaledDelay = Math.max(120, Math.round(step.delayMs / this.speed));

    this.timeoutId = window.setTimeout(() => {
      this.timeoutId = null;
      if (this.playback !== "playing") return;

      this.seq += 1;
      const event: CompanyEvent = {
        ...step.event,
        id: `evt-${String(this.seq).padStart(3, "0")}`,
        ts: Date.now(),
      };

      this.currentIndex += 1;
      for (const listener of this.eventListeners) {
        listener(event);
      }

      if (this.currentIndex >= this.steps.length) {
        this.setPlayback("completed");
      } else {
        this.scheduleNext();
      }
    }, scaledDelay);
  }

  private setPlayback(next: SimPlaybackState): void {
    this.playback = next;
    for (const listener of this.playbackListeners) {
      listener(next);
    }
  }

  private clearTimer(): void {
    if (this.timeoutId !== null) {
      window.clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }
}
