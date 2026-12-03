import { create } from "zustand";
import { AGENT_MAP, AGENTS, DEPARTMENT_MAP, DEPARTMENTS } from "./roster";
import type {
  ActiveTransfer,
  AgentRuntimeState,
  AgentStatus,
  CompanyEvent,
  DepartmentId,
  SimPlaybackState,
  TaskState,
  TaskStatus,
} from "./types";

function createInitialAgents(): Record<string, AgentRuntimeState> {
  const now = performance.now();
  return Object.fromEntries(
    AGENTS.map((a) => [
      a.id,
      {
        id: a.id,
        status: "idle" as AgentStatus,
        activeTaskId: null,
        progress: 0,
        statusChangedAt: now,
      },
    ]),
  );
}

let manualEventSeq = 1000;
let manualTaskSeq = 10;

export interface CompanyStoreState {
  goalVi: string;
  agents: Record<string, AgentRuntimeState>;
  tasks: Record<string, TaskState>;
  events: CompanyEvent[];
  activeTransfers: ActiveTransfer[];
  playback: SimPlaybackState;
  speed: number;
  selectedAgentId: string | null;
  selectedDepartment: DepartmentId | "all";
  cameraFocusTarget: [number, number, number] | null;
  dispatchEvent: (event: CompanyEvent) => void;
  pruneTransfer: (transferId: string) => void;
  setPlayback: (playback: SimPlaybackState) => void;
  setSpeed: (speed: number) => void;
  selectAgent: (agentId: string | null) => void;
  selectDepartment: (dept: DepartmentId | "all") => void;
  clearCameraFocus: () => void;
  resetCameraFocus: () => void;
  assignManualTask: (params: {
    fromId: string;
    toId: string;
    titleVi: string;
  }) => void;
  handoffManualTask: (params: {
    fromId: string;
    toId: string;
    noteVi?: string;
  }) => void;
  setAgentManualStatus: (agentId: string, status: AgentStatus) => void;
  resetStore: () => void;
}

export const DEFAULT_GOAL_VI =
  "Quảng bá sản phẩm A tuần này, ngân sách 2.000.000 VNĐ";

export const useCompanyStore = create<CompanyStoreState>((set, get) => ({
  goalVi: DEFAULT_GOAL_VI,
  agents: createInitialAgents(),
  tasks: {},
  events: [],
  activeTransfers: [],
  playback: "idle",
  speed: 1,
  selectedAgentId: "orchestrator",
  selectedDepartment: "all",
  cameraFocusTarget: null,

  dispatchEvent: (event) =>
    set((state) => {
      const now = performance.now();
      const nextAgents = { ...state.agents };
      const nextTasks = { ...state.tasks };
      const nextTransfers = [...state.activeTransfers];

      const updateAgent = (
        agentId: string | null | undefined,
        patch: Partial<AgentRuntimeState>,
      ) => {
        if (!agentId || !nextAgents[agentId]) return;
        const prev = nextAgents[agentId];
        const statusChanged =
          patch.status !== undefined && patch.status !== prev.status;
        nextAgents[agentId] = {
          ...prev,
          ...patch,
          statusChangedAt: statusChanged ? now : prev.statusChangedAt,
        };
      };

      const payload = event.payload;

      switch (event.type) {
        case "agent_status": {
          const status = payload.status as AgentStatus | undefined;
          const progress =
            typeof payload.progress === "number" ? payload.progress : undefined;
          if (status) {
            updateAgent(event.from, {
              status,
              ...(progress !== undefined ? { progress } : {}),
              ...(status === "idle" || status === "done"
                ? { activeTaskId: null, progress: status === "done" ? 1 : 0 }
                : {}),
            });
          }
          break;
        }

        case "task_created": {
          if (event.taskId) {
            nextTasks[event.taskId] = {
              id: event.taskId,
              titleVi: String(payload.titleVi ?? event.taskId),
              status: "pending",
              assigneeId: event.to ?? event.from,
              department: event.department,
              progress: 0.1,
            };
          }
          break;
        }

        case "task_assigned":
        case "task_handoff": {
          const taskId = event.taskId ?? `T-${event.id}`;
          const existing = nextTasks[taskId];
          const nextTaskStatus =
            (payload.taskStatus as TaskStatus | undefined) ??
            (event.type === "task_assigned" ? "assigned" : "in_progress");
          const progress =
            typeof payload.progress === "number" ? payload.progress : 0.35;

          nextTasks[taskId] = {
            id: taskId,
            titleVi: String(
              payload.titleVi ?? existing?.titleVi ?? "Nhiệm vụ chiến dịch",
            ),
            status: nextTaskStatus,
            assigneeId: event.to,
            department: event.department,
            progress,
          };

          if (event.from && nextAgents[event.from]) {
            const senderStatus = payload.senderStatus as
              | AgentStatus
              | undefined;
            if (senderStatus) {
              updateAgent(event.from, {
                status: senderStatus,
                activeTaskId: null,
                progress: senderStatus === "done" ? 1 : 0,
              });
            }
          }

          if (event.to && nextAgents[event.to]) {
            const receiverStatus =
              (payload.receiverStatus as AgentStatus | undefined) ?? "working";
            updateAgent(event.to, {
              status: receiverStatus,
              activeTaskId: taskId,
              progress,
            });
          }

          if (event.from && event.to && event.from !== event.to) {
            const deptInfo = DEPARTMENT_MAP[event.department];
            nextTransfers.push({
              id: `tr-${event.id}-${now}`,
              taskId,
              fromId: event.from,
              toId: event.to,
              color: deptInfo?.color ?? "#0EA5E9",
              startedAt: now,
              durationMs: Math.max(450, 1100 / state.speed),
              fadeOutMs: Math.max(300, 750 / state.speed),
            });
          }
          break;
        }

        case "review_result": {
          const passed = Boolean(payload.passed);
          if (event.taskId && nextTasks[event.taskId]) {
            nextTasks[event.taskId] = {
              ...nextTasks[event.taskId],
              status: passed ? "done" : "failed",
              progress: passed ? 1 : 0.6,
            };
          }
          updateAgent(event.from, {
            status: passed ? "done" : "error",
            activeTaskId: passed ? null : event.taskId,
            progress: passed ? 1 : 0.6,
          });
          break;
        }

        case "review_feedback": {
          if (event.to) {
            updateAgent(event.to, {
              status: "thinking",
              activeTaskId: event.taskId,
              progress: 0.55,
            });
          }
          break;
        }

        case "test_result": {
          const passed = Boolean(payload.passed);
          if (event.taskId && nextTasks[event.taskId]) {
            nextTasks[event.taskId] = {
              ...nextTasks[event.taskId],
              status: passed ? "done" : "failed",
              progress: passed ? 1 : 0.7,
            };
          }
          break;
        }

        case "task_done": {
          if (event.taskId && nextTasks[event.taskId]) {
            nextTasks[event.taskId] = {
              ...nextTasks[event.taskId],
              status: "done",
              progress: 1,
            };
          }
          updateAgent(event.from, {
            status: "done",
            activeTaskId: null,
            progress: 1,
          });
          break;
        }

        case "message":
        case "budget_update":
        default:
          break;
      }

      return {
        agents: nextAgents,
        tasks: nextTasks,
        events: [...state.events, event],
        activeTransfers: nextTransfers,
      };
    }),

  pruneTransfer: (transferId) =>
    set((state) => ({
      activeTransfers: state.activeTransfers.filter((t) => t.id !== transferId),
    })),

  setPlayback: (playback) => set({ playback }),

  setSpeed: (speed) => set({ speed }),

  selectAgent: (agentId) =>
    set(() => {
      if (!agentId) {
        return { selectedAgentId: null };
      }
      const agent = AGENT_MAP[agentId];
      return {
        selectedAgentId: agentId,
        cameraFocusTarget: agent ? [...agent.position] : null,
      };
    }),

  selectDepartment: (dept) =>
    set(() => {
      if (dept === "all" || dept === "ceo") {
        return {
          selectedDepartment: dept,
          cameraFocusTarget: [0, 0, 0],
        };
      }
      const zone = DEPARTMENTS.find((d) => d.id === dept);
      return {
        selectedDepartment: dept,
        cameraFocusTarget: zone ? [...zone.center] : [0, 0, 0],
      };
    }),

  clearCameraFocus: () => set({ cameraFocusTarget: null }),

  resetCameraFocus: () =>
    set({
      selectedDepartment: "all",
      cameraFocusTarget: [0, 0, 0],
    }),

  assignManualTask: ({ fromId, toId, titleVi }) => {
    const cleanTitle = titleVi.trim();
    if (!cleanTitle) return;
    const sender = AGENT_MAP[fromId];
    const receiver = AGENT_MAP[toId];
    if (!sender || !receiver) return;

    manualTaskSeq += 1;
    const taskId = `M-${manualTaskSeq}`;
    const dispatch = get().dispatchEvent;

    manualEventSeq += 1;
    dispatch({
      id: `evt-m-${manualEventSeq}`,
      ts: Date.now(),
      type: "task_created",
      from: fromId,
      to: toId,
      taskId,
      department: receiver.department,
      cost: 0,
      riskLevel: "low",
      requiresHuman: false,
      payload: {
        titleVi: cleanTitle,
        textVi: `Tạo việc mới ${taskId}: "${cleanTitle}" cho ${receiver.nameVi}.`,
      },
    });

    manualEventSeq += 1;
    dispatch({
      id: `evt-m-${manualEventSeq}`,
      ts: Date.now(),
      type: "task_assigned",
      from: fromId,
      to: toId,
      taskId,
      department: receiver.department,
      cost: 0,
      riskLevel: "low",
      requiresHuman: false,
      payload: {
        titleVi: cleanTitle,
        taskStatus: "in_progress",
        progress: 0.25,
        receiverStatus: "working",
        textVi: `${sender.nameVi} giao việc "${cleanTitle}" cho ${receiver.nameVi}.`,
      },
    });

    set({
      selectedAgentId: toId,
      cameraFocusTarget: [...receiver.position],
    });
  },

  handoffManualTask: ({ fromId, toId, noteVi }) => {
    if (fromId === toId) return;
    const state = get();
    const sender = AGENT_MAP[fromId];
    const receiver = AGENT_MAP[toId];
    const senderRuntime = state.agents[fromId];
    if (!sender || !receiver || !senderRuntime) return;

    const existingTask = senderRuntime.activeTaskId
      ? state.tasks[senderRuntime.activeTaskId]
      : null;
    const taskId = existingTask?.id ?? `M-${++manualTaskSeq}`;
    const titleVi = existingTask?.titleVi ?? "Nhiệm vụ phối hợp liên phòng ban";

    manualEventSeq += 1;
    state.dispatchEvent({
      id: `evt-m-${manualEventSeq}`,
      ts: Date.now(),
      type: "task_handoff",
      from: fromId,
      to: toId,
      taskId,
      department: receiver.department,
      cost: 0,
      riskLevel: "low",
      requiresHuman: false,
      payload: {
        titleVi,
        taskStatus: "in_progress",
        progress: Math.min(0.85, (existingTask?.progress ?? 0.35) + 0.2),
        senderStatus: "done",
        receiverStatus: "working",
        textVi: noteVi?.trim()
          ? `${sender.nameVi} bàn giao "${titleVi}" sang ${receiver.nameVi}: ${noteVi.trim()}`
          : `${sender.nameVi} bàn giao "${titleVi}" sang phòng ${DEPARTMENT_MAP[receiver.department].labelVi} (${receiver.nameVi}).`,
      },
    });

    set({
      selectedAgentId: toId,
      cameraFocusTarget: [...receiver.position],
    });
  },

  setAgentManualStatus: (agentId, status) => {
    const agent = AGENT_MAP[agentId];
    if (!agent) return;
    const statusLabelVi: Record<AgentStatus, string> = {
      idle: "Rảnh",
      thinking: "Suy nghĩ",
      working: "Đang làm việc",
      blocked: "Bị chặn",
      waiting_approval: "Chờ duyệt",
      done: "Hoàn tất",
      error: "Lỗi",
    };

    manualEventSeq += 1;
    get().dispatchEvent({
      id: `evt-m-${manualEventSeq}`,
      ts: Date.now(),
      type: "agent_status",
      from: agentId,
      to: null,
      taskId: get().agents[agentId]?.activeTaskId ?? null,
      department: agent.department,
      cost: 0,
      riskLevel: status === "error" ? "high" : status === "blocked" ? "medium" : "low",
      requiresHuman: false,
      payload: {
        status,
        textVi: `Cập nhật trạng thái ${agent.nameVi} → ${statusLabelVi[status]}.`,
      },
    });
  },

  resetStore: () =>
    set({
      agents: createInitialAgents(),
      tasks: {},
      events: [],
      activeTransfers: [],
      playback: "idle",
      selectedAgentId: "orchestrator",
      selectedDepartment: "all",
      cameraFocusTarget: [0, 0, 0],
    }),
}));
