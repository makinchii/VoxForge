"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Vector3 } from "three";

import { getSceneBounds } from "@/core/scene/sceneUtils";
import type { Vec3, VoxelScene } from "@/core/scene/sceneTypes";

function getCenter(min: Vec3, max: Vec3): Vec3 {
  return [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
}

type CameraRigProps = {
  enableZoom?: boolean;
  scene: VoxelScene;
};

const movementKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyR", "KeyD"]);
const cameraMoveSpeed = 10;
const worldUp = new Vector3(0, 1, 0);

export function CameraRig({ enableZoom = true, scene }: CameraRigProps) {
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
  }, []);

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
