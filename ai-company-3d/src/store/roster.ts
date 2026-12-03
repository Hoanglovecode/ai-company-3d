import type { AgentDef, DepartmentDef, DepartmentId } from "./types";

const RING_RADIUS = 8.9;

function polarPos(angleRad: number, radius: number): [number, number, number] {
  return [
    Number((Math.cos(angleRad) * radius).toFixed(3)),
    0,
    Number((Math.sin(angleRad) * radius).toFixed(3)),
  ];
}

function makeZone(
  index: number,
  total: number,
  id: DepartmentDef["id"],
  code: string,
  labelVi: string,
  color: string,
  floorColor: string,
  size: [number, number],
): DepartmentDef {
  const angle = -Math.PI / 2 + (index * Math.PI * 2) / total;
  const center = polarPos(angle, RING_RADIUS);
  // Local +Z faces inward toward the central Orchestrator hub
  const rotationY = -angle - Math.PI / 2;
  return { id, code, labelVi, color, floorColor, center, rotationY, size };
}

export const DEPARTMENTS: DepartmentDef[] = [
  makeZone(0, 7, "research", "A", "A. Nghiên cứu & Chiến lược", "#2563EB", "#EFF6FF", [5.6, 3.6]),
  makeZone(1, 7, "content", "B", "B. Nội dung", "#16A34A", "#F0FDF4", [6.2, 4.0]),
  makeZone(2, 7, "review", "C", "C. Kiểm duyệt & Phản biện", "#DC2626", "#FEF2F2", [6.2, 4.0]),
  makeZone(3, 7, "video", "D", "D. Video", "#9333EA", "#FAF5FF", [5.6, 3.6]),
  makeZone(4, 7, "publishing", "E", "E. Xuất bản & Quảng cáo", "#EA580C", "#FFF7ED", [5.6, 3.6]),
  makeZone(5, 7, "leads", "F", "F. Khách hàng & CSKH", "#CA8A04", "#FEFCE8", [4.6, 3.3]),
  makeZone(6, 7, "analytics", "G", "G. Phân tích & Học hỏi", "#475569", "#F1F5F9", [4.6, 3.3]),
];

export const DEPARTMENT_MAP: Record<DepartmentId, { color: string; labelVi: string }> = {
  ceo: { color: "#0284C7", labelVi: "Điều phối trung tâm" },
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
  localRotY: number; // 0 = facing local +Z (toward center)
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
  { x: -1.75, z: -0.25, localRotY: 0 },
  { x: 0, z: -0.25, localRotY: 0 },
  { x: 1.75, z: -0.25, localRotY: 0 },
];

const SLOTS_4: LocalDeskSlot[] = [
  { x: -1.55, z: -0.85, localRotY: 0 },
  { x: 1.55, z: -0.85, localRotY: 0 },
  { x: -1.55, z: 0.95, localRotY: Math.PI },
  { x: 1.55, z: 0.95, localRotY: Math.PI },
];

const SLOTS_2: LocalDeskSlot[] = [
  { x: -1.15, z: -0.15, localRotY: 0 },
  { x: 1.15, z: -0.15, localRotY: 0 },
];

// Total: 1 Orchestrator + 21 listed workers = 22 figures
export const AGENTS: AgentDef[] = [
  {
    id: "orchestrator",
    roleKey: "orchestrator",
    nameVi: "Điều phối (CEO)",
    department: "ceo",
    position: [0, 0, 0],
    rotationY: Math.PI / 4,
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
