"use client";

import Image from "next/image";
import { useState } from "react";
import {
  Box,
  Camera,
  Eraser,
  MousePointer2,
  Move,
  PaintBucket,
  Paintbrush,
  Pipette,
  Plus,
  Redo2,
  RotateCw,
  Trash2,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { VoxelCanvas, type ViewAxisMove, type VoxelHoverPreview, type VoxelPointerHit } from "@/components/editor/VoxelCanvas";
import { defaultMaterials } from "@/core/materials/defaultMaterials";
import type { VoxForgeProjectMetadata } from "@/core/project/types";
import {
  insertEmptySceneObject,
  insertSceneVoxel,
  insertSceneVoxelInObject,
  moveSceneObject,
  moveSceneVoxel,
  recolorSceneObject,
  recolorSceneVoxel,
  removeSceneObject,
  removeSceneVoxel,
  renameSceneObject,
  reparentSceneObject,
  rotateSceneObject,
} from "@/core/scene/sceneEditing";
import { sampleScene } from "@/core/scene/sampleScene";
import { getSceneComponentCount, getSceneObjectCount } from "@/core/scene/sceneUtils";
import type { Material, VoxelScene } from "@/core/scene/sceneTypes";
import { createGroundPatchObject, createSimpleHouseObject, createSmallOakTreeObject, createSmallPondObject } from "@/core/templates/basicTemplates";

type EditorShellProps = {
  onProjectSaved?: (summary: ProjectSaveSummary) => void;
  project: VoxForgeProjectMetadata;
};

export type ProjectSaveSummary = {
  componentCount: number;
  materialCount: number;
  objectCount: number;
  savedAt: string;
};

const menuItems = ["File", "Edit", "View", "Scene", "Tools", "Help"];

type ToolItem = {
  id: string;
  label: string;
  shortcut: string;
  Icon: LucideIcon;
  command?: boolean;
};

const toolGroups: ToolItem[][] = [
  [
    { id: "undo", label: "Undo", shortcut: "UN", Icon: Undo2, command: true },
    { id: "redo", label: "Redo", shortcut: "RE", Icon: Redo2, command: true },
  ],
  [
    { id: "select", label: "Select", shortcut: "V", Icon: MousePointer2 },
    { id: "move", label: "Move", shortcut: "M", Icon: Move },
    { id: "paint", label: "Paint", shortcut: "B", Icon: Paintbrush },
    { id: "erase", label: "Erase", shortcut: "E", Icon: Eraser },
    { id: "picker", label: "Picker", shortcut: "I", Icon: Pipette },
  ],
  [
    { id: "fill", label: "Fill", shortcut: "G", Icon: PaintBucket },
    { id: "primitive", label: "Primitive", shortcut: "P", Icon: Box },
    { id: "transform", label: "Transform", shortcut: "T", Icon: RotateCw },
    { id: "camera", label: "Camera", shortcut: "C", Icon: Camera },
  ],
];

const toolbarItems = toolGroups.flat();

const extraPaletteColors = [
  "#f8fafc",
  "#cbd5e1",
  "#64748b",
  "#1e293b",
  "#fca5a5",
  "#ef4444",
  "#991b1b",
  "#fed7aa",
  "#f97316",
  "#9a3412",
  "#fde68a",
  "#eab308",
  "#854d0e",
  "#bbf7d0",
  "#22c55e",
  "#166534",
  "#bae6fd",
  "#0ea5e9",
  "#075985",
  "#c4b5fd",
  "#8b5cf6",
  "#4c1d95",
  "#f9a8d4",
  "#db2777",
];

const colorDialogPresets = ["#ffffff", "#000000", "#7f7f7f", ...extraPaletteColors];

const emptyPaletteSlotCount = 160;

const transformToolRotation: [number, number, number] = [0, Math.PI / 2, 0];

type EditScope = "vox" | "object";

type PaletteSlot = {
  color: string | null;
  id: string;
  name: string;
};

type FilledPaletteSlot = PaletteSlot & { color: string };

type ColorChannel = "r" | "g" | "b";

type RgbColor = Record<ColorChannel, number>;

type SceneObjectNode = {
  children: SceneObjectNode[];
  object: VoxelScene["objects"][number];
};

type EditorHistorySnapshot = {
  activeMaterialId: string;
  hiddenObjectIds: string[];
  paletteSlots: PaletteSlot[];
  scene: VoxelScene;
  selectedComponentId: string;
  selectedObjectId: string;
  selectedVoxelId: string;
};

type LocalProjectWorkspace = EditorHistorySnapshot & {
  displayMode: "lit" | "solid";
  projectId: string;
  savedAt: string;
  showBounds: boolean;
  showGrid: boolean;
  showSelectionColor: boolean;
  version: 1;
};

const historyLimit = 60;

type RightPanelId = "scene" | "inspector" | "ai";

type AiStreamState = "idle" | "connecting" | "streaming" | "complete" | "error";

export function EditorShell({ onProjectSaved, project }: EditorShellProps) {
  const [initialWorkspace] = useState(() => readInitialWorkspace(project));
  const [scene, setScene] = useState(initialWorkspace.scene);
  const objectCount = getSceneObjectCount(scene);
  const defaultObject =
    initialWorkspace.scene.objects.find((object) => object.objectId === initialWorkspace.selectedObjectId) ??
    initialWorkspace.scene.objects[0];
  const defaultComponent =
    defaultObject?.components.find((component) => component.componentId === initialWorkspace.selectedComponentId) ??
    defaultObject?.components[0];
  const [activeToolId, setActiveToolId] = useState("select");
  const [selectedObjectId, setSelectedObjectId] = useState(
    initialWorkspace.selectedObjectId || defaultObject?.objectId || ""
  );
  const [selectedComponentId, setSelectedComponentId] = useState(
    initialWorkspace.selectedComponentId || defaultComponent?.componentId || ""
  );
  const [selectedVoxelId, setSelectedVoxelId] = useState(
    initialWorkspace.selectedVoxelId || defaultComponent?.voxels[0]?.voxelId || ""
  );
  const [activeMaterialId, setActiveMaterialId] = useState(
    initialWorkspace.activeMaterialId || initialWorkspace.scene.palette[0]?.materialId || ""
  );
  const [paletteSlots, setPaletteSlots] = useState(initialWorkspace.paletteSlots);
  const [paletteDialogDraft, setPaletteDialogDraft] = useState("#ffffff");
  const [paletteDialogSlotId, setPaletteDialogSlotId] = useState<string | null>(null);
  const [editScope, setEditScope] = useState<EditScope>("vox");
  const [hoveredVoxelHit, setHoveredVoxelHit] = useState<VoxelPointerHit | null>(null);
  const [undoStack, setUndoStack] = useState<EditorHistorySnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<EditorHistorySnapshot[]>([]);
  const [hiddenObjectIds, setHiddenObjectIds] = useState<string[]>(initialWorkspace.hiddenObjectIds);
  const [showGrid, setShowGrid] = useState(initialWorkspace.showGrid);
  const [showBounds, setShowBounds] = useState(initialWorkspace.showBounds);
  const [showSelectionColor, setShowSelectionColor] = useState(initialWorkspace.showSelectionColor);
  const [draggedObjectId, setDraggedObjectId] = useState<string | null>(null);
  const [renamingObjectId, setRenamingObjectId] = useState<string | null>(null);
  const [objectNameDraft, setObjectNameDraft] = useState("");
  const [displayMode, setDisplayMode] = useState<"lit" | "solid">(initialWorkspace.displayMode);
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const [collapsedPanels, setCollapsedPanels] = useState<RightPanelId[]>([]);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiOutput, setAiOutput] = useState("");
  const [aiError, setAiError] = useState("");
  const [aiStreamState, setAiStreamState] = useState<AiStreamState>("idle");
  const [, setLatestStatusMessage] = useState("Manual workspace ready.");
  const activeMaterial =
    paletteSlots.find(
      (material): material is FilledPaletteSlot =>
        material.id === activeMaterialId && isFilledPaletteSlot(material)
    ) ?? paletteSlots.find(isFilledPaletteSlot) ?? null;
  const paletteDialogSlot = paletteDialogSlotId
    ? paletteSlots.find((slot) => slot.id === paletteDialogSlotId) ?? null
    : null;
  const paletteDialogColor = normalizeHexColor(paletteDialogDraft);
  const paletteDialogRgb = hexToRgb(paletteDialogColor ?? "#ffffff");
  const hoverPreview = showSelectionColor
    ? getHoverPreview(activeToolId, editScope, hoveredVoxelHit, activeMaterial)
    : undefined;
  const selectedObject =
    scene.objects.find((object) => object.objectId === selectedObjectId) ??
    null;
  const selectedComponent =
    selectedObject?.components.find(
      (component) => component.componentId === selectedComponentId
    ) ?? null;
  const selectedVoxel =
    selectedComponent?.voxels.find((voxel) => voxel.voxelId === selectedVoxelId) ??
    null;
  const selectedObjectHidden = selectedObject
    ? hiddenObjectIds.includes(selectedObject.objectId)
    : false;
  const viewportPreview =
    hoverPreview ??
    (showSelectionColor && selectedObject
      ? getSelectedObjectPreview(selectedObject.objectId, selectedObject.components[0]?.componentId)
      : undefined);
  const sceneTree = buildSceneTree(scene);
  const scenePanelCollapsed = collapsedPanels.includes("scene");
  const inspectorPanelCollapsed = collapsedPanels.includes("inspector");
  const aiPanelCollapsed = collapsedPanels.includes("ai");

  function getEditorSnapshot(): EditorHistorySnapshot {
    return {
      activeMaterialId,
      hiddenObjectIds,
      paletteSlots,
      scene,
      selectedComponentId,
      selectedObjectId,
      selectedVoxelId,
    };
  }

  function restoreEditorSnapshot(snapshot: EditorHistorySnapshot) {
    setScene(snapshot.scene);
    setPaletteSlots(snapshot.paletteSlots);
    setActiveMaterialId(snapshot.activeMaterialId);
    setHiddenObjectIds(snapshot.hiddenObjectIds);
    setSelectedObjectId(snapshot.selectedObjectId);
    setSelectedComponentId(snapshot.selectedComponentId);
    setSelectedVoxelId(snapshot.selectedVoxelId);
    setHoveredVoxelHit(null);
  }

  function getWorkspaceSnapshot(savedAt = new Date().toISOString()): LocalProjectWorkspace {
    return {
      ...getEditorSnapshot(),
      displayMode,
      projectId: project.projectId,
      savedAt,
      showBounds,
      showGrid,
      showSelectionColor,
      version: 1,
    };
  }

  function saveWorkspace() {
    const savedAt = new Date().toISOString();
    const workspace = getWorkspaceSnapshot(savedAt);

    try {
      window.localStorage.setItem(getWorkspaceStorageKey(project.projectId), JSON.stringify(workspace));
      setFileMenuOpen(false);
      setLatestStatusMessage("Workspace saved locally.");
      onProjectSaved?.({
        componentCount: getSceneComponentCount(scene),
        materialCount: scene.palette.length,
        objectCount: getSceneObjectCount(scene),
        savedAt,
      });
    } catch {
      setLatestStatusMessage("Workspace could not be saved locally.");
    }
  }

  function exportWorkspace() {
    const workspace = getWorkspaceSnapshot();
    const blob = new Blob([JSON.stringify(workspace, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = `${slugify(project.folderName)}.workspace.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setFileMenuOpen(false);
    setLatestStatusMessage("Workspace JSON exported.");
  }

  function pushUndoSnapshot() {
    const snapshot = getEditorSnapshot();
    setUndoStack((currentStack) => [...currentStack, snapshot].slice(-historyLimit));
    setRedoStack([]);
  }

  function undoEditorAction() {
    const snapshot = undoStack.at(-1);

    if (!snapshot) {
      setLatestStatusMessage("Nothing to undo.");
      return;
    }

    setRedoStack((currentStack) => [...currentStack, getEditorSnapshot()].slice(-historyLimit));
    setUndoStack((currentStack) => currentStack.slice(0, -1));
    restoreEditorSnapshot(snapshot);
    setLatestStatusMessage("Undo applied.");
  }

  function redoEditorAction() {
    const snapshot = redoStack.at(-1);

    if (!snapshot) {
      setLatestStatusMessage("Nothing to redo.");
      return;
    }

    setUndoStack((currentStack) => [...currentStack, getEditorSnapshot()].slice(-historyLimit));
    setRedoStack((currentStack) => currentStack.slice(0, -1));
    restoreEditorSnapshot(snapshot);
    setLatestStatusMessage("Redo applied.");
  }

  function selectTool(tool: ToolItem) {
    if (tool.command) {
      if (tool.id === "undo") {
        undoEditorAction();
        return;
      }

      if (tool.id === "redo") {
        redoEditorAction();
        return;
      }

      setLatestStatusMessage(`${tool.label} command is unavailable.`);
      return;
    }

    setActiveToolId(tool.id);
    setLatestStatusMessage(`${tool.label} tool selected.`);
  }

  function selectObject(objectId: string) {
    const object = scene.objects.find(
      (currentObject) => currentObject.objectId === objectId
    );

    setSelectedObjectId(object?.objectId ?? "");
    setSelectedComponentId(object?.components[0]?.componentId ?? "");
    setSelectedVoxelId("");
    setLatestStatusMessage(
      object ? `${object.name} selected.` : "Scene selection cleared."
    );
  }

  function selectComponent(objectId: string, componentId: string) {
    const object = scene.objects.find(
      (currentObject) => currentObject.objectId === objectId
    );
    const component = object?.components.find(
      (currentComponent) => currentComponent.componentId === componentId
    );

    setSelectedObjectId(object?.objectId ?? "");
    setSelectedComponentId(component?.componentId ?? "");
    setSelectedVoxelId("");
    setLatestStatusMessage(
      component ? `${component.name} component selected.` : "Component selection cleared."
    );
  }

  function selectVoxel(hit: VoxelPointerHit) {
    const object = scene.objects.find(
      (currentObject) => currentObject.objectId === hit.objectId
    );
    const component = object?.components.find(
      (currentComponent) => currentComponent.componentId === hit.componentId
    );

    setSelectedObjectId(object?.objectId ?? "");
    setSelectedComponentId(component?.componentId ?? "");
    setSelectedVoxelId(component ? hit.voxelId : "");
    setLatestStatusMessage(
      component ? `${component.name} voxel selected.` : "Voxel selection cleared."
    );
  }

  function clearSelection() {
    setSelectedObjectId("");
    setSelectedComponentId("");
    setSelectedVoxelId("");
    setHoveredVoxelHit(null);
    setLatestStatusMessage("Selection cleared.");
  }

  function toggleObjectVisibility(objectId: string) {
    const object = scene.objects.find(
      (currentObject) => currentObject.objectId === objectId
    );

    setHiddenObjectIds((currentHiddenObjectIds) => {
      const hidden = currentHiddenObjectIds.includes(objectId);
      const nextHiddenObjectIds = hidden
        ? currentHiddenObjectIds.filter((currentObjectId) => currentObjectId !== objectId)
        : [...currentHiddenObjectIds, objectId];

      setLatestStatusMessage(
        `${object?.name ?? "Object"} ${hidden ? "shown" : "hidden"} in viewport.`
      );
      return nextHiddenObjectIds;
    });
  }

  function toggleGrid() {
    setShowGrid((currentShowGrid) => {
      const nextShowGrid = !currentShowGrid;
      setLatestStatusMessage(`Grid ${nextShowGrid ? "shown" : "hidden"}.`);
      return nextShowGrid;
    });
  }

  function toggleBounds() {
    setShowBounds((currentShowBounds) => {
      const nextShowBounds = !currentShowBounds;
      setLatestStatusMessage(`Bounds ${nextShowBounds ? "shown" : "hidden"}.`);
      return nextShowBounds;
    });
  }

  function toggleSelectionColor() {
    setShowSelectionColor((currentShowSelectionColor) => {
      const nextShowSelectionColor = !currentShowSelectionColor;
      setLatestStatusMessage(
        `Selection color ${nextShowSelectionColor ? "shown" : "hidden"}.`
      );
      return nextShowSelectionColor;
    });
  }

  function toggleDisplayMode() {
    setDisplayMode((currentDisplayMode) => {
      const nextDisplayMode = currentDisplayMode === "lit" ? "solid" : "lit";
      setLatestStatusMessage(
        `${nextDisplayMode === "lit" ? "Lit" : "Solid"} viewport display selected.`
      );
      return nextDisplayMode;
    });
  }

  function selectEditScope(scope: EditScope) {
    setEditScope(scope);
    setLatestStatusMessage(`${scope === "vox" ? "Voxel" : "Object"} tool scope selected.`);
  }

  function togglePanel(panelId: RightPanelId) {
    setCollapsedPanels((currentPanels) =>
      currentPanels.includes(panelId)
        ? currentPanels.filter((currentPanelId) => currentPanelId !== panelId)
        : [...currentPanels, panelId]
    );
  }

  async function submitAiPrompt() {
    const prompt = aiPrompt.trim();

    if (!prompt) {
      setAiError("Enter a prompt before calling OpenInfer.");
      setAiStreamState("error");
      setLatestStatusMessage("AI prompt is empty.");
      return;
    }

    setAiError("");
    setAiOutput("");
    setAiStreamState("connecting");
    setLatestStatusMessage("Connecting to OpenInfer through VoxForge server route.");

    try {
      const response = await fetch("/api/agent/plan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt,
          mode: "plan",
          providerMode: "openinfer",
          context: {
            mode: "plan",
            manualMode: "assist",
            userPrompt: prompt,
            workspace: {
              projectId: project.projectId,
              projectName: project.manifest.projectName,
              folderName: project.folderName,
              activeScenePath: project.manifest.activeScenePath,
              previewScenePath: project.manifest.previewScenePath,
              instructionsSummary: project.instructions,
              referenceSummaries: project.references.map((reference) => ({
                kind: reference.kind,
                name: reference.name,
                note: reference.note,
                referenceId: reference.referenceId,
              })),
            },
            editor: {
              activeMaterialId,
              activeToolId,
              manualMode: "assist",
              requestMode: "plan",
            },
            scene: {
              sceneId: scene.sceneId,
              name: scene.name,
              revision: scene.revision,
              world: scene.world,
              palette: scene.palette,
              objects: scene.objects.map((object) => ({
                objectId: object.objectId,
                name: object.name,
                type: object.type,
                version: object.version,
                transform: object.transform,
                components: object.components.map((component) => ({
                  bounds: component.bounds,
                  componentId: component.componentId,
                  materialIds: Array.from(new Set(component.voxels.map((voxel) => voxel.materialId))),
                  name: component.name,
                  type: component.type,
                  version: component.version,
                  voxelCount: component.voxels.length,
                })),
              })),
            },
            selection: selectedComponent
              ? {
                  selection: {
                    componentId: selectedComponent.componentId,
                    objectId: selectedObject?.objectId ?? "",
                    type: "component",
                  },
                  targetVersion: selectedComponent.version,
                }
              : selectedObject
                ? {
                    selection: { objectId: selectedObject.objectId, type: "object" },
                    targetVersion: selectedObject.version,
                  }
                : { selection: { type: "scene" } },
            availableActions: [
              { type: "createObject" },
              { type: "setComponentMaterial" },
              { type: "addVoxels" },
              { type: "createLayer" },
            ],
            availableTemplates: [
              { name: "House Shell", templateId: "tpl_house_simple", type: "building.house" },
              { name: "Curved Roof", templateId: "tpl_roof_japanese_curved", type: "roof.japanese_curved" },
              { name: "Small Oak", templateId: "tpl_tree_oak_small", type: "nature.tree" },
              { name: "Pond", templateId: "tpl_pond_small", type: "nature.pond" },
            ],
            constraints: {
              allowRawVoxelEditing: false,
              allowSourceAssetEditing: false,
              forbiddenActions: ["deleteObject", "removeComponent", "removeVoxels", "replaceVoxels"],
              maxOperations: 4,
              maxVoxelChanges: 250,
              preserveUserWork: true,
              requireProposalOnly: true,
            },
          },
        }),
      });

      if (!response.ok) {
        const message = await readErrorResponse(response);
        throw new Error(message || "OpenInfer request failed.");
      }

      setAiStreamState("streaming");
      setLatestStatusMessage("OpenInfer proposal response received.");

      const planResponse = (await response.json()) as {
        message?: string;
        rawModelText?: string;
        proposal?: { summary?: string; warnings?: string[]; nonExecutableNotes?: string[] };
      };
      const output = planResponse.rawModelText || [
        planResponse.proposal?.summary,
        ...(planResponse.proposal?.warnings ?? []),
        ...(planResponse.proposal?.nonExecutableNotes ?? []),
      ].filter(Boolean).join("\n");

      setAiOutput(output || planResponse.message || "No proposal text returned.");

      setAiStreamState("complete");
      setLatestStatusMessage("OpenInfer response complete. No scene changes were applied.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "OpenInfer request failed.";
      setAiError(message);
      setAiStreamState("error");
      setLatestStatusMessage("OpenInfer request failed.");
    }
  }

  function clearAiOutput() {
    setAiError("");
    setAiOutput("");
    setAiStreamState("idle");
    setLatestStatusMessage("AI output cleared.");
  }

  function createEmptyObject(position?: [number, number, number], parentObjectId: string | null = selectedObject?.objectId ?? null) {
    pushUndoSnapshot();
    const result = insertEmptySceneObject(scene, {
      name: getNextObjectName(scene),
      parentObjectId,
      position,
    });
    setScene(result.scene);
    setSelectedObjectId(result.object?.objectId ?? "");
    setSelectedComponentId("");
    setSelectedVoxelId("");
    setLatestStatusMessage(`${result.object?.name ?? "Object"} inserted.`);
  }

  function selectPaletteSlot(slot: FilledPaletteSlot) {
    setActiveMaterialId(slot.id);
    setScene((currentScene) => ensureSceneMaterial(currentScene, slot));
    setLatestStatusMessage(`${slot.name} material selected.`);
  }

  function openPaletteDialog(slot: PaletteSlot) {
    setPaletteDialogSlotId(slot.id);
    setPaletteDialogDraft(slot.color ?? "#ffffff");
    setLatestStatusMessage(`${slot.name} color picker opened.`);
  }

  function closePaletteDialog() {
    setPaletteDialogSlotId(null);
  }

  function applyPaletteDialog() {
    if (!paletteDialogSlot) {
      return;
    }

    if (!paletteDialogColor) {
      setLatestStatusMessage("Enter a valid hex color before applying.");
      return;
    }

    fillPaletteSlot(paletteDialogSlot, paletteDialogColor);
    closePaletteDialog();
  }

  function updatePaletteDialogChannel(channel: ColorChannel, value: string) {
    setPaletteDialogDraft(
      rgbToHex({
        ...paletteDialogRgb,
        [channel]: Number(value),
      })
    );
  }

  function fillPaletteSlot(slot: PaletteSlot, color: string) {
    const normalizedColor = normalizeHexColor(color) ?? "#ffffff";
    const filledSlot: FilledPaletteSlot = { ...slot, color: normalizedColor };

    pushUndoSnapshot();
    setPaletteSlots((currentSlots) =>
      currentSlots.some((currentSlot) => currentSlot.id === slot.id)
        ? currentSlots.map((currentSlot) =>
            currentSlot.id === slot.id ? filledSlot : currentSlot
          )
        : [...currentSlots, filledSlot]
    );
    setActiveMaterialId(slot.id);
    setScene((currentScene) => ensureSceneMaterial(currentScene, filledSlot));
    setLatestStatusMessage(`${slot.name} set to ${normalizedColor}.`);
  }

  function clearPaletteSlot(slot: FilledPaletteSlot) {
    const nextSlots = paletteSlots.map((currentSlot) =>
      currentSlot.id === slot.id ? { ...currentSlot, color: null } : currentSlot
    );

    pushUndoSnapshot();
    setPaletteSlots(nextSlots);

    if (activeMaterialId === slot.id) {
      setActiveMaterialId(nextSlots.find(isFilledPaletteSlot)?.id ?? "");
    }

    setLatestStatusMessage(`${slot.name} palette slot cleared.`);
  }

  function deleteObject(objectId: string) {
    const object = scene.objects.find((currentObject) => currentObject.objectId === objectId);

    if (!object) {
      setLatestStatusMessage("Select an object to delete.");
      return;
    }

    pushUndoSnapshot();
    setScene(removeSceneObject(scene, object.objectId));
    setHiddenObjectIds((currentHiddenObjectIds) =>
      currentHiddenObjectIds.filter(
        (currentObjectId) => currentObjectId !== object.objectId && !isDescendantObject(scene, currentObjectId, object.objectId)
      )
    );

    if (selectedObjectId === object.objectId || isDescendantObject(scene, selectedObjectId, object.objectId)) {
      setSelectedObjectId("");
      setSelectedComponentId("");
      setSelectedVoxelId("");
    }

    setLatestStatusMessage(`${object.name} deleted.`);
  }

  function deleteSelectedObject() {
    if (!selectedObject) {
      setLatestStatusMessage("Select an object to delete.");
      return;
    }

    deleteObject(selectedObject.objectId);
  }

  function deleteVoxel(objectId: string, componentId: string, voxelId: string) {
    const nextScene = removeSceneVoxel(scene, objectId, componentId, voxelId);

    if (nextScene === scene) {
      setLatestStatusMessage("Voxel could not be deleted.");
      return;
    }

    pushUndoSnapshot();
    setScene(nextScene);
    setSelectedObjectId(objectId);
    setSelectedComponentId(componentId);
    setSelectedVoxelId("");
    setLatestStatusMessage("Voxel deleted.");
  }

  function handleViewportHit(hit: VoxelPointerHit) {
    if (activeToolId === "paint") {
      recolorHit(hit, "paint");
      return;
    }

    if (activeToolId === "fill") {
      recolorHit(hit, "fill");
      return;
    }

    if (activeToolId === "erase") {
      if (editScope === "vox") {
        deleteVoxel(hit.objectId, hit.componentId, hit.voxelId);
      } else {
        deleteObject(hit.objectId);
      }
      return;
    }

    if (activeToolId === "picker") {
      pickHitMaterial(hit);
      return;
    }

    if (activeToolId === "primitive") {
      if (editScope === "vox") {
        insertVoxelPrimitive(hit);
      } else {
        createEmptyObject(getPrimitiveInsertPosition(hit), null);
      }
      return;
    }

    if (activeToolId === "move") {
      selectMoveTarget(hit);
      return;
    }

    if (activeToolId === "transform") {
      if (editScope === "vox") {
        selectVoxel(hit);
        setLatestStatusMessage("Voxel transform is not meaningful yet. Switch to Object scope to rotate objects.");
        return;
      }

      rotateHitObject(hit);
      return;
    }

    if (activeToolId === "camera") {
      setLatestStatusMessage("Camera tool active. Orbit drag or use W/S/A/R.");
      return;
    }

    if (editScope === "vox") {
      selectVoxel(hit);
    } else {
      selectObject(hit.objectId);
    }
  }

  function recolorHit(hit: VoxelPointerHit, tool: "fill" | "paint") {
    if (!activeMaterial) {
      setLatestStatusMessage(`Choose a project palette material to ${tool}.`);
      return;
    }

    const object = scene.objects.find((currentObject) => currentObject.objectId === hit.objectId);
    const sceneWithMaterial = ensureSceneMaterial(scene, activeMaterial);

    if (editScope === "vox") {
      pushUndoSnapshot();
      setScene(
        recolorSceneVoxel(
          sceneWithMaterial,
          hit.objectId,
          hit.componentId,
          hit.voxelId,
          activeMaterial.id,
        )
      );
      setSelectedObjectId(hit.objectId);
      setSelectedComponentId(hit.componentId);
      setSelectedVoxelId(hit.voxelId);
      setLatestStatusMessage(`Voxel ${tool === "fill" ? "filled" : "painted"} ${activeMaterial.name}.`);
      return;
    }

    pushUndoSnapshot();
    setScene(recolorSceneObject(sceneWithMaterial, hit.objectId, activeMaterial.id));
    setSelectedObjectId(hit.objectId);
    setSelectedComponentId("");
    setSelectedVoxelId("");
    setLatestStatusMessage(`${object?.name ?? "Object"} ${tool === "fill" ? "filled" : "painted"} ${activeMaterial.name}.`);
  }

  function pickHitMaterial(hit: VoxelPointerHit) {
    const material = scene.palette.find((currentMaterial) => currentMaterial.materialId === hit.materialId);

    if (!material) {
      setLatestStatusMessage("Clicked voxel uses an unknown material.");
      return;
    }

    fillPaletteSlot(
      paletteSlots.find((slot) => slot.id === material.materialId) ?? {
        color: null,
        id: material.materialId,
        name: material.name,
      },
      material.color,
    );
    setActiveMaterialId(material.materialId);
    setSelectedObjectId(hit.objectId);
    setSelectedComponentId(hit.componentId);
    setSelectedVoxelId(hit.voxelId);
    setLatestStatusMessage(`${material.name} material picked.`);
  }

  function selectMoveTarget(hit: VoxelPointerHit) {
    setSelectedObjectId(hit.objectId);
    setSelectedComponentId(hit.componentId);
    setSelectedVoxelId(editScope === "vox" ? hit.voxelId : "");
    setLatestStatusMessage(
      `${editScope === "vox" ? "Voxel" : "Object"} move target selected. Scroll to move along the view axis.`
    );
  }

  function rotateHitObject(hit: VoxelPointerHit) {
    const object = scene.objects.find((currentObject) => currentObject.objectId === hit.objectId);

    pushUndoSnapshot();
    setScene(rotateSceneObject(scene, hit.objectId, transformToolRotation));
    setSelectedObjectId(hit.objectId);
    setSelectedComponentId(hit.componentId);
    setSelectedVoxelId("");
    setLatestStatusMessage(`${object?.name ?? "Object"} rotated 90 degrees.`);
  }

  function insertVoxelPrimitive(hit: VoxelPointerHit) {
    if (!activeMaterial) {
      setLatestStatusMessage("Choose a project palette material to place a voxel.");
      return;
    }

    const sceneWithMaterial = ensureSceneMaterial(scene, activeMaterial);
    const result = insertSceneVoxel(
      sceneWithMaterial,
      hit.objectId,
      hit.componentId,
      addVec3(hit.voxelPosition, hit.faceNormal),
      activeMaterial.id,
    );

    if (!result.voxelId) {
      setLatestStatusMessage("Voxel placement blocked by an occupied cell.");
      return;
    }

    pushUndoSnapshot();
    setScene(result.scene);
    setSelectedObjectId(hit.objectId);
    setSelectedComponentId(hit.componentId);
    setSelectedVoxelId(result.voxelId);
    setLatestStatusMessage(`Voxel placed ${activeMaterial.name}.`);
  }

  function insertGridVoxelPrimitive(position: [number, number, number]) {
    if (!activeMaterial) {
      setLatestStatusMessage("Choose a project palette material to place a voxel.");
      return;
    }

    const sceneWithMaterial = ensureSceneMaterial(scene, activeMaterial);
    const objectResult = selectedObject
      ? { object: selectedObject, scene: sceneWithMaterial }
      : insertEmptySceneObject(sceneWithMaterial, { name: getNextObjectName(sceneWithMaterial) });
    const object = objectResult.object;

    if (!object) {
      setLatestStatusMessage("Create or select an object before placing voxels.");
      return;
    }

    const localPosition = subVec3(position, object.transform.position);
    const result = insertSceneVoxelInObject(
      objectResult.scene,
      object.objectId,
      localPosition,
      activeMaterial.id,
    );

    if (!result.voxelId) {
      setLatestStatusMessage("Voxel placement blocked by an occupied cell.");
      return;
    }

    const nextObject = result.scene.objects.find((currentObject) => currentObject.objectId === object.objectId);

    pushUndoSnapshot();
    setScene(result.scene);
    setSelectedObjectId(object.objectId);
    setSelectedComponentId(nextObject?.components[0]?.componentId ?? "");
    setSelectedVoxelId(result.voxelId);
    setLatestStatusMessage(`Voxel placed ${activeMaterial.name}.`);
  }

  function handleViewportMoveWheel(move: ViewAxisMove) {
    if (activeToolId !== "move") {
      return;
    }

    const hit = hoveredVoxelHit;

    if (editScope === "vox") {
      const objectId = hit?.objectId ?? selectedObjectId;
      const componentId = hit?.componentId ?? selectedComponentId;
      const voxelId = hit?.voxelId ?? selectedVoxelId;

      if (!objectId || !componentId || !voxelId) {
        setLatestStatusMessage("Select or hover a voxel before scrolling to move.");
        return;
      }

      const nextScene = moveSceneVoxel(scene, objectId, componentId, voxelId, move.offset);

      if (nextScene === scene) {
        setLatestStatusMessage("Voxel move blocked by an occupied cell.");
        return;
      }

      pushUndoSnapshot();
      setScene(nextScene);
      setSelectedObjectId(objectId);
      setSelectedComponentId(componentId);
      setSelectedVoxelId(voxelId);
      setLatestStatusMessage(`Voxel moved ${formatAxisOffset(move.offset)}.`);
      return;
    }

    const objectId = hit?.objectId ?? selectedObjectId;
    const object = scene.objects.find((currentObject) => currentObject.objectId === objectId);

    if (!object) {
      setLatestStatusMessage("Select or hover an object before scrolling to move.");
      return;
    }

    pushUndoSnapshot();
    setScene(moveSceneObject(scene, object.objectId, move.offset));
    setSelectedObjectId(object.objectId);
    setSelectedComponentId("");
    setSelectedVoxelId("");
    setLatestStatusMessage(`${object.name} moved ${formatAxisOffset(move.offset)}.`);
  }

  function getPrimitiveInsertPosition(hit: VoxelPointerHit): [number, number, number] {
    const object = scene.objects.find((currentObject) => currentObject.objectId === hit.objectId);
    const origin = object?.transform.position ?? [0, 0, 0];

    return [
      origin[0] + hit.voxelPosition[0] + 2,
      0,
      origin[2] + hit.voxelPosition[2] + 2,
    ];
  }

  function addVec3(left: [number, number, number], right: [number, number, number]): [number, number, number] {
    return [left[0] + right[0], left[1] + right[1], left[2] + right[2]];
  }

  function subVec3(left: [number, number, number], right: [number, number, number]): [number, number, number] {
    return [left[0] - right[0], left[1] - right[1], left[2] - right[2]];
  }

  function formatAxisOffset(offset: [number, number, number]) {
    const axisIndex = offset.findIndex((value) => value !== 0);

    if (axisIndex === -1) {
      return "0";
    }

    const axis = ["X", "Y", "Z"][axisIndex];
    const value = offset[axisIndex];

    return `${value > 0 ? "+" : "-"}${axis}`;
  }

  function getHoverPreview(
    toolId: string,
    scope: EditScope,
    hit: VoxelPointerHit | null,
    material: FilledPaletteSlot | null,
  ): VoxelHoverPreview | undefined {
    if (!hit || toolId === "camera") {
      return undefined;
    }

    if (toolId === "primitive" && scope === "vox") {
      return {
        color: material?.color,
        componentId: hit.componentId,
        objectId: hit.objectId,
        position: addVec3(hit.voxelPosition, hit.faceNormal),
        scope: "primitive",
      };
    }

    return {
      color: material?.color,
      componentId: hit.componentId,
      objectId: hit.objectId,
      scope: scope === "object" ? "object" : "voxel",
      voxelId: hit.voxelId,
    };
  }

  function reparentObject(objectId: string, parentObjectId: string | null) {
    const object = scene.objects.find((currentObject) => currentObject.objectId === objectId);

    if (!object) {
      setLatestStatusMessage("Dragged object no longer exists.");
      return;
    }

    const nextScene = reparentSceneObject(scene, objectId, parentObjectId);

    if (nextScene === scene) {
      setLatestStatusMessage("Object could not be reparented there.");
      return;
    }

    pushUndoSnapshot();
    setScene(nextScene);
    setSelectedObjectId(objectId);
    setSelectedComponentId(object.components[0]?.componentId ?? "");
    setSelectedVoxelId("");
    setLatestStatusMessage(
      parentObjectId
        ? `${object.name} nested under ${scene.objects.find((parent) => parent.objectId === parentObjectId)?.name ?? "object"}.`
        : `${object.name} moved to scene root.`
    );
  }

  function beginRenameObject(objectId: string) {
    const object = scene.objects.find((currentObject) => currentObject.objectId === objectId);

    if (!object) {
      return;
    }

    setRenamingObjectId(object.objectId);
    setObjectNameDraft(object.name);
  }

  function commitRenameObject() {
    if (!renamingObjectId) {
      return;
    }

    const nextScene = renameSceneObject(scene, renamingObjectId, objectNameDraft);

    if (nextScene !== scene) {
      pushUndoSnapshot();
      setScene(nextScene);
      setLatestStatusMessage("Object renamed.");
    }

    setRenamingObjectId(null);
    setObjectNameDraft("");
  }

  function renderSceneObjectNode(node: SceneObjectNode, depth = 0) {
    const { object } = node;
    const hidden = hiddenObjectIds.includes(object.objectId);
    const selected = object.objectId === selectedObject?.objectId;

    return (
      <div key={object.objectId}>
        <div
          className={`grid grid-cols-[16px_1fr_auto_28px] items-center gap-2 border-x border-b border-white/10 px-2 py-1.5 transition ${
            selected
              ? "bg-zinc-100 text-zinc-950"
              : draggedObjectId === object.objectId
                ? "bg-sky-500/15 text-sky-100"
                : "bg-zinc-950/60 text-zinc-400 hover:bg-white/5"
          } ${hidden ? "opacity-45" : "opacity-100"}`}
          draggable
          onDragEnd={() => setDraggedObjectId(null)}
          onDragOver={(event) => event.preventDefault()}
          onDragStart={(event) => {
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", object.objectId);
            setDraggedObjectId(object.objectId);
          }}
          onDrop={(event) => {
            event.preventDefault();
            const droppedObjectId = event.dataTransfer.getData("text/plain") || draggedObjectId;
            setDraggedObjectId(null);

            if (droppedObjectId) {
              reparentObject(droppedObjectId, object.objectId);
            }
          }}
          style={{ paddingLeft: `${8 + depth * 14}px` }}
        >
          <span className={selected ? "text-zinc-500" : "text-zinc-600"}>
            {node.children.length > 0 ? "▾" : "•"}
          </span>
          {renamingObjectId === object.objectId ? (
            <input
              autoFocus
              className="min-w-0 border border-white/20 bg-black/40 px-1 py-0.5 text-xs text-zinc-100 outline-none focus:border-white/50"
              onBlur={commitRenameObject}
              onChange={(event) => setObjectNameDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  commitRenameObject();
                }

                if (event.key === "Escape") {
                  setRenamingObjectId(null);
                  setObjectNameDraft("");
                }
              }}
              onPointerDown={(event) => event.stopPropagation()}
              value={objectNameDraft}
            />
          ) : (
            <button
              className="truncate text-left"
              onClick={() => selectObject(object.objectId)}
              onDoubleClick={() => beginRenameObject(object.objectId)}
              title="Select object. Double-click to rename. Drag onto another object to nest it."
              type="button"
            >
              {object.name}
            </button>
          )}
          <button
            className={`text-right font-mono text-[10px] ${selected ? "text-zinc-600" : "text-zinc-500"}`}
            onClick={() => selectObject(object.objectId)}
            type="button"
          >
            {object.components.length}
          </button>
          <button
            aria-label={`${hidden ? "Show" : "Hide"} ${object.name}`}
            className={`border px-1 py-0.5 text-[10px] transition ${
              selected
                ? "border-zinc-300 text-zinc-700 hover:bg-zinc-200"
                : "border-white/10 text-zinc-500 hover:bg-white/5 hover:text-zinc-200"
            }`}
            onClick={() => toggleObjectVisibility(object.objectId)}
            title={`${hidden ? "Show" : "Hide"} object`}
            type="button"
          >
            {hidden ? "--" : "on"}
          </button>
        </div>
        {object.components.slice(0, 4).map((component) => (
          <button
            className={`grid w-full grid-cols-[24px_1fr_auto] items-center gap-2 border-x border-b border-white/10 px-2 py-1.5 text-left transition ${
              component.componentId === selectedComponent?.componentId
                ? "bg-white/15 text-zinc-100"
                : selected
                  ? "bg-white/10 text-zinc-300 hover:bg-white/15"
                  : "bg-zinc-950/35 text-zinc-500 hover:bg-white/5 hover:text-zinc-300"
            } ${hidden ? "opacity-45" : "opacity-100"}`}
            key={component.componentId}
            onClick={() => selectComponent(object.objectId, component.componentId)}
            style={{ paddingLeft: `${30 + depth * 14}px` }}
            type="button"
          >
            <span />
            <span className="truncate">{component.name}</span>
            <span className="font-mono text-[10px]">
              {component.voxels.length} vox
            </span>
          </button>
        ))}
        {node.children.map((childNode) => renderSceneObjectNode(childNode, depth + 1))}
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-zinc-950 font-sans text-zinc-100">
      <header className="flex h-11 shrink-0 items-center justify-between border-b border-black bg-zinc-900 px-3 text-[13px] shadow-[inset_0_1px_rgba(255,255,255,0.08)]">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex items-center gap-2 border-r border-white/10 pr-3">
            <Image
              alt="VoxForge"
              className="h-7 w-auto"
              height={28}
              priority
              src="/vf_logo_clean.png"
              unoptimized
              width={198}
            />
          </div>
          <nav className="hidden items-center gap-0.5 md:flex">
            {menuItems.map((item) => (
              item === "File" ? (
                <div className="relative" key={item}>
                  <button
                    className={`px-2.5 py-1.5 text-zinc-300 transition hover:bg-white/10 hover:text-white ${fileMenuOpen ? "bg-white/10 text-white" : ""}`}
                    onClick={() => setFileMenuOpen((open) => !open)}
                    type="button"
                  >
                    {item}
                  </button>
                  {fileMenuOpen ? (
                    <div className="absolute left-0 top-full z-40 mt-1 w-52 border border-white/10 bg-zinc-950 py-1 text-xs shadow-2xl shadow-black/40">
                      <button
                        className="block w-full px-3 py-2 text-left font-semibold text-zinc-200 transition hover:bg-white/10"
                        onClick={saveWorkspace}
                        type="button"
                      >
                        Save Workspace
                      </button>
                      <button
                        className="block w-full px-3 py-2 text-left text-zinc-400 transition hover:bg-white/10 hover:text-zinc-100"
                        onClick={exportWorkspace}
                        type="button"
                      >
                        Export Workspace JSON
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : (
                <button
                  className="px-2.5 py-1.5 text-zinc-300 transition hover:bg-white/10 hover:text-white"
                  key={item}
                  type="button"
                >
                  {item}
                </button>
              )
            ))}
          </nav>
        </div>

        <div className="hidden min-w-0 flex-1 justify-center px-4 text-xs lg:flex">
          <div className="min-w-0 truncate text-zinc-500">
            <span className="font-semibold text-zinc-200">
              {project.manifest.projectName}
            </span>
            <span className="mx-2 text-zinc-700">/</span>
            <span>{project.folderName}</span>
            <span className="mx-2 text-zinc-700">/</span>
            <span>{project.manifest.activeScenePath}</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="border border-white/10 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-500">
            Local workspace
          </span>
        </div>
      </header>

      <main className="grid min-h-0 flex-1 grid-cols-[248px_minmax(0,1fr)_330px] gap-2 overflow-hidden bg-zinc-950 p-2 max-xl:grid-cols-[220px_minmax(0,1fr)_310px] max-lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)] overflow-hidden border border-white/10 bg-zinc-900/80 shadow-2xl shadow-black/25">
          <section className="border-b border-white/10 p-2">
            <div className="mt-2 grid grid-cols-5 gap-1.5 max-xl:grid-cols-4">
              {toolbarItems.map((tool) => {
                const { Icon, command, id, label, shortcut } = tool;
                const active = id === activeToolId && !command;
                const commandAvailable =
                  !command ||
                  (id === "undo" && undoStack.length > 0) ||
                  (id === "redo" && redoStack.length > 0);

                return (
                  <button
                    aria-label={label}
                    className={`group flex h-10 items-center justify-center border text-[10px] font-semibold transition ${
                      active
                        ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                        : command && !commandAvailable
                          ? "border-white/5 bg-zinc-950/60 text-zinc-700"
                          : command
                            ? "border-white/10 bg-zinc-950 text-zinc-400 hover:border-white/30 hover:bg-white/5 hover:text-zinc-200"
                          : "border-white/10 bg-zinc-950 text-zinc-400 hover:border-white/30 hover:bg-white/5 hover:text-zinc-200"
                    }`}
                    disabled={!commandAvailable}
                    key={label}
                    onClick={() => selectTool(tool)}
                    title={`${label} (${shortcut})`}
                    type="button"
                  >
                    <Icon aria-hidden="true" className="size-4" />
                  </button>
                );
              })}
            </div>
          </section>

          <section className="min-h-0 overflow-hidden p-2">
            <div className="h-full overflow-hidden border border-white/10 bg-zinc-950/55 p-px text-xs">
              <div className="grid grid-cols-5 gap-px overflow-hidden">
                {paletteSlots.map((slot) =>
                  isFilledPaletteSlot(slot) ? (
                    <button
                      aria-label={slot.name}
                      className={`aspect-square w-full border transition ${
                        slot.id === activeMaterial?.id
                          ? "border-zinc-100 ring-1 ring-zinc-100"
                          : "border-white/10 hover:border-white/40"
                      }`}
                      key={slot.id}
                      onClick={() => selectPaletteSlot(slot)}
                      onContextMenu={(event) => {
                        event.preventDefault();
                        clearPaletteSlot(slot);
                      }}
                      style={{ backgroundColor: slot.color }}
                      title={`${slot.name} - right-click to clear`}
                      type="button"
                    />
                  ) : (
                    <button
                      aria-label={`Set ${slot.name}`}
                      className="aspect-square w-full border border-white/10 bg-zinc-800/70 transition hover:border-white/30 hover:bg-zinc-700"
                      key={slot.id}
                      onClick={() => openPaletteDialog(slot)}
                      title="Click to choose a color"
                      type="button"
                    />
                  )
                )}
              </div>
            </div>
          </section>
        </aside>

        <section className="flex min-h-0 flex-col border border-white/10 bg-black">
          <div className="flex h-9 shrink-0 items-center justify-between border-b border-white/10 bg-zinc-900/90 px-2">
            <div className="flex h-full items-end gap-1 text-xs">
              <button
                className="h-7 border border-b-0 border-white/10 bg-black px-3 font-medium text-zinc-100"
                type="button"
              >
                Main Scene
              </button>
              {[
                "Materials",
                "References",
              ].map((item) => (
                <button
                  className="h-7 border border-white/10 bg-zinc-950/45 px-3 text-zinc-500 transition hover:bg-white/5 hover:text-zinc-300"
                  key={item}
                  type="button"
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="hidden items-center gap-1 text-xs text-zinc-500 md:flex">
              {scene.world.size.join(" x ")}
              <span className="mx-1 text-zinc-700">/</span>
              Snap 1 voxel
            </div>
          </div>
          <div className="flex h-9 shrink-0 items-center justify-between border-b border-white/10 bg-zinc-950 px-3 text-xs">
            <div className="flex items-center gap-1">
              <span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-600">
                Scope
              </span>
              {(["vox", "object"] as const).map((scope) => (
                <button
                  className={`border border-white/10 px-2 py-1 font-semibold transition ${
                    editScope === scope
                      ? "bg-zinc-100 text-zinc-950"
                      : "bg-zinc-900 text-zinc-500 hover:bg-white/5 hover:text-zinc-300"
                  }`}
                  key={scope}
                  onClick={() => selectEditScope(scope)}
                  type="button"
                >
                  {scope === "vox" ? "Vox" : "Object"}
                </button>
              ))}
              <button
                className="ml-2 border border-white/10 bg-zinc-900 px-2 py-1 font-semibold text-zinc-500 transition hover:bg-white/5 hover:text-zinc-300 disabled:text-zinc-700 disabled:hover:bg-zinc-900"
                disabled={!selectedObjectId && !selectedComponentId && !selectedVoxelId}
                onClick={clearSelection}
                type="button"
              >
                Clear Sel
              </button>
              <button
                className={`border border-white/10 px-2 py-1 font-semibold transition ${
                  showSelectionColor
                    ? "bg-zinc-100 text-zinc-950"
                    : "bg-zinc-900 text-zinc-500 hover:bg-white/5 hover:text-zinc-300"
                }`}
                onClick={toggleSelectionColor}
                type="button"
              >
                Sel Color
              </button>
            </div>
            <div className="flex items-center gap-1">
              <button
                className={`border border-white/10 px-2 py-1 transition ${
                  displayMode === "lit"
                    ? "bg-zinc-100 text-zinc-950"
                    : "bg-zinc-900 text-zinc-500 hover:bg-white/5 hover:text-zinc-300"
                }`}
                onClick={toggleDisplayMode}
                type="button"
              >
                {displayMode === "lit" ? "Lit" : "Solid"}
              </button>
              <button
                className={`border border-white/10 px-2 py-1 transition ${
                  showGrid
                    ? "bg-zinc-100 text-zinc-950"
                    : "bg-zinc-900 text-zinc-500 hover:bg-white/5 hover:text-zinc-300"
                }`}
                onClick={toggleGrid}
                type="button"
              >
                Grid
              </button>
              <button
                className={`border border-white/10 px-2 py-1 transition ${
                  showBounds
                    ? "bg-zinc-100 text-zinc-950"
                    : "bg-zinc-900 text-zinc-500 hover:bg-white/5 hover:text-zinc-300"
                }`}
                onClick={toggleBounds}
                type="button"
              >
                Blocks
              </button>
            </div>
          </div>
          <div className="relative min-h-0 flex-1 bg-[#090c11]">
            <div className="absolute inset-0 h-full min-h-0 w-full">
              <VoxelCanvas
                displayMode={displayMode}
                hiddenObjectIds={hiddenObjectIds}
                onMoveWheel={activeToolId === "move" ? handleViewportMoveWheel : undefined}
                onGridPointerDown={activeToolId === "primitive" ? insertGridVoxelPrimitive : undefined}
                onVoxelPointerDown={handleViewportHit}
                onVoxelPointerOut={() => setHoveredVoxelHit(null)}
                onVoxelPointerOver={setHoveredVoxelHit}
                hoverPreview={viewportPreview}
                scene={scene}
                selectedComponentId={selectedComponent?.componentId}
                selectedObjectId={selectedObject?.objectId}
                selectedVoxelId={selectedVoxel?.voxelId}
                showBounds={showBounds}
                showGrid={showGrid}
              />
            </div>
          </div>
        </section>

        <aside className="flex min-h-0 flex-col gap-2 overflow-hidden border border-white/10 bg-zinc-900/80 p-2 shadow-2xl shadow-black/25 max-lg:hidden">
            <section className={`${scenePanelCollapsed ? "shrink-0" : "min-h-0 flex-[1.25]"} overflow-hidden border border-white/10 bg-zinc-950/45`}>
              <PanelSectionHeader
                collapsed={scenePanelCollapsed}
                meta={`${objectCount} objects`}
                onToggle={() => togglePanel("scene")}
                title="Scene"
              />
              {scenePanelCollapsed ? null : (
              <div className="h-full min-h-0 overflow-auto p-1 pb-10 text-xs">
                <div className="mb-1 grid grid-cols-[1fr_32px] gap-1">
                  <button
                    className="flex items-center justify-center gap-1 border border-white/10 bg-zinc-900 px-1.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-400 transition hover:bg-white/5 hover:text-zinc-100"
                    onClick={() => createEmptyObject()}
                    title={selectedObject ? `Add empty object under ${selectedObject.name}` : "Add empty object at scene root"}
                    type="button"
                  >
                    <Plus aria-hidden="true" className="size-3" />
                    Object
                  </button>
                  <button
                    aria-label="Delete selected object"
                    className="flex items-center justify-center border border-white/10 bg-zinc-900 px-1.5 py-1.5 text-zinc-500 transition hover:border-red-400/50 hover:bg-red-500/10 hover:text-red-100 disabled:text-zinc-700 disabled:hover:border-white/10 disabled:hover:bg-zinc-900"
                    disabled={!selectedObject}
                    onClick={deleteSelectedObject}
                    title="Delete selected object and its children"
                    type="button"
                  >
                    <Trash2 aria-hidden="true" className="size-3.5" />
                  </button>
                </div>
                <button
                  className={`grid w-full grid-cols-[16px_1fr_auto] items-center gap-2 border border-white/10 px-2 py-1.5 text-left font-medium transition ${
                    selectedObject === null
                      ? "bg-zinc-100 text-zinc-950"
                      : "bg-zinc-900 text-zinc-100 hover:bg-white/10"
                  }`}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    const droppedObjectId = event.dataTransfer.getData("text/plain") || draggedObjectId;
                    setDraggedObjectId(null);

                    if (droppedObjectId) {
                      reparentObject(droppedObjectId, null);
                    }
                  }}
                  onClick={() => {
                    setSelectedObjectId("");
                    setSelectedComponentId("");
                    setSelectedVoxelId("");
                    setLatestStatusMessage("Scene root selected.");
                  }}
                  type="button"
                >
                  <span className="text-zinc-500">▾</span>
                  <span className="truncate">Main Scene</span>
                  <span className="font-mono text-[10px] text-zinc-500">
                    {objectCount}
                  </span>
                </button>
                {sceneTree.map((node) => renderSceneObjectNode(node))}
              </div>
              )}
            </section>

            <section className={`${inspectorPanelCollapsed ? "shrink-0" : "min-h-0 flex-[0.75]"} overflow-hidden border border-white/10 bg-zinc-950/45`}>
              <PanelSectionHeader
                collapsed={inspectorPanelCollapsed}
                meta="read-only"
                onToggle={() => togglePanel("inspector")}
                title="Inspector"
              />
              {inspectorPanelCollapsed ? null : (
              <dl className="divide-y divide-white/10 text-xs">
                <InspectorRow label="Scope" value={editScope === "vox" ? "Vox" : "Object"} />
                <InspectorRow label="Object" value={selectedObject?.name ?? "No selection"} />
                <InspectorRow label="Object ID" value={selectedObject?.objectId ?? "none"} />
                <InspectorRow
                  label="Component"
                  value={selectedComponent?.name ?? "None"}
                />
                <InspectorRow
                  label="Component ID"
                  value={selectedComponent?.componentId ?? "none"}
                />
                <InspectorRow label="Voxel ID" value={selectedVoxel?.voxelId ?? "none"} />
                <InspectorRow label="Type" value={selectedObject?.type ?? "scene"} />
                <InspectorRow
                  label="Voxels"
                  value={selectedComponent?.voxels.length.toString() ?? "n/a"}
                />
                <InspectorRow
                  label="Position"
                  value={formatVec3(selectedObject?.transform.position)}
                />
                <InspectorRow
                  label="Visibility"
                  value={selectedObject ? (selectedObjectHidden ? "Hidden" : "Visible") : "n/a"}
                />
                <InspectorRow
                  label="Material"
                  value={
                    activeMaterial
                      ? `${activeMaterial.name} / ${activeMaterial.id}`
                      : "No material"
                  }
                />
              </dl>
              )}
            </section>

          <section className={`${aiPanelCollapsed ? "shrink-0" : "min-h-0 flex-1"} flex flex-col overflow-hidden border border-white/10 bg-zinc-950/45`}>
            <PanelSectionHeader
              collapsed={aiPanelCollapsed}
              meta={aiStreamState === "streaming" ? "streaming" : "server-side"}
              onToggle={() => togglePanel("ai")}
              title="AI Assistance"
            />
            {aiPanelCollapsed ? null : (
            <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden p-3 text-xs">
              <div className="flex min-h-0 flex-1 flex-col border border-white/10 bg-black/30 p-3 text-zinc-500">
                <span
                  className={`mb-2 font-mono text-[10px] uppercase tracking-[0.1em] ${
                    aiStreamState === "error"
                      ? "text-red-300"
                      : aiStreamState === "streaming" || aiStreamState === "connecting"
                        ? "text-amber-300"
                        : aiStreamState === "complete"
                          ? "text-emerald-300"
                          : "text-zinc-600"
                  }`}
                >
                  {aiStreamState}
                </span>
                <div className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap font-mono text-[11px] leading-5 text-zinc-300">
                  {aiError ? (
                    <span className="text-red-300">{aiError}</span>
                  ) : aiOutput ? (
                    aiOutput
                  ) : (
                    <div className="space-y-2 pt-1" aria-hidden="true">
                      <div className="h-2 w-4/5 bg-zinc-800" />
                      <div className="h-2 w-2/3 bg-zinc-800" />
                      <div className="h-2 w-3/4 bg-zinc-800" />
                    </div>
                  )}
                  {aiStreamState === "connecting" || aiStreamState === "streaming" ? (
                    <span className="text-amber-300">▌</span>
                  ) : null}
                </div>
              </div>

              <label className="block shrink-0">
                <textarea
                  className="min-h-20 w-full resize-none border border-white/10 bg-black/45 p-2.5 leading-5 text-zinc-200 outline-none placeholder:text-zinc-600 disabled:text-zinc-600"
                  disabled={aiStreamState === "connecting" || aiStreamState === "streaming"}
                  onChange={(event) => setAiPrompt(event.target.value)}
                  placeholder="Describe a scoped scene change..."
                  value={aiPrompt}
                />
              </label>

              <div className="grid shrink-0 grid-cols-2 gap-2">
                <button
                  className="border border-zinc-100 bg-zinc-100 px-3 py-2 font-semibold text-zinc-950 transition hover:bg-white disabled:border-white/10 disabled:bg-zinc-900 disabled:text-zinc-600"
                  disabled={aiStreamState === "connecting" || aiStreamState === "streaming"}
                  onClick={submitAiPrompt}
                  type="button"
                >
                  Send
                </button>
                <button
                  className="border border-white/10 bg-zinc-900 px-3 py-2 font-semibold text-zinc-500 transition hover:bg-white/5 hover:text-zinc-200 disabled:text-zinc-700"
                  disabled={aiStreamState === "connecting" || aiStreamState === "streaming"}
                  onClick={clearAiOutput}
                  type="button"
                >
                  Clear
                </button>
              </div>
            </div>
            )}
          </section>
        </aside>
      </main>
      {paletteDialogSlot ? (
        <div
          aria-labelledby="palette-color-title"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closePaletteDialog();
            }
          }}
          role="dialog"
        >
          <div className="w-full max-w-sm border border-white/15 bg-zinc-950 shadow-2xl shadow-black/60">
            <div className="flex h-10 items-center justify-between border-b border-white/10 bg-zinc-900 px-3">
              <h2
                className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-200"
                id="palette-color-title"
              >
                Pick Color
              </h2>
              <button
                className="border border-white/10 px-2 py-1 text-xs text-zinc-400 transition hover:bg-white/5 hover:text-zinc-100"
                onClick={closePaletteDialog}
                type="button"
              >
                Close
              </button>
            </div>
            <div className="space-y-4 p-4 text-xs">
              <div className="grid grid-cols-[88px_minmax(0,1fr)] gap-3">
                <div
                  className="h-20 border border-white/15"
                  style={{ backgroundColor: paletteDialogColor ?? "#ffffff" }}
                />
                <label className="block">
                  <span className="mb-1 block font-semibold uppercase tracking-[0.12em] text-zinc-500">
                    Hex
                  </span>
                  <input
                    className="h-9 w-full border border-white/10 bg-black px-2 font-mono text-zinc-100 outline-none transition focus:border-white/40"
                    maxLength={7}
                    onChange={(event) => setPaletteDialogDraft(event.target.value)}
                    placeholder="#ffffff"
                    value={paletteDialogDraft}
                  />
                  <span className="mt-1 block text-[10px] text-zinc-600">
                    {paletteDialogColor ? paletteDialogColor : "Enter #rgb or #rrggbb"}
                  </span>
                </label>
              </div>
              <div className="space-y-2">
                {(["r", "g", "b"] as const).map((channel) => (
                  <label
                    className="grid grid-cols-[18px_minmax(0,1fr)_34px] items-center gap-2 font-mono text-[11px] uppercase text-zinc-500"
                    key={channel}
                  >
                    <span>{channel}</span>
                    <input
                      className="accent-zinc-100"
                      max={255}
                      min={0}
                      onChange={(event) =>
                        updatePaletteDialogChannel(channel, event.target.value)
                      }
                      type="range"
                      value={paletteDialogRgb[channel]}
                    />
                    <span className="text-right text-zinc-300">
                      {paletteDialogRgb[channel]}
                    </span>
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-8 gap-1">
                {colorDialogPresets.map((color, index) => (
                  <button
                    aria-label={`Preset ${color}`}
                    className="aspect-square border border-white/10 transition hover:border-white/50"
                    key={`${color}-${index}`}
                    onClick={() => setPaletteDialogDraft(color)}
                    style={{ backgroundColor: color }}
                    type="button"
                  />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  className="border border-white/10 bg-zinc-900 px-3 py-2 font-semibold text-zinc-500 transition hover:bg-white/5 hover:text-zinc-200"
                  onClick={closePaletteDialog}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className="border border-zinc-100 bg-zinc-100 px-3 py-2 font-semibold text-zinc-950 transition hover:bg-white"
                  onClick={applyPaletteDialog}
                  type="button"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function formatVec3(value: [number, number, number] | undefined) {
  return value ? `[${value.join(", ")}]` : "No position";
}

function getSelectedObjectPreview(
  objectId: string,
  componentId: string | undefined,
): VoxelHoverPreview | undefined {
  if (!componentId) {
    return undefined;
  }

  return {
    color: "#38bdf8",
    componentId,
    objectId,
    scope: "object",
  };
}

function buildSceneTree(scene: VoxelScene): SceneObjectNode[] {
  const nodesByObjectId = new Map<string, SceneObjectNode>(
    scene.objects.map((object) => [object.objectId, { children: [], object }])
  );
  const roots: SceneObjectNode[] = [];

  for (const object of scene.objects) {
    const node = nodesByObjectId.get(object.objectId);

    if (!node) {
      continue;
    }

    const parentNode = object.parentObjectId
      ? nodesByObjectId.get(object.parentObjectId)
      : undefined;

    if (parentNode && parentNode.object.objectId !== object.objectId) {
      parentNode.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

function isDescendantObject(scene: VoxelScene, objectId: string, ancestorObjectId: string): boolean {
  let currentObject = scene.objects.find((object) => object.objectId === objectId);

  while (currentObject?.parentObjectId) {
    if (currentObject.parentObjectId === ancestorObjectId) {
      return true;
    }

    currentObject = scene.objects.find((object) => object.objectId === currentObject?.parentObjectId);
  }

  return false;
}

function getNextObjectName(scene: VoxelScene): string {
  const names = new Set(scene.objects.map((object) => object.name));

  if (!names.has("Object")) {
    return "Object";
  }

  let index = 2;

  while (names.has(`Object ${index}`)) {
    index += 1;
  }

  return `Object ${index}`;
}

function readInitialWorkspace(project: VoxForgeProjectMetadata): LocalProjectWorkspace {
  const fallbackWorkspace = createInitialWorkspace(project);

  if (typeof window === "undefined") {
    return fallbackWorkspace;
  }

  try {
    const storedWorkspace = window.localStorage.getItem(getWorkspaceStorageKey(project.projectId));

    if (!storedWorkspace) {
      return fallbackWorkspace;
    }

    const parsedWorkspace = JSON.parse(storedWorkspace) as unknown;

    if (!isLocalProjectWorkspace(parsedWorkspace, project.projectId)) {
      return fallbackWorkspace;
    }

    return parsedWorkspace;
  } catch {
    return fallbackWorkspace;
  }
}

function createInitialWorkspace(project: VoxForgeProjectMetadata): LocalProjectWorkspace {
  const scene = createProjectScene(project);
  const firstObject = scene.objects[0];
  const firstComponent = firstObject?.components[0];
  const firstVoxel = firstComponent?.voxels[0];

  return {
    activeMaterialId: scene.palette[0]?.materialId ?? "",
    displayMode: "lit",
    hiddenObjectIds: [],
    paletteSlots: createInitialPaletteSlots(),
    projectId: project.projectId,
    savedAt: new Date().toISOString(),
    scene,
    selectedComponentId: firstComponent?.componentId ?? "",
    selectedObjectId: firstObject?.objectId ?? "",
    selectedVoxelId: firstVoxel?.voxelId ?? "",
    showBounds: false,
    showGrid: true,
    showSelectionColor: true,
    version: 1,
  };
}

function createProjectScene(project: VoxForgeProjectMetadata): VoxelScene {
  if (project.projectId === "project_demo_workshop") {
    return createDemoWorkshopScene(project);
  }

  if (project.thumbnailKind === "blank") {
    return {
      sceneId: `scene_${project.projectId}`,
      name: project.manifest.projectName,
      revision: 1,
      world: {
        size: project.gridSize,
        unit: "voxel",
      },
      palette: cloneData(defaultMaterials),
      objects: [],
    };
  }

  return {
    ...cloneData(sampleScene),
    sceneId: `scene_${project.projectId}`,
    name: project.manifest.projectName,
    world: {
      size: project.gridSize,
      unit: "voxel",
    },
  };
}

function createDemoWorkshopScene(project: VoxForgeProjectMetadata): VoxelScene {
  return {
    sceneId: `scene_${project.projectId}`,
    name: project.manifest.projectName,
    revision: 1,
    world: {
      size: project.gridSize,
      unit: "voxel",
    },
    palette: cloneData(defaultMaterials),
    objects: [
      createGroundPatchObject({
        objectId: "demo_ground",
        name: "Demo Yard Grid",
        transform: { position: [2, 0, 2], rotation: [0, 0, 0], scale: [1, 1, 1] },
      }),
      createSimpleHouseObject({
        objectId: "demo_workshop",
        name: "Editable Workshop",
        transform: { position: [14, 0, 12], rotation: [0, 0, 0], scale: [1, 1, 1] },
      }),
      createSmallOakTreeObject({
        objectId: "demo_oak_left",
        name: "Left Oak",
        transform: { position: [7, 0, 26], rotation: [0, 0, 0], scale: [1, 1, 1] },
      }),
      createSmallOakTreeObject({
        objectId: "demo_oak_right",
        name: "Right Oak",
        transform: { position: [31, 0, 10], rotation: [0, 0, 0], scale: [1, 1, 1] },
      }),
      createSmallPondObject({
        objectId: "demo_pond",
        name: "Practice Pond",
        transform: { position: [28, 0, 25], rotation: [0, 0, 0], scale: [1, 1, 1] },
      }),
      createSimpleHouseObject({
        objectId: "demo_storage_shed",
        name: "Storage Shed",
        transform: { position: [6, 0, 8], rotation: [0, Math.PI / 2, 0], scale: [0.72, 0.72, 0.72] },
      }),
    ],
  };
}

function isLocalProjectWorkspace(value: unknown, projectId: string): value is LocalProjectWorkspace {
  if (!value || typeof value !== "object") {
    return false;
  }

  const workspace = value as Partial<LocalProjectWorkspace>;

  return (
    workspace.version === 1 &&
    workspace.projectId === projectId &&
    isSceneLike(workspace.scene) &&
    Array.isArray(workspace.paletteSlots) &&
    Array.isArray(workspace.hiddenObjectIds)
  );
}

function isSceneLike(value: unknown): value is VoxelScene {
  if (!value || typeof value !== "object") {
    return false;
  }

  const scene = value as Partial<VoxelScene>;

  return Boolean(scene.sceneId && scene.world && Array.isArray(scene.palette) && Array.isArray(scene.objects));
}

function getWorkspaceStorageKey(projectId: string) {
  return `voxforge.workspace.v1.${projectId}`;
}

function slugify(value: string) {
  const slug = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug || "voxforge-workspace";
}

function cloneData<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

async function readErrorResponse(response: Response) {
  const fallback = `OpenInfer request failed with status ${response.status}.`;

  try {
    const text = await response.text();

    if (!text) {
      return fallback;
    }

    try {
      const parsed = JSON.parse(text) as { error?: unknown };
      return typeof parsed.error === "string" ? parsed.error : fallback;
    } catch {
      return text;
    }
  } catch {
    return fallback;
  }
}

function createInitialPaletteSlots(): PaletteSlot[] {
  return [
    ...sampleScene.palette.map((material) => ({
      color: material.color,
      id: material.materialId,
      name: material.name,
    })),
    ...extraPaletteColors.map((color, index) => ({
      color,
      id: `custom_${index}`,
      name: `Color ${index + 1}`,
    })),
    ...Array.from({ length: emptyPaletteSlotCount }, (_, index) => ({
      color: null,
      id: `empty_${index}`,
      name: `Empty ${index + 1}`,
    })),
  ];
}

function isFilledPaletteSlot(slot: PaletteSlot): slot is FilledPaletteSlot {
  return slot.color !== null;
}

function normalizeHexColor(value: string): string | null {
  const raw = value.trim().replace(/^#/, "");

  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return `#${raw
      .split("")
      .map((character) => `${character}${character}`)
      .join("")}`.toLowerCase();
  }

  if (/^[0-9a-fA-F]{6}$/.test(raw)) {
    return `#${raw.toLowerCase()}`;
  }

  return null;
}

function hexToRgb(value: string): RgbColor {
  const color = normalizeHexColor(value) ?? "#ffffff";

  return {
    r: Number.parseInt(color.slice(1, 3), 16),
    g: Number.parseInt(color.slice(3, 5), 16),
    b: Number.parseInt(color.slice(5, 7), 16),
  };
}

function rgbToHex(color: RgbColor): string {
  return `#${hexChannel(color.r)}${hexChannel(color.g)}${hexChannel(color.b)}`;
}

function hexChannel(value: number): string {
  return Math.max(0, Math.min(255, value)).toString(16).padStart(2, "0");
}

function ensureSceneMaterial(scene: VoxelScene, slot: FilledPaletteSlot): VoxelScene {
  const material: Material = {
    color: slot.color,
    materialId: slot.id,
    name: slot.name,
  };
  let found = false;
  let changed = false;
  const palette = scene.palette.map((currentMaterial) => {
    if (currentMaterial.materialId !== material.materialId) {
      return currentMaterial;
    }

    found = true;

    if (
      currentMaterial.color === material.color &&
      currentMaterial.name === material.name
    ) {
      return currentMaterial;
    }

    changed = true;
    return material;
  });

  if (!found) {
    return {
      ...scene,
      palette: [...scene.palette, material],
      revision: scene.revision + 1,
    };
  }

  return changed ? { ...scene, palette, revision: scene.revision + 1 } : scene;
}

function PanelSectionHeader({
  collapsed = false,
  compact = false,
  meta,
  onToggle,
  title,
}: {
  collapsed?: boolean;
  compact?: boolean;
  meta: string;
  onToggle?: () => void;
  title: string;
}) {
  return (
    <div
      className={`flex items-center justify-between border-b border-white/10 bg-zinc-900/90 px-3 ${
        compact ? "h-8 -mx-2 -mt-2" : "h-9"
      }`}
    >
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-300">
        {title}
      </h2>
      <span className="sr-only">{meta}</span>
      {onToggle ? (
        <button
          aria-label={`${collapsed ? "Expand" : "Collapse"} ${title}`}
          className="ml-2 border border-white/10 px-1.5 py-0.5 text-[10px] text-zinc-500 transition hover:bg-white/5 hover:text-zinc-200"
          onClick={onToggle}
          type="button"
        >
          {collapsed ? "+" : "-"}
        </button>
      ) : null}
    </div>
  );
}

function InspectorRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[86px_minmax(0,1fr)] gap-3 px-3 py-2">
      <dt className="text-zinc-600">{label}</dt>
      <dd className="truncate font-mono text-[11px] text-zinc-300">{value}</dd>
    </div>
  );
}
