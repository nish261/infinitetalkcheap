# 06. Troubleshooting

## Worker Boots But Job Fails With "video not found"

Original error:

```text
비디오를 찾을 수 없습니다.
```

Translation:

```text
Video not found.
```

This can mean either:

1. The workflow failed before creating video.
2. The video was created but the handler could not find it in ComfyUI history.

In our case, the real hidden error was:

```text
CUDA error: no kernel image is available for execution on the device
```

The job failed inside `WanVideoSampler` before video combine.

Fix:

```json
"attention_mode": "sdpa"
```

and do not start ComfyUI with:

```text
--use-sage-attention
```

## Sage Attention CUDA Crash

Symptom:

```text
torch.AcceleratorError
CUDA error: no kernel image is available for execution on the device
sageattention
```

Cause:

The `sageattention` CUDA kernel does not support the rented GPU/architecture in
this RunPod environment.

Fix:

- Switch workflow attention to `sdpa`.
- Start ComfyUI without `--use-sage-attention`.

## Derived Docker Images Exit On Startup

We observed that images built from small Dockerfile changes sometimes exited on
RunPod even when the base image booted.

Practical workaround:

- Use the known booting image:

```text
ghcr.io/nish261/infintwetalkjfign/infinitetalk-runpod:4371d55
```

- Patch workflows at container startup with `dockerEntrypoint` and
  `dockerStartCmd`.

## RunPod Shows Workers Throttled

Symptom:

```json
"throttled": 1
```

Meaning:

RunPod has not allocated the requested capacity yet.

What to do:

- Submit jobs anyway if you have `workersMax` set high enough.
- Wait for RunPod to allocate.
- Reduce GPU restrictions if allocation is stuck.
- Expect serverless capacity to vary.

## Endpoint Still Shows Running After Turning Off

After setting:

```json
{"workersMin":0,"workersMax":0}
```

RunPod health may still show `running` for a short time.

Poll until:

```text
running=0
ready=0
idle=0
initializing=0
```

## Base64 Payload Too Large

For long videos, inline base64 can become heavy.

Short term:

- Increase max upload limit.
- Keep videos short.

Production:

- Use object storage for image/audio input.
- Use object storage for MP4 output.
- Return URLs instead of base64.

## Chunk Cut Looks Bad

Cause:

Each chunk starts from the original image. The face/head pose can reset.

Fixes:

- Use fewer chunks.
- Cut at pauses.
- Avoid cutting mid-sentence.
- Use hard cuts at pauses, not fake crossfades.
- Add captions/cutaways at boundaries if needed.
- For best quality, render one continuous video.

