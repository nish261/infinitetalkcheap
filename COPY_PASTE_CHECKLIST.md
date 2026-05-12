# Copy-Paste Replication Checklist

Use this when setting up the InfiniteTalk UGC app from zero.

## Phase 1: RunPod

1. Create a RunPod API key.
2. Create a Serverless endpoint.
3. Use image:

```text
ghcr.io/nish261/infintwetalkjfign/infinitetalk-runpod:4371d55
```

4. Set:

```text
containerDiskInGb=80
gpuCount=1
workersMin=0
workersMax=0
```

5. Add startup override from [RunPod Setup](docs/01-runpod-setup.md):

```text
dockerEntrypoint=["bash","-lc"]
dockerStartCmd=<sdpa/no-sage startup patch>
```

6. Save the RunPod endpoint ID.

## Phase 2: SaaS Backend

1. Add env vars:

```env
RUNPOD_API_KEY=your_key
RUNPOD_ENDPOINT_ID=your_endpoint_id
INFINITETALK_MAX_UPLOAD_MB=60
INFINITETALK_FORCE_OFFLOAD=true
INFINITETALK_MAX_FRAME=131
```

2. Add backend route:

```text
POST /api/infinitetalk/run
```

Use [run-route.ts](examples/nextjs-api/run-route.ts).

3. Add backend route:

```text
GET /api/infinitetalk/status?id=...
```

Use [status-route.ts](examples/nextjs-api/status-route.ts).

4. Add your own auth checks.
5. Do not expose `RUNPOD_API_KEY` to the browser.

## Phase 3: Smoke Test

1. Turn on one worker:

```bash
export RUNPOD_API_KEY="your_key"
export RUNPOD_ENDPOINT_ID="your_endpoint_id"
scripts/runpod-scale.sh 1 1
```

2. Wait for health:

```bash
scripts/runpod-health.sh
```

3. Submit a 2 second image/audio job.
4. Poll status until `COMPLETED`.
5. Decode returned base64 to MP4.
6. Probe with `ffprobe`.
7. Turn workers off:

```bash
scripts/runpod-scale.sh 0 0
```

8. Confirm health shows zero running/ready/idle/initializing workers.

## Phase 4: Long Video Test

1. Trim first 60 seconds of audio.
2. Detect pauses:

```bash
scripts/split-audio-on-pauses.sh input.mp3 /tmp/infinitetalk-chunks
```

3. Pick boundaries during pauses.
4. Create 10-20 second chunks.
5. Set `workersMax` to the chunk count if you want speed.
6. Submit chunks.
7. Stitch with hard cuts at pause boundaries.
8. Turn workers off.

## Keep In Mind

- `sdpa` is required for the tested setup.
- `sageattn` caused CUDA kernel failures.
- More workers only help if you have multiple chunks.
- RunPod may throttle workers even when `workersMax` is high.
- Chunking can cause visual resets because every chunk starts from the same still image.
- Cleaner chunking means fewer chunks and cuts at pauses.
- Best continuity means one continuous render.
- Cheapest idle setup means `workersMin=0`, `workersMax=0`.

