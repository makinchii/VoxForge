import type { VoxForgeProjectMetadata } from "./types";

export const recentProjects: VoxForgeProjectMetadata[] = [
  {
    projectId: "project_demo_workshop",
    folderName: "Demo Workshop",
    description:
      "A live-demo workspace with an editable cottage workshop, yard props, pond, and trees for testing manual voxel edits and local saves.",
    projectType: "VoxForge workspace folder",
    status: "ready",
    lastOpenedLabel: "demo-ready",
    manifestPath: "voxforge.project.json",
    manifest: {
      projectName: "Demo Workshop",
      activeScenePath: "scenes/main.scene.json",
      previewScenePath: "previews/project-preview.png",
      instructionsPath: "instructions.md",
      referencesPath: "references/",
    },
    gridSize: [48, 32, 48],
    sceneCount: 1,
    objectCount: 6,
    componentCount: 13,
    materialCount: 10,
    thumbnailKind: "workshop",
    instructions:
      "Use this workspace for live demos. Try painting roof voxels, placing single voxels near the workshop, moving props, toggling Blocks, and saving the local workspace before switching projects.",
    references: [],
    notes:
      "Demo-ready editable workspace seeded with independent scene data and local save support.",
  },
  {
    projectId: "project_harbor_workspace",
    folderName: "Harbor Workspace",
    description:
      "A compact project folder with a blocky dock, storage house, water plane, instructions, and preview scene metadata.",
    projectType: "VoxForge workspace folder",
    status: "ready",
    lastOpenedLabel: "today, 10:42",
    manifestPath: "voxforge.project.json",
    manifest: {
      projectName: "Harbor Workspace",
      activeScenePath: "scenes/main.scene.json",
      previewScenePath: "previews/project-preview.png",
      instructionsPath: "instructions.md",
      referencesPath: "references/",
    },
    gridSize: [64, 64, 48],
    sceneCount: 2,
    objectCount: 7,
    componentCount: 18,
    materialCount: 9,
    thumbnailKind: "harbor",
    instructions:
      "Keep the harbor scene compact and readable. Preserve the dock silhouette and use references only as loose visual guidance.",
    references: [
      {
        referenceId: "ref_harbor_notes",
        name: "harbor-blockout-notes.txt",
        kind: "text",
        mimeType: "text/plain",
        size: 1420,
        addedAt: "2026-06-19T10:42:00.000Z",
        note: "Project planning reference stored with workspace metadata.",
      },
    ],
    notes:
      "Primary workspace for the harbor scene. Open it to continue editing project structure and scene metadata.",
  },
  {
    projectId: "project_pond_study",
    folderName: "Pond Study",
    description:
      "A small nature workspace folder used to test water, terrain edge, grass, references, and tree material groupings.",
    projectType: "VoxForge workspace folder",
    status: "ready",
    lastOpenedLabel: "yesterday",
    manifestPath: "voxforge.project.json",
    manifest: {
      projectName: "Pond Study",
      activeScenePath: "scenes/main.scene.json",
      previewScenePath: "previews/project-preview.png",
      instructionsPath: "instructions.md",
      referencesPath: "references/",
    },
    gridSize: [48, 48, 32],
    sceneCount: 1,
    objectCount: 4,
    componentCount: 10,
    materialCount: 7,
    thumbnailKind: "pond",
    instructions:
      "Keep the pond study quiet and natural. Favor small terrain edges, low trees, and readable water shape.",
    references: [],
    notes:
      "Nature-focused workspace for terrain and water composition.",
  },
  {
    projectId: "project_roof_house",
    folderName: "Roof House",
    description:
      "A focused house project folder for future roof, wall, door, and window component patch previews.",
    projectType: "VoxForge workspace folder",
    status: "draft",
    lastOpenedLabel: "Jun 18",
    manifestPath: "voxforge.project.json",
    manifest: {
      projectName: "Roof House",
      activeScenePath: "scenes/main.scene.json",
      previewScenePath: "previews/project-preview.png",
      instructionsPath: "instructions.md",
      referencesPath: "references/",
    },
    gridSize: [64, 48, 48],
    sceneCount: 2,
    objectCount: 3,
    componentCount: 8,
    materialCount: 6,
    thumbnailKind: "house",
    instructions:
      "Use this workspace to explore roof, wall, door, and window components without changing project storage assumptions.",
    references: [],
    notes:
      "Focused house workspace for roof, wall, door, and window component studies.",
  },
];
