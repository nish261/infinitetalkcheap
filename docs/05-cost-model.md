# 05. Cost Model

Costs depend on:

- GPU hourly price
- number of workers
- render duration
- resolution
- sample steps
- whether workers are kept warm

## Observed Worker Price

Measured worker price:

```text
$0.77/hr per worker
```

That equals:

```text
$0.0128/min
$0.000214/sec
```

Idle cost:

```text
workersMin=0, workersMax=0 -> $0/hr
```

Warm one worker:

```text
workersMin=1, workersMax=1 -> about $18.48/day
```

## Measured Benchmarks

### 2 Second 512x512 Smoke Test

```text
duration: 2s
resolution: 512x512
steps: 6
render time: about 84-89s
cost: about $0.02
```

### 10 Second 720x720, Two 5s Chunks

```text
chunk duration: about 5s each
resolution: 720x720
workers: 2
render time: about 343-349s per chunk
wall time after workers active: about 6 min
cost estimate: about $0.18-$0.25
```

### 60 Second 720x720, Four Pause Chunks

Chunks:

```text
17.85s
17.00s
14.30s
10.85s
```

Render times:

```text
chunk 0: 1108s
chunk 1: 1041s
chunk 2: 787s
chunk 3: 667s
```

RunPod did not allocate all 4 workers instantly, so wall-clock was longer than
perfect parallelism.

Cost estimate:

```text
about $1.00-$1.40
```

## Simple Runtime Estimate

Baseline:

```text
84.478 seconds for 2s at 512x512 and 6 steps
```

Formula:

```text
estimated_runtime_seconds =
  84.478
  * (target_video_seconds / 2)
  * ((target_width * target_height) / (512 * 512))
  * (target_steps / 6)
```

This is only a rough estimate. Longer chunks can behave non-linearly.

## Workers And Speed

More workers do not speed up one render.

More workers only help if you split a video into chunks.

Example:

```text
1 video, 1 chunk, 4 workers -> still uses 1 worker
1 video, 4 chunks, 4 workers -> can run 4 chunks in parallel
```

RunPod may throttle allocation, so `workersMax=4` does not guarantee all 4 start
immediately.

## GPU Upgrade Break-Even

If a GPU costs 4x more per hour, it needs to render more than 4x faster to be
cheaper per completed video.

Use this formula:

```text
required_speedup = new_gpu_hourly_price / current_gpu_hourly_price
```

With current observed `$0.77/hr`:

```text
$1.22/hr GPU -> needs 1.58x speedup
$1.90/hr GPU -> needs 2.47x speedup
$2.72/hr GPU -> needs 3.53x speedup
$4.18/hr GPU -> needs 5.43x speedup
```

Recommendation:

- Start cheap.
- Benchmark one stronger GPU.
- Compare cost per completed video, not just speed.

