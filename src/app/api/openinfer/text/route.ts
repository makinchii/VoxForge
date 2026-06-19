import { OpenInferError, streamOpenInferText } from "@/lib/openinfer/openinferClient";

type OpenInferTextRouteBody = {
  prompt?: unknown;
  instructions?: unknown;
  temperature?: unknown;
  max_output_tokens?: unknown;
};

export async function POST(request: Request): Promise<Response> {
  let body: OpenInferTextRouteBody;

  try {
    body = (await request.json()) as OpenInferTextRouteBody;
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (typeof body.prompt !== "string" || body.prompt.trim().length === 0) {
    return Response.json({ error: "Missing required prompt." }, { status: 400 });
  }

  const instructions = optionalString(body.instructions);
  const temperature = optionalNumber(body.temperature);
  const maxOutputTokens = optionalNumber(body.max_output_tokens);

  if (body.instructions !== undefined && instructions === undefined) {
    return Response.json({ error: "instructions must be a string when provided." }, { status: 400 });
  }

  if (body.temperature !== undefined && temperature === undefined) {
    return Response.json({ error: "temperature must be a number when provided." }, { status: 400 });
  }

  if (body.max_output_tokens !== undefined && maxOutputTokens === undefined) {
    return Response.json(
      { error: "max_output_tokens must be a number when provided." },
      { status: 400 },
    );
  }

  try {
    const textStream = await streamOpenInferText({
      input: body.prompt,
      instructions,
      temperature,
      max_output_tokens: maxOutputTokens,
    });

    return new Response(textStream.pipeThrough(new TextEncoderStream()), {
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "text/plain; charset=utf-8",
      },
    });
  } catch (error) {
    if (error instanceof OpenInferError) {
      const status = error.status ?? 500;

      return Response.json(
        { error: status === 500 ? error.message : "OpenInfer request failed." },
        { status },
      );
    }

    return Response.json({ error: "Unexpected OpenInfer route error." }, { status: 500 });
  }
}

function optionalString(value: unknown): string | undefined {
  if (value === undefined) {
    return undefined;
  }

  return typeof value === "string" ? value : undefined;
}

function optionalNumber(value: unknown): number | undefined {
  if (value === undefined) {
    return undefined;
  }

  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}
