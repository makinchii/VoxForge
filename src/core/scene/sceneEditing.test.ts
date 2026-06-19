import assert from "node:assert/strict";
import test from "node:test";

import {
  insertEmptySceneObject,
  insertSceneVoxelInObject,
  removeSceneObject,
  renameSceneObject,
  reparentSceneObject,
} from "./sceneEditing.ts";
import type { VoxelObject, VoxelScene } from "./sceneTypes.ts";

test("reparentSceneObject assigns and clears parent links", () => {
  const scene = createScene([
    createObject("parent"),
    createObject("child"),
  ]);

  const nested = reparentSceneObject(scene, "child", "parent");
  assert.equal(getObject(nested, "child")?.parentObjectId, "parent");
  assert.equal(nested.revision, scene.revision + 1);

  const rooted = reparentSceneObject(nested, "child", null);
  assert.equal(getObject(rooted, "child")?.parentObjectId, undefined);
});

test("reparentSceneObject rejects cycles and missing objects", () => {
  const scene = createScene([
    createObject("root"),
    createObject("child", "root"),
    createObject("grandchild", "child"),
  ]);

  assert.equal(reparentSceneObject(scene, "root", "grandchild"), scene);
  assert.equal(reparentSceneObject(scene, "root", "missing"), scene);
  assert.equal(reparentSceneObject(scene, "missing", "root"), scene);
});

test("removeSceneObject removes descendants", () => {
  const scene = createScene([
    createObject("root"),
    createObject("child", "root"),
    createObject("grandchild", "child"),
    createObject("sibling"),
  ]);

  const nextScene = removeSceneObject(scene, "root");
  assert.deepEqual(nextScene.objects.map((object) => object.objectId), ["sibling"]);
});

test("insertEmptySceneObject creates a renamable empty object", () => {
  const scene = createScene([]);

  const result = insertEmptySceneObject(scene, { name: "Object" });
  assert.equal(result.object?.name, "Object");
  assert.equal(result.object?.components.length, 0);

  const renamed = renameSceneObject(result.scene, result.object?.objectId ?? "", "Hero Blockout");
  assert.equal(renamed.objects[0]?.name, "Hero Blockout");
});

test("insertSceneVoxelInObject creates a component for empty objects", () => {
  const objectResult = insertEmptySceneObject(createScene([]), { name: "Blockout" });
  const objectId = objectResult.object?.objectId ?? "";

  const voxelResult = insertSceneVoxelInObject(objectResult.scene, objectId, [3, 0, 4], "white");
  const object = getObject(voxelResult.scene, objectId);

  assert.equal(voxelResult.voxelId, `${objectId}_voxels_voxel_3_0_4`);
  assert.equal(object?.components.length, 1);
  assert.deepEqual(object?.components[0]?.voxels[0]?.position, [3, 0, 4]);
});

function createScene(objects: VoxelObject[]): VoxelScene {
  return {
    sceneId: "test_scene",
    name: "Test Scene",
    revision: 1,
    world: { size: [16, 16, 16], unit: "voxel" },
    palette: [{ color: "#ffffff", materialId: "white", name: "White" }],
    objects,
  };
}

function createObject(objectId: string, parentObjectId?: string): VoxelObject {
  return {
    objectId,
    parentObjectId,
    name: objectId,
    type: "test.object",
    version: 1,
    transform: {
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
    },
    components: [],
  };
}

function getObject(scene: VoxelScene, objectId: string) {
  return scene.objects.find((object) => object.objectId === objectId);
}
