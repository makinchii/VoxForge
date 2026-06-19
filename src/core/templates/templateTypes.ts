import type { Bounds, Transform, VoxelObject } from "@/core/scene/sceneTypes";

export type TemplateId =
  | "tpl_house_simple"
  | "tpl_roof_japanese_curved"
  | "tpl_tree_oak_small"
  | "tpl_pond_small"
  | "tpl_ground_patch";

export type TemplateDefinition = {
  templateId: TemplateId;
  name: string;
  type: string;
  bounds: Bounds;
};

export type TemplateFactoryOptions = {
  objectId?: string;
  name?: string;
  transform?: Transform;
};

export type TemplateFactory = (options?: TemplateFactoryOptions) => VoxelObject;
