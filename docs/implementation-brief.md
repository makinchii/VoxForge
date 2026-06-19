# VoxForge Implementation Brief

## Goal

Create a stable hackathon foundation for VoxForge. Prioritize a project launcher, persistent editor shell, 3D voxel viewport, structured sample scene data, AI panel, and server-side streaming OpenInfer text route.

## First Implementation Target

Build in this order:

1. Project launcher with `New Blank Project` and `Open Sample Project` functional.
2. Persistent editor shell matching `docs/ui-brief.md`.
3. Central 3D canvas using the existing Three/React Three dependencies.
4. Structured sample voxel scene data using `Vec3 = [x, y, z]` coordinates.
5. AI panel with OpenInfer status, model label, prompt input, streaming output, and proposal/status log.
6. Server-side OpenInfer text route using `https://platform.openinfer.io/v1/responses`, model `@oi/beta`, and streaming.
7. Hardcoded demo fallback patches from `docs/demo-patches.md` for reliable demo behavior if live patch generation is not ready.

## Implementation Tasks

- Define a small voxel scene shape with positions, colors/materials, ids, and optional names.
- Render the sample scene in the viewport as voxels/cubes.
- Keep app state simple and local unless a concrete need emerges.
- Keep AI proposal data structured enough to later map to scene operations.
- Use server-side code for OpenInfer calls.
- Verify the app renders well on desktop. Narrow screens should remain usable enough to avoid complete breakage, but mobile optimization is not in scope.

## Constraints

- Do not implement full editing operations yet.
- Do not implement auth, MongoDB, AWS, persistence, image upload, or deployment infrastructure yet.
- Do not add speculative abstractions for future collaboration or project storage.
- Do not expose OpenInfer keys to client components or browser bundles.
- Do not replace the documented UI layout.
- Do not start work beyond the cutline in `docs/sprint-cutline.md`.

## Engineering Notes

- This is a Next.js project. Read relevant `node_modules/next/dist/docs/` files before using APIs affected by this version.
- Prefer small, direct components over framework-level architecture.
- Favor explicit sample data over generated demo complexity.
- Keep implementation choices reversible during the hackathon.
- Use `docs/template-catalog.md` as the source for first-pass template IDs.
- Use `docs/demo-patches.md` as the source for hardcoded demo patches.
