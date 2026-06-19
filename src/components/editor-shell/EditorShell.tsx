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
import { VoxelCanvas } from "@/components/editor/VoxelCanvas";
import type { VoxForgeProjectMetadata } from "@/core/project/types";
import {
  duplicateSceneObject,
  insertTemplateObject,
  recolorSceneComponent,
  recolorSceneObject,
  removeSceneObject,
} from "@/core/scene/sceneEditing";
import { sampleScene } from "@/core/scene/sampleScene";
import { getSceneObjectCount } from "@/core/scene/sceneUtils";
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

const emptyPaletteSlots = Array.from({ length: 160 }, (_, index) => `empty-${index}`);

const libraryItems: Array<{ label: string; templateId: TemplateId }> = [
  { label: "House", templateId: "tpl_house_simple" },
  { label: "Oak", templateId: "tpl_tree_oak_small" },
  { label: "Pond", templateId: "tpl_pond_small" },
];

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
  const [activeMaterialId, setActiveMaterialId] = useState(
    sampleScene.palette[0]?.materialId ?? ""
  );
  const [hiddenObjectIds, setHiddenObjectIds] = useState<string[]>([]);
  const [showGrid, setShowGrid] = useState(true);
  const [showBounds, setShowBounds] = useState(false);
  const [displayMode, setDisplayMode] = useState<"lit" | "solid">("lit");
  const [collapsedPanels, setCollapsedPanels] = useState<RightPanelId[]>([]);
  const [, setLatestStatusMessage] = useState("Manual workspace ready.");
  const paletteItems = [
    ...scene.palette.map((material) => ({
      color: material.color,
      id: material.materialId,
      name: material.name,
    })),
    ...extraPaletteColors.map((color, index) => ({
      color,
      id: `custom_${index}`,
      name: `Color ${index + 1}`,
    })),
  ];
  const selectedObject =
    scene.objects.find((object) => object.objectId === selectedObjectId) ??
    null;
  const selectedComponent =
    selectedObject?.components.find(
      (component) => component.componentId === selectedComponentId
    ) ?? null;
  const activeMaterial =
    paletteItems.find((material) => material.id === activeMaterialId) ??
    paletteItems[0];
  const selectedObjectHidden = selectedObject
    ? hiddenObjectIds.includes(selectedObject.objectId)
    : false;
  const scenePanelCollapsed = collapsedPanels.includes("scene");
  const inspectorPanelCollapsed = collapsedPanels.includes("inspector");
  const aiPanelCollapsed = collapsedPanels.includes("ai");

  function selectTool(tool: ToolItem) {
    if (tool.command) {
      setLatestStatusMessage(`${tool.label} is staged for future history support.`);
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
    setLatestStatusMessage(
      component ? `${component.name} component selected.` : "Component selection cleared."
    );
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

  function toggleDisplayMode() {
    setDisplayMode((currentDisplayMode) => {
      const nextDisplayMode = currentDisplayMode === "lit" ? "solid" : "lit";
      setLatestStatusMessage(
        `${nextDisplayMode === "lit" ? "Lit" : "Solid"} viewport display selected.`
      );
      return nextDisplayMode;
    });
  }

  function togglePanel(panelId: RightPanelId) {
    setCollapsedPanels((currentPanels) =>
      currentPanels.includes(panelId)
        ? currentPanels.filter((currentPanelId) => currentPanelId !== panelId)
        : [...currentPanels, panelId]
    );
  }

  function insertTemplate(templateId: TemplateId) {
    const result = insertTemplateObject(scene, { templateId });
    setScene(result.scene);
    setSelectedObjectId(result.object?.objectId ?? "");
    setSelectedComponentId(result.object?.components[0]?.componentId ?? "");
    setLatestStatusMessage(`${result.object?.name ?? "Object"} inserted.`);
  }

  function duplicateSelectedObject() {
    if (!selectedObject) {
      setLatestStatusMessage("Select an object to duplicate.");
      return;
    }

    const result = duplicateSceneObject(scene, selectedObject.objectId);
    setScene(result.scene);
    setSelectedObjectId(result.object?.objectId ?? selectedObject.objectId);
    setSelectedComponentId(result.object?.components[0]?.componentId ?? "");
    setLatestStatusMessage(`${result.object?.name ?? selectedObject.name} duplicated.`);
  }

  function deleteSelectedObject() {
    if (!selectedObject) {
      setLatestStatusMessage("Select an object to delete.");
      return;
    }

    setScene(removeSceneObject(scene, selectedObject.objectId));
    setHiddenObjectIds((currentHiddenObjectIds) =>
      currentHiddenObjectIds.filter((objectId) => objectId !== selectedObject.objectId)
    );
    setSelectedObjectId("");
    setSelectedComponentId("");
    setLatestStatusMessage(`${selectedObject.name} deleted.`);
  }

  function recolorSelection() {
    if (!selectedObject || !activeMaterial) {
      setLatestStatusMessage("Select an object and palette material to recolor.");
      return;
    }

    const sceneHasMaterial = scene.palette.some(
      (material) => material.materialId === activeMaterial.id
    );

    if (!sceneHasMaterial) {
      setLatestStatusMessage("Choose a project palette material to recolor.");
      return;
    }

    setScene(
      selectedComponent
        ? recolorSceneComponent(
            scene,
            selectedObject.objectId,
            selectedComponent.componentId,
            activeMaterial.id,
          )
        : recolorSceneObject(scene, selectedObject.objectId, activeMaterial.id)
    );
    setLatestStatusMessage(
      `${selectedComponent?.name ?? selectedObject.name} recolored ${activeMaterial.name}.`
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
        <aside className="grid min-h-0 grid-rows-[auto_auto_minmax(0,1fr)] overflow-hidden border border-white/10 bg-zinc-900/80 shadow-2xl shadow-black/25">
          <section className="border-b border-white/10 p-2">
            <div className="mt-2 grid grid-cols-5 gap-1.5 max-xl:grid-cols-4">
              {toolbarItems.map((tool) => {
                const { Icon, command, id, label, shortcut } = tool;
                const active = id === activeToolId && !command;

                return (
                  <button
                    aria-label={label}
                    className={`group flex h-10 items-center justify-center border text-[10px] font-semibold transition ${
                      active
                        ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                        : command
                          ? "border-white/5 bg-zinc-950/60 text-zinc-700 hover:border-white/10 hover:text-zinc-500"
                          : "border-white/10 bg-zinc-950 text-zinc-400 hover:border-white/30 hover:bg-white/5 hover:text-zinc-200"
                    }`}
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

          <section className="border-b border-white/10 p-2">
            <div className="grid grid-cols-3 gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em]">
              {libraryItems.map((item) => (
                <button
                  className="border border-white/10 bg-zinc-950 px-2 py-2 text-zinc-400 transition hover:border-white/30 hover:bg-white/5 hover:text-zinc-100"
                  key={item.templateId}
                  onClick={() => insertTemplate(item.templateId)}
                  type="button"
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em]">
              <button
                className="border border-white/10 bg-zinc-950 px-2 py-2 text-zinc-400 transition hover:border-white/30 hover:bg-white/5 hover:text-zinc-100 disabled:text-zinc-700 disabled:hover:border-white/10 disabled:hover:bg-zinc-950"
                disabled={!selectedObject}
                onClick={duplicateSelectedObject}
                type="button"
              >
                Duplicate
              </button>
              <button
                className="border border-white/10 bg-zinc-950 px-2 py-2 text-zinc-400 transition hover:border-white/30 hover:bg-white/5 hover:text-zinc-100 disabled:text-zinc-700 disabled:hover:border-white/10 disabled:hover:bg-zinc-950"
                disabled={!selectedObject}
                onClick={recolorSelection}
                type="button"
              >
                Recolor
              </button>
              <button
                className="border border-white/10 bg-zinc-950 px-2 py-2 text-zinc-400 transition hover:border-red-400/50 hover:bg-red-500/10 hover:text-red-100 disabled:text-zinc-700 disabled:hover:border-white/10 disabled:hover:bg-zinc-950"
                disabled={!selectedObject}
                onClick={deleteSelectedObject}
                type="button"
              >
                Delete
              </button>
            </div>
          </section>

          <section className="min-h-0 overflow-hidden p-2">
            <div className="h-full overflow-hidden border border-white/10 bg-zinc-950/55 p-px text-xs">
              <div className="grid grid-cols-5 gap-px overflow-hidden">
                {paletteItems.map((material) => (
                  <button
                    aria-label={material.name}
                    className={`aspect-square w-full border transition ${
                      material.id === activeMaterial?.id
                        ? "border-zinc-100 ring-1 ring-zinc-100"
                        : "border-white/10 hover:border-white/40"
                    }`}
                    key={material.id}
                    onClick={() => {
                      setActiveMaterialId(material.id);
                      setLatestStatusMessage(`${material.name} material selected.`);
                    }}
                    style={{ backgroundColor: material.color }}
                    title={material.name}
                    type="button"
                  />
                ))}
                {emptyPaletteSlots.map((slot) => (
                  <button
                    aria-label="Empty color slot"
                    className="aspect-square w-full border border-white/10 bg-zinc-800/70 transition hover:border-white/30 hover:bg-zinc-700"
                    key={slot}
                    onClick={() => setLatestStatusMessage("Empty color slot reserved for custom palette colors.")}
                    type="button"
                  />
                ))}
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
          <div className="flex h-9 shrink-0 items-center justify-end border-b border-white/10 bg-zinc-950 px-3 text-xs">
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
                onComponentPointerDown={selectComponent}
                onObjectPointerDown={selectObject}
                scene={scene}
                selectedComponentId={selectedComponent?.componentId}
                selectedObjectId={selectedObject?.objectId}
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
    </div>
  );
}

function formatVec3(value: [number, number, number] | undefined) {
  return value ? `[${value.join(", ")}]` : "No position";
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
