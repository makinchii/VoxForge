import { getOpenInferConfig } from "@/lib/openinfer/openinferClient";

export async function GET(): Promise<Response> {
  return Response.json(getOpenInferConfig(), {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
