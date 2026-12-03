import type { AgentDef, DepartmentDef, DepartmentId } from "./types";

/**
 * Symmetrical Rectangular Company HQ Floor Plan (26.4 x 19.4 units)
 * - North Wing (z = -6.0, doors facing South +Z): Dept A (3), Dept B (4), Dept C (4)
 * - West & East Wings (z = 0.2, doors facing inward toward CEO): Dept G (2), Dept F (2)
 * - Central Executive Atrium (0, 0, 0.2): CEO Orchestrator Hub
 * - South Wing (z = 6.2, doors facing North -Z): Dept D (3), Dept E (3)
 */
export const DEPARTMENTS: DepartmentDef[] = [
  {
    id: "research",
    code: "A",
    labelVi: "A. Nghiên cứu & Chiến lược",
    color: "#2563EB",
    floorColor: "#EFF6FF",
    center: [-8.6, 0, -6.0],
    rotationY: 0,
    size: [6.4, 4.4],
  },
  {
    id: "content",
    code: "B",
    labelVi: "B. Nội dung",
    color: "#16A34A",
    floorColor: "#F0FDF4",
    center: [0.0, 0, -6.0],
    rotationY: 0,
    size: [7.4, 4.4],
  },
  {
    id: "review",
    code: "C",
    labelVi: "C. Kiểm duyệt & Phản biện",
    color: "#DC2626",
    floorColor: "#FEF2F2",
    center: [8.6, 0, -6.0],
    rotationY: 0,
    size: [7.4, 4.4],
  },
  {
    id: "video",
    code: "D",
    labelVi: "D. Video",
    color: "#9333EA",
    floorColor: "#FAF5FF",
    center: [-5.4, 0, 6.2],
    rotationY: Math.PI,
    size: [6.8, 4.4],
  },
  {
    id: "publishing",
    code: "E",
    labelVi: "E. Xuất bản & Quảng cáo",
    color: "#EA580C",
    floorColor: "#FFF7ED",
    center: [5.4, 0, 6.2],
    rotationY: Math.PI,
    size: [6.8, 4.4],
  },
  {
    id: "leads",
    code: "F",
    labelVi: "F. Khách hàng & CSKH",
    color: "#CA8A04",
    floorColor: "#FEFCE8",
    center: [9.8, 0, 0.2],
    rotationY: -Math.PI / 2,
    size: [4.8, 4.4],
  },
  {
    id: "analytics",
    code: "G",
    labelVi: "G. Phân tích & Học hỏi",
    color: "#475569",
    floorColor: "#F1F5F9",
    center: [-9.8, 0, 0.2],
    rotationY: Math.PI / 2,
    size: [4.8, 4.4],
  },
];

export const DEPARTMENT_MAP: Record<DepartmentId, { color: string; labelVi: string }> = {
  ceo: { color: "#0284C7", labelVi: "Phòng Điều phối trung tâm" },
  research: { color: "#2563EB", labelVi: "A. Nghiên cứu & Chiến lược" },
  content: { color: "#16A34A", labelVi: "B. Nội dung" },
  review: { color: "#DC2626", labelVi: "C. Kiểm duyệt & Phản biện" },
  video: { color: "#9333EA", labelVi: "D. Video" },
  publishing: { color: "#EA580C", labelVi: "E. Xuất bản & Quảng cáo" },
  leads: { color: "#CA8A04", labelVi: "F. Khách hàng & CSKH" },
  analytics: { color: "#475569", labelVi: "G. Phân tích & Học hỏi" },
};

interface LocalDeskSlot {
  x: number;
  z: number;
  localRotY: number; // 0 = facing local +Z (toward doorway)
}

function placeInZone(
  zone: DepartmentDef,
  slots: LocalDeskSlot[],
  workers: Array<{ id: string; roleKey: string; nameVi: string }>,
): AgentDef[] {
  const cos = Math.cos(zone.rotationY);
  const sin = Math.sin(zone.rotationY);
  return workers.map((worker, i) => {
    const slot = slots[i];
    const wx = zone.center[0] + slot.x * cos + slot.z * sin;
    const wz = zone.center[2] - slot.x * sin + slot.z * cos;
    return {
      id: worker.id,
      roleKey: worker.roleKey,
      nameVi: worker.nameVi,
      department: zone.id,
      position: [Number(wx.toFixed(3)), 0, Number(wz.toFixed(3))],
      rotationY: Number((zone.rotationY + slot.localRotY).toFixed(4)),
    };
  });
}

const [deptA, deptB, deptC, deptD, deptE, deptF, deptG] = DEPARTMENTS;

const SLOTS_3: LocalDeskSlot[] = [
  { x: -1.95, z: -0.4, localRotY: 0 },
  { x: 0, z: -0.4, localRotY: 0 },
  { x: 1.95, z: -0.4, localRotY: 0 },
];

const SLOTS_4: LocalDeskSlot[] = [
  { x: -1.75, z: -0.95, localRotY: 0 },
  { x: 1.75, z: -0.95, localRotY: 0 },
  { x: -1.75, z: 0.95, localRotY: Math.PI },
  { x: 1.75, z: 0.95, localRotY: Math.PI },
];

const SLOTS_2: LocalDeskSlot[] = [
  { x: -1.15, z: -0.3, localRotY: 0 },
  { x: 1.15, z: -0.3, localRotY: 0 },
];

// Total: 1 Orchestrator + 21 listed workers = 22 figures
export const AGENTS: AgentDef[] = [
  {
    id: "orchestrator",
    roleKey: "orchestrator",
    nameVi: "Điều phối (CEO)",
    department: "ceo",
    position: [0, 0, 0.2],
    rotationY: 0,
    isOrchestrator: true,
  },
  ...placeInZone(deptA, SLOTS_3, [
    { id: "market_researcher", roleKey: "research", nameVi: "Nghiên cứu thị trường" },
    { id: "competitor_analyst", roleKey: "research", nameVi: "Phân tích đối thủ" },
    { id: "strategist", roleKey: "research", nameVi: "Chiến lược gia" },
  ]),
  ...placeInZone(deptB, SLOTS_4, [
    { id: "copywriter", roleKey: "content", nameVi: "Viết nội dung" },
    { id: "designer", roleKey: "content", nameVi: "Thiết kế" },
    { id: "seo_specialist", roleKey: "content", nameVi: "Chuyên gia SEO" },
    { id: "editor", roleKey: "content", nameVi: "Biên tập viên" },
  ]),
  ...placeInZone(deptC, SLOTS_4, [
    { id: "fact_checker", roleKey: "review", nameVi: "Kiểm chứng sự thật" },
    { id: "brand_guardian", roleKey: "review", nameVi: "Bảo vệ thương hiệu" },
    { id: "compliance_reviewer", roleKey: "review", nameVi: "Kiểm tra tuân thủ" },
    { id: "critic", roleKey: "review", nameVi: "Phản biện" },
  ]),
  ...placeInZone(deptD, SLOTS_3, [
    { id: "script_writer", roleKey: "video", nameVi: "Biên kịch" },
    { id: "storyboard_agent", roleKey: "video", nameVi: "Bảng phân cảnh" },
    { id: "video_producer", roleKey: "video", nameVi: "Sản xuất video" },
  ]),
  ...placeInZone(deptE, SLOTS_3, [
    { id: "scheduler", roleKey: "publishing", nameVi: "Lên lịch" },
    { id: "publisher", roleKey: "publishing", nameVi: "Xuất bản" },
    { id: "ads_manager", roleKey: "publishing", nameVi: "Quản lý quảng cáo" },
  ]),
  ...placeInZone(deptF, SLOTS_2, [
    { id: "lead_qualifier", roleKey: "leads", nameVi: "Sàng lọc khách hàng" },
    { id: "customer_care", roleKey: "leads", nameVi: "Chăm sóc khách hàng" },
  ]),
  ...placeInZone(deptG, SLOTS_2, [
    { id: "analyst", roleKey: "analytics", nameVi: "Phân tích dữ liệu" },
    { id: "learning_agent", roleKey: "analytics", nameVi: "Học hỏi & Tối ưu" },
  ]),
];

export const AGENT_MAP: Record<string, AgentDef> = Object.fromEntries(
  AGENTS.map((agent) => [agent.id, agent]),
);
