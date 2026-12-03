import * as THREE from "three";
import { DEPARTMENT_MAP } from "../store/roster";
import type { DepartmentId } from "../store/types";

export interface RoleMaterialPair {
  active: THREE.MeshStandardMaterial;
  idle: THREE.MeshStandardMaterial;
}

export interface SharedAssets {
  geometries: {
    // Upgraded stylized seated character parts
    workerTorso: THREE.CapsuleGeometry;
    workerCollar: THREE.CylinderGeometry;
    workerHead: THREE.SphereGeometry;
    workerHair: THREE.SphereGeometry;
    workerEye: THREE.SphereGeometry;
    workerUpperArm: THREE.CapsuleGeometry;
    workerHand: THREE.SphereGeometry;
    workerLeg: THREE.CapsuleGeometry;
    workerShoe: THREE.BoxGeometry;
    // Office workstation furniture
    deskTop: THREE.BoxGeometry;
    deskLeg: THREE.BoxGeometry;
    monitorFrame: THREE.BoxGeometry;
    monitorScreen: THREE.PlaneGeometry;
    monitorStand: THREE.BoxGeometry;
    monitorBase: THREE.BoxGeometry;
    keyboard: THREE.BoxGeometry;
    coffeeMug: THREE.CylinderGeometry;
    chairSeat: THREE.BoxGeometry;
    chairBack: THREE.BoxGeometry;
    chairArmrest: THREE.BoxGeometry;
    chairStem: THREE.CylinderGeometry;
    chairFoot: THREE.CylinderGeometry;
    // Executive CEO workstation & character parts
    ceoDeskTop: THREE.BoxGeometry;
    ceoDeskSide: THREE.BoxGeometry;
    ceoTorso: THREE.CapsuleGeometry;
    ceoHead: THREE.SphereGeometry;
    ceoHair: THREE.SphereGeometry;
    ceoCrown: THREE.OctahedronGeometry;
    orchestratorRing: THREE.RingGeometry;
    // Office decor
    plantPot: THREE.CylinderGeometry;
    plantFoliage: THREE.DodecahedronGeometry;
    // Status visuals, selection ring & task flows
    thinkingOrb: THREE.OctahedronGeometry;
    statusHalo: THREE.TorusGeometry;
    selectionRing: THREE.RingGeometry;
    doneRipple: THREE.RingGeometry;
    taskCard: THREE.BoxGeometry;
  };
  roleMaterials: Record<DepartmentId, RoleMaterialPair>;
  sharedMaterials: {
    skin: THREE.MeshStandardMaterial;
    skinIdle: THREE.MeshStandardMaterial;
    hairDark: THREE.MeshStandardMaterial;
    hairBrown: THREE.MeshStandardMaterial;
    eyeDark: THREE.MeshStandardMaterial;
    shirtWhite: THREE.MeshStandardMaterial;
    trousers: THREE.MeshStandardMaterial;
    shoes: THREE.MeshStandardMaterial;
    coffeeMug: THREE.MeshStandardMaterial;
    deskOak: THREE.MeshStandardMaterial;
    deskExecutive: THREE.MeshStandardMaterial;
    deskMetal: THREE.MeshStandardMaterial;
    chairFabric: THREE.MeshStandardMaterial;
    monitorBezel: THREE.MeshStandardMaterial;
    keyboard: THREE.MeshStandardMaterial;
    screenIdle: THREE.MeshStandardMaterial;
    screenActive: THREE.MeshStandardMaterial;
    screenThinking: THREE.MeshStandardMaterial;
    screenBlocked: THREE.MeshStandardMaterial;
    screenError: THREE.MeshStandardMaterial;
    screenDone: THREE.MeshStandardMaterial;
    // Private office room architecture
    roomWallSolid: THREE.MeshStandardMaterial;
    roomFrameAluminum: THREE.MeshStandardMaterial;
    roomGlass: THREE.MeshStandardMaterial;
    roomDoorMat: THREE.MeshStandardMaterial;
    // Office decor
    plantPot: THREE.MeshStandardMaterial;
    plantLeaf: THREE.MeshStandardMaterial;
    // Status & selection
    orchestratorRing: THREE.MeshBasicMaterial;
    orchestratorCrown: THREE.MeshStandardMaterial;
    thinkingOrb: THREE.MeshStandardMaterial;
    blockedBody: THREE.MeshStandardMaterial;
    blockedHalo: THREE.MeshBasicMaterial;
    errorBody: THREE.MeshStandardMaterial;
    errorHalo: THREE.MeshBasicMaterial;
    selectionRing: THREE.MeshBasicMaterial;
    doneRipple: THREE.MeshBasicMaterial;
    taskCard: THREE.MeshStandardMaterial;
  };
}

let cachedAssets: SharedAssets | null = null;
let refCount = 0;

function dimHexColor(hex: string): THREE.Color {
  const color = new THREE.Color(hex);
  color.lerp(new THREE.Color("#cbd5e1"), 0.45);
  return color;
}

function buildSharedAssets(): SharedAssets {
  const geometries = {
    // Stylized rounded character geometry (shared across all 21 workers)
    workerTorso: new THREE.CapsuleGeometry(0.18, 0.24, 6, 12),
    workerCollar: new THREE.CylinderGeometry(0.095, 0.13, 0.08, 10),
    workerHead: new THREE.SphereGeometry(0.19, 16, 14),
    workerHair: new THREE.SphereGeometry(0.202, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    workerEye: new THREE.SphereGeometry(0.024, 8, 8),
    workerUpperArm: new THREE.CapsuleGeometry(0.052, 0.2, 4, 8),
    workerHand: new THREE.SphereGeometry(0.052, 8, 8),
    workerLeg: new THREE.CapsuleGeometry(0.06, 0.22, 4, 8),
    workerShoe: new THREE.BoxGeometry(0.1, 0.06, 0.18),

    // Shared workstation desk, monitor, mug, keyboard & ergonomic chair
    deskTop: new THREE.BoxGeometry(1.36, 0.06, 0.68),
    deskLeg: new THREE.BoxGeometry(0.055, 0.68, 0.055),
    monitorFrame: new THREE.BoxGeometry(0.58, 0.35, 0.04),
    monitorScreen: new THREE.PlaneGeometry(0.52, 0.29),
    monitorStand: new THREE.BoxGeometry(0.06, 0.14, 0.05),
    monitorBase: new THREE.BoxGeometry(0.22, 0.025, 0.16),
    keyboard: new THREE.BoxGeometry(0.35, 0.02, 0.12),
    coffeeMug: new THREE.CylinderGeometry(0.045, 0.04, 0.09, 10),
    chairSeat: new THREE.BoxGeometry(0.44, 0.06, 0.44),
    chairBack: new THREE.BoxGeometry(0.44, 0.46, 0.06),
    chairArmrest: new THREE.BoxGeometry(0.05, 0.04, 0.32),
    chairStem: new THREE.CylinderGeometry(0.035, 0.035, 0.36, 8),
    chairFoot: new THREE.CylinderGeometry(0.24, 0.28, 0.04, 6),

    // Executive CEO desk & larger stylized figure
    ceoDeskTop: new THREE.BoxGeometry(2.3, 0.08, 0.96),
    ceoDeskSide: new THREE.BoxGeometry(0.1, 0.74, 0.88),
    ceoTorso: new THREE.CapsuleGeometry(0.23, 0.32, 6, 14),
    ceoHead: new THREE.SphereGeometry(0.23, 18, 16),
    ceoHair: new THREE.SphereGeometry(0.244, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    ceoCrown: new THREE.OctahedronGeometry(0.14, 0),
    orchestratorRing: new THREE.RingGeometry(1.9, 2.2, 44),

    // Office decor
    plantPot: new THREE.CylinderGeometry(0.24, 0.18, 0.38, 10),
    plantFoliage: new THREE.DodecahedronGeometry(0.34, 1),

    // Status indicators & task card
    thinkingOrb: new THREE.OctahedronGeometry(0.12, 0),
    statusHalo: new THREE.TorusGeometry(0.76, 0.045, 6, 24),
    selectionRing: new THREE.RingGeometry(0.84, 0.96, 32),
    doneRipple: new THREE.RingGeometry(0.58, 0.72, 28),
    taskCard: new THREE.BoxGeometry(0.46, 0.08, 0.3),
  };

  const deptIds = Object.keys(DEPARTMENT_MAP) as DepartmentId[];
  const roleMaterials = Object.fromEntries(
    deptIds.map((deptId) => {
      const hex = DEPARTMENT_MAP[deptId].color;
      return [
        deptId,
        {
          active: new THREE.MeshStandardMaterial({
            color: hex,
            roughness: 0.42,
            metalness: 0.06,
          }),
          idle: new THREE.MeshStandardMaterial({
            color: dimHexColor(hex),
            roughness: 0.72,
            metalness: 0.03,
          }),
        },
      ];
    }),
  ) as Record<DepartmentId, RoleMaterialPair>;

  const sharedMaterials = {
    skin: new THREE.MeshStandardMaterial({
      color: "#fbd8c4",
      roughness: 0.52,
      metalness: 0.02,
    }),
    skinIdle: new THREE.MeshStandardMaterial({
      color: "#e6cfc2",
      roughness: 0.7,
      metalness: 0.02,
    }),
    hairDark: new THREE.MeshStandardMaterial({
      color: "#1e293b",
      roughness: 0.65,
      metalness: 0.05,
    }),
    hairBrown: new THREE.MeshStandardMaterial({
      color: "#451a03",
      roughness: 0.65,
      metalness: 0.05,
    }),
    eyeDark: new THREE.MeshStandardMaterial({
      color: "#0f172a",
      roughness: 0.2,
    }),
    shirtWhite: new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.5,
    }),
    trousers: new THREE.MeshStandardMaterial({
      color: "#334155",
      roughness: 0.75,
    }),
    shoes: new THREE.MeshStandardMaterial({
      color: "#1e293b",
      roughness: 0.6,
    }),
    coffeeMug: new THREE.MeshStandardMaterial({
      color: "#f8fafc",
      roughness: 0.3,
    }),
    deskOak: new THREE.MeshStandardMaterial({
      color: "#e7d3b7",
      roughness: 0.58,
      metalness: 0.04,
    }),
    deskExecutive: new THREE.MeshStandardMaterial({
      color: "#c6a47e",
      roughness: 0.45,
      metalness: 0.08,
    }),
    deskMetal: new THREE.MeshStandardMaterial({
      color: "#475569",
      roughness: 0.42,
      metalness: 0.45,
    }),
    chairFabric: new THREE.MeshStandardMaterial({
      color: "#334155",
      roughness: 0.8,
      metalness: 0.04,
    }),
    monitorBezel: new THREE.MeshStandardMaterial({
      color: "#1e293b",
      roughness: 0.32,
      metalness: 0.25,
    }),
    keyboard: new THREE.MeshStandardMaterial({
      color: "#64748b",
      roughness: 0.55,
      metalness: 0.15,
    }),
    screenIdle: new THREE.MeshStandardMaterial({
      color: "#94a3b8",
      emissive: "#475569",
      emissiveIntensity: 0.2,
      roughness: 0.22,
    }),
    screenActive: new THREE.MeshStandardMaterial({
      color: "#e0f2fe",
      emissive: "#0ea5e9",
      emissiveIntensity: 0.78,
      roughness: 0.2,
    }),
    screenThinking: new THREE.MeshStandardMaterial({
      color: "#bae6fd",
      emissive: "#38bdf8",
      emissiveIntensity: 0.92,
      roughness: 0.2,
    }),
    screenBlocked: new THREE.MeshStandardMaterial({
      color: "#fef08a",
      emissive: "#eab308",
      emissiveIntensity: 0.82,
      roughness: 0.2,
    }),
    screenError: new THREE.MeshStandardMaterial({
      color: "#fecaca",
      emissive: "#ef4444",
      emissiveIntensity: 0.95,
      roughness: 0.2,
    }),
    screenDone: new THREE.MeshStandardMaterial({
      color: "#bbf7d0",
      emissive: "#22c55e",
      emissiveIntensity: 0.82,
      roughness: 0.2,
    }),
    roomWallSolid: new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.82,
      metalness: 0.02,
    }),
    roomFrameAluminum: new THREE.MeshStandardMaterial({
      color: "#64748b",
      roughness: 0.38,
      metalness: 0.5,
    }),
    roomGlass: new THREE.MeshStandardMaterial({
      color: "#bae6fd",
      transparent: true,
      opacity: 0.22,
      roughness: 0.12,
      metalness: 0.1,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    roomDoorMat: new THREE.MeshStandardMaterial({
      color: "#cbd5e1",
      roughness: 0.9,
    }),
    plantPot: new THREE.MeshStandardMaterial({
      color: "#cbd5e1",
      roughness: 0.7,
      metalness: 0.05,
    }),
    plantLeaf: new THREE.MeshStandardMaterial({
      color: "#15803d",
      roughness: 0.72,
      flatShading: true,
    }),
    orchestratorRing: new THREE.MeshBasicMaterial({
      color: "#0ea5e9",
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    orchestratorCrown: new THREE.MeshStandardMaterial({
      color: "#f59e0b",
      emissive: "#f59e0b",
      emissiveIntensity: 0.5,
      roughness: 0.28,
      metalness: 0.35,
      flatShading: true,
    }),
    thinkingOrb: new THREE.MeshStandardMaterial({
      color: "#38bdf8",
      emissive: "#0284c7",
      emissiveIntensity: 1.15,
      roughness: 0.2,
      flatShading: true,
    }),
    blockedBody: new THREE.MeshStandardMaterial({
      color: "#facc15",
      emissive: "#ca8a04",
      emissiveIntensity: 0.35,
      roughness: 0.45,
    }),
    blockedHalo: new THREE.MeshBasicMaterial({
      color: "#eab308",
      transparent: true,
      opacity: 0.85,
    }),
    errorBody: new THREE.MeshStandardMaterial({
      color: "#ef4444",
      emissive: "#dc2626",
      emissiveIntensity: 0.5,
      roughness: 0.4,
    }),
    errorHalo: new THREE.MeshBasicMaterial({
      color: "#ef4444",
      transparent: true,
      opacity: 0.9,
    }),
    selectionRing: new THREE.MeshBasicMaterial({
      color: "#0284c7",
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    doneRipple: new THREE.MeshBasicMaterial({
      color: "#22c55e",
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    taskCard: new THREE.MeshStandardMaterial({
      color: "#ffffff",
      emissive: "#0ea5e9",
      emissiveIntensity: 0.45,
      roughness: 0.25,
    }),
  };

  return { geometries, roleMaterials, sharedMaterials };
}

export function acquireSharedAssets(): SharedAssets {
  if (!cachedAssets) {
    cachedAssets = buildSharedAssets();
  }
  refCount += 1;
  return cachedAssets;
}

export function releaseSharedAssets(): void {
  refCount = Math.max(0, refCount - 1);
  if (refCount > 0 || !cachedAssets) return;

  for (const geo of Object.values(cachedAssets.geometries)) {
    geo.dispose();
  }
  for (const pair of Object.values(cachedAssets.roleMaterials)) {
    pair.active.dispose();
    pair.idle.dispose();
  }
  for (const mat of Object.values(cachedAssets.sharedMaterials)) {
    mat.dispose();
  }
  cachedAssets = null;
}
