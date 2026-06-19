"use client";

import { Canvas, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { useEffect } from "react";
import { Vector3, type Camera } from "three";

import { CameraRig } from "@/components/editor/CameraRig";
import { GridFloor } from "@/components/editor/GridFloor";
import { ViewportBackground } from "@/components/editor/ViewportBackground";
import { ViewportLighting } from "@/components/editor/ViewportLighting";
import { VoxelRenderer, type VoxelHoverPreview, type VoxelPointerHit } from "@/components/editor/VoxelRenderer";
import { sampleScene } from "@/core/scene/sampleScene";
import type { Vec3, ViewportBackgroundPreset, ViewportLightingPreset, ViewportRenderSettings, VoxelScene } from "@/core/scene/sceneTypes";

export type { VoxelPointerHit } from "@/components/editor/VoxelRenderer";
export type { VoxelHoverPreview } from "@/components/editor/VoxelRenderer";

export type ViewAxisMove = {
  axis: "x" | "y" | "z";
  offset: Vec3;
};

type VoxelCanvasProps = {
  scene?: VoxelScene;
  selectedObjectId?: string;
  selectedComponentId?: string;
  selectedVoxelId?: string;
  focusObjectId?: string;
  focusComponentId?: string;
  focusVoxelId?: string;
  hoverPreview?: VoxelHoverPreview;
  hiddenObjectIds?: string[];
  showGrid?: boolean;
  showBounds?: boolean;
  displayMode?: "lit" | "solid" | "studio";
  renderSettings?: ViewportRenderSettings;
  onMoveWheel?: (move: ViewAxisMove) => void;
  onVoxelPointerDown?: (hit: VoxelPointerHit) => void;
  onVoxelPointerOver?: (hit: VoxelPointerHit) => void;
  onVoxelPointerOut?: () => void;
  onGridPointerDown?: (position: Vec3) => void;
  onObjectPointerDown?: (objectId: string) => void;
  onComponentPointerDown?: (objectId: string, componentId: string) => void;
};

export function VoxelCanvas({
  scene = sampleScene,
  selectedObjectId,
  selectedComponentId,
  selectedVoxelId,
  focusObjectId,
  focusComponentId,
  focusVoxelId,
  hoverPreview,
  hiddenObjectIds = [],
  showGrid = true,
  showBounds = false,
  displayMode = "lit",
  renderSettings,
  onMoveWheel,
  onVoxelPointerDown,
  onVoxelPointerOver,
  onVoxelPointerOut,
  onGridPointerDown,
  onObjectPointerDown,
  onComponentPointerDown,
}: VoxelCanvasProps) {
  const renderMode = renderSettings?.renderMode ?? displayMode;
  const background = renderSettings?.background ?? getDefaultBackground(renderMode);
  const lighting = renderSettings?.lighting ?? getDefaultLighting(renderMode);
  const shadowsEnabled = renderSettings?.shadowsEnabled ?? lighting !== "off";

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", minHeight: 360, background: getFallbackBackground(background) }}>
      <Canvas shadows={shadowsEnabled} camera={{ position: [28, 22, 30], fov: 42, near: 0.1, far: 1000 }}>
        <ViewportBackground preset={background} />
        <ViewportLighting
          ambientIntensity={renderSettings?.ambientIntensity}
          preset={lighting}
          shadowsEnabled={shadowsEnabled}
          sunDirection={renderSettings?.sunDirection}
          sunIntensity={renderSettings?.sunIntensity}
        />
        {showGrid ? <GridFloor worldSize={scene.world.size} /> : null}
        <VoxelRenderer
          displayMode={renderMode}
          scene={scene}
          hoverPreview={hoverPreview}
          hiddenObjectIds={hiddenObjectIds}
          showBounds={showBounds}
          onVoxelPointerDown={onVoxelPointerDown}
          onVoxelPointerOver={onVoxelPointerOver}
          onVoxelPointerOut={onVoxelPointerOut}
          onObjectPointerDown={onObjectPointerDown}
          onComponentPointerDown={onComponentPointerDown}
        />
        <ViewportWheelInput onMoveWheel={onMoveWheel} />
        {onGridPointerDown ? (
          <GridPointerPlane onGridPointerDown={onGridPointerDown} worldSize={scene.world.size} />
        ) : null}
        <CameraRig
          enableZoom={!onMoveWheel}
          focusComponentId={focusComponentId ?? selectedComponentId}
          focusObjectId={focusObjectId ?? selectedObjectId}
          focusVoxelId={focusVoxelId ?? selectedVoxelId}
          scene={scene}
        />
      </Canvas>
    </div>
  );
}

function GridPointerPlane({
  onGridPointerDown,
  worldSize,
}: {
  onGridPointerDown: (position: Vec3) => void;
  worldSize: Vec3;
}) {
  const [width, , depth] = worldSize;

  function handlePointerDown(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation();
    const x = Math.floor(event.point.x);
    const z = Math.floor(event.point.z);

    if (x < 0 || x >= width || z < 0 || z >= depth) {
      return;
    }

    onGridPointerDown([x, 0, z]);
  }

  return (
    <mesh
      onPointerDown={handlePointerDown}
      position={[width / 2, 0.06, depth / 2]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <planeGeometry args={[width, depth]} />
      <meshBasicMaterial transparent opacity={0} />
    </mesh>
  );
}

function ViewportWheelInput({ onMoveWheel }: { onMoveWheel?: (move: ViewAxisMove) => void }) {
  const { camera, gl } = useThree();

  useEffect(() => {
    if (!onMoveWheel) {
      return;
    }

    const handleMoveWheel = onMoveWheel;
    const canvas = gl.domElement;

    function handleWheel(event: WheelEvent) {
      if (event.deltaY === 0 || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }

      event.preventDefault();
      handleMoveWheel(getCameraAxisMove(camera, event.deltaY < 0 ? 1 : -1));
    }

    canvas.addEventListener("wheel", handleWheel, { passive: false });

    return () => {
      canvas.removeEventListener("wheel", handleWheel);
    };
  }, [camera, gl, onMoveWheel]);

  return null;
}

function getCameraAxisMove(camera: Camera, scrollDirection: 1 | -1): ViewAxisMove {
  const direction = new Vector3();
  camera.getWorldDirection(direction);

  const axisValues = [direction.x, direction.y, direction.z] as const;
  const axisIndex = axisValues.reduce((bestIndex, value, index) =>
    Math.abs(value) > Math.abs(axisValues[bestIndex]) ? index : bestIndex
  , 0);
  const axis = (["x", "y", "z"] as const)[axisIndex];
  const sign = axisValues[axisIndex] >= 0 ? 1 : -1;
  const offset: Vec3 = [0, 0, 0];
  offset[axisIndex] = sign * scrollDirection;

  return { axis, offset };
}

function getDefaultBackground(displayMode: "lit" | "solid" | "studio"): ViewportBackgroundPreset {
  if (displayMode === "studio") {
    return "studio";
  }

  return "dark";
}

function getDefaultLighting(displayMode: "lit" | "solid" | "studio"): ViewportLightingPreset {
  if (displayMode === "solid") {
    return "off";
  }

  if (displayMode === "studio") {
    return "studio";
  }

  return "editor";
}

function getFallbackBackground(background: ViewportBackgroundPreset) {
  if (background === "slate") {
    return "#121824";
  }

  if (background === "sky") {
    return "#8fbde8";
  }

  if (background === "studio") {
    return "#18171d";
  }

  return "#090c11";
}
