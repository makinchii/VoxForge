import type { OpenInferStreamEvent } from "./openinferTypes";

export async function* parseOpenInferStream(
  stream: ReadableStream<Uint8Array>,
): AsyncGenerator<OpenInferStreamEvent> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split(/\r?\n\r?\n/);
      buffer = parts.pop() ?? "";

      for (const part of parts) {
        const event = parseSseBlock(part);

        if (event) {
          yield event;
        }
      }
    }

    buffer += decoder.decode();

    if (buffer.trim()) {
      const event = parseSseBlock(buffer);

      if (event) {
        yield event;
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export function getOpenInferTextDelta(event: OpenInferStreamEvent): string | null {
  if (event.type !== "response.output_text.delta") {
    return null;
  }

  const delta = event.delta;
  return typeof delta === "string" ? delta : null;
}

function parseSseBlock(block: string): OpenInferStreamEvent | null {
  const dataLines = block
    .split(/\r?\n/)
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trimStart());

  if (dataLines.length === 0) {
    return null;
  }

  const data = dataLines.join("\n").trim();

  if (!data || data === "[DONE]") {
    return null;
  }

  try {
    const parsed = JSON.parse(data) as unknown;

    if (isOpenInferStreamEvent(parsed)) {
      return parsed;
    }
  } catch {
    return null;
  }

  return null;
}

function isOpenInferStreamEvent(value: unknown): value is OpenInferStreamEvent {
  return Boolean(
    value &&
      typeof value === "object" &&
      "type" in value &&
      typeof (value as { type: unknown }).type === "string",
  );
}
