import type { Bounds, Material, SceneSelection, Transform, Vec3 } from "@/core/scene/sceneTypes";
import type { TemplateId } from "@/core/templates/templateTypes";
import type { AiEditScope, AiManualMode, AiOperationOwnershipMode, AiProviderName, AiRequestMode } from "./aiModeTypes";
import type { AiOperationType } from "./operationVocabularyTypes";

export type { Vec3 };

export type AiContextPacket = {
  requestId: string;
  createdAt: string;
  provider: AiProviderName;
  model: string;
  mode: AiRequestMode;
  manualMode: AiManualMode;
  userPrompt: string;
  workspace: AiWorkspaceContext;
  editor: AiEditorContext;
  scene: AiSceneSummary;
  selection: AiSelectionContext;
  selectedTarget?: AiSelectedTargetDetail;
  conversation?: AiConversationTurn[];
  availableActions: AiAvailableAction[];
  availableTemplates: AiAvailableTemplate[];
  constraints: AiConstraints;
};

export type AiConversationTurn = {
  role: "user" | "assistant";
  content: string;
};

export type AiWorkspaceContext = {
  projectId: string;
  projectName: string;
  folderName: string;
  activeScenePath: string;
  previewScenePath?: string;
  instructionsSummary?: string;
  referenceSummaries: AiReferenceSummary[];
};

export type AiReferenceSummary = {
  referenceId: string;
  name: string;
  kind: "image" | "text" | "pdf" | "file";
  note?: string;
  summary?: string;
};

export type AiEditorContext = {
  activeToolId: string;
  activeMaterialId?: string;
  activeLayerId?: string;
  manualMode: AiManualMode;
  requestMode: AiRequestMode;
};

export type AiSceneSummary = {
  sceneId: string;
  name?: string;
  revision: number;
  world: {
    size: Vec3;
    unit: "voxel";
  };
  palette: Pick<Material, "materialId" | "name" | "color">[];
  objects: AiSceneObjectSummary[];
  layers?: AiSceneLayerSummary[];
};

export type AiSceneObjectSummary = {
  objectId: string;
  instanceId?: string;
  sourceAssetId?: string;
  name: string;
  type: string;
  version: number;
  transform?: Transform;
  bounds?: Bounds;
  components: AiSceneComponentSummary[];
};

export type AiSceneComponentSummary = {
  componentId: string;
  name: string;
  type: string;
  version: number;
  bounds: Bounds;
  voxelCount?: number;
  materialIds?: string[];
};

export type AiSceneLayerSummary = {
  layerId: string;
  name: string;
  type: "freeform" | "terrain" | "detail" | "annotation";
  version: number;
  visible: boolean;
  locked: boolean;
  bounds?: Bounds;
};

export type AiSelectionContext = {
  selection: SceneSelection;
  targetVersion?: number;
  targetSummary?: AiSceneObjectSummary | AiSceneComponentSummary | AiRegionSummary | AiVoxelSummary;
};

export type AiSelectedTargetDetail = {
  kind: "scene" | "object" | "component" | "layer" | "region" | "voxel";
  objectId?: string;
  componentId?: string;
  layerId?: string;
  voxelId?: string;
  targetVersion?: number;
  bounds?: Bounds;
  voxelDetails?: AiVoxelSummary[];
};

export type AiRegionSummary = {
  type: "region";
  bounds: Bounds;
  approximateVoxelCount?: number;
  materialIds?: string[];
};

export type AiVoxelSummary = {
  type: "voxel";
  voxelId: string;
  position: Vec3;
  materialId: string;
};

export type AiAvailableAction = {
  type: AiOperationType;
  description?: string;
  allowedScopes?: AiEditScope[];
  allowedOwnershipModes?: AiOperationOwnershipMode[];
  requiresExplicitConfirmation?: boolean;
};

export type AiAvailableTemplate = {
  templateId: TemplateId | string;
  name: string;
  type: string;
  bounds?: Bounds;
  description?: string;
  tags?: string[];
};

export type AiConstraints = {
  maxOperations: number;
  maxVoxelChanges: number;
  preserveUserWork: boolean;
  requireProposalOnly: boolean;
  allowRawVoxelEditing: boolean;
  allowSourceAssetEditing: boolean;
  forbiddenActions: AiOperationType[];
  projectInstructions?: string;
  referenceSummaries?: string[];
};
