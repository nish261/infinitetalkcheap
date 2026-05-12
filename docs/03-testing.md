# 03. Testing The UGC App

Use short smoke tests before spending money on long renders.

## 1. Turn On One Worker

```bash
export RUNPOD_API_KEY="your_key"
export RUNPOD_ENDPOINT_ID="your_endpoint_id"

scripts/runpod-scale.sh 1 1
scripts/runpod-health.sh
```

Wait until health shows at least one `ready` or `idle` worker.

## 2. Create A 2 Second Test Audio

```bash
ffmpeg -f lavfi -i 'sine=frequency=440:duration=2' \
  -ar 16000 -ac 1 /tmp/infinitetalk_test_2s.wav -y
```

## 3. Submit Through Your SaaS

Example:

```bash
APP_URL="https://your-saas.com"
COOKIE="$(mktemp)"

curl -sS -c "$COOKIE" \
  -H "content-type: application/json" \
  --data '{"username":"your_user","password":"your_password"}' \
  "$APP_URL/api/auth/login"

curl -sS -b "$COOKIE" \
  -F "source=@/path/to/person.jpg;type=image/jpeg" \
  -F "audio=@/tmp/infinitetalk_test_2s.wav;type=audio/wav" \
  -F "prompt=A person is talking naturally." \
  -F "sample_steps=6" \
  -F "max_frame=131" \
  -F "force_offload=true" \
  -F "size=infinitetalk-480" \
  "$APP_URL/api/infinitetalk/run"
```

Save the returned job ID.

## 4. Poll Status

```bash
JOB_ID="returned_job_id"

curl -sS -b "$COOKIE" \
  "$APP_URL/api/infinitetalk/status?id=$JOB_ID"
```

A successful output has a non-empty:

```text
output.result.base64
```

## 5. Decode The MP4

```bash
python3 - <<'PY'
import base64, json
from pathlib import Path

status = json.loads(Path('/tmp/status.json').read_text())
video = status['output']['result']['base64']
Path('/tmp/infinitetalk-smoke.mp4').write_bytes(base64.b64decode(video))
PY

ffprobe -v error \
  -show_entries format=duration,size:stream=codec_name,width,height,r_frame_rate \
  -of json /tmp/infinitetalk-smoke.mp4
```

## Proven Smoke Test Result

Measured on the working setup:

```text
2 second 512x512 test
executionTime: about 84-89 seconds
output: valid h264 MP4 with AAC audio
```

## Always Turn Workers Off

```bash
scripts/runpod-scale.sh 0 0
scripts/runpod-health.sh
```

Confirm:

```text
running=0
ready=0
idle=0
initializing=0
```

