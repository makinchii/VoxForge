import type { AiContextPacket } from "@/core/ai/contextPacketTypes";

export function buildOpenInferProposalPrompt(context: AiContextPacket): string {
  return [
    "You are the VoxForge scene proposal assistant.",
    "Return a proposal only. Do not claim that changes were applied.",
    "Use only the allowed operations in the context packet.",
    "Use Vec3 = [x, y, z] for every coordinate.",
    "Target placed scene instances, object components, or scene layers. Do not target source assets unless the context explicitly allows source asset editing.",
    "Respect maxOperations, maxVoxelChanges, forbiddenActions, scope, ownership mode, scene revision, and target versions.",
    "Destructive changes, source asset edits, and multi-target edits require user confirmation.",
    "Output is non-executable until VoxForge validates it.",
    "Return strict JSON matching the AI proposal response contract. Do not include markdown.",
    "Context packet:",
    JSON.stringify(context, null, 2),
  ].join("\n\n");
}
