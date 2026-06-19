import type {
  OpenInferClientConfig,
  OpenInferClientOptions,
  OpenInferTextRequest,
} from "./openinferTypes";
import { getOpenInferTextDelta, parseOpenInferStream } from "./streamParser";

const DEFAULT_BASE_URL = "https://platform.openinfer.io/v1";
const DEFAULT_MODEL = "@oi/beta";

export class OpenInferError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "OpenInferError";
  }
}

export function getOpenInferConfig(options: OpenInferClientOptions = {}): OpenInferClientConfig {
  return {
    configured: Boolean(getOpenInferApiKey(options)),
    baseUrl: getOpenInferBaseUrl(options),
    model: getOpenInferModel(options),
    provider: "OpenInfer",
  };
}

export function hasOpenInferApiKey(options: OpenInferClientOptions = {}): boolean {
  return Boolean(getOpenInferApiKey(options));
}

export async function streamOpenInferText(
  request: OpenInferTextRequest,
  options: OpenInferClientOptions = {},
): Promise<ReadableStream<string>> {
  const apiKey = getOpenInferApiKey(options);

  if (!apiKey) {
    throw new OpenInferError("OpenInfer API key is not configured.");
  }

  const fetcher = options.fetcher ?? fetch;
  const response = await fetcher(`${getOpenInferBaseUrl(options)}/responses`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: getOpenInferModel(options),
      input: request.input,
      instructions: request.instructions,
      temperature: request.temperature,
      max_output_tokens: request.max_output_tokens,
      stream: true,
    }),
  });

  if (!response.ok) {
    throw new OpenInferError(
      `OpenInfer request failed with status ${response.status}.`,
      response.status,
    );
  }

  if (!response.body) {
    throw new OpenInferError("OpenInfer response did not include a stream.");
  }

  return new ReadableStream<string>({
    async start(controller) {
      try {
        for await (const event of parseOpenInferStream(response.body as ReadableStream<Uint8Array>)) {
          const delta = getOpenInferTextDelta(event);

          if (delta) {
            controller.enqueue(delta);
          }

          if (event.type === "response.completed") {
            break;
          }
        }

        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
  });
}

function getOpenInferApiKey(options: OpenInferClientOptions): string | undefined {
  return options.apiKey ?? process.env.OPENINFER_API_KEY;
}

function getOpenInferBaseUrl(options: OpenInferClientOptions): string {
  return trimTrailingSlash(options.baseUrl ?? process.env.OPENINFER_BASE_URL ?? DEFAULT_BASE_URL);
}

function getOpenInferModel(options: OpenInferClientOptions): string {
  return options.model ?? process.env.OPENINFER_MODEL ?? DEFAULT_MODEL;
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}
