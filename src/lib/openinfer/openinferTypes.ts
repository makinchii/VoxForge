export type OpenInferTextRequest = {
  input: string;
  instructions?: string;
  temperature?: number;
  max_output_tokens?: number;
};

export type OpenInferTextDelta = {
  type: "response.output_text.delta";
  delta: string;
};

export type OpenInferCompletedEvent = {
  type: "response.completed";
  response?: unknown;
};

export type OpenInferStreamEvent =
  | OpenInferTextDelta
  | OpenInferCompletedEvent
  | {
      type: string;
      [key: string]: unknown;
    };

export type OpenInferClientOptions = {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  fetcher?: typeof fetch;
};

export type OpenInferClientConfig = {
  configured: boolean;
  baseUrl: string;
  model: string;
  provider: "OpenInfer";
};
