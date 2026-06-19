"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Vector3, type Camera } from "three";

import { getSceneBounds } from "@/core/scene/sceneUtils";
import type { Vec3, VoxelScene } from "@/core/scene/sceneTypes";

function getCenter(min: Vec3, max: Vec3): Vec3 {
  return [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
}

type CameraRigProps = {
  enableZoom?: boolean;
  focusObjectId?: string;
  focusComponentId?: string;
  focusVoxelId?: string;
  scene: VoxelScene;
};

const movementKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyR", "KeyD"]);
const cameraMoveSpeed = 10;
const worldUp = new Vector3(0, 1, 0);

export function CameraRig({ enableZoom = true, focusObjectId, focusComponentId, focusVoxelId, scene }: CameraRigProps) {
  const { camera } = useThree();
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const pressedKeys = useRef(new Set<string>());
  const [target] = useState<Vec3>(() => {
    const bounds = getSceneBounds(scene);
    return getCenter(bounds.min, bounds.max);
  });
  const [targetX, targetY, targetZ] = target;

  useEffect(() => {
    camera.position.set(targetX + 16, targetY + 14, targetZ + 18);
    camera.lookAt(targetX, targetY, targetZ);
    camera.updateProjectionMatrix();
    controlsRef.current?.target.set(targetX, targetY, targetZ);
    controlsRef.current?.update();
  }, [camera, targetX, targetY, targetZ]);

  useEffect(() => {
    const activeKeys = pressedKeys.current;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.code === "KeyF" && !isEditableTarget(event.target) && !hasShortcutModifier(event)) {
        event.preventDefault();
        frameFocus(camera, controlsRef.current, scene, focusObjectId, focusComponentId, focusVoxelId);
        return;
      }

      if (!movementKeys.has(event.code) || isEditableTarget(event.target) || hasShortcutModifier(event)) {
        return;
      }

      event.preventDefault();
      activeKeys.add(event.code);
    }

    function handleKeyUp(event: KeyboardEvent) {
      if (!movementKeys.has(event.code)) {
        return;
      }

      if (!hasShortcutModifier(event)) {
        event.preventDefault();
      }

      activeKeys.delete(event.code);
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      activeKeys.clear();
    };
  }, [camera, focusComponentId, focusObjectId, focusVoxelId, scene]);

  useFrame((_, delta) => {
    if (pressedKeys.current.size === 0) {
      return;
    }

    const forward = new Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;

    if (forward.lengthSq() === 0) {
      return;
    }

    forward.normalize();
    const right = forward.clone().cross(worldUp).normalize();
    const movement = new Vector3();

    if (pressedKeys.current.has("KeyW")) {
      movement.add(forward);
    }

    if (pressedKeys.current.has("KeyS")) {
      movement.sub(forward);
    }

    if (pressedKeys.current.has("KeyA")) {
      movement.sub(right);
    }

    if (pressedKeys.current.has("KeyR") || pressedKeys.current.has("KeyD")) {
      movement.add(right);
    }

    if (movement.lengthSq() === 0) {
      return;
    }

    movement.normalize().multiplyScalar(cameraMoveSpeed * delta);
    camera.position.add(movement);
    controlsRef.current?.target.add(movement);
    controlsRef.current?.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={target}
      enableDamping
      enableZoom={enableZoom}
      dampingFactor={0.08}
      minDistance={0.1}
      screenSpacePanning={false}
    />
  );
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tagName = target.tagName.toLowerCase();

  return tagName === "input" || tagName === "textarea" || tagName === "select" || target.isContentEditable;
}

function hasShortcutModifier(event: KeyboardEvent): boolean {
  return event.altKey || event.ctrlKey || event.metaKey;
}

function frameFocus(
  camera: Camera,
  controls: ComponentRef<typeof OrbitControls> | null,
  scene: VoxelScene,
  focusObjectId?: string,
  focusComponentId?: string,
  focusVoxelId?: string,
) {
  const bounds = getFocusBounds(scene, focusObjectId, focusComponentId, focusVoxelId) ?? getSceneBounds(scene);
  const center = getCenter(bounds.min, bounds.max);
  const target = controls?.target ?? new Vector3(center[0], center[1], center[2]);
  const offset = camera.position.clone().sub(target);
  const distance = Math.max(offset.length(), getBoundsRadius(bounds) * 2.8, 4);

  if (offset.lengthSq() === 0) {
    offset.set(16, 14, 18);
  }

  offset.normalize().multiplyScalar(distance);
  camera.position.set(center[0] + offset.x, center[1] + offset.y, center[2] + offset.z);
  camera.lookAt(center[0], center[1], center[2]);
  controls?.target.set(center[0], center[1], center[2]);
  controls?.update();
}

function getFocusBounds(scene: VoxelScene, objectId?: string, componentId?: string, voxelId?: string) {
  const object = objectId ? scene.objects.find((currentObject) => currentObject.objectId === objectId) : undefined;

  if (!object) {
    return null;
  }

  const objectPosition = object.transform.position;
  const components = componentId
    ? object.components.filter((component) => component.componentId === componentId)
    : object.components;
  const positions: Vec3[] = [];

  for (const component of components) {
    const voxels = voxelId ? component.voxels.filter((voxel) => voxel.voxelId === voxelId) : component.voxels;

    for (const voxel of voxels) {
      positions.push([
        objectPosition[0] + voxel.position[0],
        objectPosition[1] + voxel.position[1],
        objectPosition[2] + voxel.position[2],
      ]);
    }
  }

  if (positions.length === 0) {
    return null;
  }

  const xs = positions.map((position) => position[0]);
  const ys = positions.map((position) => position[1]);
  const zs = positions.map((position) => position[2]);

  return {
    min: [Math.min(...xs), Math.min(...ys), Math.min(...zs)] as Vec3,
    max: [Math.max(...xs) + 1, Math.max(...ys) + 1, Math.max(...zs) + 1] as Vec3,
  };
}

function getBoundsRadius(bounds: { min: Vec3; max: Vec3 }): number {
  const size = [bounds.max[0] - bounds.min[0], bounds.max[1] - bounds.min[1], bounds.max[2] - bounds.min[2]];

  return Math.max(size[0], size[1], size[2], 1);
}
