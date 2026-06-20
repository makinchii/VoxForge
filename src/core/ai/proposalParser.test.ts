import assert from "node:assert/strict";
import test from "node:test";

import { parseAiModelResponse, parseAiProposalDraft } from "./proposalParser.ts";

test("parseAiProposalDraft parses non-executing proposals", () => {
  const result = parseAiProposalDraft(JSON.stringify(createProposal({ validationStatus: undefined })));

  assert.equal(result.status, "parsed_not_validated");
  assert.equal(result.proposal?.executable, false);
  assert.equal(result.proposal?.validationStatus, "not_validated");
  assert.deepEqual(result.proposal?.validationIssues, []);
});

test("parseAiProposalDraft rejects executable proposals", () => {
  const result = parseAiProposalDraft(JSON.stringify(createProposal({ executable: true })));

  assert.equal(result.status, "parse_error");
  assert.match(result.error?.message ?? "", /executable: false/);
});

test("parseAiProposalDraft extracts JSON from wrapped output", () => {
  const result = parseAiProposalDraft(`Here is the proposal:\n\n\`\`\`json\n${JSON.stringify(createProposal())}\n\`\`\``);

  assert.equal(result.status, "parsed_not_validated");
  assert.equal(result.proposal?.proposalId, "proposal_test");
});

test("parseAiProposalDraft reports malformed JSON", () => {
  const result = parseAiProposalDraft("not json");

  assert.equal(result.status, "parse_error");
  assert.match(result.error?.message ?? "", /JSON object/);
});

test("parseAiModelResponse parses assistant messages", () => {
  const result = parseAiModelResponse(JSON.stringify({
    type: "assistant_message",
    message: "This is not a scene edit.",
    reason: "non_scene_request",
  }));

  assert.equal(result.kind, "assistant_message");

  if (result.kind === "assistant_message") {
    assert.equal(result.message, "This is not a scene edit.");
    assert.equal(result.reason, "non_scene_request");
  }
});

test("parseAiModelResponse treats plain text as assistant text", () => {
  const result = parseAiModelResponse("I can help with scene edits.");

  assert.equal(result.kind, "assistant_message");

  if (result.kind === "assistant_message") {
    assert.equal(result.message, "I can help with scene edits.");
    assert.equal(result.reason, "provider_text");
  }
});

test("parseAiModelResponse keeps malformed proposals as scene proposal errors", () => {
  const result = parseAiModelResponse(JSON.stringify({
    ...createProposal(),
    nonExecutableNotes: "No scene changes.",
    requiredValidation: false,
    preview: false,
  }));

  assert.equal(result.kind, "scene_proposal");

  if (result.kind === "scene_proposal") {
    assert.equal(result.parseResult.status, "parse_error");
  }
});

function createProposal(overrides: Record<string, unknown> = {}) {
  return {
    type: "ai_proposal",
    proposalId: "proposal_test",
    requestId: "request_test",
    provider: "OpenInfer",
    model: "@oi/beta",
    mode: "plan",
    executable: false,
    summary: "Test proposal.",
    assumptions: [],
    warnings: [],
    nonExecutableNotes: ["No scene changes were applied."],
    baseScene: { sceneId: "scene_test", revision: 1 },
    scope: "whole_scene",
    affectedTargets: [],
    operations: [],
    requiredValidation: ["schema"],
    preview: {
      risk: "low",
      confidence: 0.5,
      estimatedVoxelChanges: 0,
      destructiveChange: false,
      requiresUserConfirmation: false,
    },
    validationStatus: "not_validated",
    validationIssues: [],
    ...overrides,
  };
}
