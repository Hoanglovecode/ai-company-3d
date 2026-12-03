import { useEffect, useRef, useState } from "react";
import { AGENT_MAP, DEPARTMENT_MAP } from "../store/roster";
import type { EventType } from "../store/types";
import { useCompanyStore } from "../store/useCompanyStore";
import "./ui.css";

const EVENT_TYPE_LABEL_VI: Record<EventType, string> = {
  task_created: "Tạo việc",
  task_assigned: "Giao việc",
  task_handoff: "Bàn giao",
  agent_status: "Trạng thái",
  test_result: "Kiểm thử",
  review_result: "Duyệt bài",
  review_feedback: "Phản hồi",
  task_done: "Hoàn tất",
  message: "Thông báo",
  budget_update: "Ngân sách",
  approval_requested: "Xin duyệt",
  approval_granted: "Đã duyệt",
  approval_rejected: "Từ chối",
  budget_exceeded: "Vượt ngân sách",
  lesson_learned: "Bài học",
  lead_created: "Khách mới",
  lead_status_changed: "Đổi trạng thái khách",
  publish_dry_run: "Chạy thử đăng bài",
  kill_switch: "Dừng khẩn cấp",
};

const SPEED_OPTIONS = [0.5, 1, 2];

interface EventLogPanelProps {
  onTogglePlay: () => void;
  onReset: () => void;
  onSpeedChange: (speed: number) => void;
}

function formatTime(ts: number): string {
  const date = new Date(ts);
  return date.toLocaleTimeString("vi-VN", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function IconPlay() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5.14v14l11-7-11-7z" />
    </svg>
  );
}

function IconPause() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="6" y="5" width="4" height="14" rx="1" />
      <rect x="14" y="5" width="4" height="14" rx="1" />
    </svg>
  );
}

function IconReset() {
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
    >
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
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

function IconTarget() {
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
    >
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
    </svg>
  );
}

export function EventLogPanel({
  onTogglePlay,
  onReset,
  onSpeedChange,
}: EventLogPanelProps) {
  const goalVi = useCompanyStore((s) => s.goalVi);
  const events = useCompanyStore((s) => s.events);
  const playback = useCompanyStore((s) => s.playback);
  const speed = useCompanyStore((s) => s.speed);

  const [collapsed, setCollapsed] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [events.length]);

  const playButtonLabel =
    playback === "playing"
      ? "Tạm dừng"
      : playback === "completed"
        ? "Chạy lại"
        : "Tiếp tục";

  const statusTextVi =
    playback === "playing"
      ? "Đang chạy"
      : playback === "paused"
        ? "Tạm dừng"
        : playback === "completed"
          ? "Hoàn tất"
          : "Sẵn sàng";

  return (
    <aside
      className={`event-panel ${collapsed ? "event-panel--collapsed" : ""}`}
      aria-label="Nhật ký sự kiện công ty AI"
    >
      <div className="event-panel__header">
        <div className="event-panel__title-row">
          <h1 className="event-panel__title">Nhật ký điều phối</h1>
          <span
            className={`event-panel__badge event-panel__badge--${playback}`}
          >
            <span className="event-panel__badge-dot" />
            {statusTextVi}
          </span>
          <button
            type="button"
            className="event-panel__collapse-btn"
            onClick={() => setCollapsed((v) => !v)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Mở nhật ký sự kiện" : "Thu gọn nhật ký sự kiện"}
          >
            <span>{collapsed ? "Mở" : "Thu gọn"}</span>
            <IconChevron collapsed={collapsed} />
          </button>
        </div>

        <div className="goal-card">
          <span className="goal-card__icon">
            <IconTarget />
          </span>
          <div className="goal-card__content">
            <span className="goal-card__label">Mục tiêu hiện tại</span>
            <p className="goal-card__text">{goalVi}</p>
          </div>
        </div>

        <div className="event-panel__controls">
          <button
            type="button"
            className="ctrl-btn ctrl-btn--primary"
            onClick={onTogglePlay}
          >
            {playback === "playing" ? <IconPause /> : <IconPlay />}
            <span>{playButtonLabel}</span>
          </button>

          <button type="button" className="ctrl-btn" onClick={onReset}>
            <IconReset />
            <span>Đặt lại</span>
          </button>

          <div className="speed-group" role="group" aria-label="Tốc độ mô phỏng">
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                className={`speed-btn ${speed === opt ? "speed-btn--active" : ""}`}
                onClick={() => onSpeedChange(opt)}
                aria-pressed={speed === opt}
              >
                {opt}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {!collapsed && (
        <div className="event-panel__list" ref={listRef} role="log" aria-live="polite">
          {events.length === 0 ? (
            <div className="event-panel__empty">
              Chưa có sự kiện nào. Nhấn &ldquo;Tiếp tục&rdquo; hoặc giao việc trực tiếp từ bảng nhân sự.
            </div>
          ) : (
            events.map((evt) => {
              const dept = DEPARTMENT_MAP[evt.department];
              const fromName = AGENT_MAP[evt.from]?.nameVi ?? evt.from;
              const toName = evt.to
                ? (AGENT_MAP[evt.to]?.nameVi ?? evt.to)
                : null;
              const textVi =
                typeof evt.payload.textVi === "string"
                  ? evt.payload.textVi
                  : "";

              return (
                <article
                  key={evt.id}
                  className="event-item"
                  style={{ borderLeftColor: dept?.color ?? "#64748B" }}
                >
                  <div className="event-item__meta">
                    <span
                      className="event-item__type"
                      style={{ color: dept?.color ?? "#0F172A" }}
                    >
                      {EVENT_TYPE_LABEL_VI[evt.type]}
                    </span>
                    <span
                      className="event-item__actors"
                      title={toName ? `${fromName} → ${toName}` : fromName}
                    >
                      {fromName}
                      {toName ? ` → ${toName}` : ""}
                    </span>
                    <time className="event-item__time">
                      {formatTime(evt.ts)}
                    </time>
                  </div>
                  {textVi && <p className="event-item__text">{textVi}</p>}
                </article>
              );
            })
          )}
        </div>
      )}
    </aside>
  );
}
