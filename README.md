# InfiniteTalk Cheap UGC App Maker

This repo documents the exact cheap RunPod + SaaS setup used to run an
InfiniteTalk image-to-video UGC generator.

It is written so you can paste this repo link into an AI coding agent and say:

> Build me this InfiniteTalk UGC app setup. Use my own RunPod API key,
> endpoint ID, app URL, and login system. Follow the docs in order.

No private API keys, passwords, endpoint IDs, or server credentials are stored
in this repo.

## What This Setup Does

- Takes one creator/person image.
- Takes an audio file, usually MP3 or WAV.
- Sends image + audio to a RunPod Serverless InfiniteTalk worker.
- Returns an MP4 talking-head video.
- Supports cheap idle cost by keeping RunPod workers at zero when not rendering.
- Supports chunked rendering for longer videos, but documents the quality tradeoffs.

## Current Proven Result

Measured on May 12, 2026:

- 2 second `512x512` smoke test completed.
- 10 second `720x720` chunked test completed.
- 60 second `720x720` pause-chunked test completed.
- RunPod worker image used: `ghcr.io/nish261/infintwetalkjfign/infinitetalk-runpod:4371d55`
- Critical fix: use `sdpa` attention, not `sageattn`.

The original `sageattn` workflow crashed on rented RunPod GPUs with:

```text
CUDA error: no kernel image is available for execution on the device
```

## Read These In Order

1. [RunPod Setup](docs/01-runpod-setup.md)
2. [SaaS API Integration](docs/02-saas-api-integration.md)
3. [Testing The UGC App](docs/03-testing.md)
4. [Chunking Long Videos](docs/04-chunking-long-videos.md)
5. [Cost Model](docs/05-cost-model.md)
6. [Troubleshooting](docs/06-troubleshooting.md)
7. [AI Agent Build Prompt](docs/07-ai-agent-build-prompt.md)

## Repo Layout

```text
docs/
  01-runpod-setup.md
  02-saas-api-integration.md
  03-testing.md
  04-chunking-long-videos.md
  05-cost-model.md
  06-troubleshooting.md
  07-ai-agent-build-prompt.md
examples/
  nextjs-api/
    run-route.ts
    status-route.ts
scripts/
  runpod-health.sh
  runpod-scale.sh
  split-audio-on-pauses.sh
```

## Required Accounts And Keys

You need:

- RunPod account
- RunPod API key
- RunPod Serverless endpoint
- A web app/SaaS backend that can keep the RunPod API key server-side
- Optional: a VPS or app host for your SaaS

Environment variables used by the SaaS:

```env
RUNPOD_API_KEY=your_runpod_api_key
RUNPOD_ENDPOINT_ID=your_runpod_endpoint_id
INFINITETALK_MAX_UPLOAD_MB=60
INFINITETALK_FORCE_OFFLOAD=true
INFINITETALK_MAX_FRAME=131
```

Never expose `RUNPOD_API_KEY` to the browser.

## Known Limitations

One continuous render gives the best visual continuity, but it is slow.

Chunking makes long videos faster, but each chunk is an independent generation.
If you cut at random times, the person can visibly jump/reset. The cleaner way is
to chunk at sentence endings or pauses and stitch with hard cuts at those pause
points.

For production:

- Use one render for short videos.
- Use pause-aware chunks for 30-60 second videos.
- Avoid tiny 5 second chunks unless speed matters more than continuity.
- Do not use fake crossfades for UGC talking-head ads unless you intentionally
  want that style.

