"use client";

import { Canvas } from "@react-three/fiber";

import { CameraRig } from "@/components/editor/CameraRig";
import { GridFloor } from "@/components/editor/GridFloor";
import { ViewportBackground } from "@/components/editor/ViewportBackground";
import { ViewportLighting } from "@/components/editor/ViewportLighting";
import { VoxelRenderer } from "@/components/editor/VoxelRenderer";
import { sampleScene } from "@/core/scene/sampleScene";
import type { ViewportBackgroundPreset, ViewportLightingPreset, ViewportRenderSettings, VoxelScene } from "@/core/scene/sceneTypes";

type VoxelCanvasProps = {
  scene?: VoxelScene;
  selectedObjectId?: string;
  selectedComponentId?: string;
  hiddenObjectIds?: string[];
  showGrid?: boolean;
  showBounds?: boolean;
  displayMode?: "lit" | "solid" | "studio";
  renderSettings?: ViewportRenderSettings;
  onObjectPointerDown?: (objectId: string) => void;
  onComponentPointerDown?: (objectId: string, componentId: string) => void;
};

export function VoxelCanvas({
  scene = sampleScene,
  selectedObjectId,
  selectedComponentId,
  hiddenObjectIds = [],
  showGrid = true,
  showBounds = false,
  displayMode = "lit",
  renderSettings,
  onObjectPointerDown,
  onComponentPointerDown,
}: VoxelCanvasProps) {
  const renderMode = renderSettings?.renderMode ?? displayMode;
  const background = renderSettings?.background ?? getDefaultBackground(renderMode);
  const lighting = renderSettings?.lighting ?? getDefaultLighting(renderMode);
  const shadowsEnabled = renderSettings?.shadowsEnabled ?? lighting !== "off";

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", minHeight: 360, background: getFallbackBackground(background) }}>
      <Canvas shadows={shadowsEnabled} camera={{ position: [28, 22, 30], fov: 42, near: 0.1, far: 160 }}>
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
          selectedObjectId={selectedObjectId}
          selectedComponentId={selectedComponentId}
          hiddenObjectIds={hiddenObjectIds}
          showBounds={showBounds}
          onObjectPointerDown={onObjectPointerDown}
          onComponentPointerDown={onComponentPointerDown}
        />
        <CameraRig scene={scene} />
      </Canvas>
    </div>
  );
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
