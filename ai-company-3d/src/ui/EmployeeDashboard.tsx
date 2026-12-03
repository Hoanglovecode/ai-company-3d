import { useMemo, useState, type FormEvent } from "react";
import { AGENT_MAP, AGENTS, DEPARTMENT_MAP, DEPARTMENTS } from "../store/roster";
import type { AgentStatus, DepartmentId } from "../store/types";
import { useCompanyStore } from "../store/useCompanyStore";

const STATUS_LABEL_VI: Record<AgentStatus, string> = {
  idle: "Rảnh",
  thinking: "Suy nghĩ",
  working: "Đang làm",
  blocked: "Bị chặn",
  waiting_approval: "Chờ duyệt",
  done: "Hoàn tất",
  error: "Lỗi",
};

const QUICK_STATUSES: AgentStatus[] = [
  "working",
  "thinking",
  "blocked",
  "done",
  "idle",
];

const DEPT_TABS: Array<{ id: DepartmentId | "all"; shortLabel: string; color: string }> = [
  { id: "all", shortLabel: "Tất cả", color: "#0f172a" },
  { id: "ceo", shortLabel: "CEO", color: "#0284c7" },
  ...DEPARTMENTS.map((d) => ({
    id: d.id as DepartmentId,
    shortLabel: `${d.code}. ${d.labelVi.replace(/^[A-G]\.\s*/, "")}`,
    color: d.color,
  })),
];

function IconUsers() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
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

function IconSend() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}

function IconArrowRight() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

function IconChevron({ collapsed }: { collapsed: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{
        transform: collapsed ? "rotate(180deg)" : "rotate(0deg)",
        transition: "transform 160ms ease",
      }}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function EmployeeDashboard() {
  const agentsRuntime = useCompanyStore((s) => s.agents);
  const tasks = useCompanyStore((s) => s.tasks);
  const selectedAgentId = useCompanyStore((s) => s.selectedAgentId);
  const selectedDepartment = useCompanyStore((s) => s.selectedDepartment);
  const selectAgent = useCompanyStore((s) => s.selectAgent);
  const selectDepartment = useCompanyStore((s) => s.selectDepartment);
  const resetCameraFocus = useCompanyStore((s) => s.resetCameraFocus);
  const assignManualTask = useCompanyStore((s) => s.assignManualTask);
  const handoffManualTask = useCompanyStore((s) => s.handoffManualTask);
  const setAgentManualStatus = useCompanyStore((s) => s.setAgentManualStatus);

  const [collapsed, setCollapsed] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [assignFromId, setAssignFromId] = useState("orchestrator");
  const [handoffToId, setHandoffToId] = useState("copywriter");
  const [handoffNote, setHandoffNote] = useState("");

  const filteredAgents = useMemo(() => {
    if (selectedDepartment === "all") return AGENTS;
    return AGENTS.filter((a) => a.department === selectedDepartment);
  }, [selectedDepartment]);

  const activeCount = useMemo(
    () =>
      Object.values(agentsRuntime).filter(
        (a) => a.status === "working" || a.status === "thinking",
      ).length,
    [agentsRuntime],
  );

  const selectedDef = selectedAgentId ? AGENT_MAP[selectedAgentId] : AGENTS[0];
  const selectedRuntime = selectedDef ? agentsRuntime[selectedDef.id] : undefined;
  const selectedTask = selectedRuntime?.activeTaskId
    ? tasks[selectedRuntime.activeTaskId]
    : null;

  const handoffTargets = useMemo(
    () => AGENTS.filter((a) => a.id !== selectedDef?.id),
    [selectedDef?.id],
  );

  const resolvedHandoffTarget =
    handoffTargets.some((a) => a.id === handoffToId)
      ? handoffToId
      : (handoffTargets[0]?.id ?? "orchestrator");

  const handleAssignSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedDef || !taskTitle.trim()) return;
    assignManualTask({
      fromId: assignFromId === selectedDef.id ? "orchestrator" : assignFromId,
      toId: selectedDef.id,
      titleVi: taskTitle,
    });
    setTaskTitle("");
  };

  const handleHandoffSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedDef) return;
    handoffManualTask({
      fromId: selectedDef.id,
      toId: resolvedHandoffTarget,
      noteVi: handoffNote,
    });
    setHandoffNote("");
  };

  return (
    <aside
      className={`emp-panel ${collapsed ? "emp-panel--collapsed" : ""}`}
      aria-label="Bảng quản lý nhân sự và phòng ban"
    >
      <div className="emp-panel__header">
        <div className="emp-panel__title-row">
          <span className="emp-panel__icon">
            <IconUsers />
          </span>
          <div className="emp-panel__heading-group">
            <h2 className="emp-panel__title">Quản lý nhân sự</h2>
            <span className="emp-panel__sub">
              {activeCount}/{AGENTS.length} đang hoạt động · 7 phòng riêng
            </span>
          </div>

          <button
            type="button"
            className="emp-icon-btn"
            onClick={resetCameraFocus}
            title="Xem toàn cảnh văn phòng"
          >
            <IconCompass />
            <span>Toàn cảnh</span>
          </button>

          <button
            type="button"
            className="event-panel__collapse-btn"
            onClick={() => setCollapsed((v) => !v)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Mở bảng quản lý nhân sự" : "Thu gọn bảng quản lý nhân sự"}
          >
            <IconChevron collapsed={collapsed} />
          </button>
        </div>

        {!collapsed && (
          <div className="dept-filter-row" role="tablist" aria-label="Lọc theo phòng ban">
            {DEPT_TABS.map((tab) => {
              const active = selectedDepartment === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`dept-pill ${active ? "dept-pill--active" : ""}`}
                  onClick={() => selectDepartment(tab.id)}
                >
                  <span
                    className="dept-pill__dot"
                    style={{ backgroundColor: tab.color }}
                  />
                  <span>{tab.shortLabel}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {!collapsed && (
        <div className="emp-panel__body">
          {/* Employee roster list */}
          <div className="emp-list" role="listbox" aria-label="Danh sách nhân viên">
            {filteredAgents.map((agent) => {
              const rt = agentsRuntime[agent.id];
              const status = rt?.status ?? "idle";
              const task = rt?.activeTaskId ? tasks[rt.activeTaskId] : null;
              const dept = DEPARTMENT_MAP[agent.department];
              const isSelected = selectedDef?.id === agent.id;

              return (
                <button
                  key={agent.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`emp-card ${isSelected ? "emp-card--selected" : ""}`}
                  style={{ borderLeftColor: dept.color }}
                  onClick={() => selectAgent(agent.id)}
                >
                  <div className="emp-card__top">
                    <span className="emp-card__name">{agent.nameVi}</span>
                    <span className={`emp-status emp-status--${status}`}>
                      {STATUS_LABEL_VI[status]}
                    </span>
                  </div>
                  <div className="emp-card__dept">{dept.labelVi}</div>
                  {task && status !== "idle" && status !== "done" && (
                    <div className="emp-card__task">
                      <span className="emp-card__task-title">{task.titleVi}</span>
                      <div className="emp-card__bar">
                        <div
                          className="emp-card__bar-fill"
                          style={{
                            width: `${Math.round(Math.max(0.08, Math.min(1, rt.progress)) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected employee inspector + task assignment + cross-dept handoff */}
          {selectedDef && selectedRuntime && (
            <section className="emp-inspector" aria-label="Chi tiết nhân viên đang chọn">
              <div className="emp-inspector__head">
                <div>
                  <div className="emp-inspector__name">{selectedDef.nameVi}</div>
                  <div className="emp-inspector__room">
                    Phòng: {DEPARTMENT_MAP[selectedDef.department].labelVi}
                  </div>
                </div>
                <span className={`emp-status emp-status--${selectedRuntime.status}`}>
                  {STATUS_LABEL_VI[selectedRuntime.status]}
                </span>
              </div>

              <div className="emp-inspector__current">
                <span className="emp-inspector__label">Việc đang thực hiện</span>
                <p className="emp-inspector__task-text">
                  {selectedTask && selectedRuntime.status !== "idle"
                    ? `${selectedTask.id}: ${selectedTask.titleVi} (${Math.round(
                        selectedRuntime.progress * 100,
                      )}%)`
                    : "Hiện đang trống việc — sẵn sàng nhận nhiệm vụ mới."}
                </p>
              </div>

              {/* Quick status switcher */}
              <div className="emp-inspector__status-row">
                {QUICK_STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`mini-status-btn ${
                      selectedRuntime.status === st ? "mini-status-btn--active" : ""
                    }`}
                    onClick={() => setAgentManualStatus(selectedDef.id, st)}
                  >
                    {STATUS_LABEL_VI[st]}
                  </button>
                ))}
              </div>

              {/* Form 1: Assign new task */}
              <form className="emp-form" onSubmit={handleAssignSubmit}>
                <label className="emp-inspector__label" htmlFor="assign-task-input">
                  Giao việc mới cho {selectedDef.nameVi}
                </label>
                <div className="emp-form__row">
                  <select
                    className="emp-select"
                    value={assignFromId}
                    onChange={(e) => setAssignFromId(e.target.value)}
                    aria-label="Người giao việc"
                  >
                    {AGENTS.filter((a) => a.id !== selectedDef.id).map((a) => (
                      <option key={a.id} value={a.id}>
                        Từ: {a.nameVi}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="emp-form__row">
                  <input
                    id="assign-task-input"
                    type="text"
                    className="emp-input"
                    placeholder="VD: Thiết kế banner sản phẩm A..."
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="ctrl-btn ctrl-btn--primary"
                    disabled={!taskTitle.trim()}
                  >
                    <IconSend />
                    <span>Giao việc</span>
                  </button>
                </div>
              </form>

              {/* Form 2: Cross-department handoff */}
              <form className="emp-form emp-form--handoff" onSubmit={handleHandoffSubmit}>
                <label className="emp-inspector__label" htmlFor="handoff-target-select">
                  Chuyển việc sang phòng ban khác
                </label>
                <div className="emp-form__row">
                  <select
                    id="handoff-target-select"
                    className="emp-select"
                    value={resolvedHandoffTarget}
                    onChange={(e) => setHandoffToId(e.target.value)}
                  >
                    {handoffTargets.map((target) => (
                      <option key={target.id} value={target.id}>
                        {target.nameVi} ({DEPARTMENT_MAP[target.department].labelVi})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="emp-form__row">
                  <input
                    type="text"
                    className="emp-input"
                    placeholder="Ghi chú bàn giao (tùy chọn)..."
                    value={handoffNote}
                    onChange={(e) => setHandoffNote(e.target.value)}
                  />
                  <button type="submit" className="ctrl-btn">
                    <IconArrowRight />
                    <span>Bàn giao</span>
                  </button>
                </div>
              </form>
            </section>
          )}
        </div>
      )}
    </aside>
  );
}
