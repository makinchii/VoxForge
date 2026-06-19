export type ReferenceKind = "archive" | "audio" | "document" | "image" | "model" | "other" | "video";

export type ReferenceAsset = {
  addedAt: string;
  dataUrl?: string;
  id: string;
  kind: ReferenceKind;
  name: string;
  size: number;
  text?: string;
  type: string;
};

export function getReferenceKind(type: string, name: string): ReferenceKind {
  const extension = name.split(".").pop()?.toLowerCase() ?? "";

  if (type.startsWith("image/")) {
    return "image";
  }

  if (type.startsWith("video/")) {
    return "video";
  }

  if (type.startsWith("audio/")) {
    return "audio";
  }

  if (type.startsWith("text/") || ["csv", "json", "md", "txt"].includes(extension)) {
    return "document";
  }

  if (["glb", "gltf", "obj", "stl", "vox"].includes(extension)) {
    return "model";
  }

  if (["7z", "rar", "tar", "zip"].includes(extension)) {
    return "archive";
  }

  return "other";
}

export function formatFileSize(size: number): string {
  if (size < 1024) {
    return `${size} B`;
  }

  if (size < 1024 * 1024) {
    return `${Math.round(size / 1024)} KB`;
  }

  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

export function buildPromptAttachmentText(attachments: ReferenceAsset[]): string {
  if (attachments.length === 0) {
    return "";
  }

  return attachments
    .map((asset, index) => {
      const content = asset.text?.trim();
      const contentBlock = content ? `\nContent:\n${content}` : "";
      return `[Attachment ${index + 1}: ${asset.name} / ${asset.kind} / ${formatFileSize(asset.size)}]${contentBlock}`;
    })
    .join("\n\n");
}
