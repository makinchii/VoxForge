"use client";

import type { ChangeEvent } from "react";
import { AppDialog } from "@/components/ui/AppDialog";
import type {
  ProjectReference,
  ProjectReferenceKind,
  VoxForgeProjectMetadata,
} from "@/core/project/types";

type ProjectReferencesDialogProps = {
  open: boolean;
  project: VoxForgeProjectMetadata;
  onClose: () => void;
  onAddReferences: (references: ProjectReference[]) => void;
  onDeleteReference: (referenceId: string) => void;
  onStatus: (message: string) => void;
};

const maxStoredReferenceBytes = 1024 * 1024;

function inferReferenceKind(mimeType: string): ProjectReferenceKind {
  if (mimeType.startsWith("image/")) {
    return "image";
  }

  if (mimeType.startsWith("text/")) {
    return "text";
  }

  if (mimeType === "application/pdf") {
    return "pdf";
  }

  return "file";
}

function formatSize(size?: number) {
  if (size === undefined) {
    return "Unknown size";
  }

  if (size < 1024) {
    return `${size} B`;
  }

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }

  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(String(reader.result ?? "")));
    reader.addEventListener("error", () => reject(reader.error));
    reader.readAsDataURL(file);
  });
}

export function ProjectReferencesDialog({
  open,
  project,
  onClose,
  onAddReferences,
  onDeleteReference,
  onStatus,
}: ProjectReferencesDialogProps) {
  async function handleFilesSelected(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);

    if (files.length === 0) {
      return;
    }

    const acceptedFiles = files.filter((file) => file.size <= maxStoredReferenceBytes);
    const rejectedCount = files.length - acceptedFiles.length;
    const references = await Promise.all(acceptedFiles.map(async (file) => {
      const kind = inferReferenceKind(file.type);
      return {
        referenceId: `ref_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9]/g, "_")}`,
        name: file.name,
        kind,
        mimeType: file.type || "application/octet-stream",
        size: file.size,
        addedAt: new Date().toISOString(),
        dataUrl: await readFileAsDataUrl(file),
      };
    }));

    if (references.length > 0) {
      onAddReferences(references);
    }

    if (rejectedCount > 0) {
      onStatus(`${rejectedCount} reference(s) exceeded the 1 MB browser storage limit.`);
    }

    event.target.value = "";
  }

  return (
    <AppDialog
      footer={
        <button
          className="rounded-lg bg-zinc-100 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-white"
          onClick={onClose}
          type="button"
        >
          Done
        </button>
      }
      maxWidthClassName="max-w-3xl"
      onClose={onClose}
      open={open}
      title="Manage References"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-medium text-zinc-100">{project.manifest.projectName}</p>
          <p className="mt-1 text-xs text-zinc-500">
            References are stored in this browser with the project workspace.
          </p>
        </div>
        <label className="cursor-pointer rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/5">
          Add References
          <input className="sr-only" multiple onChange={handleFilesSelected} type="file" />
        </label>
      </div>
      <div className="mt-4 space-y-2">
        {project.references.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/10 bg-zinc-950/45 p-4 text-sm text-zinc-500">
            No references added yet.
          </div>
        ) : (
          project.references.map((reference) => (
            <div
              className="flex gap-3 rounded-xl border border-white/10 bg-zinc-950/55 p-3"
              key={reference.referenceId}
            >
              <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-zinc-900 text-[10px] uppercase text-zinc-500">
                {reference.kind === "image" && reference.dataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    alt="Reference preview"
                    className="h-full w-full object-cover"
                    src={reference.dataUrl}
                  />
                ) : (
                  reference.kind
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-zinc-100">
                  {reference.name}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  {reference.kind} · {reference.mimeType} · {formatSize(reference.size)}
                </p>
                {reference.note ? (
                  <p className="mt-1 text-xs text-zinc-500">{reference.note}</p>
                ) : null}
              </div>
              <button
                className="self-start rounded-md border border-white/10 px-2 py-1 text-xs text-zinc-400 hover:bg-white/5"
                onClick={() => onDeleteReference(reference.referenceId)}
                type="button"
              >
                Delete
              </button>
            </div>
          ))
        )}
      </div>
    </AppDialog>
  );
}
