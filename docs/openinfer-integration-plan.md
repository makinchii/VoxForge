# OpenInfer Integration Plan

## 1. Why OpenInfer Matters to VoxForge

VoxForge is an AI-assisted voxel editor, not a one-shot generation tool. Voxel editing is highly iterative: users make many small creative requests, preview alternatives, accept or reject patches, and refine selected parts of the scene.

OpenInfer should be the default AI provider for the hackathon build because its distributed inference engine makes repeated agent workflows more practical and cost-conscious. The product should treat OpenInfer as a visible part of the creative workflow, not as a hidden API call behind a generic prompt box.

OpenInfer powers the provider layer that can stream model output for AI-assisted voxel proposals. VoxForge owns the scene truth, context packet, proposal schema, validation, preview, application, history, and undo.

## 2. Product-Level Integration

The UI should make OpenInfer status and activity visible in the editor shell.

- OpenInfer status indicator: shows connected, connecting, disconnected, or error state.
- Model label: displays `@oi/beta` in the AI panel or top bar.
- Streaming state: shows when a response is actively streaming.
- Plan Mode / Build Mode: lets the user choose whether AI patches are previewed first or applied immediately after validation.
- Agent Activity / Inference Log: shows recent prompts, streaming progress, returned patch summaries, validation status, and errors.
- Patch Preview panel: shows the proposed operations, affected objects/components, safety flags, and accept/reject controls.

OpenInfer should be presented as the inference engine for VoxForge's scene agent. The user should understand when the app is waiting for OpenInfer, what model is being used, and whether the returned patch is preview-only or auto-applied.

First-pass product target:

- Show an OpenInfer connection/model status row in the AI panel.
- Show model `@oi/beta`.
- Keep `/api/openinfer/text` as a generic provider text stream.
- Add VoxForge proposal planning later through an app-owned route such as `/api/agent/plan`.
- Keep patch execution disabled until structured proposal validation and undo integration are implemented.

## 3. API Facts

- Base URL: `https://platform.openinfer.io/v1`
- Responses endpoint: `/responses`
- Full endpoint: `https://platform.openinfer.io/v1/responses`
- Model: `@oi/beta`
- Streaming: `stream: true`
- Text input can be a plain string.
- Vision input can use `input_image` and `input_text` blocks.
- The app should parse `response.output_text.delta` events and finish on `response.completed`.
- Implementation-facing coordinates use `Vec3 = [x, y, z]`.

OpenInfer must be called from server routes only. Browser code must never call OpenInfer directly and must never receive the API key.

API keys belong in `.env.local` using a server-only variable name such as `OPENINFER_API_KEY`. Do not use `NEXT_PUBLIC_` for OpenInfer secrets.

## 4. Server Route Architecture

Low-level provider routes:

- `/api/openinfer/text`
- `/api/openinfer/vision`
- `/api/openinfer/models`

VoxForge agent routes:

- `/api/agent/plan`
- `/api/agent/build`

The `/api/openinfer/*` routes are provider adapters. They should handle OpenInfer request formatting, authentication, streaming, and provider-specific response parsing.

The `/api/agent/*` routes are VoxForge-specific. They should build prompts, summarize scenes, include selection/scope, list available actions/templates, call OpenInfer through the provider layer, distinguish assistant messages from scene proposals, parse JSON patches, validate patch shape, and return validated proposals or validation errors.

First-pass provider target: keep `/api/openinfer/text` as generic provider infrastructure. The browser should call VoxForge routes only when the UI integration pass is ready; it must not call OpenInfer directly.

First-pass agent target: `/api/agent/plan` is VoxForge-owned proposal infrastructure. It returns normal assistant messages for non-scene requests and non-executing proposal envelopes with `executable: false` for scene edits. In scaffold mode it returns a deterministic empty proposal. In OpenInfer mode it calls OpenInfer server-side, parses strict JSON model output, and validates scene proposals for display only. It does not execute operations or mutate scenes.

Route responsibilities:

- `/api/openinfer/text`: sends text-only requests to OpenInfer and streams output.
- `/api/openinfer/vision`: sends image/text requests to OpenInfer and streams output.
- `/api/openinfer/models`: reports configured provider/model status for the UI.
- `/api/agent/plan`: creates a scoped AI planning response and returns a non-executable proposal draft with parse and validation metadata. Validation is display-only until executor, undo, and confirmation gates exist.
- `/api/agent/build`: future-only route that may request faster application but must still require app-side validation, conflict checks, confirmation gates, and undo integration.

## 5. Core Workflows

### Prompt-to-scene

Input: user prompt with no specific scene selection, such as "Create a small cozy voxel cottage with a pond."

OpenInfer role: generate a structured scene patch using available object/templates and allowed scene creation actions.

App role: provide world constraints, available templates, palette, action set, and max change limits; validate the returned patch before preview/apply.

Output: a `scene_patch` proposal that creates new objects or a new scene from templates.

### Prompt-to-edit-selection

Input: user selects an object/component/region and prompts an edit, such as "Make this roof more Japanese-inspired and darker."

OpenInfer role: generate a patch scoped to the selected target using the AI scene contract.

App role: send compact scene summary, selected target detail, allowed scope, available templates/actions, target versions, and constraints; reject edits outside scope.

Output: a previewable or buildable patch that modifies only the allowed target.

### Reference-image-to-scene-plan

Input: user supplies a reference image plus text instructions, such as "Use this image as inspiration for a small voxel shrine."

OpenInfer role: interpret the reference image and produce a scene plan or structured patch proposal.

App role: send `input_image` and `input_text` blocks from a server route, constrain output to available templates/actions, and validate the resulting patch before preview/apply.

Output: a scene plan or patch proposal. For the hackathon MVP, this can remain a future workflow and does not require image upload implementation.

## 6. Efficient Context Strategy

VoxForge should avoid sending full voxel dumps unless they are needed for a selected target or small detailed edit.

Default context sent to OpenInfer should include:

- Compact scene summary with scene ID, revision, world bounds, object IDs, object names, object types, transforms, bounds, component IDs, component names, component types, and versions.
- Selected target detail when the user selects an object, component, region, or voxel.
- Allowed edit scope.
- Available actions.
- Available templates.
- Palette/material IDs.
- Constraints such as max voxel changes, preserve user work, require patch only, and raw voxel edit permission.

Full voxel data should be sent only for selected target detail, small regions, or raw voxel operations where the model must reason about exact local geometry.

## 7. Patch Generation Strategy

OpenInfer should return JSON scene patches using `docs/ai-scene-contract.md`.

The model should not return prose instructions as the primary result. It should return a `scene_patch` object with patch ID, base scene ID, base scene revision, summary, scope, operations, and safety metadata.

The app validates proposals before previewing or applying them. Validation should check schema, operation allowlist, target existence, target versions, scope boundaries, world bounds, material IDs, template IDs, voxel change limits, destructive operations, raw voxel permissions, source asset protection, and stale revisions. AI output alone is never trusted as scene mutation authority.

For large edits, prefer high-level template/component operations. For small detail edits, allow raw voxel operations only when explicitly enabled by the request constraints.

## 8. Plan Mode and Build Mode

Plan Mode previews patches:

- User prompts OpenInfer.
- OpenInfer streams a patch response.
- App validates the patch.
- App shows a preview/diff and safety flags.
- User accepts, rejects, or revises.
- Scene state is not mutated until acceptance.

Build Mode is future-only. When implemented, it may request faster application of valid proposals:

- User prompts OpenInfer.
- OpenInfer streams a patch response.
- App validates the patch.
- If the patch is safe, current, and non-conflicting, app applies it.
- The edit is recorded in history and remains undoable.

Both modes require validation. Neither mode allows the AI to bypass the scene contract or mutate the scene directly.

Source assets and templates are reusable definitions. Scenes contain placed instances and scene-owned layers. Normal edits affect selected instances, selected components, or active scene layers, not reusable source assets, unless source-edit mode or Apply to Source is explicit and confirmed.

## 9. Future MongoDB/AWS Integration

MongoDB can store:

- `projects`
- `scenes`
- `patches`
- `prompt_history`
- `inference_logs`
- `accepted_rejected_proposals`
- `agent_memory_summaries`

Stored records should include prompts, patches, scene revisions, model info, accepted/rejected status, validation results, and compact agent memory summaries. User edits and accepted AI edits should eventually share the same history and undo model.

AWS/S3 can store:

- Reference images.
- Thumbnails.
- Exported scene files.
- Exported assets.

MongoDB and AWS/S3 are future persistence layers. They are not required for the MVP. The local `.voxforge.json` format and AI scene contract should make sync to those services straightforward later.

## 10. Hackathon Demo Script

1. Open the sample VoxForge scene in the editor workspace.
2. Point out the OpenInfer status indicator showing connected.
3. Point out the active model label: `@oi/beta`.
4. Select the roof component on the sample house.
5. Switch to Plan Mode.
6. Enter: "Make this roof more Japanese-inspired and darker."
7. Show the OpenInfer response streaming into the AI panel.
8. Show the generated patch summary and operation list in Patch Preview.
9. Show validation status and safety flags.
10. Apply the patch.
11. Show the roof update in the viewport.
12. Show the accepted patch recorded in the Agent Activity / Inference Log.
