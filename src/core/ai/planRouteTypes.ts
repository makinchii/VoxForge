import type { AiContextPacket } from "./contextPacketTypes";
import type { AiProviderName, AiRequestMode } from "./aiModeTypes";
import type { AiProposalPreviewResult } from "./aiPreviewBuilder";
import type { AiGenerationStatus, AiProposalParseResult, AiProviderErrorMetadata } from "./proposalParseTypes";
import type { AiProposalDraft } from "./proposalTypes";
import type { AiProposalValidationResult } from "./proposalValidationTypes";

export type AiPlanProviderMode = "scaffold" | "openinfer";

export type AiPlanRequest = {
  prompt: string;
  mode?: AiRequestMode;
  providerMode?: AiPlanProviderMode;
  requestId?: string;
  stream?: boolean;
  context?: Partial<AiContextPacket>;
};

export type AiPlanProviderMetadata = {
  provider: AiProviderName;
  configured: boolean;
  baseUrl: string;
  model: string;
};

export type AiAssistantMessageReason =
  | "non_scene_request"
  | "clarification_needed"
  | "unsupported_request"
  | "provider_text";

export type AiPlanResult =
  | {
      kind: "assistant_message";
      message: string;
      reason?: AiAssistantMessageReason;
      rawModelText?: string;
    }
  | {
      kind: "scene_proposal";
      proposal: AiProposalDraft;
      parseResult: AiProposalParseResult;
      validationResult?: AiProposalValidationResult;
      rawModelText?: string;
    };

export type AiPlanResponse = {
  type: "agent_plan";
  executable: false;
  provider: AiPlanProviderMetadata;
  result?: AiPlanResult;
  proposal: AiProposalDraft;
  generationStatus?: AiGenerationStatus;
  rawModelText?: string;
  parseResult?: AiProposalParseResult;
  validationResult?: AiProposalValidationResult;
  previewResult?: Omit<AiProposalPreviewResult, "proposedScene">;
  applyState?: "not_applicable" | "preview_ready" | "blocked";
  providerError?: AiProviderErrorMetadata;
  message: string;
};
