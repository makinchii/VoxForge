import type { AiOperationTargetRef } from "./operationVocabularyTypes";

export type AiProposalValidationStatus =
  | "not_validated"
  | "valid"
  | "invalid"
  | "stale"
  | "blocked"
  | "warning";

export type AiProposalValidationIssueCode =
  | "schema_invalid"
  | "unsupported_operation"
  | "scene_revision_stale"
  | "target_missing"
  | "target_version_stale"
  | "ownership_not_allowed"
  | "source_asset_edit_blocked"
  | "vec3_invalid"
  | "world_bounds_exceeded"
  | "material_missing"
  | "template_missing"
  | "voxel_limit_exceeded"
  | "operation_limit_exceeded"
  | "destructive_confirmation_required"
  | "locked_target"
  | "scope_violation";

export type AiProposalValidationIssue = {
  code: AiProposalValidationIssueCode;
  severity: "error" | "warning" | "blocked";
  message: string;
  operationId?: string;
  affectedTarget?: AiOperationTargetRef;
  userConfirmationRequired?: boolean;
};

export type AiProposalValidationResult = {
  status: AiProposalValidationStatus;
  valid: boolean;
  stale: boolean;
  blocked: boolean;
  userConfirmationRequired: boolean;
  issues: AiProposalValidationIssue[];
};

export type AiRequiredValidationCheck =
  | "schema"
  | "operation_allowlist"
  | "scene_revision"
  | "target_exists"
  | "target_version"
  | "ownership"
  | "source_asset_protection"
  | "vec3"
  | "world_bounds"
  | "material_exists"
  | "template_exists"
  | "voxel_limit"
  | "operation_limit"
  | "destructive_confirmation"
  | "scope";
