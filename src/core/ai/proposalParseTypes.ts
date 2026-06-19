import type { AiProposalDraft } from "./proposalTypes";

export type AiGenerationStatus =
  | "scaffold"
  | "provider_unconfigured"
  | "provider_error"
  | "provider_raw_output"
  | "parse_error"
  | "parsed_not_validated"
  | "validated"
  | "assistant_message";

export type AiProposalParseStatus = "not_parsed" | "parse_error" | "parsed_not_validated";

export type AiProposalParseError = {
  message: string;
  rawModelText?: string;
};

export type AiProviderErrorMetadata = {
  provider: "OpenInfer";
  status?: number;
  message: string;
};

export type AiProposalParseResult = {
  status: AiProposalParseStatus;
  rawModelText: string;
  proposal?: AiProposalDraft;
  error?: AiProposalParseError;
};
