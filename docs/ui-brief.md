# VoxForge UI Brief

## Product Direction

VoxForge is a web-based AI-assisted voxel editor inspired by MagicaVoxel, Photoshop, and OpenDesign-style agent workflows. The UI should feel like familiar creative software, not a chat app with a canvas attached.

## Project Launcher

Before entering the editor, VoxForge opens on a project launcher screen.

First-pass launcher actions:

- New Blank Project
- Open Sample Project
- Open Local Project placeholder
- Recent Projects placeholder
- Cloud Projects placeholder

Only `New Blank Project` and `Open Sample Project` need to be functional in the first pass.

The launcher should feel like the start screen of a creative app, not a marketing page. It should be simple, dark-mode, and practical.

After a project is opened, the main editor shell remains persistent.

## Persistent Editor Rule

Once inside a project, the editor should remain the user's home base.

The main editor should not be replaced by AI generation, export, import, settings, or project actions. Those actions should later appear as dialogs, modals, or docked panels.

Permanent editor regions:

- Top command/menu bar
- Left toolbar/assets panel
- Center voxel viewport
- Right inspector/scene/AI panels
- Bottom status/proposal log

Future dialog-style actions:

- New Project
- Open Project
- Export
- Import Reference Image
- AI Generate Scene
- AI Settings / Model Provider Settings
- Palette Editor
- Project Settings
- Cloud Save

## Platform Priority

VoxForge is desktop-first for the first implementation pass. The app should not be optimized for mobile during this sprint. It should not completely break on narrow screens, but mobile responsiveness is not a sprint priority.

## Fixed Layout

Do not redesign this structure without explicit direction:

- Center: voxel viewport/canvas as the primary workspace.
- Top bar: app controls, project actions, mode toggles, and viewport controls.
- Left side: manual creation tools, selection tools, paint/material tools, and asset templates.
- Right side: inspector, scene/layers hierarchy, and AI prompt/proposal controls.
- Bottom: status area, proposal log, streaming AI activity, and lightweight diagnostics.

## Design Decisions

- Use creative-software conventions: panels, toolbars, hierarchy lists, inspectors, and status strips.
- The canvas is the visual anchor; side panels support it and should not dominate.
- AI assistance appears as proposals and actions that affect the scene, not as a general-purpose chatbot.
- Manual tools and AI workflows should coexist visibly from the first shell.
- The initial scene can be simple, but it should look intentionally voxel-based.

## Initial UI Scope

- Project launcher with `New Blank Project` and `Open Sample Project` working.
- App shell with stable panel regions.
- Empty or placeholder controls that communicate future intent.
- Central 3D canvas with a structured sample voxel scene.
- Right-side AI prompt/proposal placeholder connected later to the server route.
- Bottom status/proposal log placeholder.

## Explicit Non-Goals

- Do not invent a new visual direction.
- Do not build a full editor UI yet.
- Do not add auth, cloud storage, upload flows, collaboration, billing, or account settings.
- Do not make the AI panel the main interface.
- Do not prioritize mobile polish in the first pass.
