import type { VoxForgeProjectMetadata } from "@/core/project/types";
import { ProjectThumbnail } from "./ProjectThumbnail";

type RecentProjectCardProps = {
  project: VoxForgeProjectMetadata;
  selected: boolean;
  onSelect: (project: VoxForgeProjectMetadata) => void;
};

export function RecentProjectCard({
  project,
  selected,
  onSelect,
}: RecentProjectCardProps) {
  return (
    <button
      className={`group rounded-2xl border p-3 text-left transition ${
        selected
          ? "border-zinc-100 bg-zinc-100 text-zinc-950 shadow-xl shadow-black/30"
          : "border-white/10 bg-zinc-900/75 text-zinc-100 hover:border-white/30 hover:bg-zinc-800"
      }`}
      onClick={() => onSelect(project)}
      type="button"
    >
      <ProjectThumbnail kind={project.thumbnailKind} />
      <div className="mt-2 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="truncate text-xs font-semibold">{project.folderName}</p>
            <p
              className={`mt-1 text-xs ${
                selected ? "text-zinc-600" : "text-zinc-500"
              }`}
            >
              {project.lastOpenedLabel}
            </p>
          </div>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
              selected
                ? "bg-zinc-950 text-zinc-100"
                : "bg-white/10 text-zinc-400 group-hover:bg-white/15"
            }`}
          >
            {project.status}
          </span>
        </div>
        <dl
          className={`mt-2 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] ${
            selected ? "text-zinc-700" : "text-zinc-500"
          }`}
        >
          <div>
            <dt className="sr-only">Objects</dt>
            <dd>{project.objectCount} objects</dd>
          </div>
          <div>
            <dt className="sr-only">Scenes</dt>
            <dd>{project.sceneCount} scenes</dd>
          </div>
          <div className="col-span-2">
            <dt className="sr-only">Grid size</dt>
            <dd>{project.gridSize.join(" × ")}</dd>
          </div>
        </dl>
      </div>
    </button>
  );
}
