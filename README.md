<p align="center">
  <img src="public/vf_logo_clean.png" alt="VoxForge" width="520">
</p>

# VoxForge

VoxForge is an AI-assisted voxel editor for fast, iterative scene creation. It combines a familiar creative-software workspace with OpenInfer-powered planning, so creators can prompt for scoped voxel changes, preview the proposal, and keep control of what is applied to the scene.

The project is built around a simple product rule: the editor owns the scene, AI proposes structured changes, and the user decides what becomes part of the project.

![VoxForge project launcher](public/readme/project-select.png)

## What It Does

- Opens with a project launcher for local workspaces and sample scenes.
- Provides a persistent editor shell with tools, scene hierarchy, inspector, viewport, status area, and AI panel.
- Renders editable voxel scenes with React Three Fiber and semantic scene data.
- Streams OpenInfer responses through server-side routes, keeping provider keys out of the browser.
- Converts AI output into structured proposal data that can be previewed before scene changes are kept.

![VoxForge editor workspace](public/readme/editor.png)

## Why It Matters

Most AI creative tools are one-shot generators. VoxForge treats AI as part of the editor workflow instead. Users can keep working manually, select scene targets, ask for a change, inspect the proposed result, and accept or discard it.

That makes the experience closer to a creative tool than a chatbot attached to a canvas.

## Tech Stack

- Next.js 16 and React 19
- React Three Fiber, Drei, and Three.js
- TypeScript
- Tailwind CSS
- OpenInfer server-side streaming integration

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

For live OpenInfer responses, create `.env.local` with:

```bash
OPENINFER_API_KEY=your_key_here
```

Without an API key, the app still runs locally and keeps the editor experience available.

## Useful Scripts

```bash
npm run dev
npm run build
npm run lint
npm run test
```

## Current Scope

VoxForge currently demonstrates the core editor and AI proposal workflow: launcher, voxel viewport, local workspace state, server-side AI planning, streamed responses, and previewable scene updates. It is intentionally focused on a presentable foundation rather than every possible modeling feature.
