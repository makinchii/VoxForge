import type { VoxForgeProjectMetadata } from "@/core/project/types";

type LauncherStatusBarProps = {
  selectedProject: VoxForgeProjectMetadata;
  statusMessage: string;
};

export function LauncherStatusBar({
  selectedProject,
  statusMessage,
}: LauncherStatusBarProps) {
  return (
    <footer className="flex min-h-10 shrink-0 flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-zinc-950 px-5 py-2 text-xs text-zinc-500">
      <div className="flex flex-wrap items-center gap-3">
        <span>
          Assist: <strong className="font-medium text-emerald-300">Configured</strong>
        </span>
        <span className="hidden h-3 w-px bg-white/10 sm:block" />
        <span>
          Mode: <strong className="font-medium text-zinc-300">Local project folders</strong>
        </span>
        <span className="hidden h-3 w-px bg-white/10 sm:block" />
        <span>Autosave: waiting for editor shell</span>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-right">
        <span className="text-zinc-400">{statusMessage}</span>
        <span className="rounded-full border border-white/10 px-2 py-0.5 text-zinc-300">
          Selected: {selectedProject.folderName}
        </span>
      </div>
    </footer>
  );
}
