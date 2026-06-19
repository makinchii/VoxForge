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
  Redo2,
  RotateCw,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { VoxelCanvas, type ViewAxisMove, type VoxelHoverPreview, type VoxelPointerHit } from "@/components/editor/VoxelCanvas";
import type { VoxForgeProjectMetadata } from "@/core/project/types";
import {
  insertSceneVoxel,
  insertTemplateObject,
  moveSceneObject,
  moveSceneVoxel,
  recolorSceneObject,
  recolorSceneVoxel,
  removeSceneObject,
  removeSceneVoxel,
  rotateSceneObject,
} from "@/core/scene/sceneEditing";
import { sampleScene } from "@/core/scene/sampleScene";
import { getSceneObjectCount } from "@/core/scene/sceneUtils";
import type { Material, VoxelScene } from "@/core/scene/sceneTypes";
import type { TemplateId } from "@/core/templates/templateTypes";

type EditorShellProps = {
  project: VoxForgeProjectMetadata;
};

const menuItems = ["File", "Edit", "View", "Scene", "Tools", "Assist", "Help"];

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

const defaultPrimitiveTemplateId: TemplateId = "tpl_house_simple";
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

type EditorHistorySnapshot = {
  activeMaterialId: string;
  hiddenObjectIds: string[];
  paletteSlots: PaletteSlot[];
  scene: VoxelScene;
  selectedComponentId: string;
  selectedObjectId: string;
  selectedVoxelId: string;
};

const historyLimit = 60;

type RightPanelId = "scene" | "inspector" | "ai";

export function EditorShell({ project }: EditorShellProps) {
  const [scene, setScene] = useState(sampleScene);
  const objectCount = getSceneObjectCount(scene);
  const defaultObject =
    sampleScene.objects.find((object) => object.objectId === "house_1") ??
    sampleScene.objects[0];
  const [activeToolId, setActiveToolId] = useState("select");
  const [selectedObjectId, setSelectedObjectId] = useState(
    defaultObject?.objectId ?? ""
  );
  const [selectedComponentId, setSelectedComponentId] = useState(
    defaultObject?.components[0]?.componentId ?? ""
  );
  const [selectedVoxelId, setSelectedVoxelId] = useState(
    defaultObject?.components[0]?.voxels[0]?.voxelId ?? ""
  );
  const [activeMaterialId, setActiveMaterialId] = useState(
    sampleScene.palette[0]?.materialId ?? ""
  );
  const [paletteSlots, setPaletteSlots] = useState(createInitialPaletteSlots);
  const [paletteDialogDraft, setPaletteDialogDraft] = useState("#ffffff");
  const [paletteDialogSlotId, setPaletteDialogSlotId] = useState<string | null>(null);
  const [editScope, setEditScope] = useState<EditScope>("vox");
  const [hoveredVoxelHit, setHoveredVoxelHit] = useState<VoxelPointerHit | null>(null);
  const [undoStack, setUndoStack] = useState<EditorHistorySnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<EditorHistorySnapshot[]>([]);
  const [hiddenObjectIds, setHiddenObjectIds] = useState<string[]>([]);
  const [showGrid, setShowGrid] = useState(true);
  const [showBounds, setShowBounds] = useState(false);
  const [showSelectionColor, setShowSelectionColor] = useState(true);
  const [displayMode, setDisplayMode] = useState<"lit" | "solid">("lit");
  const [collapsedPanels, setCollapsedPanels] = useState<RightPanelId[]>([]);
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

  function insertTemplate(templateId: TemplateId, position?: [number, number, number]) {
    pushUndoSnapshot();
    const result = insertTemplateObject(scene, { templateId, position });
    setScene(result.scene);
    setSelectedObjectId(result.object?.objectId ?? "");
    setSelectedComponentId(result.object?.components[0]?.componentId ?? "");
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
      currentHiddenObjectIds.filter((currentObjectId) => currentObjectId !== object.objectId)
    );

    if (selectedObjectId === object.objectId) {
      setSelectedObjectId("");
      setSelectedComponentId("");
      setSelectedVoxelId("");
    }

    setLatestStatusMessage(`${object.name} deleted.`);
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
        insertTemplate(defaultPrimitiveTemplateId, getPrimitiveInsertPosition(hit));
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
              <button
                className="px-2.5 py-1.5 text-zinc-300 transition hover:bg-white/10 hover:text-white"
                key={item}
                type="button"
              >
                {item}
              </button>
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
          <SegmentedControl active="Manual" items={["Manual", "Assist"]} />
          <SegmentedControl active="Plan" items={["Plan", "Build"]} subdued />
          <button
            className="border border-white/10 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-500"
            disabled
            type="button"
          >
            Save
          </button>
          <button
            className="border border-white/10 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-500"
            disabled
            type="button"
          >
            Export
          </button>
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
                onVoxelPointerDown={handleViewportHit}
                onVoxelPointerOut={() => setHoveredVoxelHit(null)}
                onVoxelPointerOver={setHoveredVoxelHit}
                hoverPreview={hoverPreview}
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
                <button
                  className={`grid w-full grid-cols-[16px_1fr_auto] items-center gap-2 border border-white/10 px-2 py-1.5 text-left font-medium transition ${
                    selectedObject === null
                      ? "bg-zinc-100 text-zinc-950"
                      : "bg-zinc-900 text-zinc-100 hover:bg-white/10"
                  }`}
                  onClick={() => {
                    setSelectedObjectId("");
                    setSelectedComponentId("");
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
                {scene.objects.map((object) => {
                  const hidden = hiddenObjectIds.includes(object.objectId);

                  return (
                  <div key={object.objectId}>
                    <div
                      className={`grid grid-cols-[16px_1fr_auto_28px] items-center gap-2 border-x border-b border-white/10 px-2 py-1.5 transition ${
                        object.objectId === selectedObject?.objectId
                          ? "bg-white/10 text-zinc-100"
                          : "bg-zinc-950/60 text-zinc-400 hover:bg-white/5"
                      } ${hidden ? "opacity-45" : "opacity-100"}`}
                    >
                      <button
                        className="contents text-left"
                        onClick={() => selectObject(object.objectId)}
                        type="button"
                      >
                        <span className="text-zinc-600">▾</span>
                        <span className="truncate">{object.name}</span>
                        <span className="font-mono text-[10px] text-zinc-500">
                          {object.components.length}
                        </span>
                      </button>
                      <button
                        aria-label={`${hidden ? "Show" : "Hide"} ${object.name}`}
                        className="border border-white/10 px-1 py-0.5 text-[10px] text-zinc-500 transition hover:bg-white/5 hover:text-zinc-200"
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
                            ? "bg-zinc-100 text-zinc-950"
                            : object.objectId === selectedObject?.objectId
                              ? "bg-white/10 text-zinc-300 hover:bg-white/15"
                              : "bg-zinc-950/35 text-zinc-500 hover:bg-white/5 hover:text-zinc-300"
                        } ${hidden ? "opacity-45" : "opacity-100"}`}
                        key={component.componentId}
                        onClick={() =>
                          selectComponent(object.objectId, component.componentId)
                        }
                        type="button"
                      >
                        <span />
                        <span className="truncate">{component.name}</span>
                        <span className="font-mono text-[10px]">
                          {component.voxels.length} vox
                        </span>
                      </button>
                    ))}
                  </div>
                  );
                })}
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
              meta="future-only"
              onToggle={() => togglePanel("ai")}
              title="AI Assistance"
            />
            {aiPanelCollapsed ? null : (
            <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden p-3 text-xs">
              <div className="flex min-h-0 flex-1 flex-col border border-white/10 bg-black/30 p-3 text-zinc-500">
                <div className="mb-2 h-2 w-16 bg-zinc-800" />
                <div className="space-y-2">
                  <div className="h-2 w-4/5 bg-zinc-800" />
                  <div className="h-2 w-2/3 bg-zinc-800" />
                  <div className="h-2 w-3/4 bg-zinc-800" />
                </div>
                <p className="mt-4 max-w-56 leading-5 text-zinc-600">
                  Proposal preview will appear here.
                </p>
              </div>

              <label className="block shrink-0">
                <textarea
                  className="min-h-20 w-full resize-none border border-white/10 bg-black/45 p-2.5 leading-5 text-zinc-500 outline-none placeholder:text-zinc-600"
                  disabled
                  placeholder="Describe a scoped scene change..."
                />
              </label>

              <div className="grid shrink-0 grid-cols-2 gap-2">
                <button
                  className="border border-white/10 bg-zinc-900 px-3 py-2 font-semibold text-zinc-600"
                  disabled
                  type="button"
                >
                  Apply
                </button>
                <button
                  className="border border-white/10 bg-zinc-900 px-3 py-2 font-semibold text-zinc-600"
                  disabled
                  type="button"
                >
                  Reject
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

function SegmentedControl({
  active,
  items,
  subdued = false,
}: {
  active: string;
  items: string[];
  subdued?: boolean;
}) {
  return (
    <div className="flex overflow-hidden border border-white/10 bg-zinc-950 text-xs">
      {items.map((item) => (
        <button
          className={`px-2.5 py-1.5 font-semibold transition ${
            item === active
              ? subdued
                ? "bg-zinc-800 text-zinc-200"
                : "bg-zinc-100 text-zinc-950"
              : "text-zinc-500 hover:bg-white/5 hover:text-zinc-300"
          }`}
          key={item}
          type="button"
        >
          {item}
        </button>
      ))}
    </div>
  );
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
