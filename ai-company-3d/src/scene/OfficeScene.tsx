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

function StaticOfficeFloor() {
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
      {/* Outer studio backdrop plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.14, 0]}>
        <planeGeometry args={[96, 96]} />
        <meshStandardMaterial color="#e8eef5" roughness={0.96} metalness={0} />
      </mesh>

      {/* Main raised office floor slab accommodating 7 private rooms */}
      <mesh position={[0, -0.06, 0]} receiveShadow>
        <cylinderGeometry args={[15.4, 15.7, 0.12, 48]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.88} metalness={0.02} />
      </mesh>

      {/* Outer architectural floor trim ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <ringGeometry args={[15.05, 15.35, 48]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
      </mesh>

      {/* Central lobby walkway ring connecting all 7 private rooms to CEO hub */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
        <ringGeometry args={[4.2, 5.4, 48]} />
        <meshStandardMaterial color="#eef2f7" roughness={0.9} />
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
      maxDistance={36}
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
      <color attach="background" args={["#edf2f7"]} />

      {/* Warm modern daylight office lighting (physical units, tight shadow frustum) */}
      <hemisphereLight args={["#ffffff", "#cbd5e1", 1.25]} />
      <directionalLight
        position={[14, 22, 12]}
        intensity={1.9}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={2}
        shadow-camera-far={55}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-12, 10, -10]} intensity={0.45} color="#e0f2fe" />

      <StaticOfficeFloor />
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
          camera={{ position: [17.5, 15.5, 17.5], fov: 37, near: 0.1, far: 150 }}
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
