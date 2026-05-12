# 07. AI Agent Build Prompt

Paste this into an AI coding agent with this repo link.

```text
You are helping me build an InfiniteTalk UGC app maker using RunPod Serverless.

Use this repository as the implementation guide:
https://github.com/nish261/infinitetalkcheap

Goal:
- Build only the UGC app maker flow.
- User uploads a person image and an MP3/WAV.
- Backend sends the job to RunPod InfiniteTalk.
- Backend polls RunPod status and returns an MP4.
- Keep RunPod API keys server-side only.
- Keep workers off when idle.

Use my own values for:
- RUNPOD_API_KEY
- RUNPOD_ENDPOINT_ID
- app domain
- auth system
- storage provider if needed

Important technical requirements:
- Use RunPod image ghcr.io/nish261/infintwetalkjfign/infinitetalk-runpod:4371d55 unless I provide a newer tested image.
- Patch workflows from sageattn to sdpa.
- Start ComfyUI without --use-sage-attention.
- Ensure VHS_VideoCombine save_output=true.
- Use workersMin=0/workersMax=0 when idle.
- Use workersMin=1/workersMax=1 for smoke tests.
- For long videos, use pause-aware chunking, not fixed 5-second chunking.
- Do not use crossfade transitions by default; hard cut at pauses.

Build steps:
1. Create backend env var handling.
2. Add POST /api/infinitetalk/run.
3. Add GET /api/infinitetalk/status.
4. Add upload UI for source image/audio/prompt/size/steps.
5. Add smoke test instructions.
6. Add RunPod scale on/off scripts.
7. Add pause-aware chunking for long videos if requested.
8. Add clear cost warnings before enabling multiple workers.

Read docs in this order:
1. docs/01-runpod-setup.md
2. docs/02-saas-api-integration.md
3. docs/03-testing.md
4. docs/04-chunking-long-videos.md
5. docs/05-cost-model.md
6. docs/06-troubleshooting.md

Do not hardcode secrets. Do not commit .env files.
```

