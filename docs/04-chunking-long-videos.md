# 04. Chunking Long Videos

Chunking is the main way to make longer videos finish faster, but it has visual
tradeoffs.

## Important Rule

Do not chunk by fixed time unless you do not care about visible cuts.

Bad:

```text
0-5s
5-10s
10-15s
```

This causes face/head pose resets in the middle of speech.

Better:

```text
cut at sentence endings
cut during pauses
use fewer, longer chunks
```

## Why Chunking Has Seams

The current image-to-video workflow starts every chunk from the original still
image. That means chunk 2 does not know the final face/head position from chunk
1.

So each chunk can look like a new take.

You can reduce the problem by:

- using fewer chunks
- cutting only during pauses
- keeping chunks around 10-20 seconds
- avoiding fake crossfades
- adding intentional cutaways/captions at boundaries if this becomes an ad edit

## Production Chunking Strategy

1. Take the full audio.
2. Detect silence/pause points.
3. Pick boundaries near sentence ends or pauses.
4. Keep chunks under your max render duration.
5. Render chunks in parallel.
6. Stitch with hard cuts at pauses.
7. Use the original full audio if needed.

## Example 60 Second Test

The 60 second 720p test used these pause-based chunks:

```text
0.00s-17.85s
17.85s-34.85s
34.85s-49.15s
49.15s-60.00s
```

No crossfade was used. The cuts were placed around detected pauses.

Output:

```text
duration: 60.064s
resolution: 720x720
fps: 25
codec: h264
audio: aac
size: about 39MB
```

## Silence Detection

Use FFmpeg:

```bash
ffmpeg -hide_banner -nostats \
  -i input.wav \
  -af silencedetect=noise=-35dB:d=0.25 \
  -f null - 2> silence.log
```

Good cut points are usually the midpoint between:

```text
silence_start
silence_end
```

Example:

```text
silence_start: 17.582812
silence_end: 18.106938
```

Cut near:

```text
17.85
```

## Create Chunk Audio

```bash
ffmpeg -y -i input.mp3 -ss 0    -t 17.85 -ar 16000 -ac 1 chunk_00.wav
ffmpeg -y -i input.mp3 -ss 17.85 -t 17.00 -ar 16000 -ac 1 chunk_01.wav
ffmpeg -y -i input.mp3 -ss 34.85 -t 14.30 -ar 16000 -ac 1 chunk_02.wav
ffmpeg -y -i input.mp3 -ss 49.15 -t 10.85 -ar 16000 -ac 1 chunk_03.wav
```

## Frame Count

Use roughly:

```text
max_frame = duration_seconds * 25
```

Then round to the nearest `4n+1` frame count.

Example Python:

```python
def wan_frame_count(value: int) -> int:
    value = max(5, int(value))
    remainder = value % 4
    return value if remainder == 1 else value + ((1 - remainder) % 4)
```

## Stitch Without Fake Transition

```bash
printf "file '%s'\n" chunk_00.mp4 chunk_01.mp4 chunk_02.mp4 chunk_03.mp4 > concat.txt

ffmpeg -y \
  -f concat \
  -safe 0 \
  -i concat.txt \
  -c copy \
  final_60s.mp4
```

If stream copy fails:

```bash
ffmpeg -y \
  -f concat \
  -safe 0 \
  -i concat.txt \
  -c:v libx264 \
  -crf 18 \
  -preset veryfast \
  -c:a aac \
  -movflags +faststart \
  final_60s.mp4
```

## Best Quality Option

For maximum continuity, render one full video with no chunking.

For speed, use pause-aware chunks.

For production ads, the best compromise is often:

```text
10-20 second pause-aware chunks + hard cuts + captions/cutaways at boundaries
```

