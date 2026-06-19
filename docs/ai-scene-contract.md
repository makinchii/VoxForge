# VoxForge AI Scene Contract

## 1. Purpose

The AI interacts with the voxel workspace by proposing structured patches, not by directly mutating the scene. The human owns the committed project state, while the AI works through scoped, previewable scene changes.

This contract exists to prevent overwriting user work, support Plan Mode and Build Mode, allow undo/redo, and make different models usable through the same interface.

Core rule:

> The project stores the truth. The model receives context. The model returns a patch. The app validates and applies.

## 2. Core Concepts

- Project: the top-level saved VoxForge document, including settings, palettes, assets, scenes, history, and AI proposal records.
- Scene: one editable voxel workspace inside a project.
- Scene graph: the semantic hierarchy of objects, components, and voxels in a scene.
- Object: a named scene entity such as a house, tree, character, prop, or terrain piece.
- Component: a semantic part of an object, such as a roof, wall, door, window, trunk, or leaves.
- Voxel: the smallest editable cube unit, usually owned by a component.
- Material: a reusable color/surface definition referenced by voxels or operations.
- Selection: the user's current target, such as a scene, object, component, region, or voxel.
- Scope: the permission boundary for an AI edit.
- Operation: one validated action that can change the scene.
- Patch: an ordered list of operations proposed against a specific scene revision.
- Proposal: a model-produced patch plus summary and safety metadata shown to the user.
- Revision: a monotonically increasing scene state number used for stale patch detection.
- Version: a per-object or per-component number used for conflict detection.
- Plan Mode: AI proposes a patch for preview; the user must accept before mutation.
- Build Mode: AI proposes a patch that may be applied immediately only after validation.

Relationship: the project stores scenes. Each scene has a scene graph. The user selection determines the edit target. Scope constrains what the model may affect. The model receives a compact scene summary plus selected target detail, then returns a patch. The validator checks the patch before the executor previews or applies it. Accepted operations create a new revision and history entry.

## Coordinate Convention

Implementation-facing VoxForge data should use tuple coordinates:

```ts
type Vec3 = [number, number, number];

type Bounds = {
  min: Vec3;
  max: Vec3;
};

type Transform = {
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
};
```

Coordinate order is always `[x, y, z]`. Use this tuple convention for sample scenes, templates, patches, renderer data, and future database documents. If older source material uses keyed coordinate objects, implementation should convert them to tuple coordinates.

## 3. Project File Format

Local projects should use `.voxforge.json`.

```ts
type VoxForgeProject = {
  version: "0.1";
  projectId: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  settings: ProjectSettings;
  palettes: MaterialPalette[];
  assets: AssetDefinition[];
  scenes: VoxelScene[];
  activeSceneId: string;
  history: ProjectHistoryEntry[];
  ai: {
    proposals: AIPatchProposal[];
    promptHistory: AIPromptRecord[];
    memory: ProjectMemorySummary;
  };
};
```

The first implementation can keep this local-only in memory or as import/export JSON. The structure should remain database-ready so scenes, patches, prompt history, and assets can later be stored separately without changing the AI contract.

## 4. Scene Graph Format

Scenes use an object/component/voxel hierarchy. Objects and components carry semantic IDs, names, types, versions, transforms, and bounds so the AI can make targeted edits without guessing raw coordinates.

```json
{
  "sceneId": "scene_main",
  "name": "Starter Village",
  "revision": 12,
  "world": {
    "size": [64, 32, 64],
    "unit": "voxel"
  },
  "palette": [
    { "materialId": "mat_wall_clay", "name": "Clay Wall", "color": "#b87952" },
    { "materialId": "mat_roof_red", "name": "Red Roof", "color": "#8b2f2f" },
    { "materialId": "mat_roof_dark", "name": "Dark Roof", "color": "#2f2630" },
    { "materialId": "mat_window_glow", "name": "Warm Window Glow", "color": "#ffd27a" }
  ],
  "objects": [
    {
      "objectId": "house_1",
      "name": "House 1",
      "type": "building.house",
      "version": 4,
      "transform": {
        "position": [20, 0, 20],
        "rotation": [0, 0, 0],
        "scale": [1, 1, 1]
      },
      "components": [
        {
          "componentId": "house_1_roof",
          "name": "Roof",
          "type": "roof.gable",
          "version": 3,
          "bounds": { "min": [16, 8, 16], "max": [28, 13, 28] },
          "voxels": [
            { "voxelId": "v_roof_001", "position": [16, 8, 16], "materialId": "mat_roof_red" }
          ]
        },
        {
          "componentId": "house_1_walls",
          "name": "Walls",
          "type": "wall.exterior",
          "version": 2,
          "bounds": { "min": [17, 1, 17], "max": [27, 8, 27] },
          "voxels": []
        },
        {
          "componentId": "house_1_door",
          "name": "Door",
          "type": "door.front",
          "version": 1,
          "bounds": { "min": [21, 1, 16], "max": [23, 4, 16] },
          "voxels": []
        },
        {
          "componentId": "house_1_windows",
          "name": "Windows",
          "type": "window.set",
          "version": 2,
          "bounds": { "min": [18, 3, 16], "max": [26, 6, 28] },
          "voxels": []
        }
      ]
    }
  ]
}
```

Semantic components matter because the AI can edit "the roof" or "the windows" instead of guessing raw coordinates. This improves safety, compact prompting, validation, diff previews, and conflict detection.

## 5. Three Scene Representations

### Full scene data

Stored in the project file, renderer, and future database. Contains full voxel arrays.

```json
{
  "sceneId": "scene_main",
  "revision": 12,
  "objects": [
    {
      "objectId": "house_1",
      "version": 4,
      "components": [
        {
          "componentId": "house_1_roof",
          "version": 3,
          "voxels": [
            { "voxelId": "v1", "position": [16, 8, 16], "materialId": "mat_roof_red" },
            { "voxelId": "v2", "position": [17, 8, 16], "materialId": "mat_roof_red" }
          ]
        }
      ]
    }
  ]
}
```

### Compact scene summary

Sent to the model by default. Contains IDs, names, types, transforms, bounds, component versions, object versions, and palette. Avoid sending every voxel unless needed.

```json
{
  "sceneId": "scene_main",
  "revision": 12,
  "world": { "size": [64, 32, 64] },
  "palette": [
    { "materialId": "mat_roof_red", "name": "Red Roof", "color": "#8b2f2f" },
    { "materialId": "mat_roof_dark", "name": "Dark Roof", "color": "#2f2630" }
  ],
  "objects": [
    {
      "objectId": "house_1",
      "name": "House 1",
      "type": "building.house",
      "version": 4,
      "bounds": { "min": [16, 1, 16], "max": [28, 13, 28] },
      "components": [
        { "componentId": "house_1_roof", "name": "Roof", "type": "roof.gable", "version": 3, "bounds": { "min": [16, 8, 16], "max": [28, 13, 28] } },
        { "componentId": "house_1_walls", "name": "Walls", "type": "wall.exterior", "version": 2, "bounds": { "min": [17, 1, 17], "max": [27, 8, 27] } }
      ]
    }
  ]
}
```

### Selected target detail

Sent only when the user selects an object, component, region, or voxel. May include detailed voxel data for the selected target.

```json
{
  "selection": {
    "type": "component",
    "objectId": "house_1",
    "componentId": "house_1_roof"
  },
  "target": {
    "componentId": "house_1_roof",
    "name": "Roof",
    "type": "roof.gable",
    "version": 3,
    "bounds": { "min": [16, 8, 16], "max": [28, 13, 28] },
    "voxels": [
      { "voxelId": "v1", "position": [16, 8, 16], "materialId": "mat_roof_red" },
      { "voxelId": "v2", "position": [17, 8, 16], "materialId": "mat_roof_red" }
    ]
  }
}
```

## 6. Selection and Scope

```ts
type Selection =
  | { type: "none" }
  | { type: "scene" }
  | { type: "object"; objectId: string }
  | { type: "component"; objectId: string; componentId: string }
  | { type: "region"; min: Vec3; max: Vec3 }
  | { type: "voxel"; objectId: string; componentId: string; voxelId: string };
```

Scope values:

- `whole_scene`
- `selected_object_only`
- `selected_component_only`
- `selected_region_only`
- `create_new_object_only`
- `style_only`
- `color_only`
- `layout_only`

Scope is a permission boundary. The AI may not edit outside the requested scope, even if the prompt asks for broader changes. If selection and scope conflict, validation must reject the patch or require manual review.

## 7. AI Edit Request Format

```ts
type AIEditRequest = {
  requestId: string;
  mode: "plan" | "build";
  userPrompt: string;
  scene: SceneSummary;
  selection: SelectionContext;
  scope: EditScope;
  availableActions: ActionDefinition[];
  availableTemplates: TemplateDefinition[];
  constraints: {
    maxVoxelChanges: number;
    preserveUserWork: boolean;
    requirePatchOnly: boolean;
    allowRawVoxelEditing: boolean;
  };
};
```

Example request for selected `house_1_roof` and prompt "Make this roof more Japanese-inspired and darker."

```json
{
  "requestId": "req_001",
  "mode": "plan",
  "userPrompt": "Make this roof more Japanese-inspired and darker.",
  "scene": {
    "sceneId": "scene_main",
    "revision": 12,
    "objects": [
      {
        "objectId": "house_1",
        "name": "House 1",
        "type": "building.house",
        "version": 4,
        "components": [
          { "componentId": "house_1_roof", "name": "Roof", "type": "roof.gable", "version": 3, "bounds": { "min": [16, 8, 16], "max": [28, 13, 28] } }
        ]
      }
    ],
    "palette": [
      { "materialId": "mat_roof_dark", "name": "Dark Roof", "color": "#2f2630" }
    ]
  },
  "selection": {
    "selection": { "type": "component", "objectId": "house_1", "componentId": "house_1_roof" },
    "targetVersion": 3
  },
  "scope": "selected_component_only",
  "availableActions": [
    { "type": "replace_component_with_template" },
    { "type": "recolor_component" }
  ],
  "availableTemplates": [
    { "templateId": "tpl_roof_japanese_curved", "name": "Japanese Curved Roof", "type": "roof" }
  ],
  "constraints": {
    "maxVoxelChanges": 500,
    "preserveUserWork": true,
    "requirePatchOnly": true,
    "allowRawVoxelEditing": false
  }
}
```

## 8. Available Actions / Tool Contract

The AI may use only actions explicitly included in `availableActions`.

```ts
type SceneOperation =
  | CreateObjectOperation
  | DeleteObjectOperation
  | MoveObjectOperation
  | DuplicateObjectOperation
  | RecolorObjectOperation
  | RecolorComponentOperation
  | ReplaceComponentWithTemplateOperation
  | AddComponentFromTemplateOperation
  | AddVoxelsOperation
  | RemoveVoxelsOperation
  | CreateSceneFromTemplatesOperation;

type BaseOperation = {
  operationId: string;
  type: string;
  reason: string;
};

type CreateObjectOperation = BaseOperation & {
  type: "create_object";
  templateId: string;
  newObjectId: string;
  name: string;
  transform: Transform;
};

type DeleteObjectOperation = BaseOperation & {
  type: "delete_object";
  objectId: string;
  expectedTargetVersion: number;
};

type MoveObjectOperation = BaseOperation & {
  type: "move_object";
  objectId: string;
  expectedTargetVersion: number;
  transform: Transform;
};

type DuplicateObjectOperation = BaseOperation & {
  type: "duplicate_object";
  objectId: string;
  expectedTargetVersion: number;
  newObjectId: string;
  transform: Transform;
};

type RecolorObjectOperation = BaseOperation & {
  type: "recolor_object";
  objectId: string;
  expectedTargetVersion: number;
  materialMap: Record<string, string>;
};

type RecolorComponentOperation = BaseOperation & {
  type: "recolor_component";
  objectId: string;
  componentId: string;
  expectedTargetVersion: number;
  fromMaterialId?: string;
  toMaterialId: string;
};

type ReplaceComponentWithTemplateOperation = BaseOperation & {
  type: "replace_component_with_template";
  objectId: string;
  componentId: string;
  expectedTargetVersion: number;
  templateId: string;
  materialOverrides?: Record<string, string>;
};

type AddComponentFromTemplateOperation = BaseOperation & {
  type: "add_component_from_template";
  objectId: string;
  expectedTargetVersion: number;
  templateId: string;
  newComponentId: string;
  transform?: Transform;
};

type AddVoxelsOperation = BaseOperation & {
  type: "add_voxels";
  objectId: string;
  componentId: string;
  expectedTargetVersion: number;
  voxels: Voxel[];
};

type RemoveVoxelsOperation = BaseOperation & {
  type: "remove_voxels";
  objectId: string;
  componentId: string;
  expectedTargetVersion: number;
  voxelIds: string[];
};

type CreateSceneFromTemplatesOperation = BaseOperation & {
  type: "create_scene_from_templates";
  templates: Array<{ templateId: string; objectId: string; transform: Transform }>;
};
```

Use high-level object/template operations for large edits. Use raw voxel operations only for small detail edits. Every target edit must include `expectedTargetVersion`. Every operation should include a human-readable `reason`.

Create object from template:

```json
{
  "operationId": "op_001",
  "type": "create_object",
  "templateId": "tpl_tree_oak_small",
  "newObjectId": "tree_1",
  "name": "Small Oak Tree",
  "transform": { "position": [8, 0, 12], "rotation": [0, 0, 0], "scale": [1, 1, 1] },
  "reason": "Adds a small environmental prop without changing existing objects."
}
```

Recolor selected component:

```json
{
  "operationId": "op_002",
  "type": "recolor_component",
  "objectId": "house_1",
  "componentId": "house_1_roof",
  "expectedTargetVersion": 3,
  "fromMaterialId": "mat_roof_red",
  "toMaterialId": "mat_roof_dark",
  "reason": "Darkens only the selected roof component."
}
```

Add two glowing window voxels:

```json
{
  "operationId": "op_003",
  "type": "add_voxels",
  "objectId": "house_1",
  "componentId": "house_1_windows",
  "expectedTargetVersion": 2,
  "voxels": [
    { "voxelId": "v_window_glow_1", "position": [18, 4, 16], "materialId": "mat_window_glow" },
    { "voxelId": "v_window_glow_2", "position": [26, 4, 16], "materialId": "mat_window_glow" }
  ],
  "reason": "Adds small warm light details to the existing windows."
}
```

Replace roof with a Japanese roof template:

```json
{
  "operationId": "op_004",
  "type": "replace_component_with_template",
  "objectId": "house_1",
  "componentId": "house_1_roof",
  "expectedTargetVersion": 3,
  "templateId": "tpl_roof_japanese_curved",
  "materialOverrides": { "primary_roof": "mat_roof_dark" },
  "reason": "Replaces the selected gable roof with a Japanese-inspired curved roof form."
}
```

## 9. AI Patch Response Format

```ts
type AIPatchProposal = {
  type: "scene_patch";
  patchId: string;
  baseSceneId: string;
  baseSceneRevision: number;
  summary: string;
  reasoningSummary?: string;
  scope: PatchScope;
  operations: SceneOperation[];
  safety: {
    touchesOnlyAllowedScope: boolean;
    destructiveChange: boolean;
    requiresUserConfirmation: boolean;
  };
};
```

The model must return only valid JSON, no markdown.

```json
{
  "type": "scene_patch",
  "patchId": "patch_001",
  "baseSceneId": "scene_main",
  "baseSceneRevision": 12,
  "summary": "Replace the selected roof with a darker Japanese-inspired curved roof.",
  "reasoningSummary": "The user selected the roof and requested a Japanese-inspired darker style, so the patch replaces only that component and recolors the replacement material.",
  "scope": "selected_component_only",
  "operations": [
    {
      "operationId": "op_001",
      "type": "replace_component_with_template",
      "objectId": "house_1",
      "componentId": "house_1_roof",
      "expectedTargetVersion": 3,
      "templateId": "tpl_roof_japanese_curved",
      "materialOverrides": { "primary_roof": "mat_roof_dark" },
      "reason": "Replaces the selected roof component with a Japanese-inspired roof form."
    },
    {
      "operationId": "op_002",
      "type": "recolor_component",
      "objectId": "house_1",
      "componentId": "house_1_roof",
      "expectedTargetVersion": 3,
      "toMaterialId": "mat_roof_dark",
      "reason": "Ensures the selected roof is darker as requested."
    }
  ],
  "safety": {
    "touchesOnlyAllowedScope": true,
    "destructiveChange": true,
    "requiresUserConfirmation": true
  }
}
```

## 10. Plan Mode vs Build Mode

Plan Mode:

- AI returns a patch.
- App validates it.
- App displays preview/diff.
- User accepts, rejects, or revises.
- Scene is not mutated until accepted.

Build Mode:

- AI returns a patch.
- App validates it.
- If safe and current, app applies it immediately.
- Edit is still recorded in history and undoable.

Even in Build Mode, AI must not bypass validation.

## 11. Validation Rules

Validation checks:

- Patch schema is valid.
- `baseSceneRevision` matches or is flagged stale.
- Target objects/components exist.
- `expectedTargetVersion` matches.
- Operation stays inside scope.
- Coordinates are inside world bounds.
- Material IDs exist.
- Template IDs exist.
- Voxel change count is below `maxVoxelChanges`.
- Destructive operations require confirmation.
- Raw voxel edits are allowed only when `allowRawVoxelEditing` is true.
- Patch does not overwrite unrelated user work.

Validation is the gatekeeper between model output and scene mutation. The executor must never apply model output that has not passed validation.

## 12. Conflict Rules

If the user edits while the AI is thinking, compare scene revision and target versions before preview or apply.

- No conflict: AI edits roof, user edits pond.
- Conflict: AI edits roof, user also edits roof.
- Possible conflict: AI edits whole house, user edits roof.
- Dangerous conflict: AI replaces whole scene after user made new edits.

Conflict behavior:

- In Plan Mode, show warning and allow preview, rebase, or cancel later.
- In Build Mode, block auto-apply if versions changed.
- First MVP can simply block stale patches and require manual review.

## 13. History and Undo

Manual edits and AI edits should share the same history system. Accepted AI patches become normal scene operations and must be undoable.

```json
{
  "actor": "ai",
  "mode": "plan",
  "prompt": "Make this roof darker",
  "patchId": "patch_001",
  "accepted": true,
  "beforeRevision": 12,
  "afterRevision": 13
}
```

Rejected proposals may remain in AI proposal history but should not create a committed scene revision.

## 14. Database / Cloud Persistence Plan

Local-first first:

- Save/export `.voxforge.json`.
- Load/import `.voxforge.json`.

Future MongoDB collections:

- `projects`
- `scenes`
- `patches`
- `prompt_history`
- `assets`

Project document:

```json
{
  "_id": "project_001",
  "ownerId": "user_001",
  "version": "0.1",
  "name": "Starter Village",
  "activeSceneId": "scene_main",
  "createdAt": "2026-06-19T00:00:00.000Z",
  "updatedAt": "2026-06-19T00:00:00.000Z"
}
```

Scene document:

```json
{
  "_id": "scene_main",
  "projectId": "project_001",
  "revision": 13,
  "world": { "size": [64, 32, 64] },
  "objects": []
}
```

Patch document:

```json
{
  "_id": "patch_001",
  "projectId": "project_001",
  "sceneId": "scene_main",
  "baseSceneRevision": 12,
  "status": "accepted",
  "summary": "Replace the selected roof with a darker Japanese-inspired curved roof.",
  "operations": []
}
```

PromptHistory document:

```json
{
  "_id": "prompt_001",
  "projectId": "project_001",
  "sceneId": "scene_main",
  "requestId": "req_001",
  "mode": "plan",
  "prompt": "Make this roof more Japanese-inspired and darker.",
  "patchId": "patch_001",
  "createdAt": "2026-06-19T00:00:00.000Z"
}
```

AWS/S3 can come later for reference images, thumbnails, exported scenes, and exported assets. Do not require a database or S3 for MVP. The project format should make database sync easy later.

## 15. Model Prompting Rules

Future OpenInfer system prompt:

```text
You are the VoxForge scene agent.
You do not directly edit the scene. You return a JSON scene patch.
Rules:
- Return only valid JSON.
- Do not include markdown.
- Use only allowed operations.
- Do not edit outside the provided scope.
- Prefer template/component operations over raw voxel operations.
- Preserve existing user work unless explicitly asked to replace it.
- Include expectedTargetVersion for target edits.
- If the request is ambiguous, make a conservative proposal.
- If the request cannot be completed with available actions, return a patch with no operations and explain the limitation in the summary field.
```

OpenInfer must be called from server routes, not the browser. The app should stream and accumulate `response.output_text.delta` until `response.completed`.

## 16. MVP Implementation Notes

For the first implementation pass:

- Only document the contract.
- Do not implement the full executor yet.
- The first code milestone should use this contract to define TypeScript types later.
- The first AI demo can use hardcoded patches before live patch generation.

Project stores full truth. Model receives compact context. Selection and scope define permission. Model returns patch. Validator protects user work. Plan previews. Build applies only safe patches. History records everything.
