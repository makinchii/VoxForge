import { defaultMaterials } from "@/core/materials/defaultMaterials";
import type { VoxelScene } from "@/core/scene/sceneTypes";
import { createGroundPatchObject, createSimpleHouseObject, createSmallOakTreeObject, createSmallPondObject } from "@/core/templates/basicTemplates";

export const sampleScene: VoxelScene = {
  sceneId: "scene_sample",
  name: "Sample Voxel Workspace",
  revision: 1,
  world: {
    size: [32, 16, 32],
    unit: "voxel",
  },
  palette: defaultMaterials,
  objects: [
    createGroundPatchObject({ transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] } }),
    createSimpleHouseObject({ objectId: "house_1", transform: { position: [9, 0, 8], rotation: [0, 0, 0], scale: [1, 1, 1] } }),
    createSmallOakTreeObject({ objectId: "tree_1", transform: { position: [5, 0, 15], rotation: [0, 0, 0], scale: [1, 1, 1] } }),
    createSmallPondObject({ objectId: "pond_1", transform: { position: [16, 0, 15], rotation: [0, 0, 0], scale: [1, 1, 1] } }),
  ],
};
