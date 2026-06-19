"use client";

import { useState } from "react";
import { AppDialog } from "@/components/ui/AppDialog";
import type { Vec3 } from "@/core/project/types";

type NewProjectDialogProps = {
  open: boolean;
  onClose: () => void;
  onCreate: (project: {
    projectName: string;
    folderName: string;
    gridSize: Vec3;
    instructions: string;
  }) => void;
};

const gridPresets: Vec3[] = [
  [32, 32, 32],
  [64, 64, 48],
  [64, 64, 64],
];

function toFolderName(projectName: string) {
  return (
    projectName
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "Untitled-VoxForge-Project"
  );
}

export function NewProjectDialog({
  open,
  onClose,
  onCreate,
}: NewProjectDialogProps) {
  const [projectName, setProjectName] = useState("Untitled VoxForge Project");
  const [customFolderName, setCustomFolderName] = useState<string | null>(null);
  const [gridSize, setGridSize] = useState<Vec3>([64, 64, 48]);
  const [instructions, setInstructions] = useState("");
  const folderName = customFolderName ?? toFolderName(projectName);

  function handleCreate() {
    onCreate({
      projectName: projectName.trim() || "Untitled VoxForge Project",
      folderName: folderName.trim() || "Untitled-VoxForge-Project",
      gridSize,
      instructions,
    });
  }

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
            onClick={handleCreate}
            type="button"
          >
            Create Project Folder
          </button>
        </>
      }
      onClose={onClose}
      open={open}
      title="New Project Folder"
    >
      <div className="space-y-4">
        <label className="block">
          <span className="text-xs font-semibold text-zinc-300">Project name</span>
          <input
            className="mt-1 w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-zinc-400"
            onChange={(event) => setProjectName(event.target.value)}
            value={projectName}
          />
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-zinc-300">Folder name</span>
          <input
            className="mt-1 w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-zinc-400"
            onChange={(event) => {
              setCustomFolderName(event.target.value);
            }}
            value={folderName}
          />
        </label>
        <div>
          <p className="text-xs font-semibold text-zinc-300">Grid size preset</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {gridPresets.map((preset) => (
              <button
                className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                  gridSize.join("x") === preset.join("x")
                    ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                    : "border-white/10 bg-zinc-950 text-zinc-400 hover:bg-white/5"
                }`}
                key={preset.join("x")}
                onClick={() => setGridSize(preset)}
                type="button"
              >
                {preset.join(" x ")}
              </button>
            ))}
          </div>
        </div>
        <label className="block">
          <span className="text-xs font-semibold text-zinc-300">
            Initial instructions
          </span>
          <textarea
            className="mt-1 min-h-28 w-full rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-zinc-400"
            onChange={(event) => setInstructions(event.target.value)}
            placeholder="Creative direction, constraints, and reference usage."
            value={instructions}
          />
        </label>
      </div>
    </AppDialog>
  );
}
