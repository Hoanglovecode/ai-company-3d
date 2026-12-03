import { useRef, type RefObject } from "react";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { AGENT_MAP } from "../store/roster";
import { useCompanyStore } from "../store/useCompanyStore";
import type { SharedAssets } from "./sharedAssets";

interface OrchestratorHubProps {
  assets: SharedAssets;
  portalRef: RefObject<HTMLDivElement | null>;
}

export function OrchestratorHub({ assets, portalRef }: OrchestratorHubProps) {
  const orchestrator = AGENT_MAP["orchestrator"];
  const status = useCompanyStore(
    (s) => s.agents["orchestrator"]?.status ?? "idle",
  );
  const activeTaskId = useCompanyStore(
    (s) => s.agents["orchestrator"]?.activeTaskId ?? null,
  );
  const progress = useCompanyStore(
    (s) => s.agents["orchestrator"]?.progress ?? 0,
  );
  const isSelected = useCompanyStore(
    (s) => s.selectedAgentId === "orchestrator",
  );
  const selectAgent = useCompanyStore((s) => s.selectAgent);

  const upperBodyRef = useRef<THREE.Group | null>(null);
  const headGroupRef = useRef<THREE.Group | null>(null);
  const leftArmRef = useRef<THREE.Group | null>(null);
  const rightArmRef = useRef<THREE.Group | null>(null);
  const glowRingRef = useRef<THREE.Mesh | null>(null);
  const crownRef = useRef<THREE.Mesh | null>(null);
  const doneRippleRef = useRef<THREE.Mesh | null>(null);

  const roleMats = assets.roleMaterials.ceo;
  const bodyMaterial =
    status === "blocked"
      ? assets.sharedMaterials.blockedBody
      : status === "error"
        ? assets.sharedMaterials.errorBody
        : status === "idle"
          ? roleMats.idle
          : roleMats.active;

  const screenMat =
    status === "working"
      ? assets.sharedMaterials.screenActive
      : status === "thinking"
        ? assets.sharedMaterials.screenThinking
        : status === "done"
          ? assets.sharedMaterials.screenDone
          : assets.sharedMaterials.screenIdle;

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const runtime = useCompanyStore.getState().agents["orchestrator"];
    const currentStatus = runtime?.status ?? "idle";

    const upperBody = upperBodyRef.current;
    if (upperBody) {
      let targetY = Math.sin(t * 1.5) * 0.016;
      let targetX = 0;
      let targetPitch = 0;

      if (currentStatus === "thinking") {
        targetY = 0.025 + Math.sin(t * 3.0) * 0.022;
        targetPitch = -0.06;
      } else if (currentStatus === "working") {
        targetY = 0.02 + Math.abs(Math.sin(t * 4.5)) * 0.022;
        targetPitch = 0.08;
      } else if (currentStatus === "error") {
        targetX = Math.sin(t * 30) * 0.08;
      }

      upperBody.position.y = THREE.MathUtils.damp(upperBody.position.y, targetY, 10, delta);
      upperBody.position.x = THREE.MathUtils.damp(upperBody.position.x, targetX, 16, delta);
      upperBody.rotation.x = THREE.MathUtils.damp(upperBody.rotation.x, targetPitch, 10, delta);
    }

    const headGroup = headGroupRef.current;
    if (headGroup) {
      const yaw =
        currentStatus === "thinking"
          ? Math.sin(t * 1.6) * 0.22
          : currentStatus === "working"
            ? Math.sin(t * 2.2) * 0.08
            : 0;
      headGroup.rotation.y = THREE.MathUtils.damp(headGroup.rotation.y, yaw, 8, delta);
    }

    const leftArm = leftArmRef.current;
    const rightArm = rightArmRef.current;
    if (leftArm && rightArm) {
      const typing = currentStatus === "working" || currentStatus === "thinking";
      const targetLeftY = typing ? 0.92 + Math.sin(t * 13) * 0.028 : 0.9;
      const targetRightY = typing ? 0.92 + Math.cos(t * 13) * 0.028 : 0.9;
      leftArm.position.y = THREE.MathUtils.damp(leftArm.position.y, targetLeftY, 14, delta);
      rightArm.position.y = THREE.MathUtils.damp(rightArm.position.y, targetRightY, 14, delta);
    }

    const ring = glowRingRef.current;
    if (ring) {
      const pulse =
        currentStatus === "thinking"
          ? 1.0 + Math.sin(t * 6.0) * 0.07
          : 1.0 + Math.sin(t * 2.0) * 0.025;
      ring.scale.setScalar(pulse);
    }

    const crown = crownRef.current;
    if (crown) {
      crown.rotation.y += delta * (currentStatus === "thinking" ? 3.2 : 1.0);
    }

    const ripple = doneRippleRef.current;
    if (ripple) {
      if (currentStatus === "done" && runtime) {
        const elapsedSec = (performance.now() - runtime.statusChangedAt) / 1000;
        const active = elapsedSec < 3.0;
        ripple.visible = active;
        if (active) {
          const cycle = elapsedSec % 1.5;
          ripple.scale.setScalar(1.3 + (cycle / 1.5) * 2.2);
        }
      } else {
        ripple.visible = false;
      }
    }
  });

  const showProgress =
    activeTaskId !== null && status !== "idle" && status !== "done";
  const clampedPct = Math.round(Math.max(0.1, Math.min(1, progress)) * 100);

  return (
    <group
      position={orchestrator.position}
      rotation={[0, orchestrator.rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        selectAgent("orchestrator");
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
      }}
    >
      {/* Rectangular executive rug with subtle border */}
      <mesh position={[0, 0.022, 0]} receiveShadow>
        <boxGeometry args={[4.4, 0.04, 3.6]} />
        <meshStandardMaterial color="#e0f2fe" roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.044, 1.76]}>
        <boxGeometry args={[4.4, 0.012, 0.08]} />
        <meshStandardMaterial color="#0284c7" roughness={0.45} />
      </mesh>

      {/* Glowing cyan floor ring around CEO */}
      <mesh
        ref={glowRingRef}
        position={[0, 0.046, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={assets.geometries.orchestratorRing}
        material={assets.sharedMaterials.orchestratorRing}
      />

      {/* Expanding green floor ripple on done */}
      <mesh
        ref={doneRippleRef}
        position={[0, 0.05, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={assets.geometries.doneRipple}
        material={assets.sharedMaterials.doneRipple}
        visible={false}
      />

      {/* === EXECUTIVE CEO DESK WITH DUAL MONITORS === */}
      <group position={[0, 0, 0.48]}>
        <mesh position={[0, 0.78, 0]} geometry={assets.geometries.ceoDeskTop} material={assets.sharedMaterials.deskExecutive} castShadow receiveShadow />
        <mesh position={[-1.02, 0.39, 0]} geometry={assets.geometries.ceoDeskSide} material={assets.sharedMaterials.deskMetal} castShadow />
        <mesh position={[1.02, 0.39, 0]} geometry={assets.geometries.ceoDeskSide} material={assets.sharedMaterials.deskMetal} castShadow />

        {[-0.4, 0.4].map((offsetX, idx) => (
          <group
            key={offsetX}
            position={[offsetX, 0, 0.18]}
            rotation={[0, idx === 0 ? -0.22 : 0.22, 0]}
          >
            <mesh position={[0, 0.83, 0]} geometry={assets.geometries.monitorBase} material={assets.sharedMaterials.monitorBezel} />
            <mesh position={[0, 0.9, 0.01]} geometry={assets.geometries.monitorStand} material={assets.sharedMaterials.monitorBezel} />
            <mesh position={[0, 1.11, -0.02]} geometry={assets.geometries.monitorFrame} material={assets.sharedMaterials.monitorBezel} castShadow />
            <mesh position={[0, 1.11, -0.042]} rotation={[0, Math.PI, 0]} geometry={assets.geometries.monitorScreen} material={screenMat} />
          </group>
        ))}

        <mesh position={[0, 0.83, -0.2]} geometry={assets.geometries.keyboard} material={assets.sharedMaterials.keyboard} />
        <mesh position={[0.78, 0.865, -0.14]} geometry={assets.geometries.coffeeMug} material={assets.sharedMaterials.coffeeMug} castShadow />
      </group>

      {/* === EXECUTIVE CHAIR === */}
      <group position={[0, 0, -0.46]} scale={[1.22, 1.16, 1.22]}>
        <mesh position={[0, 0.02, 0]} geometry={assets.geometries.chairFoot} material={assets.sharedMaterials.deskMetal} receiveShadow />
        <mesh position={[0, 0.21, 0]} geometry={assets.geometries.chairStem} material={assets.sharedMaterials.deskMetal} />
        <mesh position={[0, 0.42, 0]} geometry={assets.geometries.chairSeat} material={assets.sharedMaterials.chairFabric} castShadow />
        <mesh position={[0, 0.69, -0.19]} geometry={assets.geometries.chairBack} material={assets.sharedMaterials.chairFabric} castShadow />
        <mesh position={[-0.24, 0.58, -0.02]} geometry={assets.geometries.chairArmrest} material={assets.sharedMaterials.deskMetal} />
        <mesh position={[0.24, 0.58, -0.02]} geometry={assets.geometries.chairArmrest} material={assets.sharedMaterials.deskMetal} />
      </group>

      {/* === LARGER STYLIZED CEO FIGURE === */}
      <group position={[0, 0, -0.36]}>
        <group ref={upperBodyRef}>
          <mesh position={[0, 0.88, 0]} geometry={assets.geometries.ceoTorso} material={bodyMaterial} castShadow receiveShadow />
          <mesh position={[0, 1.17, 0.01]} scale={[1.22, 1.1, 1.22]} geometry={assets.geometries.workerCollar} material={assets.sharedMaterials.shirtWhite} />

          <group ref={headGroupRef} position={[0, 1.43, 0.02]}>
            <mesh geometry={assets.geometries.ceoHead} material={assets.sharedMaterials.skin} castShadow />
            <mesh position={[0, 0.025, -0.02]} rotation={[-0.16, 0, 0]} geometry={assets.geometries.ceoHair} material={assets.sharedMaterials.hairDark} castShadow />
            <mesh position={[-0.08, 0.01, 0.21]} geometry={assets.geometries.workerEye} material={assets.sharedMaterials.eyeDark} />
            <mesh position={[0.08, 0.01, 0.21]} geometry={assets.geometries.workerEye} material={assets.sharedMaterials.eyeDark} />
          </group>

          <group ref={leftArmRef} position={[-0.28, 0.9, 0.22]}>
            <mesh rotation={[Math.PI / 2.2, 0, 0.08]} scale={[1.18, 1.2, 1.18]} geometry={assets.geometries.workerUpperArm} material={bodyMaterial} castShadow />
            <mesh position={[0.02, -0.02, 0.2]} scale={[1.15, 1.15, 1.15]} geometry={assets.geometries.workerHand} material={assets.sharedMaterials.skin} />
          </group>
          <group ref={rightArmRef} position={[0.28, 0.9, 0.22]}>
            <mesh rotation={[Math.PI / 2.2, 0, -0.08]} scale={[1.18, 1.2, 1.18]} geometry={assets.geometries.workerUpperArm} material={bodyMaterial} castShadow />
            <mesh position={[-0.02, -0.02, 0.2]} scale={[1.15, 1.15, 1.15]} geometry={assets.geometries.workerHand} material={assets.sharedMaterials.skin} />
          </group>

          <mesh ref={crownRef} position={[0, 1.9, 0]} geometry={assets.geometries.ceoCrown} material={assets.sharedMaterials.orchestratorCrown} />
        </group>
      </group>

      <Html
        portal={portalRef as RefObject<HTMLElement>}
        position={[0, 2.3, -0.1]}
        center
        distanceFactor={18}
      >
        <div className="agent-tag">
          {showProgress && (
            <div className="agent-tag__bar" aria-label="Tiến độ điều phối">
              <div
                className="agent-tag__fill"
                style={{ width: `${clampedPct}%` }}
              />
            </div>
          )}
          <button
            type="button"
            className={`agent-tag__name agent-tag__name--ceo agent-tag__name--clickable ${
              isSelected ? "agent-tag__name--selected" : ""
            }`}
            onClick={() => selectAgent("orchestrator")}
          >
            {orchestrator.nameVi}
          </button>
        </div>
      </Html>
    </group>
  );
}
