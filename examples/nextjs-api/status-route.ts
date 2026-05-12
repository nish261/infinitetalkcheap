import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RUNPOD_BASE = "https://api.runpod.ai/v2";

function normalizeTemplateOutput(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return body;
  const statusBody = body as Record<string, unknown>;
  const output = statusBody.output;
  if (!output || typeof output !== "object" || Array.isArray(output)) return body;

  const outputBody = output as Record<string, unknown>;
  if (outputBody.result) return body;

  const video = outputBody.video;
  if (typeof video === "string" && video.length > 0) {
    const base64 = video.includes(",") && video.slice(0, 128).startsWith("data:")
      ? video.split(",", 2)[1]
      : video;

    return {
      ...statusBody,
      output: {
        ...outputBody,
        ok: true,
        result: {
          base64,
          mime_type: "video/mp4",
          filename: "infinitetalk.mp4",
        },
      },
    };
  }

  return body;
}

export async function GET(req: NextRequest) {
  try {
    // Add your own auth/session check here.
    const apiKey = process.env.RUNPOD_API_KEY;
    const endpointId = process.env.RUNPOD_ENDPOINT_ID;
    const id = req.nextUrl.searchParams.get("id");

    if (!apiKey || !endpointId) {
      return NextResponse.json({ error: "RUNPOD_API_KEY and RUNPOD_ENDPOINT_ID are required." }, { status: 500 });
    }
    if (!id) {
      return NextResponse.json({ error: "Missing job id." }, { status: 400 });
    }

    const [response, healthResponse] = await Promise.all([
      fetch(`${RUNPOD_BASE}/${endpointId}/status/${id}`, {
        headers: { Authorization: `Bearer ${apiKey}` },
        cache: "no-store",
      }),
      fetch(`${RUNPOD_BASE}/${endpointId}/health`, {
        headers: { Authorization: `Bearer ${apiKey}` },
        cache: "no-store",
      }),
    ]);

    const text = await response.text();
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      body = { error: text };
    }

    let health: unknown = null;
    try {
      health = await healthResponse.json();
    } catch {}

    if (body && typeof body === "object" && !Array.isArray(body)) {
      body = normalizeTemplateOutput({ ...body, health });
    }

    return NextResponse.json(body, { status: response.status });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : String(error) }, { status: 500 });
  }
}

