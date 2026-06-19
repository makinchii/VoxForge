import type { Bounds, Vec3, VoxelScene } from "@/core/scene/sceneTypes";

export function getSceneObjectCount(scene: VoxelScene): number {
  return scene.objects.length;
}

export function getSceneComponentCount(scene: VoxelScene): number {
  return scene.objects.reduce((count, object) => count + object.components.length, 0);
}

export function getSceneVoxelCount(scene: VoxelScene): number {
  return scene.objects.reduce(
    (objectTotal, object) => objectTotal + object.components.reduce((componentTotal, component) => componentTotal + component.voxels.length, 0),
    0,
  );
}

export function getMaterialColor(scene: VoxelScene, materialId: string): string {
  return scene.palette.find((material) => material.materialId === materialId)?.color ?? "#ff4fd8";
}

export function getSceneBounds(scene: VoxelScene): Bounds {
  const positions: Vec3[] = [];

  for (const object of scene.objects) {
    const [objectX, objectY, objectZ] = object.transform.position;

    for (const component of object.components) {
      for (const voxel of component.voxels) {
        positions.push([
          objectX + voxel.position[0],
          objectY + voxel.position[1],
          objectZ + voxel.position[2],
        ]);
      }
    }
  }

  if (positions.length === 0) {
    return { min: [0, 0, 0], max: [0, 0, 0] };
  }

  const xs = positions.map((position) => position[0]);
  const ys = positions.map((position) => position[1]);
  const zs = positions.map((position) => position[2]);

  return {
    min: [Math.min(...xs), Math.min(...ys), Math.min(...zs)],
    max: [Math.max(...xs), Math.max(...ys), Math.max(...zs)],
  };
}
