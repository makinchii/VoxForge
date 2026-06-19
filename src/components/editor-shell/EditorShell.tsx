import Image from "next/image";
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
import { sampleScene } from "@/core/scene/sampleScene";
import { getSceneObjectCount } from "@/core/scene/sceneUtils";

type EditorShellProps = {
  project: VoxForgeProjectMetadata;
};

const menuItems = ["File", "Edit", "View", "Scene", "Tools", "Assist", "Help"];

type ToolItem = {
  label: string;
  shortcut: string;
  Icon: LucideIcon;
  active?: boolean;
};

const toolGroups: ToolItem[][] = [
  [
    { label: "Undo", shortcut: "UN", Icon: Undo2 },
    { label: "Redo", shortcut: "RE", Icon: Redo2 },
  ],
  [
    { label: "Select", shortcut: "V", Icon: MousePointer2, active: true },
    { label: "Move", shortcut: "M", Icon: Move },
    { label: "Paint", shortcut: "B", Icon: Paintbrush },
    { label: "Erase", shortcut: "E", Icon: Eraser },
    { label: "Picker", shortcut: "I", Icon: Pipette },
  ],
  [
    { label: "Fill", shortcut: "G", Icon: PaintBucket },
    { label: "Primitive", shortcut: "P", Icon: Box },
    { label: "Transform", shortcut: "T", Icon: RotateCw },
    { label: "Camera", shortcut: "C", Icon: Camera },
  ],
];

const assetItems = [
  { label: "House Shell", meta: "tpl_house_simple" },
  { label: "Curved Roof", meta: "tpl_roof_japanese_curved" },
  { label: "Small Oak", meta: "tpl_tree_oak_small" },
  { label: "Pond", meta: "tpl_pond_small" },
];

export function EditorShell({ project }: EditorShellProps) {
  const objectCount = getSceneObjectCount(sampleScene);
  const activeObject =
    sampleScene.objects.find((object) => object.objectId === "house_1") ??
    sampleScene.objects[0];
  const activeComponent = activeObject?.components[0];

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
            <PanelSectionHeader compact meta="manual" title="Tools" />
            <div className="mt-2 grid grid-cols-5 gap-1.5 max-xl:grid-cols-4">
              {toolGroups.flat().map(({ Icon, active, label, shortcut }) => (
                <button
                  aria-label={label}
                  className={`group flex h-10 items-center justify-center border text-[10px] font-semibold transition ${
                    active
                      ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                      : "border-white/10 bg-zinc-950 text-zinc-400 hover:border-white/30 hover:bg-white/5 hover:text-zinc-200"
                  }`}
                  key={label}
                  title={`${label} (${shortcut})`}
                  type="button"
                >
                  <Icon aria-hidden="true" className="size-4" />
                </button>
              ))}
            </div>
          </section>

          <section className="min-h-0 overflow-auto p-2">
            <PanelSectionHeader compact meta="local" title="Assets" />
            <div className="mt-2 space-y-1.5">
              {assetItems.map((asset, index) => (
                <button
                  className={`w-full border px-2.5 py-2 text-left transition ${
                    index === 0
                      ? "border-white/20 bg-white/10 text-zinc-100"
                      : "border-white/10 bg-zinc-950/55 text-zinc-400 hover:border-white/25 hover:bg-white/5"
                  }`}
                  key={asset.meta}
                  type="button"
                >
                  <span className="block truncate text-xs font-semibold">
                    {asset.label}
                  </span>
                  <span className="mt-1 block truncate font-mono text-[10px] text-zinc-600">
                    {asset.meta}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-3 border border-white/10 bg-zinc-950/55 p-2.5 text-xs">
              <div className="font-semibold uppercase tracking-[0.14em] text-zinc-500">
                Palette
              </div>
              <div className="mt-2 grid grid-cols-6 gap-1.5">
                {sampleScene.palette.slice(0, 12).map((material) => (
                  <span
                    aria-label={material.name}
                    className="h-5 border border-white/10"
                    key={material.materialId}
                    style={{ backgroundColor: material.color }}
                    title={material.name}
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
              {sampleScene.world.size.join(" x ")}
              <span className="mx-1 text-zinc-700">/</span>
              Snap 1 voxel
            </div>
          </div>
          <div className="flex h-9 shrink-0 items-center justify-between border-b border-white/10 bg-zinc-950 px-3 text-xs">
            <div className="flex min-w-0 items-center gap-2 text-zinc-500">
              <span className="font-semibold uppercase tracking-[0.12em] text-zinc-300">
                Select
              </span>
              <span className="hidden truncate md:inline">Orbit View</span>
              <span className="hidden text-zinc-700 md:inline">|</span>
              <span className="hidden truncate md:inline">
                {activeObject?.name ?? "Scene"}
              </span>
            </div>
            <div className="flex items-center gap-1">
              {["Lit", "Grid", "Bounds"].map((item) => (
                <button
                  className={`border border-white/10 px-2 py-1 transition ${
                    item === "Lit"
                      ? "bg-zinc-100 text-zinc-950"
                      : "bg-zinc-900 text-zinc-500 hover:bg-white/5 hover:text-zinc-300"
                  }`}
                  key={item}
                  type="button"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          <div className="relative min-h-0 flex-1 bg-[#090c11]">
            <div className="absolute inset-0 h-full min-h-0 w-full">
              <VoxelCanvas scene={sampleScene} />
            </div>
          </div>
        </section>

        <aside className="grid min-h-0 grid-rows-[minmax(0,0.98fr)_minmax(0,1.02fr)] gap-2 overflow-hidden border border-white/10 bg-zinc-900/80 p-2 shadow-2xl shadow-black/25 max-lg:hidden">
          <div className="grid min-h-0 grid-rows-[minmax(0,1fr)_auto] gap-2 overflow-hidden">
            <section className="min-h-0 overflow-hidden border border-white/10 bg-zinc-950/45">
              <PanelSectionHeader meta={`${objectCount} objects`} title="Scene" />
              <div className="h-full min-h-0 overflow-auto p-1 pb-10 text-xs">
                <div className="grid grid-cols-[16px_1fr_auto] items-center gap-2 border border-white/10 bg-zinc-900 px-2 py-1.5 font-medium text-zinc-100">
                  <span className="text-zinc-500">▾</span>
                  <span className="truncate">Main Scene</span>
                  <span className="font-mono text-[10px] text-zinc-500">
                    {objectCount}
                  </span>
                </div>
                {sampleScene.objects.map((object) => (
                  <div key={object.objectId}>
                    <div
                      className={`grid grid-cols-[16px_1fr_auto] items-center gap-2 border-x border-b border-white/10 px-2 py-1.5 ${
                        object.objectId === activeObject?.objectId
                          ? "bg-white/10 text-zinc-100"
                          : "bg-zinc-950/60 text-zinc-400 hover:bg-white/5"
                      }`}
                    >
                      <span className="text-zinc-600">▾</span>
                      <span className="truncate">{object.name}</span>
                      <span className="font-mono text-[10px] text-zinc-500">
                        {object.components.length}
                      </span>
                    </div>
                    {object.components.slice(0, 4).map((component) => (
                      <div
                        className="grid grid-cols-[24px_1fr_auto] items-center gap-2 border-x border-b border-white/10 bg-zinc-950/35 px-2 py-1.5 text-zinc-500 hover:bg-white/5 hover:text-zinc-300"
                        key={component.componentId}
                      >
                        <span />
                        <span className="truncate">{component.name}</span>
                        <span className="font-mono text-[10px]">
                          {component.voxels.length} vox
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </section>

            <section className="border border-white/10 bg-zinc-950/45">
              <PanelSectionHeader meta="read-only" title="Inspector" />
              <dl className="divide-y divide-white/10 text-xs">
                <InspectorRow label="Object" value={activeObject?.name ?? "Scene"} />
                <InspectorRow
                  label="Component"
                  value={activeComponent?.name ?? "None"}
                />
                <InspectorRow label="Type" value={activeObject?.type ?? "scene"} />
                <InspectorRow
                  label="Position"
                  value={activeObject?.transform.position.join(", ") ?? "0, 0, 0"}
                />
              </dl>
            </section>
          </div>

          <section className="flex min-h-0 flex-col overflow-hidden border border-white/10 bg-zinc-950/45">
            <PanelSectionHeader meta="@oi/beta staged" title="AI Proposal" />
            <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-auto p-3 text-xs">
              <label className="block">
                <span className="font-semibold uppercase tracking-[0.14em] text-zinc-500">
                  Prompt
                </span>
                <textarea
                  className="mt-1.5 min-h-20 w-full resize-none border border-white/10 bg-black/45 p-2.5 leading-5 text-zinc-500 outline-none placeholder:text-zinc-700"
                  disabled
                  placeholder="Future assist prompts appear here."
                />
              </label>

              <div className="border border-white/10 bg-zinc-900/50 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold uppercase tracking-[0.14em] text-zinc-400">
                    Plan Preview
                  </h3>
                  <span className="font-mono text-[10px] text-zinc-600">
                    queued
                  </span>
                </div>
                <p className="mt-2 leading-5 text-zinc-500">
                  No active proposal. Later, Assist will stage scoped scene plans for review before changing the workspace.
                </p>
              </div>

              <div className="border border-white/10 bg-black/30 p-2.5">
                <div className="font-semibold uppercase tracking-[0.14em] text-zinc-400">
                  Proposed Patch
                </div>
                <ul className="mt-2 space-y-1.5 font-mono text-[10px] text-zinc-600">
                  <li>scope: selected_component_only</li>
                  <li>base revision: scene rev 001</li>
                  <li>operations: pending proposal</li>
                </ul>
              </div>

              <div className="mt-auto grid grid-cols-2 gap-2">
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
          </section>
        </aside>
      </main>

      <footer className="grid h-8 shrink-0 grid-cols-[1fr_auto_auto_auto_auto] items-center gap-3 border-t border-black bg-zinc-900 px-3 text-[11px] text-zinc-500 max-md:grid-cols-2">
        <span className="truncate">
          Tool: <strong className="font-semibold text-zinc-300">Select</strong>
        </span>
        <span className="hidden text-zinc-600 md:inline">Rev scene-001</span>
        <span className="hidden text-zinc-600 md:inline">Workspace folder</span>
        <span className="hidden text-zinc-600 md:inline">Renderer idle</span>
        <span className="truncate text-right text-zinc-600">
          Proposal log: no staged changes
        </span>
      </footer>
    </div>
  );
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
  compact = false,
  meta,
  title,
}: {
  compact?: boolean;
  meta: string;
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
      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-600">
        {meta}
      </span>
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
