import type { ReferenceAsset } from "../references/referenceAssets.ts";
import type { VoxelComponent, VoxelObject, VoxelScene } from "../scene/sceneTypes.ts";

export type AiPromptContextTarget =
  | { type: "scene"; sceneId: string; name: string; revision: number; objectCount: number }
  | { type: "object"; objectId: string; name: string; objectType: string; version: number; componentCount: number; parentObjectId?: string }
  | { type: "component"; objectId: string; objectName: string; componentId: string; name: string; componentType: string; version: number; voxelCount: number }
  | { type: "reference"; referenceId: string; name: string; kind: string; size: number };

export function createSceneContextTarget(scene: VoxelScene): AiPromptContextTarget {
  return {
    type: "scene",
    sceneId: scene.sceneId,
    name: scene.name,
    revision: scene.revision,
    objectCount: scene.objects.length,
  };
}

export function createObjectContextTarget(object: VoxelObject): AiPromptContextTarget {
  return {
    type: "object",
    objectId: object.objectId,
    name: object.name,
    objectType: object.type,
    version: object.version,
    componentCount: object.components.length,
    parentObjectId: object.parentObjectId,
  };
}

export function createComponentContextTarget(object: VoxelObject, component: VoxelComponent): AiPromptContextTarget {
  return {
    type: "component",
    objectId: object.objectId,
    objectName: object.name,
    componentId: component.componentId,
    name: component.name,
    componentType: component.type,
    version: component.version,
    voxelCount: component.voxels.length,
  };
}

export function createReferenceContextTarget(reference: ReferenceAsset): AiPromptContextTarget {
  return {
    type: "reference",
    referenceId: reference.id,
    name: reference.name,
    kind: reference.kind,
    size: reference.size,
  };
}

export function getContextTargetKey(target: AiPromptContextTarget): string {
  if (target.type === "scene") {
    return "scene";
  }

  if (target.type === "object") {
    return `object:${target.objectId}`;
  }

  if (target.type === "component") {
    return `component:${target.objectId}:${target.componentId}`;
  }

  return `reference:${target.referenceId}`;
}

export function appendContextTarget(
  targets: AiPromptContextTarget[],
  target: AiPromptContextTarget,
): AiPromptContextTarget[] {
  const key = getContextTargetKey(target);

  if (targets.some((currentTarget) => getContextTargetKey(currentTarget) === key)) {
    return targets;
  }

  return [...targets, target];
}

export function buildPromptContextText(targets: AiPromptContextTarget[]): string {
  if (targets.length === 0) {
    return "";
  }

  return targets.map((target, index) => `[Context ${index + 1}] ${JSON.stringify(target)}`).join("\n");
}
