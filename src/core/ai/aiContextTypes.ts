import type { Bounds, Material, SceneSelection, Transform, Vec3 } from "@/core/scene/sceneTypes";
import type { TemplateId } from "@/core/templates/templateTypes";

export type { Vec3 };

export type AIEditRequest = {
  requestId: string;
  mode: "plan" | "build";
  userPrompt: string;
  scene: SceneSummary;
  selection: SelectionContext;
  scope: EditScope;
  ownershipMode: EditOwnershipMode;
  availableActions: AvailableActionDefinition[];
  availableTemplates: AvailableTemplateDefinition[];
  constraints: AIConstraints;
};

export type SceneSummary = {
  sceneId: string;
  name?: string;
  revision: number;
  world: {
    size: Vec3;
    unit: "voxel";
  };
  palette: Pick<Material, "materialId" | "name" | "color">[];
  objects: SceneSummaryObject[];
};

export type SceneSummaryObject = {
  objectId: string;
  name: string;
  type: string;
  version: number;
  transform?: Transform;
  bounds?: Bounds;
  components: SceneSummaryComponent[];
};

export type SceneSummaryComponent = {
  componentId: string;
  name: string;
  type: string;
  version: number;
  bounds: Bounds;
};

export type SelectionContext = {
  selection: SceneSelection;
  targetVersion?: number;
  targetSummary?: SceneSummaryObject | SceneSummaryComponent | RegionSummary | VoxelSummary;
};

export type RegionSummary = {
  type: "region";
  bounds: Bounds;
  approximateVoxelCount?: number;
  materialIds?: string[];
};

export type VoxelSummary = {
  type: "voxel";
  voxelId: string;
  position: Vec3;
  materialId: string;
};

export type EditScope =
  | "whole_scene"
  | "selected_object_only"
  | "selected_component_only"
  | "selected_region_only"
  | "create_new_object_only"
  | "style_only"
  | "color_only"
  | "layout_only";

export type EditOwnershipMode =
  | "scene_layer"
  | "object_instance"
  | "object_component"
  | "source_asset"
  | "new_object";

export type AvailableActionDefinition = {
  type: string;
  description?: string;
  allowedScopes?: EditScope[];
  allowedOwnershipModes?: EditOwnershipMode[];
  requiresExplicitConfirmation?: boolean;
};

export type AvailableTemplateDefinition = {
  templateId: TemplateId | string;
  name: string;
  type: string;
  bounds?: Bounds;
  description?: string;
  tags?: string[];
};

export type AIConstraints = {
  maxVoxelChanges: number;
  preserveUserWork: boolean;
  requirePatchOnly: boolean;
  allowRawVoxelEditing: boolean;
  allowSourceAssetEditing?: boolean;
  projectInstructions?: string;
  referenceSummaries?: string[];
};
