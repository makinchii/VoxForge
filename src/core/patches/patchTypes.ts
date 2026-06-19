import type { Transform, Voxel } from "@/core/scene/sceneTypes";
import type { TemplateId } from "@/core/templates/templateTypes";

export type PatchScope =
  | "whole_scene"
  | "selected_object_only"
  | "selected_component_only"
  | "selected_region_only"
  | "create_new_object_only"
  | "style_only"
  | "color_only"
  | "layout_only";

export type BaseOperation = {
  operationId: string;
  type: string;
  reason: string;
};

export type CreateObjectOperation = BaseOperation & {
  type: "create_object";
  templateId: TemplateId;
  newObjectId: string;
  name: string;
  transform: Transform;
};

export type DeleteObjectOperation = BaseOperation & {
  type: "delete_object";
  objectId: string;
  expectedTargetVersion: number;
};

export type MoveObjectOperation = BaseOperation & {
  type: "move_object";
  objectId: string;
  expectedTargetVersion: number;
  transform: Transform;
};

export type DuplicateObjectOperation = BaseOperation & {
  type: "duplicate_object";
  objectId: string;
  expectedTargetVersion: number;
  newObjectId: string;
  transform: Transform;
};

export type RecolorObjectOperation = BaseOperation & {
  type: "recolor_object";
  objectId: string;
  expectedTargetVersion: number;
  materialMap: Record<string, string>;
};

export type RecolorComponentOperation = BaseOperation & {
  type: "recolor_component";
  objectId: string;
  componentId: string;
  expectedTargetVersion: number;
  fromMaterialId?: string;
  toMaterialId: string;
};

export type ReplaceComponentWithTemplateOperation = BaseOperation & {
  type: "replace_component_with_template";
  objectId: string;
  componentId: string;
  expectedTargetVersion: number;
  templateId: TemplateId;
  materialOverrides?: Record<string, string>;
};

export type AddComponentFromTemplateOperation = BaseOperation & {
  type: "add_component_from_template";
  objectId: string;
  expectedTargetVersion: number;
  templateId: TemplateId;
  newComponentId: string;
  transform?: Transform;
};

export type AddVoxelsOperation = BaseOperation & {
  type: "add_voxels";
  objectId: string;
  componentId: string;
  expectedTargetVersion: number;
  voxels: Voxel[];
};

export type RemoveVoxelsOperation = BaseOperation & {
  type: "remove_voxels";
  objectId: string;
  componentId: string;
  expectedTargetVersion: number;
  voxelIds: string[];
};

export type CreateSceneFromTemplatesOperation = BaseOperation & {
  type: "create_scene_from_templates";
  templates: Array<{ templateId: TemplateId; objectId: string; transform: Transform }>;
};

export type SceneOperation =
  | CreateObjectOperation
  | DeleteObjectOperation
  | MoveObjectOperation
  | DuplicateObjectOperation
  | RecolorObjectOperation
  | RecolorComponentOperation
  | ReplaceComponentWithTemplateOperation
  | AddComponentFromTemplateOperation
  | AddVoxelsOperation
  | RemoveVoxelsOperation
  | CreateSceneFromTemplatesOperation;

export type AIPatchProposal = {
  type: "scene_patch";
  patchId: string;
  baseSceneId: string;
  baseSceneRevision: number;
  summary: string;
  reasoningSummary?: string;
  scope: PatchScope;
  operations: SceneOperation[];
  safety: {
    touchesOnlyAllowedScope: boolean;
    destructiveChange: boolean;
    requiresUserConfirmation: boolean;
  };
};
