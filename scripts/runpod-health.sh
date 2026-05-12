#!/usr/bin/env bash
set -euo pipefail

: "${RUNPOD_API_KEY:?Set RUNPOD_API_KEY}"
: "${RUNPOD_ENDPOINT_ID:?Set RUNPOD_ENDPOINT_ID}"

curl -sS \
  -H "Authorization: Bearer $RUNPOD_API_KEY" \
  "https://api.runpod.ai/v2/$RUNPOD_ENDPOINT_ID/health" |
  jq

