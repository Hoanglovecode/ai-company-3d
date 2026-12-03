import * as THREE from "three";
import { DEPARTMENT_MAP } from "../store/roster";
import type { DepartmentId } from "../store/types";

export interface RoleMaterialPair {
  active: THREE.MeshStandardMaterial;
  idle: THREE.MeshStandardMaterial;
}

export interface SharedAssets {
  geometries: {
    // Worker character parts (seated)
    workerTorso: THREE.CylinderGeometry;
    workerHead: THREE.IcosahedronGeometry;
    workerArm: THREE.BoxGeometry;
    workerLeg: THREE.BoxGeometry;
    // Worker office workstation parts
    deskTop: THREE.BoxGeometry;
    deskLeg: THREE.BoxGeometry;
    monitorFrame: THREE.BoxGeometry;
    monitorScreen: THREE.PlaneGeometry;
    monitorStand: THREE.BoxGeometry;
    monitorBase: THREE.BoxGeometry;
    keyboard: THREE.BoxGeometry;
    chairSeat: THREE.BoxGeometry;
    chairBack: THREE.BoxGeometry;
    chairStem: THREE.CylinderGeometry;
    chairFoot: THREE.CylinderGeometry;
    // Executive CEO workstation & character parts
    ceoDeskTop: THREE.BoxGeometry;
    ceoDeskSide: THREE.BoxGeometry;
    ceoTorso: THREE.CylinderGeometry;
    ceoHead: THREE.IcosahedronGeometry;
    ceoCrown: THREE.OctahedronGeometry;
    orchestratorRing: THREE.RingGeometry;
    // Office decor (potted plants)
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
    trousers: THREE.MeshStandardMaterial;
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
  color.lerp(new THREE.Color("#cbd5e1"), 0.48);
  return color;
}

function buildSharedAssets(): SharedAssets {
  const geometries = {
    workerTorso: new THREE.CylinderGeometry(0.18, 0.22, 0.48, 7),
    workerHead: new THREE.IcosahedronGeometry(0.19, 1),
    workerArm: new THREE.BoxGeometry(0.09, 0.09, 0.34),
    workerLeg: new THREE.BoxGeometry(0.11, 0.32, 0.14),

    deskTop: new THREE.BoxGeometry(1.32, 0.06, 0.66),
    deskLeg: new THREE.BoxGeometry(0.055, 0.68, 0.055),
    monitorFrame: new THREE.BoxGeometry(0.56, 0.34, 0.04),
    monitorScreen: new THREE.PlaneGeometry(0.5, 0.28),
    monitorStand: new THREE.BoxGeometry(0.06, 0.14, 0.05),
    monitorBase: new THREE.BoxGeometry(0.22, 0.025, 0.16),
    keyboard: new THREE.BoxGeometry(0.34, 0.02, 0.12),
    chairSeat: new THREE.BoxGeometry(0.42, 0.06, 0.42),
    chairBack: new THREE.BoxGeometry(0.42, 0.44, 0.06),
    chairStem: new THREE.CylinderGeometry(0.035, 0.035, 0.36, 8),
    chairFoot: new THREE.CylinderGeometry(0.24, 0.28, 0.04, 6),

    ceoDeskTop: new THREE.BoxGeometry(2.15, 0.08, 0.92),
    ceoDeskSide: new THREE.BoxGeometry(0.1, 0.74, 0.84),
    ceoTorso: new THREE.CylinderGeometry(0.24, 0.3, 0.62, 8),
    ceoHead: new THREE.IcosahedronGeometry(0.24, 1),
    ceoCrown: new THREE.OctahedronGeometry(0.15, 0),
    orchestratorRing: new THREE.RingGeometry(1.75, 2.05, 40),

    plantPot: new THREE.CylinderGeometry(0.24, 0.18, 0.36, 8),
    plantFoliage: new THREE.DodecahedronGeometry(0.32, 0),

    thinkingOrb: new THREE.OctahedronGeometry(0.12, 0),
    statusHalo: new THREE.TorusGeometry(0.76, 0.045, 6, 24),
    selectionRing: new THREE.RingGeometry(0.84, 0.96, 32),
    doneRipple: new THREE.RingGeometry(0.58, 0.72, 28),
    taskCard: new THREE.BoxGeometry(0.44, 0.08, 0.3),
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
            roughness: 0.45,
            metalness: 0.08,
            flatShading: true,
          }),
          idle: new THREE.MeshStandardMaterial({
            color: dimHexColor(hex),
            roughness: 0.75,
            metalness: 0.04,
            flatShading: true,
          }),
        },
      ];
    }),
  ) as Record<DepartmentId, RoleMaterialPair>;

  const sharedMaterials = {
    skin: new THREE.MeshStandardMaterial({
      color: "#fde6d8",
      roughness: 0.55,
      metalness: 0.02,
      flatShading: true,
    }),
    skinIdle: new THREE.MeshStandardMaterial({
      color: "#e2d5cc",
      roughness: 0.75,
      metalness: 0.02,
      flatShading: true,
    }),
    trousers: new THREE.MeshStandardMaterial({
      color: "#334155",
      roughness: 0.75,
      flatShading: true,
    }),
    deskOak: new THREE.MeshStandardMaterial({
      color: "#e7d3b7",
      roughness: 0.62,
      metalness: 0.04,
    }),
    deskExecutive: new THREE.MeshStandardMaterial({
      color: "#c8a986",
      roughness: 0.48,
      metalness: 0.08,
    }),
    deskMetal: new THREE.MeshStandardMaterial({
      color: "#475569",
      roughness: 0.45,
      metalness: 0.45,
    }),
    chairFabric: new THREE.MeshStandardMaterial({
      color: "#334155",
      roughness: 0.82,
      metalness: 0.04,
    }),
    monitorBezel: new THREE.MeshStandardMaterial({
      color: "#1e293b",
      roughness: 0.35,
      metalness: 0.25,
    }),
    keyboard: new THREE.MeshStandardMaterial({
      color: "#64748b",
      roughness: 0.6,
      metalness: 0.15,
    }),
    screenIdle: new THREE.MeshStandardMaterial({
      color: "#94a3b8",
      emissive: "#475569",
      emissiveIntensity: 0.2,
      roughness: 0.25,
    }),
    screenActive: new THREE.MeshStandardMaterial({
      color: "#e0f2fe",
      emissive: "#0ea5e9",
      emissiveIntensity: 0.75,
      roughness: 0.2,
    }),
    screenThinking: new THREE.MeshStandardMaterial({
      color: "#bae6fd",
      emissive: "#38bdf8",
      emissiveIntensity: 0.9,
      roughness: 0.2,
    }),
    screenBlocked: new THREE.MeshStandardMaterial({
      color: "#fef08a",
      emissive: "#eab308",
      emissiveIntensity: 0.8,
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
      emissiveIntensity: 0.8,
      roughness: 0.2,
    }),
    roomWallSolid: new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.82,
      metalness: 0.02,
    }),
    roomFrameAluminum: new THREE.MeshStandardMaterial({
      color: "#64748b",
      roughness: 0.4,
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
      roughness: 0.75,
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
      roughness: 0.3,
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
      flatShading: true,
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
      flatShading: true,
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
      flatShading: true,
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
