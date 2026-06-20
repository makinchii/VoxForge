import { insertTemplateObject, recolorSceneComponent } from "../scene/sceneEditing.ts";
import type { Bounds, Transform, Vec3, Voxel, VoxelComponent, VoxelObject, VoxelScene } from "../scene/sceneTypes.ts";
import { defaultMaterials } from "../materials/defaultMaterials.ts";
import type { TemplateId } from "../templates/templateTypes.ts";
import type { AiOperationDraft } from "./operationVocabularyTypes";
import type { AiProposalDraft } from "./proposalTypes";
import type { AiProposalValidationResult } from "./proposalValidationTypes";

export type AiPreviewStatus = "previewable" | "blocked" | "unavailable";

export type AiPreviewItem =
  | { type: "ghost_object"; operationId: string; objectId: string; templateId: string; name: string; transform: Transform }
  | { type: "material_override"; operationId: string; objectId: string; componentId: string; materialId: string }
  | { type: "transform_overlay"; operationId: string; objectId: string; transform: Transform }
  | { type: "voxel_overlay"; operationId: string; objectId: string; voxelCount: number };

export type AiProposalPreviewResult = {
  status: AiPreviewStatus;
  proposedScene: VoxelScene | null;
  items: AiPreviewItem[];
  issues: string[];
};

export function buildAiProposalPreview(
  scene: VoxelScene,
  proposal: AiProposalDraft,
  validationResult: AiProposalValidationResult,
): AiProposalPreviewResult {
  if (validationResult.blocked || validationResult.stale || !validationResult.valid) {
    return {
      status: "blocked",
      proposedScene: null,
      items: [],
      issues: validationResult.issues.map((issue) => issue.message),
    };
  }

  let proposedScene = cloneScene(scene);
  const items: AiPreviewItem[] = [];
  const issues: string[] = [];

  for (const operation of proposal.operations) {
    const next = applyPreviewOperation(proposedScene, operation);

    if (next.issue) {
      issues.push(next.issue);
      continue;
    }

    proposedScene = next.scene;

    if (next.item) {
      items.push(next.item);
    }
  }

  if (issues.length > 0) {
    return { status: "blocked", proposedScene: null, items, issues };
  }

  if (items.length === 0) {
    return { status: "unavailable", proposedScene: null, items, issues: ["The proposal has no previewable operations yet."] };
  }

  return { status: "previewable", proposedScene, items, issues };
}

function applyPreviewOperation(
  scene: VoxelScene,
  operation: AiOperationDraft,
): { scene: VoxelScene; item?: AiPreviewItem; issue?: string } {
  if (operation.destructive) {
    return { scene, issue: `${operation.type} is destructive and cannot be previewed in this pass.` };
  }

  if (operation.type === "createObject") {
    const result = insertTemplateObject(scene, {
      objectId: getUniqueObjectId(scene, operation.newObjectId),
      name: operation.name,
      position: operation.transform.position,
      templateId: operation.templateId as TemplateId,
    });

    if (!result.object || result.scene === scene) {
      return { scene, issue: "The proposed object could not be created from its template." };
    }

    return {
      scene: result.scene,
      item: {
        type: "ghost_object",
        operationId: operation.operationId,
        objectId: result.object.objectId,
        templateId: operation.templateId,
        name: result.object.name,
        transform: result.object.transform,
      },
    };
  }

  if (operation.type === "setComponentMaterial") {
    const nextScene = recolorSceneComponent(ensurePreviewMaterial(scene, operation.toMaterialId), operation.objectId, operation.componentId, operation.toMaterialId);

    if (nextScene === scene) {
      return { scene, issue: "The proposed material change could not be previewed." };
    }

    return {
      scene: nextScene,
      item: {
        type: "material_override",
        operationId: operation.operationId,
        objectId: operation.objectId,
        componentId: operation.componentId,
        materialId: operation.toMaterialId,
      },
    };
  }

  if (operation.type === "setObjectTransform") {
    const nextScene = setObjectTransform(scene, operation.objectId, operation.transform);

    if (nextScene === scene) {
      return { scene, issue: "The proposed transform could not be previewed." };
    }

    return {
      scene: nextScene,
      item: {
        type: "transform_overlay",
        operationId: operation.operationId,
        objectId: operation.objectId,
        transform: operation.transform,
      },
    };
  }

  if (operation.type === "addVoxels") {
    const nextScene = previewAddVoxels(scene, operation);

    if (nextScene === scene) {
      return { scene, issue: "The proposed voxel additions could not be previewed." };
    }

    return {
      scene: nextScene,
      item: {
        type: "voxel_overlay",
        operationId: operation.operationId,
        objectId: operation.objectId ?? `ai_preview_${operation.operationId}`,
        voxelCount: operation.voxels.length,
      },
    };
  }

  return { scene, issue: `${operation.type} is not previewable in this Build pass.` };
}

function ensurePreviewMaterial(scene: VoxelScene, materialId: string): VoxelScene {
  if (scene.palette.some((material) => material.materialId === materialId)) {
    return scene;
  }

  const material = defaultMaterials.find((item) => item.materialId === materialId);

  return material ? { ...scene, palette: [...scene.palette, material] } : scene;
}

function previewAddVoxels(scene: VoxelScene, operation: Extract<AiOperationDraft, { type: "addVoxels" }>): VoxelScene {
  if (operation.voxels.length === 0) {
    return scene;
  }

  if (operation.objectId && operation.componentId) {
    return addVoxelsToComponent(scene, operation.objectId, operation.componentId, operation.voxels);
  }

  const objectId = getUniqueObjectId(scene, `ai_preview_${operation.operationId}`);
  const component: VoxelComponent = {
    componentId: `${objectId}_voxels`,
    name: "AI proposed voxels",
    type: "ai.preview.voxels",
    version: 1,
    bounds: getVoxelBounds(operation.voxels),
    voxels: operation.voxels.map((voxel) => ({ ...voxel })),
  };
  const object: VoxelObject = {
    objectId,
    name: "AI proposed change",
    type: "ai.preview.object",
    version: 1,
    transform: {
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
    },
    components: [component],
  };

  return {
    ...scene,
    revision: scene.revision + 1,
    objects: [...scene.objects, object],
  };
}

function addVoxelsToComponent(
  scene: VoxelScene,
  objectId: string,
  componentId: string,
  voxels: Voxel[],
): VoxelScene {
  let changed = false;
  const objects = scene.objects.map((object) => {
    if (object.objectId !== objectId) {
      return object;
    }

    const components = object.components.map((component) => {
      if (component.componentId !== componentId) {
        return component;
      }

      const existingPositions = new Set(component.voxels.map((voxel) => voxel.position.join(",")));
      const nextVoxels = [
        ...component.voxels,
        ...voxels
          .filter((voxel) => !existingPositions.has(voxel.position.join(",")))
          .map((voxel) => ({ ...voxel })),
      ];

      if (nextVoxels.length === component.voxels.length) {
        return component;
      }

      changed = true;
      return {
        ...component,
        bounds: getVoxelBounds(nextVoxels),
        version: component.version + 1,
        voxels: nextVoxels,
      };
    });

    return changed ? { ...object, components, version: object.version + 1 } : object;
  });

  return changed ? { ...scene, objects, revision: scene.revision + 1 } : scene;
}

function getVoxelBounds(voxels: Pick<Voxel, "position">[]): Bounds {
  const positions = voxels.map((voxel) => voxel.position);
  const min: Vec3 = [
    Math.min(...positions.map((position) => position[0])),
    Math.min(...positions.map((position) => position[1])),
    Math.min(...positions.map((position) => position[2])),
  ];
  const max: Vec3 = [
    Math.max(...positions.map((position) => position[0])),
    Math.max(...positions.map((position) => position[1])),
    Math.max(...positions.map((position) => position[2])),
  ];

  return { min, max };
}

function setObjectTransform(scene: VoxelScene, objectId: string, transform: Transform): VoxelScene {
  let changed = false;
  const objects = scene.objects.map((object) => {
    if (object.objectId !== objectId) {
      return object;
    }

    changed = true;
    return {
      ...object,
      transform,
      version: object.version + 1,
    };
  });

  return changed ? { ...scene, objects, revision: scene.revision + 1 } : scene;
}

function getUniqueObjectId(scene: VoxelScene, preferredObjectId: string): string {
  if (!scene.objects.some((object) => object.objectId === preferredObjectId)) {
    return preferredObjectId;
  }

  let index = 2;

  while (scene.objects.some((object) => object.objectId === `${preferredObjectId}_${index}`)) {
    index += 1;
  }

  return `${preferredObjectId}_${index}`;
}

function cloneScene(scene: VoxelScene): VoxelScene {
  return JSON.parse(JSON.stringify(scene)) as VoxelScene;
}
