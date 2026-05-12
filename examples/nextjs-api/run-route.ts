import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RUNPOD_BASE = "https://api.runpod.ai/v2";

async function fileToDataUrl(file: File) {
  const maxMb = Number(process.env.INFINITETALK_MAX_UPLOAD_MB || "60");
  if (file.size > maxMb * 1024 * 1024) {
    throw new Error(`File ${file.name} is over ${maxMb}MB. Use a shorter clip or object storage.`);
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  const mime = file.type || "application/octet-stream";
  return `data:${mime};base64,${buffer.toString("base64")}`;
}

function dimensionsFor(size: string) {
  if (size === "infinitetalk-720") return { width: 720, height: 720 };
  return { width: 512, height: 512 };
}

function truthy(value: FormDataEntryValue | string | null) {
  return ["1", "true", "yes", "on"].includes(String(value || "").trim().toLowerCase());
}

export async function POST(req: NextRequest) {
  try {
    // Add your own auth/session check here.
    const apiKey = process.env.RUNPOD_API_KEY;
    const endpointId = process.env.RUNPOD_ENDPOINT_ID;
    if (!apiKey || !endpointId) {
      return NextResponse.json({ error: "RUNPOD_API_KEY and RUNPOD_ENDPOINT_ID are required." }, { status: 500 });
    }

    const form = await req.formData();
    const source = form.get("source");
    const audio = form.get("audio");
    if (!(source instanceof File) || !(audio instanceof File)) {
      return NextResponse.json({ error: "source and audio files are required." }, { status: 400 });
    }

    const sourceType = source.type || "application/octet-stream";
    const inputType = sourceType.startsWith("video/") ? "video" : "image";
    const sourceData = await fileToDataUrl(source);
    const size = String(form.get("size") || "infinitetalk-480");
    const { width, height } = dimensionsFor(size);

    const input: Record<string, unknown> = {
      input_type: inputType,
      person_count: "single",
      prompt: String(form.get("prompt") || "A person is talking naturally."),
      wav_base64: await fileToDataUrl(audio),
      width,
      height,
      sample_steps: Number(form.get("sample_steps") || 6),
      force_offload: truthy(form.get("force_offload") || process.env.INFINITETALK_FORCE_OFFLOAD || "true"),
    };

    const maxFrame = form.get("max_frame") || process.env.INFINITETALK_MAX_FRAME;
    if (maxFrame) input.max_frame = Number(maxFrame);
    input[inputType === "video" ? "video_base64" : "image_base64"] = sourceData;

    const response = await fetch(`${RUNPOD_BASE}/${endpointId}/run`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ input }),
    });

    const text = await response.text();
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      body = { error: text };
    }

    return NextResponse.json(body, { status: response.status });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : String(error) }, { status: 500 });
  }
}

