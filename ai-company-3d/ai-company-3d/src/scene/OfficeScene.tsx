import {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ErrorInfo,
  type ReactNode,
  type RefObject,
} from "react";
import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { AGENTS } from "../store/roster";
import { useCompanyStore } from "../store/useCompanyStore";
import { AgentFigure } from "./AgentFigure";
import { DepartmentZones } from "./DepartmentZones";
import { OrchestratorHub } from "./OrchestratorHub";
import {
  acquireSharedAssets,
  releaseSharedAssets,
  type SharedAssets,
} from "./sharedAssets";
import { TaskFlows } from "./TaskFlows";

const scratchTarget = new THREE.Vector3();

function StaticRectangularOfficeFloor() {
  const floorGroupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    const group = floorGroupRef.current;
    if (!group) return;
    group.traverse((obj) => {
      if (obj !== group) {
        obj.updateMatrix();
        obj.matrixAutoUpdate = false;
      }
    });
  }, []);

  return (
    <group ref={floorGroupRef}>
      {/* Soft architectural studio surround */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.18, 0]}>
        <planeGeometry args={[110, 110]} />
        <meshStandardMaterial color="#e5ecf4" roughness={0.96} metalness={0} />
      </mesh>

      {/* Main rectangular HQ floor slab (26.4 x 19.4) */}
      <mesh position={[0, -0.07, 0.1]} receiveShadow>
        <boxGeometry args={[26.4, 0.14, 19.4]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.86} metalness={0.02} />
      </mesh>

      {/* Subtle architectural plinth border beneath floor */}
      <mesh position={[0, -0.15, 0.1]}>
        <boxGeometry args={[26.8, 0.06, 19.8]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.8} />
      </mesh>

      {/* Warm oak corridor runners connecting rooms to the central CEO atrium */}
      <mesh position={[0, 0.005, -2.9]} receiveShadow>
        <boxGeometry args={[24.4, 0.01, 1.5]} />
        <meshStandardMaterial color="#ede9e2" roughness={0.84} />
      </mesh>
      <mesh position={[0, 0.005, 3.25]} receiveShadow>
        <boxGeometry args={[24.4, 0.01, 1.5]} />
        <meshStandardMaterial color="#ede9e2" roughness={0.84} />
      </mesh>
      <mesh position={[0, 0.005, 6.2]} receiveShadow>
        <boxGeometry args={[3.4, 0.01, 4.8]} />
        <meshStandardMaterial color="#ede9e2" roughness={0.84} />
      </mesh>

      {/* Low cutaway exterior perimeter walls (north & sides) framing the rectangular building */}
      <mesh position={[0, 0.34, -9.55]} castShadow receiveShadow>
        <boxGeometry args={[26.4, 0.68, 0.16]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.78} />
      </mesh>
      <mesh position={[-13.12, 0.34, 0.1]} castShadow receiveShadow>
        <boxGeometry args={[0.16, 0.68, 19.4]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.78} />
      </mesh>
      <mesh position={[13.12, 0.34, 0.1]} castShadow receiveShadow>
        <boxGeometry args={[0.16, 0.68, 19.4]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.78} />
      </mesh>
    </group>
  );
}

function CameraController() {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null);
  const clearCameraFocus = useCompanyStore((s) => s.clearCameraFocus);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    const focus = useCompanyStore.getState().cameraFocusTarget;
    if (!controls || !focus) return;

    scratchTarget.set(focus[0], 0.5, focus[2]);
    const alpha = 1 - Math.exp(-6 * delta);
    controls.target.lerp(scratchTarget, alpha);
    controls.update();

    if (controls.target.distanceTo(scratchTarget) < 0.04) {
      controls.target.copy(scratchTarget);
      controls.update();
      clearCameraFocus();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minPolarAngle={Math.PI / 6}
      maxPolarAngle={Math.PI / 2.25}
      minDistance={8}
      maxDistance={40}
      target={[0, 0, 0]}
      onStart={() => {
        clearCameraFocus();
      }}
    />
  );
}

interface SceneContentProps {
  portalRef: RefObject<HTMLDivElement | null>;
}

function SceneContent({ portalRef }: SceneContentProps) {
  const [assets, setAssets] = useState<SharedAssets | null>(null);

  useEffect(() => {
    const acquired = acquireSharedAssets();
    setAssets(acquired);
    return () => {
      setAssets(null);
      releaseSharedAssets();
    };
  }, []);

  const workers = useMemo(
    () => AGENTS.filter((agent) => !agent.isOrchestrator),
    [],
  );

  if (!assets) {
    return null;
  }

  return (
    <>
      <color attach="background" args={["#eaf0f6"]} />

      {/* Warm modern daylight office lighting (physical units, tight shadow frustum) */}
      <hemisphereLight args={["#ffffff", "#cbd5e1", 1.3]} />
      <directionalLight
        position={[14, 24, 16]}
        intensity={1.95}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-camera-near={2}
        shadow-camera-far={58}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-14, 12, -12]} intensity={0.48} color="#e0f2fe" />

      <StaticRectangularOfficeFloor />
      <DepartmentZones assets={assets} portalRef={portalRef} />
      <OrchestratorHub assets={assets} portalRef={portalRef} />

      {workers.map((worker, index) => (
        <AgentFigure
          key={worker.id}
          agent={worker}
          assets={assets}
          portalRef={portalRef}
          phaseOffset={index * 0.45}
        />
      ))}

      <TaskFlows assets={assets} />
      <CameraController />
    </>
  );
}

interface SceneErrorBoundaryState {
  hasError: boolean;
}

class SceneErrorBoundary extends Component<
  { children: ReactNode },
  SceneErrorBoundaryState
> {
  state: SceneErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SceneErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("3D Scene error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            display: "grid",
            placeItems: "center",
            width: "100%",
            height: "100%",
            color: "#334155",
            fontSize: "14px",
            padding: "24px",
            textAlign: "center",
          }}
        >
          Không thể khởi tạo khung cảnh 3D (WebGL). Vui lòng tải lại trang hoặc kiểm tra trình duyệt.
        </div>
      );
    }
    return this.props.children;
  }
}

export function OfficeScene() {
  const portalRef = useRef<HTMLDivElement | null>(null);

  return (
    <div className="scene-container">
      <SceneErrorBoundary>
        {/* shadows="percentage" uses PCFShadowMap (avoids deprecated PCFSoftShadowMap) */}
        <Canvas
          shadows="percentage"
          dpr={[1, 2]}
          camera={{ position: [14, 17.5, 20], fov: 36, near: 0.1, far: 160 }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
        >
          <SceneContent portalRef={portalRef} />
        </Canvas>
      </SceneErrorBoundary>

      {/* Dedicated DOM portal for drei <Html> labels under R3F 9.8 + React 19 */}
      <div ref={portalRef} className="scene-html-portal" />
    </div>
  );
}
