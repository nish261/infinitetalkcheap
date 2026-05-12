# 02. SaaS API Integration

The SaaS should never expose the RunPod API key to the browser.

Use two backend routes:

- `POST /api/infinitetalk/run`
- `GET /api/infinitetalk/status?id=...`

The frontend uploads:

- `source`: image or video file
- `audio`: MP3/WAV file
- `prompt`: optional text prompt
- `size`: `infinitetalk-480` or `infinitetalk-720`
- `sample_steps`: usually `6` for cheap tests
- `max_frame`: optional frame cap
- `force_offload`: usually `true`

## Payload Shape Sent To RunPod

The working RunPod template expects:

```json
{
  "input": {
    "input_type": "image",
    "person_count": "single",
    "prompt": "A woman sitting in a car talks naturally to the camera.",
    "wav_base64": "data:audio/wav;base64,...",
    "image_base64": "data:image/jpeg;base64,...",
    "width": 720,
    "height": 720,
    "sample_steps": 6,
    "max_frame": 131,
    "force_offload": true
  }
}
```

For video input, send `video_base64` and set `input_type` to `video`.

## Size Mapping

The current app mapping:

```text
infinitetalk-480 -> 512x512
infinitetalk-720 -> 720x720
```

This is square 720, not 1280x720 widescreen.

## Example Next.js Routes

See:

- [run-route.ts](../examples/nextjs-api/run-route.ts)
- [status-route.ts](../examples/nextjs-api/status-route.ts)

These are intentionally generic. Add your own auth/session checks around them.

## Environment Variables

```env
RUNPOD_API_KEY=your_runpod_key
RUNPOD_ENDPOINT_ID=your_endpoint_id
INFINITETALK_MAX_UPLOAD_MB=60
INFINITETALK_FORCE_OFFLOAD=true
INFINITETALK_MAX_FRAME=131
```

Optional direct test mode:

```env
INFINITETALK_DIRECT_BASE_URL=http://your-direct-worker-url
```

## Output Normalization

The RunPod template can return:

```json
{
  "output": {
    "video": "base64..."
  }
}
```

Normalize that into:

```json
{
  "output": {
    "ok": true,
    "result": {
      "base64": "base64...",
      "mime_type": "video/mp4",
      "filename": "infinitetalk.mp4"
    }
  }
}
```

This makes the frontend simpler.

