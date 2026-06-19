import type { Vec3, VoxForgeProjectMetadata } from "./types";

type CreateBlankProjectOptions = {
  projectId?: string;
  projectName?: string;
  folderName?: string;
  gridSize?: Vec3;
  instructions?: string;
};

export function createBlankProjectMetadata(
  options: CreateBlankProjectOptions = {}
): VoxForgeProjectMetadata {
  const projectName = options.projectName ?? "Untitled VoxForge Project";

  return {
    projectId: options.projectId ?? "project_blank",
    folderName: options.folderName ?? projectName,
    description:
      "Start with a workspace folder containing an empty main scene.",
    projectType: "VoxForge workspace folder",
    status: "ready",
    lastOpenedLabel: "new project",
    manifestPath: "voxforge.project.json",
    manifest: {
      projectName,
      activeScenePath: "scenes/main.scene.json",
      previewScenePath: "previews/project-preview.png",
      instructionsPath: "instructions.md",
      referencesPath: "references/",
    },
    gridSize: options.gridSize ?? [64, 64, 48],
    sceneCount: 1,
    objectCount: 0,
    componentCount: 0,
    materialCount: 1,
    thumbnailKind: "blank",
    instructions: options.instructions ?? "",
    references: [],
    notes:
      "Blank workspace folder with a single main scene and editable project instructions.",
  };
}
