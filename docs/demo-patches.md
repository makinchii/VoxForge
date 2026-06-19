# VoxForge Demo Patches

## Purpose

These hardcoded patches give the hackathon demo reliable AI-like behavior before live OpenInfer structured patch generation is complete. They should follow the AI scene contract closely enough that the real model output can replace them later.

Use `Vec3 = [x, y, z]` for coordinates everywhere.

## Demo Patch Rules

- Patches are local fallback data only.
- Patches should be previewed through the same UI path intended for AI proposals.
- Patches should not bypass future validation concepts.
- Patches should reference stable IDs from `docs/template-catalog.md`.
- Patches should target the sample scene's known IDs and versions.

## Expected Sample Scene IDs

- Scene: `scene_sample`
- House object: `house_1`
- Roof component: `house_1_roof`
- Walls component: `house_1_walls`
- Door component: `house_1_door`
- Windows component: `house_1_windows`
- Roof component version: `1`
- Windows component version: `1`

## Patch 1: Japanese Dark Roof

Use when the selected target is `house_1_roof` and the prompt resembles "Make this roof more Japanese-inspired and darker."

```json
{
  "type": "scene_patch",
  "patchId": "patch_demo_japanese_dark_roof",
  "baseSceneId": "scene_sample",
  "baseSceneRevision": 1,
  "summary": "Replace the selected roof with a darker Japanese-inspired curved roof.",
  "scope": "selected_component_only",
  "operations": [
    {
      "operationId": "op_replace_roof",
      "type": "replace_component_with_template",
      "objectId": "house_1",
      "componentId": "house_1_roof",
      "expectedTargetVersion": 1,
      "templateId": "tpl_roof_japanese_curved",
      "materialOverrides": { "primary_roof": "mat_roof_dark" },
      "reason": "The user asked for a Japanese-inspired roof style on the selected roof."
    },
    {
      "operationId": "op_recolor_roof_dark",
      "type": "recolor_component",
      "objectId": "house_1",
      "componentId": "house_1_roof",
      "expectedTargetVersion": 1,
      "toMaterialId": "mat_roof_dark",
      "reason": "The user asked for a darker roof."
    }
  ],
  "safety": {
    "touchesOnlyAllowedScope": true,
    "destructiveChange": true,
    "requiresUserConfirmation": true
  }
}
```

## Patch 2: Add Warm Window Glow

Use when the selected target is `house_1_windows` and the prompt resembles "Add warm glowing windows."

```json
{
  "type": "scene_patch",
  "patchId": "patch_demo_window_glow",
  "baseSceneId": "scene_sample",
  "baseSceneRevision": 1,
  "summary": "Add two warm glowing voxels to the selected window component.",
  "scope": "selected_component_only",
  "operations": [
    {
      "operationId": "op_add_window_glow",
      "type": "add_voxels",
      "objectId": "house_1",
      "componentId": "house_1_windows",
      "expectedTargetVersion": 1,
      "voxels": [
        { "voxelId": "window_glow_1", "position": [18, 4, 16], "materialId": "mat_window_glow" },
        { "voxelId": "window_glow_2", "position": [24, 4, 16], "materialId": "mat_window_glow" }
      ],
      "reason": "Adds small detail voxels without replacing the window component."
    }
  ],
  "safety": {
    "touchesOnlyAllowedScope": true,
    "destructiveChange": false,
    "requiresUserConfirmation": false
  }
}
```

## Patch 3: Add Small Oak Tree

Use when no object is selected and the prompt resembles "Add a small tree near the house."

```json
{
  "type": "scene_patch",
  "patchId": "patch_demo_add_tree",
  "baseSceneId": "scene_sample",
  "baseSceneRevision": 1,
  "summary": "Add a small oak tree near the sample house.",
  "scope": "create_new_object_only",
  "operations": [
    {
      "operationId": "op_create_tree",
      "type": "create_object",
      "templateId": "tpl_tree_oak_small",
      "newObjectId": "tree_1",
      "name": "Small Oak Tree",
      "transform": {
        "position": [10, 0, 22],
        "rotation": [0, 0, 0],
        "scale": [1, 1, 1]
      },
      "reason": "Adds a separate scene object without changing existing user work."
    }
  ],
  "safety": {
    "touchesOnlyAllowedScope": true,
    "destructiveChange": false,
    "requiresUserConfirmation": false
  }
}
```

## MVP Behavior

The first implementation can match prompts with simple keyword checks and show one of these patches in the Patch Preview panel. Applying these patches can remain visual-only or limited to safe local sample-scene mutations, depending on sprint time.

Do not build a full patch executor until the editor shell, canvas, sample scene, AI panel, and OpenInfer streaming route are working.
