import { useEffect, useRef, type RefObject } from "react";
import { Html } from "@react-three/drei";
import type * as THREE from "three";
import { DEPARTMENTS } from "../store/roster";
import { useCompanyStore } from "../store/useCompanyStore";
import type { SharedAssets } from "./sharedAssets";

interface DepartmentZonesProps {
  assets: SharedAssets;
  portalRef: RefObject<HTMLDivElement | null>;
}

const WALL_HEIGHT = 1.95;
const LOWER_WALL_HEIGHT = 0.62;
const GLASS_HEIGHT = WALL_HEIGHT - LOWER_WALL_HEIGHT;
const WALL_THICKNESS = 0.08;
const DOOR_WIDTH = 1.5;

export function DepartmentZones({ assets, portalRef }: DepartmentZonesProps) {
  const groupRef = useRef<THREE.Group | null>(null);
  const selectedDepartment = useCompanyStore((s) => s.selectedDepartment);
  const selectDepartment = useCompanyStore((s) => s.selectDepartment);

  // Freeze static room geometry matrices once after mount for 60fps performance
  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    group.traverse((obj) => {
      if (obj !== group) {
        obj.updateMatrix();
        obj.matrixAutoUpdate = false;
      }
    });
  }, []);

  return (
    <group ref={groupRef}>
      {DEPARTMENTS.map((dept) => {
        const [w, d] = dept.size;
        const frontSegmentW = Math.max(0.6, (w - DOOR_WIDTH) / 2);
        const isSelected = selectedDepartment === dept.id;

        return (
          <group
            key={dept.id}
            position={dept.center}
            rotation={[0, dept.rotationY, 0]}
          >
            {/* Room carpeted floor slab */}
            <mesh position={[0, 0.025, 0]} receiveShadow>
              <boxGeometry args={[w, 0.05, d]} />
              <meshStandardMaterial
                color={dept.floorColor}
                roughness={0.88}
                metalness={0.01}
              />
            </mesh>

            {/* === BACK WALL (solid lower + sleek tinted glass upper + color header) === */}
            <mesh
              position={[0, LOWER_WALL_HEIGHT / 2 + 0.04, -d / 2 + WALL_THICKNESS / 2]}
              material={assets.sharedMaterials.roomWallSolid}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[w, LOWER_WALL_HEIGHT, WALL_THICKNESS]} />
            </mesh>
            <mesh
              position={[0, LOWER_WALL_HEIGHT + GLASS_HEIGHT / 2 + 0.04, -d / 2 + WALL_THICKNESS / 2]}
              material={assets.sharedMaterials.roomGlass}
            >
              <boxGeometry args={[w - 0.14, GLASS_HEIGHT - 0.06, 0.03]} />
            </mesh>
            {/* Top color accent beam on back wall */}
            <mesh position={[0, WALL_HEIGHT + 0.06, -d / 2 + WALL_THICKNESS / 2]}>
              <boxGeometry args={[w + 0.04, 0.08, 0.1]} />
              <meshStandardMaterial color={dept.color} roughness={0.42} />
            </mesh>

            {/* === LEFT & RIGHT GLASS PARTITION WALLS === */}
            {[-1, 1].map((side) => {
              const xPos = side * (w / 2 - WALL_THICKNESS / 2);
              return (
                <group key={side}>
                  {/* Lower solid wainscoting */}
                  <mesh
                    position={[xPos, LOWER_WALL_HEIGHT / 2 + 0.04, 0]}
                    material={assets.sharedMaterials.roomWallSolid}
                    castShadow
                    receiveShadow
                  >
                    <boxGeometry args={[WALL_THICKNESS, LOWER_WALL_HEIGHT, d]} />
                  </mesh>
                  {/* Upper glass panel */}
                  <mesh
                    position={[xPos, LOWER_WALL_HEIGHT + GLASS_HEIGHT / 2 + 0.04, 0]}
                    material={assets.sharedMaterials.roomGlass}
                  >
                    <boxGeometry args={[0.03, GLASS_HEIGHT - 0.06, d - 0.16]} />
                  </mesh>
                  {/* Top aluminum frame rail */}
                  <mesh
                    position={[xPos, WALL_HEIGHT + 0.04, 0]}
                    material={assets.sharedMaterials.roomFrameAluminum}
                  >
                    <boxGeometry args={[0.08, 0.06, d]} />
                  </mesh>
                  {/* Corner vertical mullions */}
                  <mesh
                    position={[xPos, WALL_HEIGHT / 2 + 0.04, -d / 2 + 0.04]}
                    material={assets.sharedMaterials.roomFrameAluminum}
                  >
                    <boxGeometry args={[0.09, WALL_HEIGHT, 0.09]} />
                  </mesh>
                  <mesh
                    position={[xPos, WALL_HEIGHT / 2 + 0.04, d / 2 - 0.04]}
                    material={assets.sharedMaterials.roomFrameAluminum}
                  >
                    <boxGeometry args={[0.09, WALL_HEIGHT, 0.09]} />
                  </mesh>
                </group>
              );
            })}

            {/* === FRONT GLASS WALL WITH CENTER OPEN DOORWAY === */}
            {[-1, 1].map((side) => {
              const segCenterX = side * (w / 2 - frontSegmentW / 2);
              const doorPostX = side * (DOOR_WIDTH / 2);
              return (
                <group key={`front-${side}`}>
                  <mesh
                    position={[segCenterX, LOWER_WALL_HEIGHT / 2 + 0.04, d / 2 - WALL_THICKNESS / 2]}
                    material={assets.sharedMaterials.roomWallSolid}
                    castShadow
                    receiveShadow
                  >
                    <boxGeometry args={[frontSegmentW, LOWER_WALL_HEIGHT, WALL_THICKNESS]} />
                  </mesh>
                  <mesh
                    position={[
                      segCenterX,
                      LOWER_WALL_HEIGHT + GLASS_HEIGHT / 2 + 0.04,
                      d / 2 - WALL_THICKNESS / 2,
                    ]}
                    material={assets.sharedMaterials.roomGlass}
                  >
                    <boxGeometry args={[frontSegmentW - 0.1, GLASS_HEIGHT - 0.06, 0.03]} />
                  </mesh>
                  {/* Doorframe vertical post */}
                  <mesh
                    position={[doorPostX, WALL_HEIGHT / 2 + 0.04, d / 2 - 0.04]}
                    material={assets.sharedMaterials.roomFrameAluminum}
                  >
                    <boxGeometry args={[0.08, WALL_HEIGHT, 0.09]} />
                  </mesh>
                </group>
              );
            })}

            {/* Doorway overhead header beam with department color */}
            <mesh position={[0, WALL_HEIGHT + 0.06, d / 2 - WALL_THICKNESS / 2]}>
              <boxGeometry args={[w + 0.04, 0.09, 0.1]} />
              <meshStandardMaterial color={dept.color} roughness={0.4} />
            </mesh>

            {/* Entrance threshold mat */}
            <mesh
              position={[0, 0.052, d / 2 - 0.02]}
              material={assets.sharedMaterials.roomDoorMat}
            >
              <boxGeometry args={[DOOR_WIDTH - 0.1, 0.012, 0.34]} />
            </mesh>

            {/* Potted office plant in back corner of each private room */}
            <group position={[w / 2 - 0.4, 0.05, -d / 2 + 0.4]}>
              <mesh
                position={[0, 0.18, 0]}
                geometry={assets.geometries.plantPot}
                material={assets.sharedMaterials.plantPot}
                castShadow
                receiveShadow
              />
              <mesh
                position={[0, 0.5, 0]}
                geometry={assets.geometries.plantFoliage}
                material={assets.sharedMaterials.plantLeaf}
                castShadow
              />
            </group>

            {/* Clickable Vietnamese room signboard above entrance */}
            <Html
              portal={portalRef as RefObject<HTMLElement>}
              position={[0, WALL_HEIGHT + 0.32, d / 2]}
              center
              distanceFactor={20}
            >
              <button
                type="button"
                className={`zone-label zone-label--interactive ${
                  isSelected ? "zone-label--selected" : ""
                }`}
                onClick={() => selectDepartment(dept.id)}
              >
                <span
                  className="zone-label__dot"
                  style={{ backgroundColor: dept.color }}
                />
                <span>{dept.labelVi}</span>
              </button>
            </Html>
          </group>
        );
      })}
    </group>
  );
}
