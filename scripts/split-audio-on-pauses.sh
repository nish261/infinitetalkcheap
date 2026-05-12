#!/usr/bin/env bash
set -euo pipefail

INPUT="${1:?Usage: scripts/split-audio-on-pauses.sh input.mp3 output_dir}"
OUTDIR="${2:?Usage: scripts/split-audio-on-pauses.sh input.mp3 output_dir}"

mkdir -p "$OUTDIR"

ffmpeg -y -i "$INPUT" -t 60 -ar 16000 -ac 1 "$OUTDIR/first60.wav"

ffmpeg -hide_banner -nostats \
  -i "$OUTDIR/first60.wav" \
  -af silencedetect=noise=-35dB:d=0.25 \
  -f null - 2> "$OUTDIR/silence.log" || true

echo "Silence points:"
grep -E "silence_(start|end)" "$OUTDIR/silence.log" || true

cat <<'EOF'

Pick chunk boundaries at the midpoint of useful silence ranges.
Example:
  silence_start: 17.58
  silence_end: 18.10
  boundary: 17.85

Then create chunks with ffmpeg:
  ffmpeg -y -i input.mp3 -ss 0 -t 17.85 -ar 16000 -ac 1 chunk_00.wav
EOF

