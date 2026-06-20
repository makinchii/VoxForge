import type { AiContextPacket } from "./contextPacketTypes";
import type { AiEditScope, AiOperationOwnershipMode } from "./aiModeTypes";
import type { AiOperationType } from "./operationVocabularyTypes";
import type { AiProposalDraft } from "./proposalTypes";
import type {
  AiProposalValidationIssue,
  AiProposalValidationIssueCode,
  AiProposalValidationResult,
  AiProposalValidationStatus,
} from "./proposalValidationTypes";

type OperationRecord = Record<string, unknown> & {
  operationId?: unknown;
  type?: unknown;
  ownershipMode?: unknown;
  expectedSceneRevision?: unknown;
  affectedTargets?: unknown;
  reason?: unknown;
  destructive?: unknown;
  requiresUserConfirmation?: unknown;
};

const operationOwnership: Record<AiOperationType, AiOperationOwnershipMode[]> = {
  createObject: ["new_object"],
  deleteObject: ["object_instance"],
  renameObject: ["object_instance"],
  setObjectTransform: ["object_instance"],
  setObjectVisibility: ["object_instance"],
  addComponent: ["object_component"],
  removeComponent: ["object_component"],
  setComponentMaterial: ["object_component"],
  addVoxels: ["object_component", "scene_layer"],
  removeVoxels: ["object_component", "scene_layer"],
  replaceVoxels: ["object_component", "scene_layer"],
  createLayer: ["scene_layer"],
  moveObjectToLayer: ["object_instance"],
};

const destructiveOperations = new Set<AiOperationType>([
  "deleteObject",
  "removeComponent",
  "removeVoxels",
  "replaceVoxels",
]);

export function validateAiProposalDraft(
  proposal: AiProposalDraft,
  context: AiContextPacket,
): AiProposalValidationResult {
  const issues: AiProposalValidationIssue[] = [];
  const allowedActions = new Set(context.availableActions.map((action) => action.type));
  const forbiddenActions = new Set(context.constraints.forbiddenActions);
  const materialIds = new Set(context.scene.palette.map((material) => material.materialId));
  const templateIds = new Set(context.availableTemplates.map((template) => template.templateId));

  if (proposal.executable !== false) {
    addIssue(issues, "schema_invalid", "blocked", "Proposal must be non-executable.");
  }

  if (proposal.type !== "ai_proposal") {
    addIssue(issues, "schema_invalid", "blocked", "Proposal type must be ai_proposal.");
  }

  if (proposal.baseScene.sceneId !== context.scene.sceneId) {
    addIssue(issues, "scene_revision_stale", "blocked", "Proposal targets a different scene.");
  }

  if (proposal.baseScene.revision !== context.scene.revision) {
    addIssue(issues, "scene_revision_stale", "blocked", "Proposal scene revision is stale.");
  }

  if (proposal.operations.length > context.constraints.maxOperations) {
    addIssue(issues, "operation_limit_exceeded", "blocked", "Proposal exceeds the operation limit.");
  }

  const estimatedVoxelChanges = proposal.preview.estimatedVoxelChanges;

  if (estimatedVoxelChanges > context.constraints.maxVoxelChanges) {
    addIssue(issues, "voxel_limit_exceeded", "blocked", "Proposal preview exceeds the voxel change limit.");
  }

  if (proposal.preview.destructiveChange && !proposal.preview.requiresUserConfirmation) {
    addIssue(issues, "destructive_confirmation_required", "blocked", "Destructive proposal preview requires user confirmation.", {
      userConfirmationRequired: true,
    });
  } else if (proposal.preview.requiresUserConfirmation) {
    addIssue(issues, "destructive_confirmation_required", "warning", "Proposal requires user confirmation before any future application.", {
      userConfirmationRequired: true,
    });
  }

  for (const target of proposal.affectedTargets) {
    validateTargetRef(target as Record<string, unknown>, context, issues);
  }

  let rawVoxelChanges = 0;

  for (const operation of proposal.operations as OperationRecord[]) {
    rawVoxelChanges += validateOperation(operation, context, {
      allowedActions,
      forbiddenActions,
      materialIds,
      templateIds,
      issues,
      scope: proposal.scope,
    });
  }

  if (rawVoxelChanges > context.constraints.maxVoxelChanges) {
    addIssue(issues, "voxel_limit_exceeded", "blocked", "Raw voxel operations exceed the voxel change limit.");
  }

  return summarizeIssues(issues);
}

function validateOperation(
  operation: OperationRecord,
  context: AiContextPacket,
  options: {
    allowedActions: Set<AiOperationType>;
    forbiddenActions: Set<AiOperationType>;
    materialIds: Set<string>;
    templateIds: Set<string>;
    issues: AiProposalValidationIssue[];
    scope: AiEditScope;
  },
): number {
  const operationId = typeof operation.operationId === "string" ? operation.operationId : undefined;

  if (!operationId || typeof operation.reason !== "string") {
    addIssue(options.issues, "schema_invalid", "blocked", "Operation is missing operationId or reason.", { operationId });
  }

  if (!isOperationType(operation.type)) {
    addIssue(options.issues, "unsupported_operation", "blocked", "Operation type is not supported.", { operationId });
    return 0;
  }

  const type = operation.type;

  if (!options.allowedActions.has(type)) {
    addIssue(options.issues, "unsupported_operation", "blocked", `${type} is not in availableActions.`, { operationId });
  }

  if (options.forbiddenActions.has(type)) {
    addIssue(options.issues, "unsupported_operation", "blocked", `${type} is forbidden by request constraints.`, { operationId });
  }

  if (!isOwnershipMode(operation.ownershipMode) || !operationOwnership[type].includes(operation.ownershipMode)) {
    addIssue(options.issues, "ownership_not_allowed", "blocked", `${type} uses an invalid ownership mode.`, { operationId });
  }

  if (operation.ownershipMode === "source_asset" && !context.constraints.allowSourceAssetEditing) {
    addIssue(options.issues, "source_asset_edit_blocked", "blocked", "Source asset edits are blocked.", { operationId });
  }

  if (operation.expectedSceneRevision !== context.scene.revision) {
    addIssue(options.issues, "scene_revision_stale", "blocked", "Operation scene revision is stale.", { operationId });
  }

  if (!Array.isArray(operation.affectedTargets)) {
    addIssue(options.issues, "schema_invalid", "blocked", "Operation affectedTargets must be an array.", { operationId });
  } else {
    for (const target of operation.affectedTargets) {
      validateTargetRef(target, context, options.issues, operationId);
    }
  }

  if (destructiveOperations.has(type) && operation.requiresUserConfirmation !== true) {
    addIssue(options.issues, "destructive_confirmation_required", "blocked", `${type} requires user confirmation.`, {
      operationId,
      userConfirmationRequired: true,
    });
  }

  validateScope(operation, context, options.scope, options.issues, operationId);

  switch (type) {
    case "createObject":
      validateString(operation.templateId, "template_missing", "Create object is missing a template id.", options.issues, operationId);
      validateTemplateId(operation.templateId, options.templateIds, options.issues, operationId);
      validateTransform(operation.transform, context, options.issues, operationId);
      return 0;
    case "renameObject":
    case "deleteObject":
    case "setObjectVisibility":
      validateObjectTarget(operation.objectId, operation.expectedTargetVersion, context, options.issues, operationId);
      return 0;
    case "setObjectTransform":
      validateObjectTarget(operation.objectId, operation.expectedTargetVersion, context, options.issues, operationId);
      validateTransform(operation.transform, context, options.issues, operationId);
      return 0;
    case "addComponent":
      validateObjectTarget(operation.objectId, operation.expectedTargetVersion, context, options.issues, operationId);
      if (operation.templateId !== undefined) {
        validateTemplateId(operation.templateId, options.templateIds, options.issues, operationId);
      }
      if (operation.transform !== undefined) {
        validateTransform(operation.transform, context, options.issues, operationId);
      }
      return 0;
    case "removeComponent":
      validateComponentTarget(operation.objectId, operation.componentId, operation.expectedTargetVersion, context, options.issues, operationId);
      return 0;
    case "setComponentMaterial":
      validateComponentTarget(operation.objectId, operation.componentId, operation.expectedTargetVersion, context, options.issues, operationId);
      validateMaterialId(operation.toMaterialId, options.materialIds, options.issues, operationId);
      return 0;
    case "addVoxels":
      validateVoxelOperationTarget(operation, context, options.issues, operationId);
      return validateVoxelDrafts(operation.voxels, context, options.materialIds, options.issues, operationId);
    case "removeVoxels":
      validateVoxelOperationTarget(operation, context, options.issues, operationId);
      return Array.isArray(operation.voxelIds) ? operation.voxelIds.length : 0;
    case "replaceVoxels":
      validateVoxelOperationTarget(operation, context, options.issues, operationId);
      return (
        (Array.isArray(operation.removeVoxelIds) ? operation.removeVoxelIds.length : 0) +
        validateVoxelDrafts(operation.addVoxels, context, options.materialIds, options.issues, operationId)
      );
    case "createLayer":
      return 0;
    case "moveObjectToLayer":
      validateObjectTarget(operation.objectId, operation.expectedTargetVersion, context, options.issues, operationId);
      if (typeof operation.layerId !== "string" || !context.scene.layers?.some((layer) => layer.layerId === operation.layerId)) {
        addIssue(options.issues, "target_missing", "blocked", "Target layer does not exist.", { operationId });
      }
      return 0;
  }
}

function validateVoxelOperationTarget(
  operation: OperationRecord,
  context: AiContextPacket,
  issues: AiProposalValidationIssue[],
  operationId?: string,
) {
  if (operation.ownershipMode === "object_component") {
    validateComponentTarget(operation.objectId, operation.componentId, operation.expectedTargetVersion, context, issues, operationId);
    return;
  }

  if (operation.ownershipMode === "scene_layer") {
    if (typeof operation.layerId !== "string") {
      addIssue(issues, "target_missing", "blocked", "Voxel operation target layer does not exist.", { operationId });
    }

    if (context.scene.layers && !context.scene.layers.some((layer) => layer.layerId === operation.layerId)) {
      addIssue(issues, "target_missing", "blocked", "Voxel operation target layer does not exist.", { operationId });
    }
  }
}

function validateTargetRef(
  target: unknown,
  context: AiContextPacket,
  issues: AiProposalValidationIssue[],
  operationId?: string,
) {
  if (!isObject(target) || typeof target.kind !== "string") {
    addIssue(issues, "schema_invalid", "blocked", "Affected target is invalid.", { operationId });
    return;
  }

  if (target.kind === "scene") {
    if (target.sceneId !== undefined && target.sceneId !== context.scene.sceneId) {
      addIssue(issues, "target_missing", "blocked", "Target scene does not exist.", { operationId });
    }
    return;
  }

  if (target.kind === "object") {
    validateObjectTarget(target.objectId, target.expectedTargetVersion, context, issues, operationId);
    return;
  }

  if (target.kind === "component") {
    validateComponentTarget(target.objectId, target.componentId, target.expectedTargetVersion, context, issues, operationId);
    return;
  }

  if (target.kind === "layer") {
    if (typeof target.layerId !== "string" || !context.scene.layers?.some((layer) => layer.layerId === target.layerId)) {
      addIssue(issues, "target_missing", "blocked", "Target layer does not exist.", { operationId });
    }
  }
}

function validateObjectTarget(
  objectId: unknown,
  expectedTargetVersion: unknown,
  context: AiContextPacket,
  issues: AiProposalValidationIssue[],
  operationId?: string,
) {
  const object = typeof objectId === "string" ? context.scene.objects.find((item) => item.objectId === objectId) : undefined;

  if (!object) {
    addIssue(issues, "target_missing", "blocked", "Target object does not exist.", { operationId });
    return;
  }

  if (expectedTargetVersion !== undefined && expectedTargetVersion !== object.version) {
    addIssue(issues, "target_version_stale", "blocked", "Target object version is stale.", { operationId });
  }
}

function validateComponentTarget(
  objectId: unknown,
  componentId: unknown,
  expectedTargetVersion: unknown,
  context: AiContextPacket,
  issues: AiProposalValidationIssue[],
  operationId?: string,
) {
  const object = typeof objectId === "string" ? context.scene.objects.find((item) => item.objectId === objectId) : undefined;
  const component = typeof componentId === "string" ? object?.components.find((item) => item.componentId === componentId) : undefined;

  if (!object || !component) {
    addIssue(issues, "target_missing", "blocked", "Target component does not exist.", { operationId });
    return;
  }

  if (expectedTargetVersion !== undefined && expectedTargetVersion !== component.version) {
    addIssue(issues, "target_version_stale", "blocked", "Target component version is stale.", { operationId });
  }
}

function validateScope(
  operation: OperationRecord,
  context: AiContextPacket,
  scope: AiEditScope,
  issues: AiProposalValidationIssue[],
  operationId?: string,
) {
  const selection = context.selection.selection;

  if (scope === "selected_object_only" && selection.type === "object" && operation.type !== "createObject") {
    if (operation.objectId !== selection.objectId) {
      addIssue(issues, "scope_violation", "blocked", "Operation is outside the selected object scope.", { operationId });
    }
  }

  if (scope === "selected_component_only" && selection.type === "component") {
    if (operation.objectId !== selection.objectId || operation.componentId !== selection.componentId) {
      addIssue(issues, "scope_violation", "blocked", "Operation is outside the selected component scope.", { operationId });
    }
  }

  if (scope === "create_new_object_only" && operation.type !== "createObject") {
    addIssue(issues, "scope_violation", "blocked", "Scope only allows creating new objects.", { operationId });
  }
}

function validateTransform(
  value: unknown,
  context: AiContextPacket,
  issues: AiProposalValidationIssue[],
  operationId?: string,
) {
  if (!isObject(value) || !isVec3(value.position) || !isVec3(value.rotation) || !isVec3(value.scale)) {
    addIssue(issues, "vec3_invalid", "blocked", "Transform must contain Vec3 position, rotation, and scale.", { operationId });
    return;
  }

  validateWorldPosition(value.position, context, issues, operationId);
}

function validateVoxelDrafts(
  value: unknown,
  context: AiContextPacket,
  materialIds: Set<string>,
  issues: AiProposalValidationIssue[],
  operationId?: string,
): number {
  if (!Array.isArray(value)) {
    addIssue(issues, "schema_invalid", "blocked", "Voxel operation must include voxel drafts.", { operationId });
    return 0;
  }

  for (const voxel of value) {
    if (!isObject(voxel) || !isVec3(voxel.position)) {
      addIssue(issues, "vec3_invalid", "blocked", "Voxel draft position must be a Vec3.", { operationId });
      continue;
    }

    validateWorldPosition(voxel.position, context, issues, operationId);
    validateMaterialId(voxel.materialId, materialIds, issues, operationId);
  }

  return value.length;
}

function validateWorldPosition(
  value: [number, number, number],
  context: AiContextPacket,
  issues: AiProposalValidationIssue[],
  operationId?: string,
) {
  const [x, y, z] = value;
  const [maxX, maxY, maxZ] = context.scene.world.size;

  if (x < 0 || y < 0 || z < 0 || x >= maxX || y >= maxY || z >= maxZ) {
    addIssue(issues, "world_bounds_exceeded", "blocked", "Vec3 position exceeds world bounds.", { operationId });
  }
}

function validateMaterialId(
  value: unknown,
  materialIds: Set<string>,
  issues: AiProposalValidationIssue[],
  operationId?: string,
) {
  if (typeof value !== "string" || !materialIds.has(value)) {
    addIssue(issues, "material_missing", "blocked", "Material id does not exist in the scene palette.", { operationId });
  }
}

function validateTemplateId(
  value: unknown,
  templateIds: Set<string>,
  issues: AiProposalValidationIssue[],
  operationId?: string,
) {
  if (typeof value !== "string" || !templateIds.has(value)) {
    addIssue(issues, "template_missing", "blocked", "Template id is not available.", { operationId });
  }
}

function validateString(
  value: unknown,
  code: AiProposalValidationIssueCode,
  message: string,
  issues: AiProposalValidationIssue[],
  operationId?: string,
) {
  if (typeof value !== "string" || value.trim().length === 0) {
    addIssue(issues, code, "blocked", message, { operationId });
  }
}

function summarizeIssues(issues: AiProposalValidationIssue[]): AiProposalValidationResult {
  const blocked = issues.some((issue) => issue.severity === "blocked");
  const stale = issues.some((issue) => issue.code === "scene_revision_stale" || issue.code === "target_version_stale");
  const userConfirmationRequired = issues.some((issue) => issue.userConfirmationRequired);
  const hasError = issues.some((issue) => issue.severity === "error");
  const hasWarning = issues.some((issue) => issue.severity === "warning");
  let status: AiProposalValidationStatus = "valid";

  if (blocked) {
    status = stale ? "stale" : "blocked";
  } else if (hasError) {
    status = "invalid";
  } else if (hasWarning || userConfirmationRequired) {
    status = "warning";
  }

  return {
    status,
    valid: issues.length === 0,
    stale,
    blocked,
    userConfirmationRequired,
    issues,
  };
}

function addIssue(
  issues: AiProposalValidationIssue[],
  code: AiProposalValidationIssueCode,
  severity: AiProposalValidationIssue["severity"],
  message: string,
  options: Pick<AiProposalValidationIssue, "operationId" | "affectedTarget" | "userConfirmationRequired"> = {},
) {
  issues.push({
    code,
    severity,
    message,
    ...options,
  });
}

function isOperationType(value: unknown): value is AiOperationType {
  return typeof value === "string" && value in operationOwnership;
}

function isOwnershipMode(value: unknown): value is AiOperationOwnershipMode {
  return (
    value === "scene_layer" ||
    value === "object_instance" ||
    value === "object_component" ||
    value === "source_asset" ||
    value === "new_object"
  );
}

function isVec3(value: unknown): value is [number, number, number] {
  return Array.isArray(value) && value.length === 3 && value.every((item) => typeof item === "number" && Number.isFinite(item));
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object");
}
