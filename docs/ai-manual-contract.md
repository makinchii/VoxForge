# AI Manual Contract

This document defines the implementation boundary between manual editing, AI assistance, OpenInfer provider calls, and future proposal application. It is a contract foundation only. It does not enable AI execution, scene mutation, persistence, upload, import, export, auth, cloud storage, or UI wiring.

## Core Rule

The project stores the truth. The model receives compact context. The model returns a proposal draft. VoxForge validates before anything can be previewed as safe, accepted, applied, or recorded.

OpenInfer is provider infrastructure. It streams model output, but it does not own the VoxForge proposal schema, validation rules, scene graph, editor state, history, or undo model.

`/api/agent/plan` is VoxForge proposal infrastructure. It can return a non-executing proposal scaffold or call OpenInfer server-side and parse strict non-executing proposal JSON. Parsed output is validated for display only; the route does not execute patches, mutate scenes, or write history.

## Manual Mode Ownership

Manual Mode owns direct user intent and committed editor state.

- Current manual tool.
- Current selection.
- Active material.
- Active scene or layer.
- Viewport/editor state that matters to editing.
- Future manual operations.
- Future undo/redo transaction boundaries.

Manual Mode is the default owner of scene mutation. AI output must never mutate scene state directly.

## Assist Mode Ownership

Assist Mode owns staged AI interaction state only.

- User instruction text for the AI request.
- Compact AI context packet construction.
- Provider request lifecycle.
- Streamed model text or future proposal draft display.
- Proposal status, warnings, and stale state.

Assist Mode does not own scene truth. It can create staged proposals, but those proposals are non-executable until app-side validation passes and the user accepts any required confirmations.

## Plan Mode

Plan Mode is preview-first.

- The app sends compact context and user instructions.
- The model returns a non-executable proposal draft.
- The app validates the proposal draft.
- The user may preview, revise, reject, or accept it.
- Scene state is unchanged unless a future accepted proposal passes validation and enters the shared edit transaction system.

Plan Mode is the required behavior for early AI proposal work.

## Build Mode

Build Mode is future-only. It must remain validation-gated.

When Build Mode eventually exists, it may request faster application of safe proposals, but it must still use the same app-side validation, conflict detection, confirmation gates, and undo transaction system as Plan Mode.

Build Mode must not bypass validation. Build Mode must not apply stale, destructive, source-asset, multi-target, or unsupported operations without explicit app checks and required user confirmation.

## Model Input

The model may receive only compact, scoped context.

- User instruction text.
- Request mode: `plan` or future `build`.
- Manual mode: `manual` or `assist`.
- Workspace metadata such as project id, project name, folder name, active scene path, and preview scene path.
- Project instructions summary.
- Relevant reference summaries, not raw files by default.
- Active scene summary.
- Scene world size as `Vec3 = [x, y, z]`.
- Selected object, component, layer, region, or voxel summary.
- Selected target detail only when needed and bounded.
- Active material id.
- Current manual tool id.
- Available operation types.
- Available templates.
- Constraints such as maximum operation count, maximum voxel changes, forbidden actions, raw voxel permission, and source asset edit permission.

## Model Input Exclusions

The model must never receive secrets or unrelated/private state.

- OpenInfer API keys or any environment secrets.
- `NEXT_PUBLIC_` OpenInfer secrets.
- Browser local storage keys.
- Raw reference `dataUrl` payloads by default.
- Full workspace history by default.
- Unrelated project metadata.
- Full scene voxel data by default.
- Local operating-system paths beyond conceptual workspace folder paths.
- Runtime implementation internals that are not part of the proposal contract.

## Model Output

The model may return either a normal assistant message or a proposal draft.

Assistant messages are for chat, help, clarifications, prompt echo/print requests, unsupported requests, and other non-scene tasks. They do not contain operations and do not enter proposal validation.

Proposal drafts are for scene edits only.

- Natural language summary.
- Assumptions.
- Warnings.
- Non-executable notes.
- Affected targets.
- Proposed operations from the allowed operation vocabulary.
- Required validation checks.
- Preview metadata such as estimated voxel changes, risk, confidence, destructive flag, and confirmation requirement.

The proposal must include `executable: false`. Model output is not a command stream and is not an executable patch.

## App Validation Responsibilities

Before any future proposal can be accepted or applied, VoxForge must validate the draft.

- Schema shape.
- Operation allowlist.
- Scene revision.
- Target existence.
- Target version.
- Scope boundaries.
- Ownership mode.
- Source asset protection.
- `Vec3 = [x, y, z]` coordinate shape.
- World bounds.
- Material ids.
- Template ids.
- Operation count.
- Voxel count.
- Destructive operation warnings.
- Required user confirmation.
- Locked or protected targets when those exist.
- Stale state after manual edits.

Validation belongs to VoxForge, not OpenInfer.

The current validator is a proposal-display gate. A `valid` proposal means it is structurally safe to show as a draft, not safe to apply. Future execution still needs an executor, undo transaction, stale revalidation, and user confirmation gates.

## User Confirmation Gates

These actions must remain user-confirmed only.

- Deleting objects, components, layers, or voxels.
- Replacing voxels.
- Whole-scene changes.
- Cross-object or multi-target edits.
- Large voxel changes.
- Source asset changes.
- Applying stale proposals after scene/manual changes.
- Any operation the validator marks blocked or destructive.

## Direct Mutation Prohibitions

AI must never directly mutate:

- Scene data.
- Manual editor state.
- Source assets or templates.
- Project metadata.
- References.
- History or undo stacks.
- Local storage.
- Persistence or cloud state.
- API keys or provider configuration.

## History And Undo

Manual edits and accepted AI edits should eventually share one history and undo system. Accepted AI proposals should become normal validated edit transactions with actor metadata, original request id, proposal id, before revision, after revision, and accepted/rejected status.

Rejected proposals may be recorded as proposal history later, but they must not create committed scene revisions.

## Stale Proposals

Proposals become stale when relevant state changes after the context packet was created.

- Scene revision changes.
- Target object, component, layer, or voxel version changes.
- Selection changes in a way that invalidates scope.
- Active layer changes for a layer-scoped proposal.
- Material or template ids referenced by the proposal are removed or changed.
- Manual edits touch the same affected targets.

Stale proposals must be revalidated. Build Mode must not auto-apply stale proposals.

## Source Assets, Templates, And Instances

Source assets and templates are reusable definitions. Scenes contain placed instances and scene-owned layers.

Normal edits affect selected instances, selected components, selected layers, or the active scene layer. Normal edits must not mutate source assets or reusable templates.

Source assets may change only in explicit source-edit mode or when the user chooses to apply changes back to source. AI source-asset changes must require explicit permission in the context packet and user confirmation before any future application.

Cross-object edits should create a new object/layer or declare a multi-target proposal with explicit ownership and affected targets.
