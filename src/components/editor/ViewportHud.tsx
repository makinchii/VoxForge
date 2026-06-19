import { getSceneObjectCount, getSceneVoxelCount } from "@/core/scene/sceneUtils";
import type { VoxelScene } from "@/core/scene/sceneTypes";

type ViewportHudProps = {
  scene: VoxelScene;
};

export function ViewportHud({ scene }: ViewportHudProps) {
  return (
    <div
      aria-label="Viewport status"
      style={{
        position: "absolute",
        top: 12,
        left: 12,
        pointerEvents: "none",
        border: "1px solid rgba(148, 163, 184, 0.22)",
        borderRadius: 10,
        background: "rgba(9, 12, 17, 0.72)",
        color: "#d9e2ec",
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
        fontSize: 12,
        lineHeight: 1.45,
        padding: "10px 12px",
        boxShadow: "0 12px 32px rgba(0, 0, 0, 0.3)",
        backdropFilter: "blur(10px)",
      }}
    >
      <div style={{ color: "#ffffff", fontWeight: 700 }}>{scene.name}</div>
      <div>Revision {scene.revision}</div>
      <div>{getSceneObjectCount(scene)} objects</div>
      <div>{getSceneVoxelCount(scene)} voxels</div>
      <div style={{ color: "#8fb3ff" }}>Orbit View</div>
    </div>
  );
}
