export type DepartmentId =
  | "ceo"
  | "research"
  | "content"
  | "review"
  | "video"
  | "publishing"
  | "leads"
  | "analytics";

export type RiskLevel = "low" | "medium" | "high";

export type AgentStatus =
  | "idle"
  | "thinking"
  | "working"
  | "blocked"
  | "waiting_approval"
  | "done"
  | "error";

export type TaskStatus =
  | "pending"
  | "assigned"
  | "in_progress"
  | "in_review"
  | "testing"
  | "done"
  | "failed";

export type EventType =
  // Emitted by MockSimulator in this session
  | "task_created"
  | "task_assigned"
  | "task_handoff"
  | "agent_status"
  | "test_result"
  | "review_result"
  | "review_feedback"
  | "task_done"
  | "message"
  | "budget_update"
  // Defined in types only for future sessions
  | "approval_requested"
  | "approval_granted"
  | "approval_rejected"
  | "budget_exceeded"
  | "lesson_learned"
  | "lead_created"
  | "lead_status_changed"
  | "publish_dry_run"
  | "kill_switch";

export interface CompanyEvent {
  id: string;
  ts: number;
  type: EventType;
  from: string;
  to: string | null;
  taskId: string | null;
  department: DepartmentId;
  cost: number;
  riskLevel: RiskLevel;
  requiresHuman: boolean;
  payload: Record<string, unknown>;
}

export interface DepartmentDef {
  id: Exclude<DepartmentId, "ceo">;
  code: string;
  labelVi: string;
  color: string;
  floorColor: string;
  center: [number, number, number];
  rotationY: number;
  size: [number, number];
}

export interface AgentDef {
  id: string;
  roleKey: string;
  nameVi: string;
  department: DepartmentId;
  position: [number, number, number];
  rotationY: number;
  isOrchestrator?: boolean;
}

export interface AgentRuntimeState {
  id: string;
  status: AgentStatus;
  activeTaskId: string | null;
  progress: number; // 0 to 1
  statusChangedAt: number;
}

export interface TaskState {
  id: string;
  titleVi: string;
  status: TaskStatus;
  assigneeId: string | null;
  department: DepartmentId;
  progress: number;
}

export interface ActiveTransfer {
  id: string;
  taskId: string;
  fromId: string;
  toId: string;
  color: string;
  startedAt: number;
  durationMs: number;
  fadeOutMs: number;
}

export type SimPlaybackState = "idle" | "playing" | "paused" | "completed";
