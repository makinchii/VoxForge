import assert from "node:assert/strict";
import test from "node:test";

import {
  appendContextTarget,
  buildPromptContextText,
  createObjectContextTarget,
  getContextTargetKey,
} from "./aiPromptContext.ts";
import type { VoxelObject } from "../scene/sceneTypes.ts";

test("appendContextTarget deduplicates dropped targets", () => {
  const object = createObject("house_1");
  const target = createObjectContextTarget(object);

  assert.deepEqual(appendContextTarget([target], target), [target]);
});

test("getContextTargetKey scopes object targets by object id", () => {
  assert.equal(getContextTargetKey(createObjectContextTarget(createObject("oak_1"))), "object:oak_1");
});

test("buildPromptContextText serializes dropped targets", () => {
  const text = buildPromptContextText([createObjectContextTarget(createObject("pond_1"))]);

  assert.match(text, /Context 1/);
  assert.match(text, /pond_1/);
});

function createObject(objectId: string): VoxelObject {
  return {
    objectId,
    name: objectId,
    type: "test.object",
    version: 1,
    transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
    components: [],
  };
}
