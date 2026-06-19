import assert from "node:assert/strict";
import test from "node:test";

import {
  buildPromptAttachmentText,
  formatFileSize,
  getReferenceKind,
  type ReferenceAsset,
} from "./referenceAssets.ts";

test("getReferenceKind classifies common reference files", () => {
  assert.equal(getReferenceKind("image/png", "mood.png"), "image");
  assert.equal(getReferenceKind("", "blockout.vox"), "model");
  assert.equal(getReferenceKind("text/markdown", "brief.md"), "document");
  assert.equal(getReferenceKind("application/zip", "refs.zip"), "archive");
});

test("formatFileSize returns compact labels", () => {
  assert.equal(formatFileSize(12), "12 B");
  assert.equal(formatFileSize(2048), "2 KB");
  assert.equal(formatFileSize(1572864), "1.5 MB");
});

test("buildPromptAttachmentText includes readable attachment content", () => {
  const assets: ReferenceAsset[] = [
    {
      addedAt: "2026-06-19T00:00:00.000Z",
      id: "ref_1",
      kind: "document",
      name: "brief.txt",
      size: 11,
      text: "make it blue",
      type: "text/plain",
    },
  ];

  assert.match(buildPromptAttachmentText(assets), /Attachment 1: brief.txt/);
  assert.match(buildPromptAttachmentText(assets), /make it blue/);
});
