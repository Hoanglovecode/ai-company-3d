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
  const headGroupRef = useRef<THREE.Group | null>(null);
  const leftArmRef = useRef<THREE.Group | null>(null);
  const rightArmRef = useRef<THREE.Group | null>(null);
  const thinkingOrbRef = useRef<THREE.Mesh | null>(null);
  const statusHaloRef = useRef<THREE.Mesh | null>(null);
  const doneRippleRef = useRef<THREE.Mesh | null>(null);

  const roleMats = assets.roleMaterials[agent.department];
  const jacketMaterial =
    status === "blocked"
      ? assets.sharedMaterials.blockedBody
      : status === "error"
        ? assets.sharedMaterials.errorBody
        : status === "idle"
          ? roleMats.idle
          : roleMats.active;

  const skinMaterial =
    status === "idle"
      ? assets.sharedMaterials.skinIdle
      : assets.sharedMaterials.skin;

  // Alternate dark / espresso hair subtly across workers using shared materials
  const hairMaterial =
    Math.round(phaseOffset * 10) % 2 === 0
      ? assets.sharedMaterials.hairDark
      : assets.sharedMaterials.hairBrown;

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
        targetY = Math.sin(t * 1.4 + phaseOffset) * 0.014;
      } else if (currentStatus === "thinking") {
        targetY = 0.015 + Math.sin(t * 2.4 + phaseOffset) * 0.016;
        targetPitch = -0.07;
      } else if (currentStatus === "working") {
        targetY = Math.sin(t * 4.5 + phaseOffset) * 0.016;
        targetPitch = 0.1;
      } else if (currentStatus === "error") {
        targetX = Math.sin(t * 32) * 0.06;
      } else if (currentStatus === "done") {
        targetY = 0.024;
        targetPitch = -0.05;
      }

      upperBody.position.y = THREE.MathUtils.damp(upperBody.position.y, targetY, 10, delta);
      upperBody.position.x = THREE.MathUtils.damp(upperBody.position.x, targetX, 18, delta);
      upperBody.rotation.x = THREE.MathUtils.damp(upperBody.rotation.x, targetPitch, 10, delta);
    }

    const headGroup = headGroupRef.current;
    if (headGroup) {
      let targetHeadYaw = 0;
      let targetHeadTilt = 0;
      if (currentStatus === "thinking") {
        targetHeadYaw = Math.sin(t * 1.8 + phaseOffset) * 0.18;
        targetHeadTilt = 0.09;
      } else if (currentStatus === "working") {
        targetHeadYaw = Math.sin(t * 2.6 + phaseOffset) * 0.06;
      } else if (currentStatus === "error") {
        targetHeadYaw = Math.sin(t * 24) * 0.24;
      }
      headGroup.rotation.y = THREE.MathUtils.damp(headGroup.rotation.y, targetHeadYaw, 10, delta);
      headGroup.rotation.z = THREE.MathUtils.damp(headGroup.rotation.z, targetHeadTilt, 10, delta);
    }

    const leftArm = leftArmRef.current;
    const rightArm = rightArmRef.current;
    if (leftArm && rightArm) {
      let targetLeftY = 0.78;
      let targetRightY = 0.78;
      if (currentStatus === "working") {
        targetLeftY = 0.79 + Math.sin(t * 14 + phaseOffset) * 0.026;
        targetRightY = 0.79 + Math.cos(t * 14 + phaseOffset) * 0.026;
      } else if (currentStatus === "blocked") {
        targetLeftY = 0.85;
        targetRightY = 0.85;
      }
      leftArm.position.y = THREE.MathUtils.damp(leftArm.position.y, targetLeftY, 16, delta);
      rightArm.position.y = THREE.MathUtils.damp(rightArm.position.y, targetRightY, 16, delta);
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
      {isSelected && (
        <mesh
          position={[0, 0.062, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          geometry={assets.geometries.selectionRing}
          material={assets.sharedMaterials.selectionRing}
        />
      )}

      {/* === OFFICE WORKSTATION DESK === */}
      <group position={[0, 0, 0.32]}>
        <mesh
          position={[0, 0.71, 0]}
          geometry={assets.geometries.deskTop}
          material={assets.sharedMaterials.deskOak}
          castShadow
          receiveShadow
        />
        <mesh position={[-0.6, 0.34, -0.27]} geometry={assets.geometries.deskLeg} material={assets.sharedMaterials.deskMetal} castShadow />
        <mesh position={[0.6, 0.34, -0.27]} geometry={assets.geometries.deskLeg} material={assets.sharedMaterials.deskMetal} castShadow />
        <mesh position={[-0.6, 0.34, 0.27]} geometry={assets.geometries.deskLeg} material={assets.sharedMaterials.deskMetal} castShadow />
        <mesh position={[0.6, 0.34, 0.27]} geometry={assets.geometries.deskLeg} material={assets.sharedMaterials.deskMetal} castShadow />

        {/* Widescreen monitor */}
        <mesh position={[0, 0.75, 0.14]} geometry={assets.geometries.monitorBase} material={assets.sharedMaterials.monitorBezel} />
        <mesh position={[0, 0.82, 0.15]} geometry={assets.geometries.monitorStand} material={assets.sharedMaterials.monitorBezel} />
        <mesh position={[0, 1.03, 0.12]} geometry={assets.geometries.monitorFrame} material={assets.sharedMaterials.monitorBezel} castShadow />
        <mesh position={[0, 1.03, 0.098]} rotation={[0, Math.PI, 0]} geometry={assets.geometries.monitorScreen} material={screenMaterial} />

        {/* Keyboard & coffee mug */}
        <mesh position={[0, 0.75, -0.14]} geometry={assets.geometries.keyboard} material={assets.sharedMaterials.keyboard} />
        <mesh position={[0.46, 0.785, -0.1]} geometry={assets.geometries.coffeeMug} material={assets.sharedMaterials.coffeeMug} castShadow />
      </group>

      {/* === ERGONOMIC OFFICE CHAIR WITH ARMRESTS === */}
      <group position={[0, 0, -0.35]}>
        <mesh position={[0, 0.02, 0]} geometry={assets.geometries.chairFoot} material={assets.sharedMaterials.deskMetal} receiveShadow />
        <mesh position={[0, 0.21, 0]} geometry={assets.geometries.chairStem} material={assets.sharedMaterials.deskMetal} />
        <mesh position={[0, 0.42, 0]} geometry={assets.geometries.chairSeat} material={assets.sharedMaterials.chairFabric} castShadow receiveShadow />
        <mesh position={[0, 0.69, -0.19]} geometry={assets.geometries.chairBack} material={assets.sharedMaterials.chairFabric} castShadow />
        <mesh position={[-0.24, 0.58, -0.02]} geometry={assets.geometries.chairArmrest} material={assets.sharedMaterials.deskMetal} />
        <mesh position={[0.24, 0.58, -0.02]} geometry={assets.geometries.chairArmrest} material={assets.sharedMaterials.deskMetal} />
      </group>

      {/* === UPGRADED STYLIZED SEATED AGENT CHARACTER === */}
      <group position={[0, 0, -0.28]}>
        {/* Legs & shoes */}
        <mesh position={[-0.1, 0.34, 0.2]} geometry={assets.geometries.workerLeg} material={assets.sharedMaterials.trousers} />
        <mesh position={[0.1, 0.34, 0.2]} geometry={assets.geometries.workerLeg} material={assets.sharedMaterials.trousers} />
        <mesh position={[-0.1, 0.07, 0.24]} geometry={assets.geometries.workerShoe} material={assets.sharedMaterials.shoes} />
        <mesh position={[0.1, 0.07, 0.24]} geometry={assets.geometries.workerShoe} material={assets.sharedMaterials.shoes} />

        {/* Animated upper body */}
        <group ref={upperBodyRef}>
          {/* Blazer torso + crisp white shirt collar */}
          <mesh
            position={[0, 0.72, 0]}
            geometry={assets.geometries.workerTorso}
            material={jacketMaterial}
            castShadow
            receiveShadow
          />
          <mesh
            position={[0, 0.95, 0.01]}
            geometry={assets.geometries.workerCollar}
            material={assets.sharedMaterials.shirtWhite}
          />

          {/* Sculpted head with hair cap & expressive eyes */}
          <group ref={headGroupRef} position={[0, 1.15, 0.02]}>
            <mesh geometry={assets.geometries.workerHead} material={skinMaterial} castShadow />
            <mesh position={[0, 0.02, -0.015]} rotation={[-0.18, 0, 0]} geometry={assets.geometries.workerHair} material={hairMaterial} castShadow />
            <mesh position={[-0.065, 0.01, 0.175]} geometry={assets.geometries.workerEye} material={assets.sharedMaterials.eyeDark} />
            <mesh position={[0.065, 0.01, 0.175]} geometry={assets.geometries.workerEye} material={assets.sharedMaterials.eyeDark} />
          </group>

          {/* Left & right arms with hands reaching to keyboard */}
          <group ref={leftArmRef} position={[-0.21, 0.78, 0.18]}>
            <mesh rotation={[Math.PI / 2.2, 0, 0.08]} geometry={assets.geometries.workerUpperArm} material={jacketMaterial} castShadow />
            <mesh position={[0.02, -0.02, 0.16]} geometry={assets.geometries.workerHand} material={skinMaterial} />
          </group>
          <group ref={rightArmRef} position={[0.21, 0.78, 0.18]}>
            <mesh rotation={[Math.PI / 2.2, 0, -0.08]} geometry={assets.geometries.workerUpperArm} material={jacketMaterial} castShadow />
            <mesh position={[-0.02, -0.02, 0.16]} geometry={assets.geometries.workerHand} material={skinMaterial} />
          </group>

          {/* Thinking pulsing orb above head */}
          <mesh
            ref={thinkingOrbRef}
            position={[0, 1.56, 0]}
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
        position={[0, 1.76, -0.1]}
        center
        distanceFactor={18}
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
