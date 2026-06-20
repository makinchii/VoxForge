import assert from "node:assert/strict";
import test from "node:test";

import { formatAiPlanResponseForUser } from "./aiPlanDisplay.ts";
import type { AiPlanResponse } from "./planRouteTypes.ts";

test("formatAiPlanResponseForUser hides raw JSON on parse failures", () => {
  const response = createResponse({
    generationStatus: "parse_error",
    rawModelText: '{ "type": "ai_proposal", "summary": "raw json should not show" }',
    parseResult: {
      status: "parse_error",
      rawModelText: '{ "type": "ai_proposal" }',
      error: { message: "bad json", rawModelText: '{ "type": "ai_proposal" }' },
    },
  });

  const text = formatAiPlanResponseForUser(response);

  assert.match(text, /could not convert/i);
  assert.doesNotMatch(text, /Raw output/i);
  assert.doesNotMatch(text, /"type"/i);
  assert.doesNotMatch(text, /parse_error/i);
});

test("formatAiPlanResponseForUser summarizes proposal operations", () => {
  const response = createResponse({
    generationStatus: "validated",
    proposal: {
      ...baseProposal(),
      summary: "Expand the pond into a larger lake.",
      affectedTargets: [{ kind: "object", objectId: "pond_1" }],
      operations: [
        {
          operationId: "op_add_water",
          type: "addVoxels",
          ownershipMode: "object_component",
          expectedSceneRevision: 1,
          affectedTargets: [{ kind: "object", objectId: "pond_1" }],
          reason: "Expand the water surface.",
          destructive: false,
          requiresUserConfirmation: false,
          objectId: "pond_1",
          componentId: "pond_water",
          expectedTargetVersion: 1,
          voxels: [{ voxelId: "v1", position: [1, 0, 1], materialId: "mat_water" }],
        },
      ],
    },
  });

  const text = formatAiPlanResponseForUser(response);

  assert.match(text, /Proposed Scene Plan/);
  assert.match(text, /Expand the pond/);
  assert.match(text, /Add 1 voxel/);
});

function createResponse(overrides: Partial<AiPlanResponse>): AiPlanResponse {
  return {
    type: "agent_plan",
    executable: false,
    provider: {
      provider: "OpenInfer",
      configured: true,
      baseUrl: "https://platform.openinfer.io/v1",
      model: "@oi/beta",
    },
    proposal: baseProposal(),
    message: "ok",
    ...overrides,
  };
}

function baseProposal(): AiPlanResponse["proposal"] {
  return {
    type: "ai_proposal",
    proposalId: "proposal_1",
    requestId: "request_1",
    provider: "OpenInfer",
    model: "@oi/beta",
    mode: "plan",
    executable: false,
    summary: "OpenInfer returned malformed proposal text. No scene changes were applied.",
    assumptions: [],
    warnings: ["The model output could not be parsed as strict proposal JSON."],
    nonExecutableNotes: ["No scene changes were applied."],
    baseScene: { sceneId: "scene_1", revision: 1 },
    scope: "whole_scene",
    affectedTargets: [],
    operations: [],
    requiredValidation: ["schema"],
    preview: {
      risk: "low",
      estimatedVoxelChanges: 0,
      destructiveChange: false,
      requiresUserConfirmation: false,
    },
    validationStatus: "not_validated",
    validationIssues: [],
  };
}
