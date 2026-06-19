# Parallel Agent Workflow

## Purpose

Use separate Git worktrees so multiple agents can work in parallel without editing the same working directory.

## Worktrees

- Launcher/UI worktree: `~/projects/voxforge`
- Engine/core worktree: `~/projects/voxforge-engine`

## Branches

- Launcher/UI branch: current main implementation branch
- Engine/core branch: `engine-foundation`

## Rule

One active coding agent per worktree.

## Why Worktrees

Same-folder boundaries are only prompt instructions. Worktrees provide actual file isolation, separate branches, separate uncommitted changes, and cleaner merge/review.

## Agent A: Launcher/UI Scope

Allowed files:

- `src/app/page.tsx`
- `src/components/launcher/*`
- `src/components/ui/AppDialog.tsx`
- `src/core/project/*`

Allowed work:

- Project launcher
- Project dialogs
- Project folder/workspace metadata
- Instructions/references local state
- Visual polish for launcher

Not allowed:

- `src/core/scene/*`
- `src/core/templates/*`
- `src/core/materials/*`
- `src/core/patches/*`
- `src/app/api/*`
- OpenInfer integration
- 3D canvas
- editor shell
- MongoDB
- AWS

## Agent B: Engine/Core Scope

Allowed files:

- `src/core/scene/*`
- `src/core/templates/*`
- `src/core/materials/*`
- `src/core/patches/*`

Allowed work:

- Scene types
- Voxel object/component types
- Material palette
- Sample scene data
- Template generators
- Patch type definitions
- Hardcoded demo patch constants

Not allowed:

- `src/app/page.tsx`
- `src/components/launcher/*`
- `src/components/ui/*`
- `src/app/api/*`
- UI implementation
- editor shell
- OpenInfer integration
- MongoDB
- AWS

## Integration Flow

1. Finish a pass in one worktree.
2. Run `npm run lint`.
3. Run `npm run dev` if UI-related.
4. Commit stable changes.
5. Merge one branch at a time.
6. Resolve conflicts manually if they occur.
7. Re-run lint/dev after merge.

## Merge Commands

From main worktree:

```bash
cd ~/projects/voxforge
git merge engine-foundation
npm run lint
npm run dev
```

## Review Checklist

Before accepting agent output:

- Did it touch only allowed files?
- Did it add out-of-scope features?
- Did it preserve project-folder language?
- Did it avoid old `.vxf`/`fileName`/`fileType`/`Reveal File` terminology?
- Did it use `Vec3 = [x, y, z]`?
- Does lint pass?
- Does the app still start?
