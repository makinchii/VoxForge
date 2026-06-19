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
- Structured JSON patch generation comes later through the AI scene contract.
- Treat the first route as visible product infrastructure: the AI panel should show provider status, model `@oi/beta`, streaming state, output text, and errors.
- The first pass should connect the AI panel to a server-side streaming text route, even if structured patch generation uses hardcoded fallback patches.
- Live OpenInfer output should be accumulated from streamed text and displayed in the AI panel.

## Initial Request Intent

The first prompt flow should support simple proposal-style output, such as:

- Describe a voxel object to add.
- Suggest scene changes.
- Return a human-readable proposal for the bottom/right panel log.
- Later return a JSON patch following `docs/ai-scene-contract.md`.

## Security Rules

- Store the OpenInfer key in server-only environment variables.
- Do not prefix the key with `NEXT_PUBLIC_`.
- Do not log the key.
- Do not serialize the key into React props, client state, or streamed payloads.

## Non-Goals

- Do not implement auth-gated usage yet.
- Do not implement billing, rate limiting, prompt history storage, or analytics yet.
- Do not execute AI scene mutations automatically yet.
