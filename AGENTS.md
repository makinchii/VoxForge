<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# VoxForge Agent Instructions

You are implementing VoxForge for a hackathon.

Read first:

- `docs/ui-brief.md`
- `docs/implementation-brief.md`
- `docs/openinfer-notes.md`
- `docs/openinfer-integration-plan.md`
- `docs/ai-scene-contract.md`
- `docs/template-catalog.md`
- `docs/demo-patches.md`
- `docs/sprint-cutline.md`

Current target:

Build the project launcher, main editor shell, React Three Fiber canvas, structured sample scene, AI panel, and server-side OpenInfer streaming route.

Product rules:

- VoxForge follows familiar Photoshop/MagicaVoxel-style creative software conventions.
- The app opens on a Project Launcher.
- Once a project opens, the main editor remains persistent.
- Secondary actions should later open as dialogs or docked panels rather than replacing the editor.
- The AI should eventually return scoped scene patches, not directly mutate the scene.
- OpenInfer is the default AI provider for the hackathon build.

Engineering rules:

- Do not redesign the UI.
- Do not implement full editing yet.
- Do not add auth, MongoDB, AWS, billing, image upload, collaboration, or deployment infrastructure.
- Do not expose API keys to the browser.
- Do not call OpenInfer from client components.
- Keep OpenInfer calls server-side.
- Use local state and sample data first.
- Use `Vec3 = [x, y, z]` for coordinates everywhere in implementation-facing examples.

First implementation target:

- Project launcher
- Editor shell
- Top bar
- Left tools/assets panel
- Center voxel canvas
- Right inspector/scene/AI panels
- Bottom status/proposal log
- Structured sample scene
- OpenInfer streaming text route
- AI panel connected to streaming route

## Parallel Worktree Rule

When multiple agents are used:

- Use `~/projects/voxforge` for launcher/UI work.
- Use `~/projects/voxforge-engine` for engine/core work.
- Do not run two coding agents in the same worktree.
- Do not edit outside assigned file boundaries.
- Commit stable work before merging branches.
- Run lint and dev checks before handoff.

Read `docs/parallel-agent-workflow.md` before starting parallel work.
