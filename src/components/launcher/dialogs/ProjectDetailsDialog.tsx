import { AppDialog } from "@/components/ui/AppDialog";
import type { VoxForgeProjectMetadata } from "@/core/project/types";
import { ProjectThumbnail } from "../ProjectThumbnail";

type ProjectDetailsDialogProps = {
  open: boolean;
  project: VoxForgeProjectMetadata;
  onClose: () => void;
  onOpenWorkspace: () => void;
};

export function ProjectDetailsDialog({
  open,
  project,
  onClose,
  onOpenWorkspace,
}: ProjectDetailsDialogProps) {
  const rows = [
    ["Project name", project.manifest.projectName],
    ["Folder name", project.folderName],
    ["Manifest", project.manifestPath],
    ["Active scene", project.manifest.activeScenePath],
    ["Preview", project.manifest.previewScenePath],
    ["Instructions", project.manifest.instructionsPath],
    ["References", project.manifest.referencesPath],
    ["Scenes", project.sceneCount.toString()],
    ["Grid size", project.gridSize.join(" x ")],
    ["Objects", project.objectCount.toString()],
    ["Components", project.componentCount.toString()],
    ["Materials", project.materialCount.toString()],
    ["References count", project.references.length.toString()],
  ];

  return (
    <AppDialog
      footer={
        <>
          <button
            className="rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/5"
            onClick={onClose}
            type="button"
          >
            Cancel
          </button>
          <button
            className="rounded-lg bg-zinc-100 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-white"
            onClick={onOpenWorkspace}
            type="button"
          >
            Open Workspace
          </button>
        </>
      }
      maxWidthClassName="max-w-3xl"
      onClose={onClose}
      open={open}
      title="Project Workspace Details"
    >
      <div className="grid gap-4 md:grid-cols-[220px_1fr]">
        <ProjectThumbnail kind={project.thumbnailKind} large />
        <div>
          <p className="text-lg font-semibold text-zinc-100">
            {project.manifest.projectName}
          </p>
          <p className="mt-1 text-xs text-zinc-500">{project.folderName}</p>
          <p className="mt-3 text-sm leading-6 text-zinc-400">
            {project.description}
          </p>
        </div>
      </div>
      <dl className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-zinc-950/55">
        {rows.map(([label, value]) => (
          <div
            className="flex items-center justify-between gap-4 border-b border-white/5 px-3 py-2 last:border-b-0"
            key={label}
          >
            <dt className="text-xs text-zinc-500">{label}</dt>
            <dd className="max-w-md truncate text-right text-xs font-medium text-zinc-200">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 rounded-xl border border-white/10 bg-zinc-950/55 p-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
          Instructions Preview
        </p>
        <p className="mt-2 text-xs leading-5 text-zinc-400">
          {project.instructions || project.notes}
        </p>
      </div>
    </AppDialog>
  );
}
