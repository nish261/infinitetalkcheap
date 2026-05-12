#!/usr/bin/env bash
set -euo pipefail

: "${RUNPOD_API_KEY:?Set RUNPOD_API_KEY}"
: "${RUNPOD_ENDPOINT_ID:?Set RUNPOD_ENDPOINT_ID}"

MIN_WORKERS="${1:?Usage: scripts/runpod-scale.sh MIN_WORKERS MAX_WORKERS}"
MAX_WORKERS="${2:?Usage: scripts/runpod-scale.sh MIN_WORKERS MAX_WORKERS}"

curl -sS -X PATCH \
  -H "Authorization: Bearer $RUNPOD_API_KEY" \
  -H "Content-Type: application/json" \
  --data "{\"workersMin\":$MIN_WORKERS,\"workersMax\":$MAX_WORKERS}" \
  "https://rest.runpod.io/v1/endpoints/$RUNPOD_ENDPOINT_ID" |
  jq '{workersMin, workersMax, version}'

