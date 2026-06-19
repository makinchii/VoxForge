# OpenInfer Notes

## Required Backend

- Base URL: `https://platform.openinfer.io/v1`
- Endpoint: `/responses`
- Full endpoint: `https://platform.openinfer.io/v1/responses`
- Model: `@oi/beta`
- Requests must set `stream: true`.
- API keys must remain server-side and must never be sent to the browser.

## Integration Direction

- Implement OpenInfer access through a server-side route or server action only.
- The client should call VoxForge's own route, not OpenInfer directly.
- Stream response chunks from the server route to the client.
- The first pass route streams text only from `/api/openinfer/text`.
- `/api/openinfer/text` remains a generic provider text stream.
- VoxForge owns the proposal schema, context packet, validation rules, and future application path.
- `/api/agent/plan` is the VoxForge proposal route boundary. Its first scaffold returns non-executing proposal drafts only.
- Structured OpenInfer-backed proposal generation comes later; the current planning route does not call OpenInfer.
- Do not connect the UI to OpenInfer until the manual editor state and AI/manual contract are stable.

## Initial Request Intent

The first prompt flow should support simple proposal-style output, such as:

- Describe a voxel object to add.
- Suggest scene changes.
- Return a human-readable proposal for the bottom/right panel log.
- Later return a JSON patch following `docs/ai-scene-contract.md`.

Future proposal flow:

- The project stores the truth.
- OpenInfer receives compact scene context, selected target detail, scope, ownership mode, available actions, available templates, and constraints.
- Coordinates use `Vec3 = [x, y, z]`.
- OpenInfer returns a proposal draft with `executable: false`.
- The app validates before previewing or applying anything.
- Plan Mode previews proposals first.
- Build Mode is future-only and still requires app-side validation.
- AI never directly mutates the scene.
- Source assets/templates are reusable definitions; scenes contain placed instances.
- Normal edits affect selected instances/components or active scene layers, not source assets.

## Security Rules

- Store the OpenInfer key in server-only environment variables.
- Do not prefix the key with `NEXT_PUBLIC_`.
- Do not log the key.
- Do not serialize the key into React props, client state, or streamed payloads.

## Non-Goals

- Do not implement auth-gated usage yet.
- Do not implement billing, rate limiting, prompt history storage, or analytics yet.
- Do not execute AI scene mutations automatically yet.
- Do not connect `/api/agent/plan` to UI yet.
- Do not add patch execution or scene mutation yet.
