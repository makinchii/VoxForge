import type { AiOperationDraft, AiOperationTargetRef } from "./operationVocabularyTypes";
import type { AiPlanResponse } from "./planRouteTypes";
import type { AiProposalValidationIssue } from "./proposalValidationTypes";

export function formatAiPlanResponseForUser(response: AiPlanResponse): string {
  if (response.result?.kind === "assistant_message") {
    return response.result.message.trim() || "No scene proposal was created.";
  }

  if (response.parseResult?.status === "parse_error") {
    return formatParseFailure(response);
  }

  const proposal = response.proposal;
  const lines = ["Proposed Scene Plan", "", proposal.summary];

  if (proposal.affectedTargets.length > 0) {
    lines.push("", "Working on:", ...proposal.affectedTargets.map((target) => `- ${formatTarget(target)}`));
  }

  if (proposal.operations.length > 0) {
    lines.push("", "What would change:", ...proposal.operations.map((operation) => `- ${formatOperation(operation)}`));
  } else {
    lines.push("", "What would change:", "- No direct scene edits were proposed.");
  }

  const blockedItems = getBlockedItems(response);

  if (blockedItems.length > 0) {
    lines.push("", "Limits to resolve:", ...blockedItems.map((item) => `- ${item}`));
  }

  if (proposal.nonExecutableNotes.length > 0) {
    lines.push("", "Notes:", ...proposal.nonExecutableNotes.map((note) => `- ${note}`));
  }

  lines.push("", "No scene changes were applied yet.");

  return lines.join("\n");
}

function formatParseFailure(response: AiPlanResponse): string {
  const summary = response.proposal.summary?.trim();
  const warnings = response.proposal.warnings.filter(Boolean);
  const notes = response.proposal.nonExecutableNotes.filter(Boolean);
  const lines = [
    "I understood the request, but could not convert the AI response into a safe VoxForge proposal.",
  ];

  if (summary && !/malformed|raw output/i.test(summary)) {
    lines.push("", summary);
  }

  const friendlyWarnings = warnings.filter((warning) => !/model output|json|parse|schema/i.test(warning));

  if (friendlyWarnings.length > 0) {
    lines.push("", "Limits to resolve:", ...friendlyWarnings.map((warning) => `- ${warning}`));
  }

  const friendlyNotes = notes.filter((note) => !/patch execution|build mode|no scene changes/i.test(note));

  if (friendlyNotes.length > 0) {
    lines.push("", "Notes:", ...friendlyNotes.map((note) => `- ${note}`));
  }

  lines.push(
    "",
    "Suggested next step:",
    "- Try a smaller scoped edit, or enable the missing edit operation for this kind of change.",
    "",
    "No scene changes were applied."
  );

  return lines.join("\n");
}

function getBlockedItems(response: AiPlanResponse): string[] {
  const proposalWarnings = response.proposal.warnings.filter(Boolean);
  const validationWarnings = response.validationResult?.issues.map(formatValidationIssue) ?? [];

  return [...proposalWarnings, ...validationWarnings].filter(
    (item) => !/not validated|non-executing/i.test(item)
  );
}

function formatValidationIssue(issue: AiProposalValidationIssue): string {
  if (issue.code === "unsupported_operation") {
    return "This edit type is not enabled yet.";
  }

  if (issue.code === "voxel_limit_exceeded") {
    return "This edit is larger than the current safe voxel-change limit.";
  }

  if (issue.code === "target_missing") {
    return "One of the selected targets no longer exists.";
  }

  if (issue.code === "target_version_stale" || issue.code === "scene_revision_stale") {
    return "The scene changed since the proposal was generated.";
  }

  if (issue.code === "destructive_confirmation_required") {
    return "This edit would require explicit confirmation before it can be applied.";
  }

  return issue.message;
}

function formatOperation(operation: AiOperationDraft): string {
  if (operation.type === "createObject") {
    return `Create ${operation.name} from ${operation.templateId}.`;
  }

  if (operation.type === "setObjectTransform") {
    return `Move or transform ${operation.objectId}.`;
  }

  if (operation.type === "setComponentMaterial") {
    return `Change ${operation.componentId} material to ${operation.toMaterialId}.`;
  }

  if (operation.type === "addVoxels") {
    return `Add ${operation.voxels.length} voxel${operation.voxels.length === 1 ? "" : "s"}.`;
  }

  if (operation.type === "removeVoxels") {
    return `Remove ${operation.voxelIds.length} voxel${operation.voxelIds.length === 1 ? "" : "s"}.`;
  }

  if (operation.type === "replaceVoxels") {
    return `Replace ${operation.removeVoxelIds.length} voxel${operation.removeVoxelIds.length === 1 ? "" : "s"} with ${operation.addVoxels.length} new voxel${operation.addVoxels.length === 1 ? "" : "s"}.`;
  }

  return `${operation.type}: ${operation.reason}`;
}

function formatTarget(target: AiOperationTargetRef): string {
  const parts: string[] = [target.kind];

  if (target.objectId) {
    parts.push(target.objectId);
  }

  if (target.componentId) {
    parts.push(target.componentId);
  }

  if (target.layerId) {
    parts.push(target.layerId);
  }

  if (target.voxelId) {
    parts.push(target.voxelId);
  }

  return parts.join(" / ");
}
