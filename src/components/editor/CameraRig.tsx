"use client";

import { OrbitControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect } from "react";

import { getSceneBounds } from "@/core/scene/sceneUtils";
import type { Vec3, VoxelScene } from "@/core/scene/sceneTypes";

function getCenter(min: Vec3, max: Vec3): Vec3 {
  return [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
}

type CameraRigProps = {
  scene: VoxelScene;
};

export function CameraRig({ scene }: CameraRigProps) {
  const { camera } = useThree();
  const bounds = getSceneBounds(scene);
  const target = getCenter(bounds.min, bounds.max);

  useEffect(() => {
    camera.position.set(target[0] + 16, target[1] + 14, target[2] + 18);
    camera.lookAt(target[0], target[1], target[2]);
    camera.updateProjectionMatrix();
  }, [camera, target]);

  return (
    <OrbitControls
      makeDefault
      target={target}
      enableDamping
      dampingFactor={0.08}
      maxDistance={80}
      minDistance={8}
      screenSpacePanning={false}
    />
  );
}
