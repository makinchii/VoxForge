# VoxForge Sprint Cutline

## Purpose

This document defines what is inside and outside the first hackathon implementation pass. Use it to avoid overbuilding.

## Must Build First

- Project launcher.
- `New Blank Project` action using local sample/default state.
- `Open Sample Project` action using structured sample data.
- Persistent editor shell after project open.
- Top command/menu bar.
- Left tools/assets panel with placeholders and template labels.
- Center React Three Fiber voxel canvas.
- Right inspector, scene hierarchy, and AI panel.
- Bottom status/proposal log.
- Structured sample scene with semantic objects/components.
- Local material palette.
- OpenInfer status/model display using `@oi/beta`.
- Server-side OpenInfer streaming text route.
- AI panel connected to the streaming route.
- Hardcoded demo fallback patches for reliable patch preview.

## Should Build If Time Allows

- Simple selection state for object/component labels.
- Patch preview list showing operations and safety flags.
- Apply button for safe hardcoded demo patch mutations.
- Undo entry placeholder for accepted AI patches.
- Basic empty/error/loading states for the AI panel.

## Explicitly Cut From First Pass

- Full voxel editing tools.
- Full patch executor.
- Live model-generated structured patch parsing beyond a first placeholder.
- Auth.
- MongoDB.
- AWS/S3.
- Billing.
- Image upload.
- Vision-to-scene implementation.
- Collaboration.
- Deployment infrastructure.
- Cloud save.
- Template editor.
- Asset import/export.
- Full mobile optimization.

## Demo Success Definition

The hackathon demo is successful if a user can:

1. Open VoxForge and see a creative-app project launcher.
2. Open the sample project.
3. See a persistent editor shell with a voxel scene in the center.
4. See OpenInfer model/status in the AI panel.
5. Enter a prompt and watch text stream from the server-side OpenInfer route.
6. See a structured patch preview, using hardcoded fallback patches if needed.
7. Apply or accept a patch preview in a way that communicates the intended workflow.

## Implementation Principle

Prefer a convincing, stable foundation over a broad but fragile editor. If a task does not support the demo success definition, defer it.
