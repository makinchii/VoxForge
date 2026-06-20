# AI Context Packet

The AI context packet is the compact, scoped request shape VoxForge will eventually send to proposal generation. OpenInfer is the provider, but VoxForge owns the context packet, proposal schema, validation rules, and any future application path.

The project stores the truth. The model receives compact context. The model returns a non-executable proposal draft. The app validates before anything is previewed as safe, accepted, applied, or recorded.

All implementation-facing coordinates must use `Vec3 = [x, y, z]`.

## Request Contents

The packet should include:

- User instruction text.
- Mode: `plan` or future-only `build`.
- Manual mode: `manual` or `assist`.
- Workspace metadata: project id, project name, folder name, active scene path, preview scene path.
- Compact scene summary with scene revision and world size.
- Selected target summary and target version when available.
- Selected target detail only when needed and bounded.
- Active manual tool id.
- Active material id.
- Active layer id when layers exist.
- Edit scope.
- Ownership mode.
- Available actions.
- Available templates.
- Project instructions summary.
- Relevant reference summaries.
- Constraints such as max operations, max voxel changes, preservation rules, proposal-only output, source asset permission, and raw voxel permission.

## Request Exclusions

The packet must not include:

- OpenInfer API keys or environment secrets.
- Browser local storage keys.
- Raw reference file contents or `dataUrl` payloads by default.
- Unrelated workspace data.
- Full scene voxel data by default.
- Local operating-system paths beyond conceptual workspace folder paths.

## Model Return Shape

The model should eventually return:

- JSON `assistant_message` for normal chat, help, clarification, or non-scene requests.
- JSON `ai_proposal` with `executable: false`.
- Summary.
- Assumptions.
- Warnings.
- Non-executable notes.
- Affected targets.
- Proposed operations from the allowed operation vocabulary.
- Required validation checks.
- Preview metadata for risk, estimated voxel changes, destructive changes, and confirmation requirements.

Plan Mode previews proposals first. Build Mode remains future-only and must still require app-side validation before mutation. AI never directly mutates the scene.

Normal assistant messages are not proposals and should not show proposal validation state. Scene proposals continue through parse, validation, and future preview/apply gates.

The app remains responsible for validation, preview, acceptance, rejection, history, undo, and any eventual patch execution. User edits and accepted AI edits should eventually share the same history and undo system.

Source assets and templates are reusable definitions. Scenes contain placed instances and scene-owned layers. Normal edits should affect selected placed instances, selected components, or active scene layers. Normal edits must not mutate source assets unless the user explicitly enters source-edit mode or chooses to apply changes back to source.

This pass does not implement live JSON patch execution. It provides type groundwork and a server-side planning route that can parse provider JSON into an unvalidated proposal envelope.

## Planning Route Boundary

`/api/agent/plan` is the server-side VoxForge planning boundary for AI proposal previews. The route accepts a prompt, defaults to Plan Mode, may accept compact context packet fields, and returns a non-executing proposal envelope.

The route response is intentionally conservative:

- `type: "ai_proposal"` inside the proposal.
- `executable: false`.
- `validationStatus: "not_validated"`.
- Explicit notes that no scene changes were applied.
- `parseResult.status: "parsed_not_validated"` only when model JSON matches the non-executing proposal envelope.
- `parseResult.status: "parse_error"` when provider text cannot be parsed into a safe proposal envelope.

When called with `providerMode: "openinfer"`, the route builds the proposal prompt server-side, calls OpenInfer server-side, and attempts to parse strict JSON model output into an `ai_proposal` draft. Parsed output remains untrusted and non-executing until VoxForge validation is implemented.

Parsed proposals are validated for display only. Validation checks schema shape, operation allowlist, scene revision, target existence, target versions, ownership mode, source asset protection, Vec3 shape, world bounds, materials, templates, operation limits, voxel limits, destructive confirmation, and conservative scope boundaries.

Validation status does not authorize execution. The route does not execute patches, mutate scenes, or write history. Those remain future work.
