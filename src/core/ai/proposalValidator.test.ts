import assert from "node:assert/strict";
import test from "node:test";

import type { AiContextPacket } from "./contextPacketTypes.ts";
import type { AiOperationDraft } from "./operationVocabularyTypes.ts";
import type { AiProposalDraft } from "./proposalTypes.ts";
import { validateAiProposalDraft } from "./proposalValidator.ts";

test("validateAiProposalDraft accepts a valid no-op proposal", () => {
  const result = validateAiProposalDraft(createProposal(), createContext());

  assert.equal(result.status, "valid");
  assert.equal(result.valid, true);
  assert.equal(result.issues.length, 0);
});

test("validateAiProposalDraft blocks unsupported operations", () => {
  const result = validateAiProposalDraft(
    createProposal({ operations: [createRenameOperation()] }),
    createContext({ availableActions: [{ type: "createObject" }] }),
  );

  assert.equal(result.status, "blocked");
  assert.equal(result.valid, false);
  assert.equal(result.issues.some((issue) => issue.code === "unsupported_operation"), true);
});

test("validateAiProposalDraft marks stale scene revisions", () => {
  const result = validateAiProposalDraft(createProposal({ baseScene: { sceneId: "scene_test", revision: 1 } }), createContext());

  assert.equal(result.status, "stale");
  assert.equal(result.stale, true);
});

test("validateAiProposalDraft blocks missing targets", () => {
  const result = validateAiProposalDraft(
    createProposal({ operations: [{ ...createRenameOperation(), objectId: "missing_object" }] }),
    createContext(),
  );

  assert.equal(result.status, "blocked");
  assert.equal(result.issues.some((issue) => issue.code === "target_missing"), true);
});

test("validateAiProposalDraft blocks invalid Vec3 and world bounds", () => {
  const result = validateAiProposalDraft(
    createProposal({
      operations: [
        {
          ...createAddVoxelsOperation(),
          voxels: [{ voxelId: "vox_bad", position: [99, 0], materialId: "mat_wall" }],
        } as unknown as AiOperationDraft,
      ],
    }),
    createContext(),
  );

  assert.equal(result.status, "blocked");
  assert.equal(result.issues.some((issue) => issue.code === "vec3_invalid"), true);
});

test("validateAiProposalDraft blocks missing materials and templates", () => {
  const result = validateAiProposalDraft(
    createProposal({
      operations: [
        { ...createAddVoxelsOperation(), voxels: [{ voxelId: "vox_1", position: [1, 0, 1], materialId: "missing" }] },
        { ...createCreateObjectOperation(), templateId: "missing_template" },
      ],
    }),
    createContext(),
  );

  assert.equal(result.status, "blocked");
  assert.equal(result.issues.some((issue) => issue.code === "material_missing"), true);
  assert.equal(result.issues.some((issue) => issue.code === "template_missing"), true);
});

test("validateAiProposalDraft blocks operation and voxel limits", () => {
  const result = validateAiProposalDraft(
    createProposal({
      operations: [
        createAddVoxelsOperation("op_voxels_1"),
        createAddVoxelsOperation("op_voxels_2"),
        createAddVoxelsOperation("op_voxels_3"),
      ],
      preview: { ...createProposal().preview, estimatedVoxelChanges: 3 },
    }),
    createContext({ constraints: { ...createContext().constraints, maxOperations: 2, maxVoxelChanges: 2 } }),
  );

  assert.equal(result.status, "blocked");
  assert.equal(result.issues.some((issue) => issue.code === "operation_limit_exceeded"), true);
  assert.equal(result.issues.some((issue) => issue.code === "voxel_limit_exceeded"), true);
});

test("validateAiProposalDraft blocks destructive operations without confirmation", () => {
  const result = validateAiProposalDraft(
    createProposal({
      operations: [
        {
          operationId: "op_delete",
          type: "deleteObject",
          ownershipMode: "object_instance",
          expectedSceneRevision: 2,
          affectedTargets: [{ kind: "object", objectId: "obj_house", expectedTargetVersion: 4 }],
          reason: "Remove object.",
          destructive: true,
          requiresUserConfirmation: false,
          objectId: "obj_house",
          expectedTargetVersion: 4,
        },
      ],
    }),
    createContext({ availableActions: [{ type: "deleteObject" }] }),
  );

  assert.equal(result.status, "blocked");
  assert.equal(result.userConfirmationRequired, true);
  assert.equal(result.issues.some((issue) => issue.code === "destructive_confirmation_required"), true);
});

function createContext(overrides: Partial<AiContextPacket> = {}): AiContextPacket {
  return {
    requestId: "request_test",
    createdAt: "2026-06-19T00:00:00.000Z",
    provider: "OpenInfer",
    model: "@oi/beta",
    mode: "plan",
    manualMode: "assist",
    userPrompt: "Test request",
    workspace: {
      projectId: "project_test",
      projectName: "Test Project",
      folderName: "test-project",
      activeScenePath: "scenes/main.scene.json",
      referenceSummaries: [],
    },
    editor: {
      activeToolId: "select",
      manualMode: "assist",
      requestMode: "plan",
    },
    scene: {
      sceneId: "scene_test",
      revision: 2,
      world: { size: [16, 8, 16], unit: "voxel" },
      palette: [{ materialId: "mat_wall", name: "Wall", color: "#ffffff" }],
      objects: [
        {
          objectId: "obj_house",
          name: "House",
          type: "building.house",
          version: 4,
          transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
          components: [
            {
              componentId: "cmp_roof",
              name: "Roof",
              type: "roof",
              version: 3,
              bounds: { min: [0, 0, 0], max: [4, 2, 4] },
              voxelCount: 12,
              materialIds: ["mat_wall"],
            },
          ],
        },
      ],
    },
    selection: { selection: { type: "object", objectId: "obj_house" }, targetVersion: 4 },
    availableActions: [
      { type: "createObject" },
      { type: "renameObject" },
      { type: "addVoxels" },
    ],
    availableTemplates: [{ templateId: "tpl_house_simple", name: "House", type: "building.house" }],
    constraints: {
      maxOperations: 4,
      maxVoxelChanges: 20,
      preserveUserWork: true,
      requireProposalOnly: true,
      allowRawVoxelEditing: true,
      allowSourceAssetEditing: false,
      forbiddenActions: [],
    },
    ...overrides,
  };
}

function createProposal(overrides: Partial<AiProposalDraft> = {}): AiProposalDraft {
  return {
    type: "ai_proposal",
    proposalId: "proposal_test",
    requestId: "request_test",
    provider: "OpenInfer",
    model: "@oi/beta",
    mode: "plan",
    executable: false,
    summary: "Test proposal.",
    assumptions: [],
    warnings: [],
    nonExecutableNotes: ["No scene changes were applied."],
    baseScene: { sceneId: "scene_test", revision: 2 },
    scope: "whole_scene",
    affectedTargets: [],
    operations: [],
    requiredValidation: ["schema"],
    preview: {
      risk: "low",
      confidence: 0.8,
      estimatedVoxelChanges: 0,
      destructiveChange: false,
      requiresUserConfirmation: false,
    },
    validationStatus: "not_validated",
    validationIssues: [],
    ...overrides,
  };
}

function createRenameOperation(): AiOperationDraft {
  return {
    operationId: "op_rename",
    type: "renameObject",
    ownershipMode: "object_instance",
    expectedSceneRevision: 2,
    affectedTargets: [{ kind: "object", objectId: "obj_house", expectedTargetVersion: 4 }],
    reason: "Rename object.",
    destructive: false,
    requiresUserConfirmation: false,
    objectId: "obj_house",
    expectedTargetVersion: 4,
    name: "Cottage",
  };
}

function createCreateObjectOperation(): AiOperationDraft {
  return {
    operationId: "op_create",
    type: "createObject",
    ownershipMode: "new_object",
    expectedSceneRevision: 2,
    affectedTargets: [{ kind: "scene", sceneId: "scene_test" }],
    reason: "Create object.",
    destructive: false,
    requiresUserConfirmation: false,
    newObjectId: "obj_new",
    name: "New House",
    templateId: "tpl_house_simple",
    transform: { position: [2, 0, 2], rotation: [0, 0, 0], scale: [1, 1, 1] },
  };
}

function createAddVoxelsOperation(operationId = "op_voxels"): AiOperationDraft {
  return {
    operationId,
    type: "addVoxels",
    ownershipMode: "object_component",
    expectedSceneRevision: 2,
    affectedTargets: [{ kind: "component", objectId: "obj_house", componentId: "cmp_roof", expectedTargetVersion: 3 }],
    reason: "Add detail voxels.",
    destructive: false,
    requiresUserConfirmation: false,
    objectId: "obj_house",
    componentId: "cmp_roof",
    expectedTargetVersion: 3,
    voxels: [{ voxelId: `${operationId}_vox`, position: [1, 0, 1], materialId: "mat_wall" }],
  };
}
