import type { AiEditScope, AiProviderName, AiRequestMode } from "./aiModeTypes";
import type { AiOperationDraft, AiOperationTargetRef } from "./operationVocabularyTypes";
import type { AiProposalValidationIssue, AiProposalValidationStatus, AiRequiredValidationCheck } from "./proposalValidationTypes";

export type AiAffectedTarget = AiOperationTargetRef;

export type AiProposedOperation = AiOperationDraft;

export type AiProposalPreview = {
  risk: "low" | "medium" | "high";
  confidence?: number;
  estimatedVoxelChanges: number;
  destructiveChange: boolean;
  requiresUserConfirmation: boolean;
};

export type AiProposalResponse = {
  type: "ai_proposal";
  proposalId: string;
  requestId: string;
  provider: AiProviderName;
  model: string;
  mode: AiRequestMode;
  executable: false;
  summary: string;
  assumptions: string[];
  warnings: string[];
  nonExecutableNotes: string[];
  baseScene: {
    sceneId: string;
    revision: number;
  };
  scope: AiEditScope;
  affectedTargets: AiAffectedTarget[];
  operations: AiProposedOperation[];
  requiredValidation: AiRequiredValidationCheck[];
  preview: AiProposalPreview;
};

export type AiProposalDraft = AiProposalResponse & {
  validationStatus: AiProposalValidationStatus;
  validationIssues: AiProposalValidationIssue[];
  acceptedAt?: never;
  appliedAt?: never;
};
