import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { AGENT_MAP } from "../store/roster";
import type { ActiveTransfer } from "../store/types";
import { useCompanyStore } from "../store/useCompanyStore";
import type { SharedAssets } from "./sharedAssets";

// Pre-allocated scratch vectors to ensure zero per-frame allocations in useFrame
const scratchPos = new THREE.Vector3();
const scratchLook = new THREE.Vector3();

interface TransferArcProps {
  transfer: ActiveTransfer;
  assets: SharedAssets;
  onComplete: (id: string) => void;
}

function TransferArc({ transfer, assets, onComplete }: TransferArcProps) {
  const cardRef = useRef<THREE.Mesh | null>(null);
  const completedRef = useRef(false);

  const { curve, lineGeometry, lineMaterial, lineObject } = useMemo(() => {
    const fromAgent = AGENT_MAP[transfer.fromId];
    const toAgent = AGENT_MAP[transfer.toId];

    const start = new THREE.Vector3(
      fromAgent?.position[0] ?? 0,
      1.15,
      fromAgent?.position[2] ?? 0,
    );
    const end = new THREE.Vector3(
      toAgent?.position[0] ?? 0,
      1.15,
      toAgent?.position[2] ?? 0,
    );
    const mid = new THREE.Vector3()
      .addVectors(start, end)
      .multiplyScalar(0.5);
    mid.y = 2.6 + Math.min(1.6, start.distanceTo(end) * 0.14);

    const bezier = new THREE.QuadraticBezierCurve3(start, mid, end);
    const points = bezier.getPoints(28);
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({
      color: transfer.color,
      transparent: true,
      opacity: 0.85,
    });
    const line = new THREE.Line(geo, mat);

    return {
      curve: bezier,
      lineGeometry: geo,
      lineMaterial: mat,
      lineObject: line,
    };
  }, [transfer.fromId, transfer.toId, transfer.color]);

  // Explicitly dispose temporary line geometry & material on unmount
  useEffect(() => {
    return () => {
      lineGeometry.dispose();
      lineMaterial.dispose();
    };
  }, [lineGeometry, lineMaterial]);

  useFrame(() => {
    if (completedRef.current) return;

    const elapsed = performance.now() - transfer.startedAt;
    const travelT = Math.min(1, elapsed / transfer.durationMs);

    const card = cardRef.current;
    if (card) {
      if (travelT < 1) {
        card.visible = true;
        curve.getPoint(travelT, scratchPos);
        card.position.copy(scratchPos);
        curve.getPoint(Math.min(1, travelT + 0.03), scratchLook);
        card.lookAt(scratchLook);
      } else {
        card.visible = false;
      }
    }

    if (elapsed >= transfer.durationMs) {
      const fadeElapsed = elapsed - transfer.durationMs;
      const fadeProgress = Math.min(1, fadeElapsed / transfer.fadeOutMs);
      lineMaterial.opacity = 0.85 * (1 - fadeProgress);

      if (fadeProgress >= 1) {
        completedRef.current = true;
        onComplete(transfer.id);
      }
    }
  });

  return (
    <group>
      {/* Use <primitive> with THREE.Line to avoid R3F commitUpdate threeLine validation bug */}
      <primitive object={lineObject} />
      <mesh
        ref={cardRef}
        geometry={assets.geometries.taskCard}
        material={assets.sharedMaterials.taskCard}
        castShadow
      />
    </group>
  );
}

interface TaskFlowsProps {
  assets: SharedAssets;
}

export function TaskFlows({ assets }: TaskFlowsProps) {
  const activeTransfers = useCompanyStore((s) => s.activeTransfers);
  const pruneTransfer = useCompanyStore((s) => s.pruneTransfer);

  return (
    <group>
      {activeTransfers.map((transfer) => (
        <TransferArc
          key={transfer.id}
          transfer={transfer}
          assets={assets}
          onComplete={pruneTransfer}
        />
      ))}
    </group>
  );
}
