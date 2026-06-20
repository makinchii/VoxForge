import type { AiEditScope } from "./aiModeTypes";
import type { AiProposalParseResult } from "./proposalParseTypes";
import type { AiProposalDraft, AiProposalPreview } from "./proposalTypes";

export type AiParsedModelResponse =
  | {
      kind: "assistant_message";
      message: string;
      reason?: "non_scene_request" | "clarification_needed" | "unsupported_request" | "provider_text";
      rawModelText: string;
    }
  | {
      kind: "scene_proposal";
      parseResult: AiProposalParseResult;
      rawModelText: string;
    };

export function parseAiModelResponse(rawModelText: string): AiParsedModelResponse {
  const jsonText = extractJsonObject(rawModelText);

  if (!jsonText) {
    return {
      kind: "assistant_message",
      message: rawModelText.trim(),
      reason: "provider_text",
      rawModelText,
    };
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return {
      kind: "scene_proposal",
      parseResult: createParseError(rawModelText, "Model output was not valid JSON."),
      rawModelText,
    };
  }

  if (isAssistantMessage(parsed)) {
    return {
      kind: "assistant_message",
      message: parsed.message,
      reason: parsed.reason,
      rawModelText,
    };
  }

  return {
    kind: "scene_proposal",
    parseResult: parseAiProposalDraft(rawModelText),
    rawModelText,
  };
}

export function parseAiProposalDraft(rawModelText: string): AiProposalParseResult {
  const jsonText = extractJsonObject(rawModelText);

  if (!jsonText) {
    return createParseError(rawModelText, "Model output did not contain a JSON object.");
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return createParseError(rawModelText, "Model output was not valid JSON.");
  }

  const proposal = normalizeParsedProposal(parsed);

  if ("error" in proposal) {
    return createParseError(rawModelText, proposal.error);
  }

  return {
    status: "parsed_not_validated",
    rawModelText,
    proposal: proposal.proposal,
  };
}

function normalizeParsedProposal(value: unknown): { proposal: AiProposalDraft } | { error: string } {
  if (!isObject(value) || Array.isArray(value)) {
    return { error: "Parsed proposal must be a JSON object." };
  }

  if (value.type !== "ai_proposal") {
    return { error: "Parsed proposal type must be ai_proposal." };
  }

  if (value.executable !== false) {
    return { error: "Parsed proposal must include executable: false." };
  }

  if (value.provider !== "OpenInfer") {
    return { error: "Parsed proposal provider must be OpenInfer." };
  }

  if (value.mode !== "plan" && value.mode !== "build") {
    return { error: "Parsed proposal mode must be plan or build." };
  }

  if (!isRequiredString(value.proposalId)) {
    return { error: "Parsed proposal is missing proposalId." };
  }

  if (!isRequiredString(value.requestId)) {
    return { error: "Parsed proposal is missing requestId." };
  }

  if (!isRequiredString(value.model)) {
    return { error: "Parsed proposal is missing model." };
  }

  if (!isRequiredString(value.summary)) {
    return { error: "Parsed proposal is missing summary." };
  }

  if (!isStringArray(value.assumptions)) {
    return { error: "Parsed proposal assumptions must be an array of strings." };
  }

  if (!isStringArray(value.warnings)) {
    return { error: "Parsed proposal warnings must be an array of strings." };
  }

  const nonExecutableNotes = normalizeStringArray(value.nonExecutableNotes);

  if (!nonExecutableNotes) {
    return { error: "Parsed proposal nonExecutableNotes must be an array of strings." };
  }

  if (!isBaseScene(value.baseScene)) {
    return { error: "Parsed proposal baseScene is invalid." };
  }

  if (!isAiEditScope(value.scope)) {
    return { error: "Parsed proposal scope is invalid." };
  }

  const affectedTargets = normalizeTargetRefs(value.affectedTargets);

  if (!affectedTargets) {
    return { error: "Parsed proposal affectedTargets must be an array of objects." };
  }

  if (!isObjectArray(value.operations)) {
    return { error: "Parsed proposal operations must be an array of objects." };
  }

  const requiredValidation = value.requiredValidation === undefined
    ? []
    : normalizeStringArray(value.requiredValidation);

  if (!requiredValidation) {
    return { error: "Parsed proposal requiredValidation must be an array of strings." };
  }

  const operations = normalizeOperations(value.operations);
  const preview = isProposalPreview(value.preview)
    ? value.preview
    : createDefaultPreview(operations);

  if (!isProposalPreview(preview)) {
    return { error: "Parsed proposal preview is invalid." };
  }

  if (value.validationStatus !== undefined && value.validationStatus !== "not_validated") {
    return { error: "Parsed proposal validationStatus must be not_validated when provided." };
  }

  if (value.validationIssues !== undefined && !Array.isArray(value.validationIssues)) {
    return { error: "Parsed proposal validationIssues must be an array when provided." };
  }

  const proposal = {
    ...value,
    affectedTargets,
    executable: false,
    nonExecutableNotes,
    operations,
    preview,
    requiredValidation,
    validationStatus: "not_validated",
    validationIssues: Array.isArray(value.validationIssues) ? value.validationIssues : [],
  } as AiProposalDraft & { acceptedAt?: unknown; appliedAt?: unknown };

  delete proposal.acceptedAt;
  delete proposal.appliedAt;

  return { proposal };
}

function extractJsonObject(rawModelText: string): string | null {
  const text = rawModelText.trim();

  if (!text) {
    return null;
  }

  if (text.startsWith("{") && text.endsWith("}")) {
    return text;
  }

  let start = -1;
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];

    if (escaped) {
      escaped = false;
      continue;
    }

    if (character === "\\" && inString) {
      escaped = true;
      continue;
    }

    if (character === '"') {
      inString = !inString;
      continue;
    }

    if (inString) {
      continue;
    }

    if (character === "{") {
      if (depth === 0) {
        start = index;
      }

      depth += 1;
      continue;
    }

    if (character === "}") {
      depth -= 1;

      if (depth === 0 && start !== -1) {
        return text.slice(start, index + 1);
      }

      if (depth < 0) {
        return null;
      }
    }
  }

  return null;
}

function createParseError(rawModelText: string, message: string): AiProposalParseResult {
  return {
    status: "parse_error",
    rawModelText,
    error: {
      message,
      rawModelText,
    },
  };
}

function isRequiredString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function normalizeStringArray(value: unknown): string[] | null {
  if (typeof value === "string") {
    return [value];
  }

  return isStringArray(value) ? value : null;
}

function normalizeTargetRefs(value: unknown): Record<string, unknown>[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  return value.map((target) => {
    if (typeof target === "string") {
      return { kind: "object", objectId: target };
    }

    return isObject(target) && !Array.isArray(target) ? target : null;
  }).filter((target): target is Record<string, unknown> => target !== null);
}

function normalizeOperations(operations: Record<string, unknown>[]): Record<string, unknown>[] {
  return operations.map((operation) => {
    const affectedTargets = normalizeTargetRefs(operation.affectedTargets) ?? [];
    const nextOperation: Record<string, unknown> = {
      ...operation,
      affectedTargets,
    };

    if (operation.type === "addVoxels" && operation.ownershipMode === "user") {
      nextOperation.ownershipMode = typeof operation.objectId === "string" && typeof operation.componentId === "string"
        ? "object_component"
        : "scene_layer";
    }

    if (operation.type === "addVoxels" && nextOperation.ownershipMode === "scene_layer" && typeof operation.layerId !== "string") {
      nextOperation.layerId = "layer_default";
    }

    return nextOperation;
  });
}

function createDefaultPreview(operations: Record<string, unknown>[]): AiProposalPreview {
  const estimatedVoxelChanges = operations.reduce((total, operation) => {
    if (operation.type === "addVoxels" && Array.isArray(operation.voxels)) {
      return total + operation.voxels.length;
    }

    return total;
  }, 0);

  return {
    risk: "low",
    confidence: 0.7,
    estimatedVoxelChanges,
    destructiveChange: operations.some((operation) => operation.destructive === true),
    requiresUserConfirmation: operations.some((operation) => operation.requiresUserConfirmation === true),
  };
}

function isObjectArray(value: unknown): value is Record<string, unknown>[] {
  return Array.isArray(value) && value.every((item) => isObject(item) && !Array.isArray(item));
}

function isBaseScene(value: unknown): value is AiProposalDraft["baseScene"] {
  return Boolean(
    isObject(value) &&
      typeof value.sceneId === "string" &&
      typeof value.revision === "number" &&
      Number.isInteger(value.revision),
  );
}

function isProposalPreview(value: unknown): value is AiProposalPreview {
  return Boolean(
    isObject(value) &&
      (value.risk === "low" || value.risk === "medium" || value.risk === "high") &&
      typeof value.estimatedVoxelChanges === "number" &&
      Number.isFinite(value.estimatedVoxelChanges) &&
      typeof value.destructiveChange === "boolean" &&
      typeof value.requiresUserConfirmation === "boolean" &&
      (value.confidence === undefined || (typeof value.confidence === "number" && Number.isFinite(value.confidence))),
  );
}

function isAiEditScope(value: unknown): value is AiEditScope {
  return (
    value === "whole_scene" ||
    value === "selected_object_only" ||
    value === "selected_component_only" ||
    value === "selected_region_only" ||
    value === "selected_layer_only" ||
    value === "create_new_object_only" ||
    value === "style_only" ||
    value === "color_only" ||
    value === "layout_only"
  );
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object");
}

function isAssistantMessage(value: unknown): value is {
  type: "assistant_message";
  message: string;
  reason?: "non_scene_request" | "clarification_needed" | "unsupported_request" | "provider_text";
} {
  if (!isObject(value) || value.type !== "assistant_message" || typeof value.message !== "string") {
    return false;
  }

  return (
    value.reason === undefined ||
    value.reason === "non_scene_request" ||
    value.reason === "clarification_needed" ||
    value.reason === "unsupported_request" ||
    value.reason === "provider_text"
  );
}
