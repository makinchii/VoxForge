import { AppDialog } from "@/components/ui/AppDialog";
import type { VoxForgeProjectMetadata } from "@/core/project/types";

type ConfirmDeleteProjectDialogProps = {
  open: boolean;
  project: VoxForgeProjectMetadata;
  canDelete: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

export function ConfirmDeleteProjectDialog({
  open,
  project,
  canDelete,
  onClose,
  onConfirm,
}: ConfirmDeleteProjectDialogProps) {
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
            className="rounded-lg bg-red-400 px-3 py-2 text-xs font-semibold text-red-950 hover:bg-red-300 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!canDelete}
            onClick={onConfirm}
            type="button"
          >
            Delete Workspace
          </button>
        </>
      }
      onClose={onClose}
      open={open}
      title="Delete Workspace"
    >
      <p className="text-zinc-200">{project.manifest.projectName}</p>
      <p className="mt-2 text-sm text-zinc-500">Folder: {project.folderName}</p>
      <p className="mt-4 text-sm text-zinc-400">
        This removes the workspace from the launcher on this browser.
      </p>
      {!canDelete ? (
        <p className="mt-3 rounded-lg border border-amber-400/20 bg-amber-400/10 p-3 text-xs text-amber-200">
          Keep at least one workspace in the launcher.
        </p>
      ) : null}
    </AppDialog>
  );
}
