import type { CompanyEvent, SimPlaybackState } from "../store/types";

export type EventListener = (event: CompanyEvent) => void;
export type PlaybackListener = (state: SimPlaybackState) => void;

/**
 * Common event source interface shared by MockSimulator (current session)
 * and LiveAdapter (future session).
 */
export interface EventSource {
  start(): void;
  pause(): void;
  resume(): void;
  reset(): void;
  setSpeed(multiplier: number): void;
  onEvent(listener: EventListener): () => void;
  onPlaybackChange(listener: PlaybackListener): () => void;
  dispose(): void;
}
