import type { AiEditScope, AiRequestMode } from "@/core/ai/aiModeTypes";
import type { AiContextPacket } from "@/core/ai/contextPacketTypes";
import type { AiPlanRequest, AiPlanResponse } from "@/core/ai/planRouteTypes";
import type { AiProposalParseResult } from "@/core/ai/proposalParseTypes";
import { parseAiModelResponse } from "@/core/ai/proposalParser";
import type { AiProposalDraft } from "@/core/ai/proposalTypes";
import type { AiRequiredValidationCheck } from "@/core/ai/proposalValidationTypes";
import { validateAiProposalDraft } from "@/core/ai/proposalValidator";
import { buildOpenInferProposalPrompt } from "@/lib/openinfer/proposalPrompt";
import {
  getOpenInferConfig,
  hasOpenInferApiKey,
  OpenInferError,
  streamOpenInferText,
} from "@/lib/openinfer/openinferClient";

type PlanRouteBody = {
  prompt?: unknown;
  mode?: unknown;
  providerMode?: unknown;
  requestId?: unknown;
  context?: unknown;
};

type AiRequestIntent = "assistant" | "scene_edit" | "unclear";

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
  const requestIntent = classifyAiRequestIntent(parsed.request.prompt);

  const proposal = createScaffoldProposal({
    requestId,
    model: providerConfig.model,
    sceneId,
    sceneRevision,
    scope,
    summary: "Non-executing AI planning scaffold created. No scene changes were applied.",
  });

  if (parsed.request.providerMode === "openinfer") {
    if (!hasOpenInferApiKey()) {
      return Response.json(
        createPlanResponse({
          providerConfig,
          proposal,
          generationStatus: "provider_unconfigured",
          message: "OpenInfer is not configured. No scene changes were applied.",
          providerError: {
            provider: "OpenInfer",
            message: "OpenInfer API key is not configured.",
          },
        }),
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    try {
      const context = createPromptContext(parsed.request, {
        model: providerConfig.model,
        requestId,
        sceneId,
        sceneRevision,
      });
      const prompt = buildOpenInferProposalPrompt(context, { requestIntent });
      const textStream = await streamOpenInferText({
        input: prompt,
        temperature: 0.2,
        max_output_tokens: 1400,
      });
      const rawModelText = await readTextStream(textStream);
      const parsedModelResponse = parseAiModelResponse(rawModelText);

      if (parsedModelResponse.kind === "assistant_message") {
        return Response.json(
          createPlanResponse({
            providerConfig,
            proposal,
            generationStatus: "assistant_message",
            rawModelText,
            result: {
              kind: "assistant_message",
              message: parsedModelResponse.message,
              reason: parsedModelResponse.reason,
              rawModelText,
            },
            message: parsedModelResponse.message,
          }),
          { headers: { "Cache-Control": "no-store" } },
        );
      }

      const { parseResult } = parsedModelResponse;
      const parsedProposal = parseResult.status === "parsed_not_validated" ? parseResult.proposal : undefined;

      if (parsedProposal) {
        const validationResult = validateAiProposalDraft(parsedProposal, context);
        const validatedProposal: AiProposalDraft = {
          ...parsedProposal,
          executable: false,
          validationStatus: validationResult.status,
          validationIssues: validationResult.issues,
        };

        return Response.json(
          createPlanResponse({
            providerConfig,
            proposal: validatedProposal,
            generationStatus: "validated",
            rawModelText,
            parseResult: {
              ...parseResult,
              proposal: validatedProposal,
            },
            validationResult,
            result: {
              kind: "scene_proposal",
              proposal: validatedProposal,
              parseResult: {
                ...parseResult,
                proposal: validatedProposal,
              },
              validationResult,
              rawModelText,
            },
            message: "OpenInfer proposal parsed and validated for display only. No scene changes were applied.",
          }),
          { headers: { "Cache-Control": "no-store" } },
        );
      }

      if (requestIntent === "assistant") {
        const assistantMessage = extractAssistantMessageFromMalformedOutput(rawModelText);

        return Response.json(
          createPlanResponse({
            providerConfig,
            proposal,
            generationStatus: "assistant_message",
            rawModelText,
            result: {
              kind: "assistant_message",
              message: assistantMessage,
              reason: "non_scene_request",
              rawModelText,
            },
            message: assistantMessage,
          }),
          { headers: { "Cache-Control": "no-store" } },
        );
      }

      const responseProposal = createRawOutputProposal(proposal, parseResult.status);

      return Response.json(
        createPlanResponse({
          providerConfig,
          proposal: responseProposal,
          generationStatus: "parse_error",
          rawModelText,
          parseResult,
          result: {
            kind: "scene_proposal",
            proposal: responseProposal,
            parseResult,
            rawModelText,
          },
          message: "OpenInfer raw output could not be parsed as a proposal. No scene changes were applied.",
        }),
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch (error) {
      const providerError = {
        provider: "OpenInfer" as const,
        status: error instanceof OpenInferError ? error.status : undefined,
        message: error instanceof Error ? error.message : "OpenInfer provider request failed.",
      };

      return Response.json(
        createPlanResponse({
          providerConfig,
          proposal,
          generationStatus: "provider_error",
          providerError,
          message: "OpenInfer provider request failed. No scene changes were applied.",
        }),
        { headers: { "Cache-Control": "no-store" }, status: 502 },
      );
    }
  }

  return Response.json(
    createPlanResponse({
      providerConfig,
      proposal,
      generationStatus: "scaffold",
      message: "Returned a non-executing proposal scaffold. No scene changes were applied.",
    }),
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

function createScaffoldProposal({
  requestId,
  model,
  sceneId,
  sceneRevision,
  scope,
  summary,
}: {
  requestId: string;
  model: string;
  sceneId: string;
  sceneRevision: number;
  scope: AiEditScope;
  summary: string;
}): AiProposalDraft {
  return {
    type: "ai_proposal",
    proposalId: `proposal_${crypto.randomUUID()}`,
    requestId,
    provider: "OpenInfer",
    model,
    mode: "plan",
    executable: false,
    summary,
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
}

function createRawOutputProposal(proposal: AiProposalDraft, parseStatus: AiProposalParseResult["status"]): AiProposalDraft {
  return {
    ...proposal,
    summary: parseStatus === "parse_error"
      ? "OpenInfer returned malformed proposal text. No scene changes were applied."
      : "OpenInfer returned raw proposal text. No scene changes were applied.",
    assumptions: [
      "Provider output has not been accepted as trusted VoxForge operations.",
      "VoxForge validation is still required before preview or application.",
    ],
    warnings: [
      "The model output is non-executing.",
      parseStatus === "parse_error"
        ? "The model output could not be parsed as strict proposal JSON."
        : "Do not treat this response as validated scene data.",
    ],
  };
}

function createPlanResponse({
  providerConfig,
  proposal,
  generationStatus,
  rawModelText,
  parseResult,
  validationResult,
  result,
  providerError,
  message,
}: Omit<AiPlanResponse, "type" | "executable" | "provider"> & {
  providerConfig: ReturnType<typeof getOpenInferConfig>;
}): AiPlanResponse {
  return {
    type: "agent_plan",
    executable: false,
    provider: {
      provider: providerConfig.provider,
      configured: providerConfig.configured,
      baseUrl: providerConfig.baseUrl,
      model: providerConfig.model,
    },
    result,
    proposal,
    generationStatus,
    rawModelText,
    parseResult,
    validationResult,
    providerError,
    message,
  };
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

  if (routeBody.providerMode !== undefined && routeBody.providerMode !== "scaffold" && routeBody.providerMode !== "openinfer") {
    return { error: "providerMode must be scaffold or openinfer when provided." };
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
      providerMode: routeBody.providerMode === "openinfer" ? "openinfer" : "scaffold",
      requestId: routeBody.requestId,
      context: routeBody.context,
    },
  };
}

function createPromptContext(
  request: AiPlanRequest,
  defaults: { model: string; requestId: string; sceneId: string; sceneRevision: number },
): AiContextPacket {
  return {
    requestId: defaults.requestId,
    createdAt: new Date().toISOString(),
    provider: "OpenInfer",
    model: defaults.model,
    mode: "plan",
    manualMode: request.context?.manualMode ?? "assist",
    userPrompt: request.prompt,
    workspace: request.context?.workspace ?? {
      projectId: "unknown_project",
      projectName: "VoxForge Workspace",
      folderName: "workspace",
      activeScenePath: "scenes/main.scene.json",
      referenceSummaries: [],
    },
    editor: request.context?.editor ?? {
      activeToolId: "assist",
      manualMode: "assist",
      requestMode: "plan",
    },
    scene: request.context?.scene ?? {
      sceneId: defaults.sceneId,
      revision: defaults.sceneRevision,
      world: { size: [32, 16, 32], unit: "voxel" },
      palette: [],
      objects: [],
    },
    selection: request.context?.selection ?? { selection: { type: "none" } },
    selectedTarget: request.context?.selectedTarget,
    availableActions: request.context?.availableActions ?? [],
    availableTemplates: request.context?.availableTemplates ?? [],
    constraints: request.context?.constraints ?? {
      maxOperations: 4,
      maxVoxelChanges: 250,
      preserveUserWork: true,
      requireProposalOnly: true,
      allowRawVoxelEditing: false,
      allowSourceAssetEditing: false,
      forbiddenActions: ["deleteObject", "removeComponent", "removeVoxels", "replaceVoxels"],
    },
  };
}

async function readTextStream(stream: ReadableStream<string>): Promise<string> {
  const reader = stream.getReader();
  let output = "";

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      output += value;
    }
  } finally {
    reader.releaseLock();
  }

  return output;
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

function classifyAiRequestIntent(prompt: string): AiRequestIntent {
  const normalizedPrompt = prompt.toLowerCase();

  if (/\b(print|echo|repeat|what is|explain|describe|help|summarize|tell me|show me the prompt)\b/.test(normalizedPrompt)) {
    return "assistant";
  }

  if (/\b(create|make|build|generate|place|move|recolor|color|turn|paint|add|remove|delete|resize|rename|rotate|change)\b/.test(normalizedPrompt)) {
    return "scene_edit";
  }

  return "unclear";
}

function extractAssistantMessageFromMalformedOutput(rawModelText: string): string {
  const fallback = "This request does not describe a scene change. No scene proposal was created.";
  const jsonText = extractJsonObject(rawModelText);

  if (!jsonText) {
    return rawModelText.trim() || fallback;
  }

  try {
    const parsed = JSON.parse(jsonText) as unknown;

    if (!isObject(parsed)) {
      return fallback;
    }

    if (typeof parsed.message === "string" && parsed.message.trim()) {
      return parsed.message;
    }

    if (typeof parsed.summary === "string" && parsed.summary.trim()) {
      return parsed.summary;
    }

    if (typeof parsed.nonExecutableNotes === "string" && parsed.nonExecutableNotes.trim()) {
      return parsed.nonExecutableNotes;
    }
  } catch {
    return fallback;
  }

  return fallback;
}

function extractJsonObject(rawText: string): string | null {
  const text = rawText.trim();

  if (!text) {
    return null;
  }

  if (text.startsWith("{") && text.endsWith("}")) {
    return text;
  }

  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");

  return start !== -1 && end > start ? text.slice(start, end + 1) : null;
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
