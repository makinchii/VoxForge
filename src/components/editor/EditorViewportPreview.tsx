import { VoxelCanvas } from "@/components/editor/VoxelCanvas";
import { sampleScene } from "@/core/scene/sampleScene";

export function EditorViewportPreview() {
  return (
    <section style={{ width: "100%", height: "min(72vh, 720px)", overflow: "hidden", borderRadius: 16 }}>
      <VoxelCanvas scene={sampleScene} />
    </section>
  );
}
