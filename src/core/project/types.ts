export type Vec3 = [number, number, number];

export type ThumbnailKind = "harbor" | "pond" | "house" | "workshop" | "blank";

export type ProjectStatus = "ready" | "draft" | "archived";

export type ProjectReferenceKind = "image" | "text" | "pdf" | "file";

export type ProjectReference = {
  referenceId: string;
  name: string;
  kind: ProjectReferenceKind;
  mimeType: string;
  size?: number;
  addedAt: string;
  note?: string;
  dataUrl?: string;
};

export type VoxForgeRootManifestSummary = {
  projectName: string;
  activeScenePath: string;
  previewScenePath: string;
  instructionsPath: string;
  referencesPath: string;
};

export type VoxForgeProjectMetadata = {
  projectId: string;
  folderName: string;
  description: string;
  projectType: string;
  status: ProjectStatus;
  lastOpenedLabel: string;
  manifestPath: string;
  manifest: VoxForgeRootManifestSummary;
  gridSize: Vec3;
  sceneCount: number;
  objectCount: number;
  componentCount: number;
  materialCount: number;
  thumbnailKind: ThumbnailKind;
  instructions: string;
  references: ProjectReference[];
  notes: string;
};
