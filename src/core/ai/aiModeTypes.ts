export type AiManualMode = "manual" | "assist";

export type AiRequestMode = "plan" | "build";

export type AiEditScope =
  | "whole_scene"
  | "selected_object_only"
  | "selected_component_only"
  | "selected_region_only"
  | "selected_layer_only"
  | "create_new_object_only"
  | "style_only"
  | "color_only"
  | "layout_only";

export type AiOperationOwnershipMode =
  | "scene_layer"
  | "object_instance"
  | "object_component"
  | "source_asset"
  | "new_object";

export type AiProviderName = "OpenInfer";
