# VoxForge Engine To Launcher Integration Agent Prompt

You are the integration agent for VoxForge. Your task is to connect the committed engine/rendering foundation to the launcher-owned application flow.

Repo path:

```text
~/projects/voxforge
```

Expected source branch/worktree to merge from:

```text
~/projects/voxforge-engine
branch: engine-foundation
```

Before coding, load nvm and verify the environment:

```bash
cd ~/projects/voxforge
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
nvm use --lts
hash -r

pwd
which node
which npm
which npx
node -p "process.platform"
npm -v
npx -v
```

Expected:

- `pwd` is `/home/nancy/projects/voxforge`
- `node`, `npm`, and `npx` resolve to `/home/nancy/.nvm/versions/node/...`
- `process.platform` is `linux`

If this fails, stop and report the environment issue.

Read before implementation:

- `AGENTS.md`
- `docs/engine-integration-handoff.md`
- `docs/ui-brief.md`
- `docs/implementation-brief.md`
- `docs/sprint-cutline.md`

Primary goal:

Integrate the existing voxel renderer into the main VoxForge app flow after the launcher is stable. The user should be able to open the sample project from the Project Launcher and land in a persistent editor shell whose center viewport renders the structured `sampleScene` through `VoxelCanvas`.

Do not redesign the launcher or visual system. Preserve the existing launcher work and make the smallest integration changes needed.

Expected flow:

```text
Project Launcher
-> Open Sample Project
-> Main Editor Shell
-> Center viewport renders <VoxelCanvas scene={sampleScene} />
```

Important imports:

```tsx
import { VoxelCanvas } from "@/components/editor/VoxelCanvas";
import { sampleScene } from "@/core/scene/sampleScene";
```

Expected usage:

```tsx
<VoxelCanvas scene={sampleScene} />
```

`VoxelCanvas` defaults to `sampleScene` if no scene prop is passed, but pass `sampleScene` explicitly in the editor shell for clarity.

Allowed files for integration:

- `src/app/page.tsx`
- `src/components/launcher/*`
- `src/components/launcher/dialogs/*`
- `src/components/editor/*`
- `src/core/project/*`
- `docs/*` only if documenting the integration

Do not modify unless there is a concrete compile/integration need:

- `src/core/scene/*`
- `src/core/materials/*`
- `src/core/templates/*`
- `src/core/patches/*`

Do not add:

- OpenInfer integration
- API routes
- MongoDB
- AWS/S3
- auth
- billing
- image upload
- cloud save
- selection
- click-to-place
- erase/drag/move tools
- transform gizmos
- undo/redo
- patch execution
- file import/export

Implementation guidance:

- Keep the launcher as the app entry point.
- Opening the sample project should transition to an editor shell instead of replacing the app with a one-off preview.
- The editor shell should stay persistent once a project is opened.
- Use local state only.
- Use the existing project/launcher state patterns already in the repo.
- The center viewport should fill its available panel/container and render `VoxelCanvas`.
- Secondary functionality should remain as placeholders, dialogs, or docked panels; do not add full editing behavior.
- If an editor shell already exists, wire `VoxelCanvas` into the existing center viewport area.
- If no editor shell exists, create the smallest shell needed to support the documented layout: top bar, left placeholder panel, center viewport, right placeholder panel, and bottom status/log area.

Acceptance criteria:

- The project opens on the Project Launcher.
- `Open Sample Project` enters the editor shell.
- The editor shell persists after the project opens.
- The center viewport renders `VoxelCanvas` using `sampleScene`.
- Launcher files are not redesigned unnecessarily.
- Engine/core rendering files are not rewritten unless required for compile compatibility.
- No out-of-scope infrastructure or editing tools are added.
- `npm run lint` passes.
- `npx tsc --noEmit` passes.
- Run `npm run dev` if feasible and report the port.

Verification commands:

```bash
npm run lint
npx tsc --noEmit
npm run dev
```

If port `3000` is occupied and Next starts on `3001`, that is acceptable. Report the port used.

Final report should include:

- environment verification output
- branch name
- files changed
- commands run
- lint result
- typecheck result
- dev server result and port if run
- what was integrated
- what remains intentionally not implemented
- any known issues

Do not merge branches unless explicitly instructed. If the engine branch has not already been merged into the main worktree, stop and ask before performing the merge.
