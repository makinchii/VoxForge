# Engine Integration Handoff

## Branch

- Branch name: `engine-foundation`
- Worktree path: `~/projects/voxforge-engine`
- Latest commit hash: `7fbef272ef1f8490b2b00b988ec02568c97a030f`
- Short summary: adds the structured voxel scene data model, default material palette, sample templates, sample scene, generic React Three Fiber renderer, viewport canvas/camera/grid/HUD components, and demo patch type/constants.

## What This Branch Provides

- Core scene types using `Vec3 = [number, number, number]` coordinates.
- Default materials matching `docs/template-catalog.md` material IDs.
- Template generators for a ground patch, simple house, small oak tree, and small pond.
- `sampleScene` with semantic objects/components and stable sample IDs.
- Scene utilities for counts, bounds, and material color lookup.
- Generic voxel renderer that renders scene data without object-specific JSX.
- Canvas, camera, grid floor, and HUD components for the editor viewport.
- Demo patch constants and TypeScript patch types, without a patch executor.

## Important Imports

```tsx
import { VoxelCanvas } from "@/components/editor/VoxelCanvas";
import { sampleScene } from "@/core/scene/sampleScene";
```

Example usage:

```tsx
<VoxelCanvas scene={sampleScene} />
```

`VoxelCanvas` defaults to `sampleScene` if no `scene` prop is passed.

## Expected Future Integration Point

The next integration pass should happen after launcher work is stable.

Expected flow:

```text
Project Launcher
-> Open Sample Project
-> Main Editor Shell
-> Center viewport renders <VoxelCanvas scene={sampleScene} />
```

## Files Added

Core scene:

- `src/core/scene/sampleScene.ts`
- `src/core/scene/sceneTypes.ts`
- `src/core/scene/sceneUtils.ts`

Materials:

- `src/core/materials/defaultMaterials.ts`

Templates:

- `src/core/templates/basicTemplates.ts`
- `src/core/templates/templateTypes.ts`

Patches:

- `src/core/patches/demoPatches.ts`
- `src/core/patches/patchTypes.ts`

Editor components:

- `src/components/editor/CameraRig.tsx`
- `src/components/editor/EditorViewportPreview.tsx`
- `src/components/editor/GridFloor.tsx`
- `src/components/editor/ViewportHud.tsx`
- `src/components/editor/VoxelCanvas.tsx`
- `src/components/editor/VoxelRenderer.tsx`

## Boundaries Preserved

- No launcher files were modified.
- No `src/app/page.tsx` files were modified.
- No OpenInfer route was added.
- No database, cloud, auth, or image upload work was added.
- No editor interaction or editing tools were added.
- No patch executor was added.

## Validation Results

- `npm run lint`: passed.
- `npx tsc --noEmit`: passed.
- `npm run dev`: not run during this handoff pass.
- Port notes: during the earlier renderer verification pass, port `3000` was occupied and Next started on `3001`; this was acceptable and not re-tested in this handoff pass.

## Known Issues

- Port `3000` may be occupied in the local environment; Next can fall back to `3001`.
- `docs/agent-b-engine-prompt.md` and `docs/parallel-agent-workflow.md` are untracked optional docs in this worktree unless committed separately.
- The renderer is intentionally not integrated into the main app yet; the launcher and editor shell integration should own that wiring.

## Recommended Next Step

Do not continue engine work until the launcher branch is committed and merged. The next pass should integrate the renderer into the main editor shell after the launcher is stable.
