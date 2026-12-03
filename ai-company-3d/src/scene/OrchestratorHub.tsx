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
  const leftArmRef = useRef<THREE.Mesh | null>(null);
  const rightArmRef = useRef<THREE.Mesh | null>(null);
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
      let targetY = Math.sin(t * 1.5) * 0.018;
      let targetX = 0;
      let targetPitch = 0;

      if (currentStatus === "thinking") {
        targetY = 0.03 + Math.sin(t * 3.0) * 0.025;
        targetPitch = -0.07;
      } else if (currentStatus === "working") {
        targetY = 0.02 + Math.abs(Math.sin(t * 4.5)) * 0.025;
        targetPitch = 0.09;
      } else if (currentStatus === "error") {
        targetX = Math.sin(t * 30) * 0.08;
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
        16,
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
      const typing = currentStatus === "working" || currentStatus === "thinking";
      const targetLeftY = typing ? 0.92 + Math.sin(t * 13) * 0.03 : 0.9;
      const targetRightY = typing ? 0.92 + Math.cos(t * 13) * 0.03 : 0.9;
      leftArm.position.y = THREE.MathUtils.damp(
        leftArm.position.y,
        targetLeftY,
        14,
        delta,
      );
      rightArm.position.y = THREE.MathUtils.damp(
        rightArm.position.y,
        targetRightY,
        14,
        delta,
      );
    }

    const ring = glowRingRef.current;
    if (ring) {
      const pulse =
        currentStatus === "thinking"
          ? 1.0 + Math.sin(t * 6.0) * 0.08
          : 1.0 + Math.sin(t * 2.0) * 0.03;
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
      {/* Executive circular rug */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <cylinderGeometry args={[1.68, 1.72, 0.04, 36]} />
        <meshStandardMaterial color="#e0f2fe" roughness={0.85} />
      </mesh>

      {/* Glowing cyan floor ring around CEO hub */}
      <mesh
        ref={glowRingRef}
        position={[0, 0.03, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={assets.geometries.orchestratorRing}
        material={assets.sharedMaterials.orchestratorRing}
      />

      {/* Expanding green floor ripple on done */}
      <mesh
        ref={doneRippleRef}
        position={[0, 0.04, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={assets.geometries.doneRipple}
        material={assets.sharedMaterials.doneRipple}
        visible={false}
      />

      {/* === EXECUTIVE CEO DESK WITH DUAL MONITORS === */}
      <group position={[0, 0, 0.44]}>
        <mesh
          position={[0, 0.78, 0]}
          geometry={assets.geometries.ceoDeskTop}
          material={assets.sharedMaterials.deskExecutive}
          castShadow
          receiveShadow
        />
        <mesh
          position={[-0.94, 0.39, 0]}
          geometry={assets.geometries.ceoDeskSide}
          material={assets.sharedMaterials.deskMetal}
          castShadow
        />
        <mesh
          position={[0.94, 0.39, 0]}
          geometry={assets.geometries.ceoDeskSide}
          material={assets.sharedMaterials.deskMetal}
          castShadow
        />

        {[-0.36, 0.36].map((offsetX, idx) => (
          <group
            key={offsetX}
            position={[offsetX, 0, 0.16]}
            rotation={[0, idx === 0 ? -0.22 : 0.22, 0]}
          >
            <mesh
              position={[0, 0.83, 0]}
              geometry={assets.geometries.monitorBase}
              material={assets.sharedMaterials.monitorBezel}
            />
            <mesh
              position={[0, 0.9, 0.01]}
              geometry={assets.geometries.monitorStand}
              material={assets.sharedMaterials.monitorBezel}
            />
            <mesh
              position={[0, 1.1, -0.02]}
              geometry={assets.geometries.monitorFrame}
              material={assets.sharedMaterials.monitorBezel}
              castShadow
            />
            <mesh
              position={[0, 1.1, -0.042]}
              rotation={[0, Math.PI, 0]}
              geometry={assets.geometries.monitorScreen}
              material={screenMat}
            />
          </group>
        ))}

        <mesh
          position={[0, 0.83, -0.18]}
          geometry={assets.geometries.keyboard}
          material={assets.sharedMaterials.keyboard}
        />
      </group>

      {/* === EXECUTIVE CHAIR === */}
      <group position={[0, 0, -0.46]} scale={[1.2, 1.15, 1.2]}>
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
        />
        <mesh
          position={[0, 0.68, -0.18]}
          geometry={assets.geometries.chairBack}
          material={assets.sharedMaterials.chairFabric}
          castShadow
        />
      </group>

      {/* === LARGER SEATED CEO FIGURE === */}
      <group position={[0, 0, -0.36]}>
        <group ref={upperBodyRef}>
          <mesh
            position={[0, 0.88, 0]}
            geometry={assets.geometries.ceoTorso}
            material={bodyMaterial}
            castShadow
            receiveShadow
          />
          <mesh
            position={[0, 1.44, 0.02]}
            geometry={assets.geometries.ceoHead}
            material={assets.sharedMaterials.skin}
            castShadow
          />
          <mesh
            ref={leftArmRef}
            position={[-0.27, 0.9, 0.28]}
            scale={[1.15, 1.15, 1.2]}
            geometry={assets.geometries.workerArm}
            material={bodyMaterial}
            castShadow
          />
          <mesh
            ref={rightArmRef}
            position={[0.27, 0.9, 0.28]}
            scale={[1.15, 1.15, 1.2]}
            geometry={assets.geometries.workerArm}
            material={bodyMaterial}
            castShadow
          />
          <mesh
            ref={crownRef}
            position={[0, 1.88, 0]}
            geometry={assets.geometries.ceoCrown}
            material={assets.sharedMaterials.orchestratorCrown}
          />
        </group>
      </group>

      <Html
        portal={portalRef as RefObject<HTMLElement>}
        position={[0, 2.25, -0.1]}
        center
        distanceFactor={17}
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
