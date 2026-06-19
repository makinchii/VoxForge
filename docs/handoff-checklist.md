# VoxForge Handoff Checklist

Use this checklist before handing work to another agent or starting a new implementation pass.

## Context To Preserve

- VoxForge is a web-based AI-assisted voxel editor.
- The immediate target is foundation only: app shell, 3D canvas, sample voxel scene, and placeholder streaming OpenInfer route.
- UI decisions are documented in `docs/ui-brief.md` and should not be redesigned.
- Implementation scope is documented in `docs/implementation-brief.md`.
- OpenInfer constraints are documented in `docs/openinfer-notes.md`.
- OpenInfer product/route integration is documented in `docs/openinfer-integration-plan.md`.
- AI patch rules are documented in `docs/ai-scene-contract.md`.
- First-pass templates are documented in `docs/template-catalog.md`.
- Reliable demo fallback patches are documented in `docs/demo-patches.md`.
- Sprint scope is locked in `docs/sprint-cutline.md`.

## Before Coding

- Confirm the task fits the first implementation target.
- Read relevant Next.js docs from `node_modules/next/dist/docs/` before using version-sensitive APIs.
- Avoid adding auth, MongoDB, AWS, full editing, image upload, or speculative infrastructure.
- Keep OpenInfer access server-side and streaming.
- Use `Vec3 = [x, y, z]` for implementation-facing coordinates.
- Build only up to the cutline unless explicitly instructed otherwise.

## Before Handoff

- Note what files changed.
- Note what is working.
- Note what is intentionally placeholder.
- Note any commands run and their results.
- Note any known gaps or next steps.

## Suggested Next Steps

1. Build the project launcher.
2. Build the persistent editor shell using the fixed UI layout.
3. Add the central React Three Fiber voxel canvas with sample scene data.
4. Add the server-side OpenInfer streaming text route.
5. Wire the AI panel to the streaming route and hardcoded demo patches.
