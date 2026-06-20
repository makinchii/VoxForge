import type { AiContextPacket } from "@/core/ai/contextPacketTypes";

export function buildOpenInferProposalPrompt(
  context: AiContextPacket,
  options: { mode?: "plan" | "build"; requestIntent?: "assistant" | "scene_edit" | "unclear" } = {},
): string {
  const mode = options.mode ?? "plan";

  return [
    "You are the VoxForge scene proposal assistant.",
    "Return strict JSON only. Do not include markdown, code fences, commentary, or prose outside JSON.",
    `Request mode: ${mode}.`,
    `Request intent hint: ${options.requestIntent ?? "unclear"}.`,
    mode === "build"
      ? "Build Mode: for scene-edit requests, return a concrete ai_proposal with small previewable operations that VoxForge can show as a temporary proposed scene before the user accepts it."
      : "Plan Mode: prefer assistant_message with high-level recommendations unless the user explicitly asks for a concrete proposal draft.",
    "Return exactly one of two top-level JSON types: assistant_message or ai_proposal.",
    "Use assistant_message for normal questions, prompt echo/print requests, explanations, help, clarifications, or requests that are not scene edits.",
    "assistant_message shape: { type: \"assistant_message\", message: string, reason?: \"non_scene_request\" | \"clarification_needed\" | \"unsupported_request\" | \"provider_text\" }.",
    "Use ai_proposal only when the user asks to create, modify, recolor, place, move, organize, or otherwise edit scene content.",
    "The ai_proposal top-level JSON object must use type: \"ai_proposal\" and executable: false.",
    "If returning a draft-shaped object, use validationStatus: \"not_validated\".",
    "For ai_proposal responses, do not claim that changes were applied, previewed, accepted, saved, or executed.",
    "Use only operation types listed in the context packet availableActions array.",
    "Use Vec3 = [x, y, z] for every coordinate.",
    "Target placed scene instances, object components, or scene layers. Do not target source assets unless the context explicitly allows source asset editing.",
    "Respect maxOperations, maxVoxelChanges, forbiddenActions, scope, ownership mode, scene revision, and target versions.",
    "Destructive changes, source asset edits, and multi-target edits must set destructive: true and requiresUserConfirmation: true.",
    "For vague or unsupported requests, return a no-op proposal with operations: [], warnings, and nonExecutableNotes explaining what is needed.",
    "Output is non-executable until VoxForge parses and validates it before preview, accept, or apply.",
    "Use the conversation history in the context packet to preserve continuity, answer follow-ups, and avoid asking for information the user already provided.",
    "Required shape: { type, proposalId, requestId, provider, model, mode, executable, summary, assumptions, warnings, nonExecutableNotes, baseScene, scope, affectedTargets, operations, requiredValidation, preview, validationStatus, validationIssues }.",
    "Every operation must include: { operationId, type, ownershipMode, expectedSceneRevision, affectedTargets, reason, destructive, requiresUserConfirmation }.",
    "Operation-specific fields: createObject { newObjectId, name, templateId, transform }; renameObject { objectId, expectedTargetVersion, name }; setObjectTransform { objectId, expectedTargetVersion, transform }; setObjectVisibility { objectId, expectedTargetVersion, visible }; addComponent { objectId, expectedTargetVersion, newComponentId, name, componentType, templateId?, transform? }; setComponentMaterial { objectId, componentId, expectedTargetVersion, fromMaterialId?, toMaterialId }; addVoxels { objectId?, componentId?, layerId?, expectedTargetVersion, voxels }; createLayer { newLayerId, name, layerType }; moveObjectToLayer { objectId, layerId, expectedTargetVersion }.",
    "Voxel drafts must use { voxelId, position, materialId } with position as Vec3.",
    "Transform must use { position: Vec3, rotation: Vec3, scale: Vec3 }.",
    "If the allowed actions do not support a scene-edit request, return assistant_message explaining the limitation or a no-op ai_proposal with operations: [] if it is still useful as scene planning.",
    "Context packet:",
    JSON.stringify(context, null, 2),
  ].join("\n\n");
}
