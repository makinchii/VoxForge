import type { Transform, Vec3, Voxel } from "@/core/scene/sceneTypes";
import type { TemplateId } from "@/core/templates/templateTypes";
import type { AiOperationOwnershipMode } from "./aiModeTypes";

export type AiOperationType =
  | "createObject"
  | "deleteObject"
  | "renameObject"
  | "setObjectTransform"
  | "setObjectVisibility"
  | "addComponent"
  | "removeComponent"
  | "setComponentMaterial"
  | "addVoxels"
  | "removeVoxels"
  | "replaceVoxels"
  | "createLayer"
  | "moveObjectToLayer";

export type AiOperationTargetRef = {
  kind: "scene" | "object" | "component" | "layer" | "region" | "voxel";
  sceneId?: string;
  objectId?: string;
  componentId?: string;
  layerId?: string;
  voxelId?: string;
  expectedTargetVersion?: number;
};

export type AiOperationBase = {
  operationId: string;
  type: AiOperationType;
  ownershipMode: AiOperationOwnershipMode;
  expectedSceneRevision: number;
  affectedTargets: AiOperationTargetRef[];
  reason: string;
  destructive: boolean;
  requiresUserConfirmation: boolean;
};

export type AiCreateObjectOperation = AiOperationBase & {
  type: "createObject";
  ownershipMode: "new_object";
  newObjectId: string;
  name: string;
  templateId: TemplateId | string;
  transform: Transform;
};

export type AiDeleteObjectOperation = AiOperationBase & {
  type: "deleteObject";
  ownershipMode: "object_instance";
  objectId: string;
  expectedTargetVersion: number;
  destructive: true;
  requiresUserConfirmation: true;
};

export type AiRenameObjectOperation = AiOperationBase & {
  type: "renameObject";
  ownershipMode: "object_instance";
  objectId: string;
  expectedTargetVersion: number;
  name: string;
};

export type AiSetObjectTransformOperation = AiOperationBase & {
  type: "setObjectTransform";
  ownershipMode: "object_instance";
  objectId: string;
  expectedTargetVersion: number;
  transform: Transform;
};

export type AiSetObjectVisibilityOperation = AiOperationBase & {
  type: "setObjectVisibility";
  ownershipMode: "object_instance";
  objectId: string;
  expectedTargetVersion: number;
  visible: boolean;
};

export type AiAddComponentOperation = AiOperationBase & {
  type: "addComponent";
  ownershipMode: "object_component";
  objectId: string;
  expectedTargetVersion: number;
  newComponentId: string;
  name: string;
  componentType: string;
  templateId?: TemplateId | string;
  transform?: Transform;
};

export type AiRemoveComponentOperation = AiOperationBase & {
  type: "removeComponent";
  ownershipMode: "object_component";
  objectId: string;
  componentId: string;
  expectedTargetVersion: number;
  destructive: true;
  requiresUserConfirmation: true;
};

export type AiSetComponentMaterialOperation = AiOperationBase & {
  type: "setComponentMaterial";
  ownershipMode: "object_component";
  objectId: string;
  componentId: string;
  expectedTargetVersion: number;
  fromMaterialId?: string;
  toMaterialId: string;
};

export type AiVoxelDraft = Pick<Voxel, "voxelId" | "materialId"> & {
  position: Vec3;
};

export type AiAddVoxelsOperation = AiOperationBase & {
  type: "addVoxels";
  ownershipMode: "object_component" | "scene_layer";
  objectId?: string;
  componentId?: string;
  layerId?: string;
  expectedTargetVersion: number;
  voxels: AiVoxelDraft[];
};

export type AiRemoveVoxelsOperation = AiOperationBase & {
  type: "removeVoxels";
  ownershipMode: "object_component" | "scene_layer";
  objectId?: string;
  componentId?: string;
  layerId?: string;
  expectedTargetVersion: number;
  voxelIds: string[];
  destructive: true;
  requiresUserConfirmation: true;
};

export type AiReplaceVoxelsOperation = AiOperationBase & {
  type: "replaceVoxels";
  ownershipMode: "object_component" | "scene_layer";
  objectId?: string;
  componentId?: string;
  layerId?: string;
  expectedTargetVersion: number;
  removeVoxelIds: string[];
  addVoxels: AiVoxelDraft[];
  destructive: true;
  requiresUserConfirmation: true;
};

export type AiCreateLayerOperation = AiOperationBase & {
  type: "createLayer";
  ownershipMode: "scene_layer";
  newLayerId: string;
  name: string;
  layerType: "freeform" | "terrain" | "detail" | "annotation";
};

export type AiMoveObjectToLayerOperation = AiOperationBase & {
  type: "moveObjectToLayer";
  ownershipMode: "object_instance";
  objectId: string;
  layerId: string;
  expectedTargetVersion: number;
};

export type AiOperationDraft =
  | AiCreateObjectOperation
  | AiDeleteObjectOperation
  | AiRenameObjectOperation
  | AiSetObjectTransformOperation
  | AiSetObjectVisibilityOperation
  | AiAddComponentOperation
  | AiRemoveComponentOperation
  | AiSetComponentMaterialOperation
  | AiAddVoxelsOperation
  | AiRemoveVoxelsOperation
  | AiReplaceVoxelsOperation
  | AiCreateLayerOperation
  | AiMoveObjectToLayerOperation;
