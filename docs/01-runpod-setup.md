# 01. RunPod Setup

This is the working RunPod Serverless setup.

## 1. Create A Serverless Endpoint

In RunPod:

1. Go to Serverless.
2. Create a new endpoint.
3. Use a custom template.
4. Set the endpoint to GPU.
5. Start with:

```text
workersMin: 0
workersMax: 1
gpuCount: 1
containerDiskInGb: 80
```

Keep `workersMin=0` when idle. That is what keeps cost at `$0/hr`.

## 2. Use The Working Image

Use this image:

```text
ghcr.io/nish261/infintwetalkjfign/infinitetalk-runpod:4371d55
```

This image is the known booting image. Later images had startup problems on
RunPod in this setup, so the production workaround was to keep this image and
patch the workflow at container startup.

## 3. GPU Type Guidance

For InfiniteTalk, avoid small VRAM GPUs unless you are intentionally testing.

Recommended pool:

```text
NVIDIA RTX 6000 Ada Generation
NVIDIA L40
NVIDIA L40S
NVIDIA A40
NVIDIA RTX A6000
NVIDIA A100 80GB PCIe
NVIDIA A100-SXM4-80GB
NVIDIA H100 PCIe
NVIDIA H100 80GB HBM3
NVIDIA H100 NVL
```

The measured cheap worker was `$0.77/hr`. Larger GPUs may finish faster, but
they only reduce cost if they are faster by more than their hourly price
increase.

## 4. Critical Runtime Patch

The template workflows originally used:

```json
"attention_mode": "sageattn"
```

That failed with:

```text
CUDA error: no kernel image is available for execution on the device
```

Patch workflows to:

```json
"attention_mode": "sdpa"
```

Also make sure `VHS_VideoCombine` has:

```json
"save_output": true
```

## 5. Template Entrypoint Patch

Use this style of RunPod template override:

```json
{
  "dockerEntrypoint": ["bash", "-lc"],
  "dockerStartCmd": [
    "python3 - <<'PY'\nimport json\nfrom pathlib import Path\n\ndef rewrite_attention(obj):\n    if isinstance(obj, dict):\n        for key, value in obj.items():\n            if key == 'attention_mode' and value == 'sageattn':\n                obj[key] = 'sdpa'\n            else:\n                rewrite_attention(value)\n    elif isinstance(obj, list):\n        for item in obj:\n            rewrite_attention(item)\n\nfor path in ['/I2V_single.json', '/I2V_multi.json', '/V2V_single.json', '/V2V_multi.json']:\n    p = Path(path)\n    if not p.exists():\n        print(f'Workflow missing: {path}')\n        continue\n    workflow = json.loads(p.read_text())\n    rewrite_attention(workflow)\n    for node in workflow.values():\n        if isinstance(node, dict) and node.get('class_type') == 'VHS_VideoCombine':\n            node.setdefault('inputs', {})['save_output'] = True\n            node.setdefault('inputs', {})['filename_prefix'] = 'WanVideo2_1_InfiniteTalk'\n    p.write_text(json.dumps(workflow))\nprint('Patched workflows: attention_mode=sdpa, save_output=true')\nPY\npython /ComfyUI/main.py --listen &\nwait_count=0\nwhile [ $wait_count -lt 180 ]; do\n  if curl -s http://127.0.0.1:8188/ > /dev/null 2>&1; then\n    echo 'ComfyUI is ready without sage attention'\n    break\n  fi\n  sleep 2\n  wait_count=$((wait_count + 2))\ndone\nif [ $wait_count -ge 180 ]; then\n  echo 'ComfyUI failed to start within 180 seconds'\n  exit 1\nfi\nexec python handler.py"
  ]
}
```

Notes:

- We intentionally start ComfyUI without `--use-sage-attention`.
- We patch workflow JSON before the handler starts.
- We keep the endpoint off after tests.

## 6. Scale Endpoint On And Off

Turn on one worker:

```bash
export RUNPOD_API_KEY="your_key"
export RUNPOD_ENDPOINT_ID="your_endpoint_id"

curl -sS -X PATCH \
  -H "Authorization: Bearer $RUNPOD_API_KEY" \
  -H "Content-Type: application/json" \
  --data '{"workersMin":1,"workersMax":1}' \
  "https://rest.runpod.io/v1/endpoints/$RUNPOD_ENDPOINT_ID"
```

Turn off workers:

```bash
curl -sS -X PATCH \
  -H "Authorization: Bearer $RUNPOD_API_KEY" \
  -H "Content-Type: application/json" \
  --data '{"workersMin":0,"workersMax":0}' \
  "https://rest.runpod.io/v1/endpoints/$RUNPOD_ENDPOINT_ID"
```

Check health:

```bash
curl -sS \
  -H "Authorization: Bearer $RUNPOD_API_KEY" \
  "https://api.runpod.ai/v2/$RUNPOD_ENDPOINT_ID/health"
```

