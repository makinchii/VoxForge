import type { VoxForgeProjectMetadata } from "@/core/project/types";
import { ProjectThumbnail } from "./ProjectThumbnail";

type SelectedProjectPanelProps = {
  project: VoxForgeProjectMetadata;
  onAction: (
    action:
      | "open"
      | "instructions"
      | "references"
      | "duplicate"
      | "reveal"
      | "delete"
  ) => void;
};

const actionButtons = [
  { id: "duplicate", label: "Duplicate" },
  { id: "reveal", label: "Reveal Folder" },
  { id: "delete", label: "Delete Workspace" },
] as const;

export function SelectedProjectPanel({
  project,
  onAction,
}: SelectedProjectPanelProps) {
  const metadataRows = [
    ["Manifest", project.manifestPath],
    ["Active scene", project.manifest.activeScenePath],
    ["References count", project.references.length.toString()],
    ["Grid size", project.gridSize.join(" × ")],
    ["Scenes", project.sceneCount.toString()],
    ["Objects", project.objectCount.toString()],
  ];

  return (
    <aside className="flex w-80 shrink-0 flex-col gap-3 rounded-2xl border border-white/10 bg-zinc-900/80 p-3 shadow-2xl shadow-black/30">
      <ProjectThumbnail kind={project.thumbnailKind} large />
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-zinc-50">
              {project.folderName}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Root manifest: {project.manifestPath}
            </p>
          </div>
          <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
            {project.status}
          </span>
        </div>
        <p className="mt-2 line-clamp-2 text-xs leading-5 text-zinc-400">
          {project.description}
        </p>
      </div>
      <div className="rounded-xl border border-white/10 bg-zinc-950/55 p-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
          Instructions Preview
        </p>
        <p className="mt-2 line-clamp-3 text-xs leading-5 text-zinc-400">
          {project.instructions || "No project instructions yet."}
        </p>
      </div>
      <dl className="overflow-hidden rounded-xl border border-white/10 bg-zinc-950/55 text-sm">
        {metadataRows.map(([label, value]) => (
          <div
            className="flex items-center justify-between gap-3 border-b border-white/5 px-3 py-1.5 last:border-b-0"
            key={label}
          >
            <dt className="text-xs text-zinc-500">{label}</dt>
            <dd className="max-w-40 truncate text-right text-xs font-medium text-zinc-200">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-auto flex flex-col gap-2">
        <button
          className="rounded-xl bg-zinc-100 px-4 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-white"
          onClick={() => onAction("open")}
          type="button"
        >
          Open Project
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            className="rounded-lg border border-white/10 bg-zinc-950/45 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-white/5"
            onClick={() => onAction("instructions")}
            type="button"
          >
            Edit Instructions
          </button>
          <button
            className="rounded-lg border border-white/10 bg-zinc-950/45 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-white/5"
            onClick={() => onAction("references")}
            type="button"
          >
            Manage References
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {actionButtons.map((button) => (
            <button
              className={`rounded-lg border border-white/10 bg-zinc-950/45 px-3 py-2 text-xs font-medium hover:bg-white/5 ${
                button.id === "delete" ? "text-red-300" : "text-zinc-300"
              }`}
              key={button.id}
              onClick={() => onAction(button.id)}
              type="button"
            >
              {button.label}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
