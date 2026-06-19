"use client";

import { useState } from "react";
import { AppDialog } from "@/components/ui/AppDialog";
import type { VoxForgeProjectMetadata } from "@/core/project/types";

type ProjectInstructionsDialogProps = {
  open: boolean;
  project: VoxForgeProjectMetadata;
  onClose: () => void;
  onSave: (instructions: string) => void;
};

export function ProjectInstructionsDialog({
  open,
  project,
  onClose,
  onSave,
}: ProjectInstructionsDialogProps) {
  const [instructions, setInstructions] = useState(project.instructions);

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
            onClick={() => onSave(instructions)}
            type="button"
          >
            Save Instructions
          </button>
        </>
      }
      onClose={onClose}
      open={open}
      title="Edit Project Instructions"
    >
      <p className="font-medium text-zinc-100">{project.manifest.projectName}</p>
      <p className="mt-1 text-xs text-zinc-500">
        These instructions will be included in future AI scene context.
      </p>
      <textarea
        className="mt-4 min-h-52 w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-zinc-400"
        onChange={(event) => setInstructions(event.target.value)}
        placeholder="Describe creative direction, constraints, and reference usage."
        value={instructions}
      />
    </AppDialog>
  );
}
