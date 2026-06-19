import type { AiContextPacket } from "./contextPacketTypes";
import type { AiProviderName, AiRequestMode } from "./aiModeTypes";
import type { AiProposalDraft } from "./proposalTypes";

export type AiPlanRequest = {
  prompt: string;
  mode?: AiRequestMode;
  requestId?: string;
  context?: Partial<AiContextPacket>;
};

export type AiPlanProviderMetadata = {
  provider: AiProviderName;
  configured: boolean;
  baseUrl: string;
  model: string;
};

export type AiPlanResponse = {
  type: "agent_plan";
  executable: false;
  provider: AiPlanProviderMetadata;
  proposal: AiProposalDraft;
  message: string;
};
