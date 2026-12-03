import { useRef, type RefObject } from "react";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { AgentDef, AgentStatus } from "../store/types";
import { useCompanyStore } from "../store/useCompanyStore";
import type { SharedAssets } from "./sharedAssets";

interface AgentFigureProps {
  agent: AgentDef;
  assets: SharedAssets;
  portalRef: RefObject<HTMLDivElement | null>;
  phaseOffset: number;
}

function getScreenMaterial(status: AgentStatus, assets: SharedAssets) {
  switch (status) {
    case "working":
      return assets.sharedMaterials.screenActive;
    case "thinking":
      return assets.sharedMaterials.screenThinking;
    case "blocked":
      return assets.sharedMaterials.screenBlocked;
    case "error":
      return assets.sharedMaterials.screenError;
    case "done":
      return assets.sharedMaterials.screenDone;
    default:
      return assets.sharedMaterials.screenIdle;
  }
}

export function AgentFigure({
  agent,
  assets,
  portalRef,
  phaseOffset,
}: AgentFigureProps) {
  const status = useCompanyStore((s) => s.agents[agent.id]?.status ?? "idle");
  const activeTaskId = useCompanyStore(
    (s) => s.agents[agent.id]?.activeTaskId ?? null,
  );
  const progress = useCompanyStore((s) => s.agents[agent.id]?.progress ?? 0);
  const isSelected = useCompanyStore((s) => s.selectedAgentId === agent.id);
  const selectAgent = useCompanyStore((s) => s.selectAgent);

  const upperBodyRef = useRef<THREE.Group | null>(null);
  const leftArmRef = useRef<THREE.Mesh | null>(null);
  const rightArmRef = useRef<THREE.Mesh | null>(null);
  const thinkingOrbRef = useRef<THREE.Mesh | null>(null);
  const statusHaloRef = useRef<THREE.Mesh | null>(null);
  const doneRippleRef = useRef<THREE.Mesh | null>(null);

  const roleMats = assets.roleMaterials[agent.department];
  const shirtMaterial =
    status === "blocked"
      ? assets.sharedMaterials.blockedBody
      : status === "error"
        ? assets.sharedMaterials.errorBody
        : status === "idle"
          ? roleMats.idle
          : roleMats.active;

  const headMaterial =
    status === "idle"
      ? assets.sharedMaterials.skinIdle
      : assets.sharedMaterials.skin;

  const screenMaterial = getScreenMaterial(status, assets);

  // Read-only animation loop: zero setState, zero per-frame allocations
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const runtime = useCompanyStore.getState().agents[agent.id];
    const currentStatus = runtime?.status ?? "idle";

    const upperBody = upperBodyRef.current;
    if (upperBody) {
      let targetY = 0;
      let targetX = 0;
      let targetPitch = 0;

      if (currentStatus === "idle") {
        targetY = Math.sin(t * 1.4 + phaseOffset) * 0.015;
      } else if (currentStatus === "thinking") {
        targetY = 0.015 + Math.sin(t * 2.4 + phaseOffset) * 0.018;
        targetPitch = -0.08;
      } else if (currentStatus === "working") {
        targetY = Math.sin(t * 4.5 + phaseOffset) * 0.018;
        targetPitch = 0.1;
      } else if (currentStatus === "error") {
        targetX = Math.sin(t * 32) * 0.065;
      } else if (currentStatus === "done") {
        targetY = 0.025;
        targetPitch = -0.06;
      }

      upperBody.position.y = THREE.MathUtils.damp(
        upperBody.position.y,
        targetY,
        10,
        delta,
      );
      upperBody.position.x = THREE.MathUtils.damp(
        upperBody.position.x,
        targetX,
        18,
        delta,
      );
      upperBody.rotation.x = THREE.MathUtils.damp(
        upperBody.rotation.x,
        targetPitch,
        10,
        delta,
      );
    }

    const leftArm = leftArmRef.current;
    const rightArm = rightArmRef.current;
    if (leftArm && rightArm) {
      let targetLeftY = 0.78;
      let targetRightY = 0.78;

      if (currentStatus === "working") {
        targetLeftY = 0.79 + Math.sin(t * 14 + phaseOffset) * 0.028;
        targetRightY = 0.79 + Math.cos(t * 14 + phaseOffset) * 0.028;
      } else if (currentStatus === "blocked") {
        targetLeftY = 0.85;
        targetRightY = 0.85;
      }

      leftArm.position.y = THREE.MathUtils.damp(
        leftArm.position.y,
        targetLeftY,
        16,
        delta,
      );
      rightArm.position.y = THREE.MathUtils.damp(
        rightArm.position.y,
        targetRightY,
        16,
        delta,
      );
    }

    const orb = thinkingOrbRef.current;
    if (orb) {
      const isThinking = currentStatus === "thinking";
      orb.visible = isThinking;
      if (isThinking) {
        orb.scale.setScalar(0.85 + Math.sin(t * 6.5) * 0.3);
        orb.rotation.y += delta * 2.2;
      }
    }

    const halo = statusHaloRef.current;
    if (halo) {
      const showHalo = currentStatus === "blocked" || currentStatus === "error";
      halo.visible = showHalo;
      if (showHalo) {
        halo.scale.setScalar(0.96 + Math.sin(t * 5.5) * 0.08);
      }
    }

    const ripple = doneRippleRef.current;
    if (ripple) {
      if (currentStatus === "done" && runtime) {
        const elapsedSec = (performance.now() - runtime.statusChangedAt) / 1000;
        const active = elapsedSec < 2.8;
        ripple.visible = active;
        if (active) {
          const cycle = elapsedSec % 1.4;
          ripple.scale.setScalar(0.8 + (cycle / 1.4) * 1.45);
        }
      } else {
        ripple.visible = false;
      }
    }
  });

  const showProgress =
    activeTaskId !== null && status !== "idle" && status !== "done";
  const clampedPct = Math.round(Math.max(0.08, Math.min(1, progress)) * 100);

  return (
    <group
      position={agent.position}
      rotation={[0, agent.rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        selectAgent(agent.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
      }}
    >
      {/* Selection floor ring when employee is selected in dashboard */}
      {isSelected && (
        <mesh
          position={[0, 0.062, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          geometry={assets.geometries.selectionRing}
          material={assets.sharedMaterials.selectionRing}
        />
      )}

      {/* === OFFICE DESK === */}
      <group position={[0, 0, 0.3]}>
        <mesh
          position={[0, 0.71, 0]}
          geometry={assets.geometries.deskTop}
          material={assets.sharedMaterials.deskOak}
          castShadow
          receiveShadow
        />
        <mesh
          position={[-0.58, 0.34, -0.26]}
          geometry={assets.geometries.deskLeg}
          material={assets.sharedMaterials.deskMetal}
          castShadow
        />
        <mesh
          position={[0.58, 0.34, -0.26]}
          geometry={assets.geometries.deskLeg}
          material={assets.sharedMaterials.deskMetal}
          castShadow
        />
        <mesh
          position={[-0.58, 0.34, 0.26]}
          geometry={assets.geometries.deskLeg}
          material={assets.sharedMaterials.deskMetal}
          castShadow
        />
        <mesh
          position={[0.58, 0.34, 0.26]}
          geometry={assets.geometries.deskLeg}
          material={assets.sharedMaterials.deskMetal}
          castShadow
        />

        {/* Widescreen monitor */}
        <mesh
          position={[0, 0.75, 0.14]}
          geometry={assets.geometries.monitorBase}
          material={assets.sharedMaterials.monitorBezel}
        />
        <mesh
          position={[0, 0.82, 0.15]}
          geometry={assets.geometries.monitorStand}
          material={assets.sharedMaterials.monitorBezel}
        />
        <mesh
          position={[0, 1.02, 0.12]}
          geometry={assets.geometries.monitorFrame}
          material={assets.sharedMaterials.monitorBezel}
          castShadow
        />
        <mesh
          position={[0, 1.02, 0.098]}
          rotation={[0, Math.PI, 0]}
          geometry={assets.geometries.monitorScreen}
          material={screenMaterial}
        />

        {/* Keyboard */}
        <mesh
          position={[0, 0.75, -0.13]}
          geometry={assets.geometries.keyboard}
          material={assets.sharedMaterials.keyboard}
        />
      </group>

      {/* === ERGONOMIC OFFICE CHAIR === */}
      <group position={[0, 0, -0.34]}>
        <mesh
          position={[0, 0.02, 0]}
          geometry={assets.geometries.chairFoot}
          material={assets.sharedMaterials.deskMetal}
          receiveShadow
        />
        <mesh
          position={[0, 0.21, 0]}
          geometry={assets.geometries.chairStem}
          material={assets.sharedMaterials.deskMetal}
        />
        <mesh
          position={[0, 0.42, 0]}
          geometry={assets.geometries.chairSeat}
          material={assets.sharedMaterials.chairFabric}
          castShadow
          receiveShadow
        />
        <mesh
          position={[0, 0.68, -0.18]}
          geometry={assets.geometries.chairBack}
          material={assets.sharedMaterials.chairFabric}
          castShadow
        />
      </group>

      {/* === SEATED LOW-POLY AGENT === */}
      <group position={[0, 0, -0.28]}>
        <mesh
          position={[-0.1, 0.34, 0.2]}
          geometry={assets.geometries.workerLeg}
          material={assets.sharedMaterials.trousers}
        />
        <mesh
          position={[0.1, 0.34, 0.2]}
          geometry={assets.geometries.workerLeg}
          material={assets.sharedMaterials.trousers}
        />

        <group ref={upperBodyRef}>
          <mesh
            position={[0, 0.72, 0]}
            geometry={assets.geometries.workerTorso}
            material={shirtMaterial}
            castShadow
            receiveShadow
          />
          <mesh
            position={[0, 1.15, 0.02]}
            geometry={assets.geometries.workerHead}
            material={headMaterial}
            castShadow
          />
          <mesh
            ref={leftArmRef}
            position={[-0.2, 0.78, 0.22]}
            geometry={assets.geometries.workerArm}
            material={shirtMaterial}
            castShadow
          />
          <mesh
            ref={rightArmRef}
            position={[0.2, 0.78, 0.22]}
            geometry={assets.geometries.workerArm}
            material={shirtMaterial}
            castShadow
          />
          <mesh
            ref={thinkingOrbRef}
            position={[0, 1.54, 0]}
            geometry={assets.geometries.thinkingOrb}
            material={assets.sharedMaterials.thinkingOrb}
            visible={false}
          />
        </group>
      </group>

      {/* Blocked / Error floor halo */}
      <mesh
        ref={statusHaloRef}
        position={[0, 0.065, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        geometry={assets.geometries.statusHalo}
        material={
          status === "error"
            ? assets.sharedMaterials.errorHalo
            : assets.sharedMaterials.blockedHalo
        }
        visible={false}
      />

      {/* Done expanding green floor ripple */}
      <mesh
        ref={doneRippleRef}
        position={[0, 0.06, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={assets.geometries.doneRipple}
        material={assets.sharedMaterials.doneRipple}
        visible={false}
      />

      {/* Clickable Vietnamese name tag + compact active-task progress bar */}
      <Html
        portal={portalRef as RefObject<HTMLElement>}
        position={[0, 1.72, -0.1]}
        center
        distanceFactor={17}
      >
        <div className="agent-tag">
          {showProgress && (
            <div className="agent-tag__bar" aria-label="Tiến độ nhiệm vụ">
              <div
                className="agent-tag__fill"
                style={{ width: `${clampedPct}%` }}
              />
            </div>
          )}
          <button
            type="button"
            className={`agent-tag__name agent-tag__name--clickable ${
              status !== "idle" ? `agent-tag__name--${status}` : ""
            } ${isSelected ? "agent-tag__name--selected" : ""}`}
            onClick={() => selectAgent(agent.id)}
          >
            {agent.nameVi}
          </button>
        </div>
      </Html>
    </group>
  );
}
