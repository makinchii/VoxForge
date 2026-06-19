import type { AIPatchProposal } from "@/core/patches/patchTypes";

export const demoJapaneseDarkRoofPatch: AIPatchProposal = {
  type: "scene_patch",
  patchId: "patch_demo_japanese_dark_roof",
  baseSceneId: "scene_sample",
  baseSceneRevision: 1,
  summary: "Replace the selected roof with a darker Japanese-inspired curved roof.",
  scope: "selected_component_only",
  operations: [
    {
      operationId: "op_replace_roof",
      type: "replace_component_with_template",
      objectId: "house_1",
      componentId: "house_1_roof",
      expectedTargetVersion: 1,
      templateId: "tpl_roof_japanese_curved",
      materialOverrides: { primary_roof: "mat_roof_dark" },
      reason: "The user asked for a Japanese-inspired roof style on the selected roof.",
    },
    {
      operationId: "op_recolor_roof_dark",
      type: "recolor_component",
      objectId: "house_1",
      componentId: "house_1_roof",
      expectedTargetVersion: 1,
      toMaterialId: "mat_roof_dark",
      reason: "The user asked for a darker roof.",
    },
  ],
  safety: {
    touchesOnlyAllowedScope: true,
    destructiveChange: true,
    requiresUserConfirmation: true,
  },
};

export const demoWindowGlowPatch: AIPatchProposal = {
  type: "scene_patch",
  patchId: "patch_demo_window_glow",
  baseSceneId: "scene_sample",
  baseSceneRevision: 1,
  summary: "Add two warm glowing voxels to the selected window component.",
  scope: "selected_component_only",
  operations: [
    {
      operationId: "op_add_window_glow",
      type: "add_voxels",
      objectId: "house_1",
      componentId: "house_1_windows",
      expectedTargetVersion: 1,
      voxels: [
        { voxelId: "window_glow_1", position: [18, 4, 16], materialId: "mat_window_glow" },
        { voxelId: "window_glow_2", position: [24, 4, 16], materialId: "mat_window_glow" },
      ],
      reason: "Adds small detail voxels without replacing the window component.",
    },
  ],
  safety: {
    touchesOnlyAllowedScope: true,
    destructiveChange: false,
    requiresUserConfirmation: false,
  },
};

export const demoAddTreePatch: AIPatchProposal = {
  type: "scene_patch",
  patchId: "patch_demo_add_tree",
  baseSceneId: "scene_sample",
  baseSceneRevision: 1,
  summary: "Add a small oak tree near the sample house.",
  scope: "create_new_object_only",
  operations: [
    {
      operationId: "op_create_tree",
      type: "create_object",
      templateId: "tpl_tree_oak_small",
      newObjectId: "tree_1",
      name: "Small Oak Tree",
      transform: {
        position: [10, 0, 22],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      reason: "Adds a separate scene object without changing existing user work.",
    },
  ],
  safety: {
    touchesOnlyAllowedScope: true,
    destructiveChange: false,
    requiresUserConfirmation: false,
  },
};
