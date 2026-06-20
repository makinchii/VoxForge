import assert from "node:assert/strict";
import test from "node:test";

import type { VoxelScene } from "../scene/sceneTypes.ts";
import type { AiProposalDraft } from "./proposalTypes.ts";
import type { AiProposalValidationResult } from "./proposalValidationTypes.ts";
import { buildAiProposalPreview } from "./aiPreviewBuilder.ts";

test("buildAiProposalPreview creates proposed scene without mutating original", () => {
  const scene = createScene();
  const proposal = createProposal();
  const result = buildAiProposalPreview(scene, proposal, createValidValidationResult());

  assert.equal(result.status, "previewable");
  assert.equal(scene.objects.length, 1);
  assert.equal(result.proposedScene?.objects.length, 2);
  assert.equal(result.proposedScene?.objects.some((object) => object.objectId === "tree_preview"), true);
});

test("buildAiProposalPreview blocks invalid validation result", () => {
  const result = buildAiProposalPreview(createScene(), createProposal(), {
    ...createValidValidationResult(),
    blocked: true,
    issues: [{ code: "unsupported_operation", severity: "blocked", message: "Blocked." }],
    status: "blocked",
    valid: false,
  });

  assert.equal(result.status, "blocked");
  assert.equal(result.proposedScene, null);
});

function createScene(): VoxelScene {
  return {
    sceneId: "scene_test",
    name: "Test Scene",
    revision: 1,
    world: { size: [32, 16, 32], unit: "voxel" },
    palette: [
      { materialId: "mat_leaf_green", name: "Leaf Green", color: "#22c55e" },
      { materialId: "mat_leaf_pink", name: "Leaf Pink", color: "#f472b6" },
    ],
    objects: [
      {
        objectId: "tree_existing",
        name: "Tree",
        type: "nature.tree",
        version: 1,
        transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
        components: [
          {
            componentId: "tree_existing_leaves",
            name: "Leaves",
            type: "tree.canopy",
            version: 1,
            bounds: { min: [0, 0, 0], max: [1, 1, 1] },
            voxels: [{ voxelId: "leaf_1", position: [0, 0, 0], materialId: "mat_leaf_green" }],
          },
        ],
      },
    ],
  };
}

function createProposal(): AiProposalDraft {
  return {
    type: "ai_proposal",
    proposalId: "proposal_test",
    requestId: "request_test",
    provider: "OpenInfer",
    model: "@oi/beta",
    mode: "build",
    executable: false,
    summary: "Create a preview tree.",
    assumptions: [],
    warnings: [],
    nonExecutableNotes: [],
    baseScene: { sceneId: "scene_test", revision: 1 },
    scope: "whole_scene",
    affectedTargets: [{ kind: "scene", sceneId: "scene_test" }],
    operations: [
      {
        operationId: "op_create_tree",
        type: "createObject",
        ownershipMode: "new_object",
        expectedSceneRevision: 1,
        affectedTargets: [{ kind: "scene", sceneId: "scene_test" }],
        reason: "Preview a new tree.",
        destructive: false,
        requiresUserConfirmation: false,
        newObjectId: "tree_preview",
        name: "Preview Tree",
        templateId: "tpl_tree_oak_small",
        transform: { position: [4, 0, 4], rotation: [0, 0, 0], scale: [1, 1, 1] },
      },
    ],
    requiredValidation: ["schema"],
    preview: {
      risk: "low",
      estimatedVoxelChanges: 0,
      destructiveChange: false,
      requiresUserConfirmation: false,
    },
    validationStatus: "valid",
    validationIssues: [],
  };
}

function createValidValidationResult(): AiProposalValidationResult {
  return {
    status: "valid",
    valid: true,
    stale: false,
    blocked: false,
    userConfirmationRequired: false,
    issues: [],
  };
}
