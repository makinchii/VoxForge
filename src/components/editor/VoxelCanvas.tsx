"use client";

import { Canvas } from "@react-three/fiber";

import { CameraRig } from "@/components/editor/CameraRig";
import { GridFloor } from "@/components/editor/GridFloor";
import { ViewportHud } from "@/components/editor/ViewportHud";
import { VoxelRenderer } from "@/components/editor/VoxelRenderer";
import { sampleScene } from "@/core/scene/sampleScene";
import type { VoxelScene } from "@/core/scene/sceneTypes";

type VoxelCanvasProps = {
  scene?: VoxelScene;
  selectedObjectId?: string;
  selectedComponentId?: string;
  hiddenObjectIds?: string[];
  showGrid?: boolean;
  showBounds?: boolean;
  displayMode?: "lit" | "solid";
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
  onObjectPointerDown,
  onComponentPointerDown,
}: VoxelCanvasProps) {
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", minHeight: 360, background: "#090c11" }}>
      <Canvas shadows camera={{ position: [28, 22, 30], fov: 42, near: 0.1, far: 160 }}>
        <color attach="background" args={["#090c11"]} />
        <ambientLight intensity={0.65} />
        <directionalLight position={[18, 28, 16]} intensity={1.45} castShadow />
        {showGrid ? <GridFloor worldSize={scene.world.size} /> : null}
        <VoxelRenderer
          scene={scene}
          selectedObjectId={selectedObjectId}
          selectedComponentId={selectedComponentId}
          hiddenObjectIds={hiddenObjectIds}
          showBounds={showBounds}
          displayMode={displayMode}
          onObjectPointerDown={onObjectPointerDown}
          onComponentPointerDown={onComponentPointerDown}
        />
        <CameraRig scene={scene} />
      </Canvas>
      <ViewportHud scene={scene} />
    </div>
  );
}
