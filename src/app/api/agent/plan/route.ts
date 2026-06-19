import type { AiEditScope, AiRequestMode } from "@/core/ai/aiModeTypes";
import type { AiPlanRequest, AiPlanResponse } from "@/core/ai/planRouteTypes";
import type { AiProposalDraft } from "@/core/ai/proposalTypes";
import type { AiRequiredValidationCheck } from "@/core/ai/proposalValidationTypes";
import { getOpenInferConfig } from "@/lib/openinfer/openinferClient";

type PlanRouteBody = {
  prompt?: unknown;
  mode?: unknown;
  requestId?: unknown;
  context?: unknown;
};

const requiredValidation: AiRequiredValidationCheck[] = [
  "schema",
  "operation_allowlist",
  "scene_revision",
  "target_exists",
  "target_version",
  "ownership",
  "source_asset_protection",
  "vec3",
  "world_bounds",
  "material_exists",
  "template_exists",
  "voxel_limit",
  "operation_limit",
  "destructive_confirmation",
  "scope",
];

export async function POST(request: Request): Promise<Response> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = parsePlanRequest(body);

  if ("error" in parsed) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const providerConfig = getOpenInferConfig();
  const requestId = parsed.request.requestId ?? crypto.randomUUID();
  const sceneId = getSceneId(parsed.request.context) ?? "unknown_scene";
  const sceneRevision = getSceneRevision(parsed.request.context) ?? 0;
  const scope = getScope(parsed.request.context) ?? "whole_scene";

  const proposal: AiProposalDraft = {
    type: "ai_proposal",
    proposalId: `proposal_${crypto.randomUUID()}`,
    requestId,
    provider: "OpenInfer",
    model: providerConfig.model,
    mode: "plan",
    executable: false,
    summary: "Non-executing AI planning scaffold created. No scene changes were applied.",
    assumptions: [
      "This route currently returns a deterministic scaffold response instead of model-generated operations.",
      "Any future operations must be validated by VoxForge before preview or application.",
    ],
    warnings: [
      "The proposal has not been validated.",
      "The proposal contains no executable scene operations.",
    ],
    nonExecutableNotes: [
      "No scene changes were applied.",
      "No patch execution or scene mutation is available from this route.",
      "Build Mode is future-only and is not implemented here.",
    ],
    baseScene: {
      sceneId,
      revision: sceneRevision,
    },
    scope,
    affectedTargets: [],
    operations: [],
    requiredValidation,
    preview: {
      risk: "low",
      confidence: 1,
      estimatedVoxelChanges: 0,
      destructiveChange: false,
      requiresUserConfirmation: false,
    },
    validationStatus: "not_validated",
    validationIssues: [],
  };

  const response: AiPlanResponse = {
    type: "agent_plan",
    executable: false,
    provider: {
      provider: providerConfig.provider,
      configured: providerConfig.configured,
      baseUrl: providerConfig.baseUrl,
      model: providerConfig.model,
    },
    proposal,
    message: "Returned a non-executing proposal scaffold. No scene changes were applied.",
  };

  return Response.json(response, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

function parsePlanRequest(body: unknown): { request: AiPlanRequest } | { error: string } {
  if (!isObject(body) || Array.isArray(body)) {
    return { error: "Request body must be a JSON object." };
  }

  const routeBody = body as PlanRouteBody;

  if (typeof routeBody.prompt !== "string" || routeBody.prompt.trim().length === 0) {
    return { error: "Missing required prompt." };
  }

  if (routeBody.mode !== undefined && routeBody.mode !== "plan" && routeBody.mode !== "build") {
    return { error: "mode must be plan or build when provided." };
  }

  if (routeBody.mode === "build") {
    return { error: "Build Mode is future-only. Use plan mode for non-executing proposals." };
  }

  if (routeBody.requestId !== undefined && typeof routeBody.requestId !== "string") {
    return { error: "requestId must be a string when provided." };
  }

  if (routeBody.context !== undefined && (!isObject(routeBody.context) || Array.isArray(routeBody.context))) {
    return { error: "context must be a JSON object when provided." };
  }

  if (routeBody.context !== undefined && !hasValidContextShape(routeBody.context)) {
    return { error: "context has an invalid compact scene shape." };
  }

  return {
    request: {
      prompt: routeBody.prompt,
      mode: (routeBody.mode as AiRequestMode | undefined) ?? "plan",
      requestId: routeBody.requestId,
      context: routeBody.context,
    },
  };
}

function hasValidContextShape(context: object): boolean {
  const scene = "scene" in context ? (context as { scene?: unknown }).scene : undefined;

  if (scene === undefined) {
    return true;
  }

  if (!isObject(scene)) {
    return false;
  }

  const sceneRecord = scene as { sceneId?: unknown; revision?: unknown };

  return (
    (sceneRecord.sceneId === undefined || typeof sceneRecord.sceneId === "string") &&
    (sceneRecord.revision === undefined ||
      (typeof sceneRecord.revision === "number" && Number.isInteger(sceneRecord.revision)))
  );
}

function getSceneId(context: AiPlanRequest["context"]): string | undefined {
  return typeof context?.scene?.sceneId === "string" ? context.scene.sceneId : undefined;
}

function getSceneRevision(context: AiPlanRequest["context"]): number | undefined {
  return typeof context?.scene?.revision === "number" ? context.scene.revision : undefined;
}

function getScope(context: AiPlanRequest["context"]): AiEditScope | undefined {
  return isAiEditScope((context as { scope?: unknown } | undefined)?.scope)
    ? (context as { scope: AiEditScope }).scope
    : undefined;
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
