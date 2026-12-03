#!/bin/sh
# Generate the 8 shots of the FISSURE film via the RunComfy CLI.
# One-time setup on any computer with Node:
#   npm i -g @runcomfy/cli && runcomfy login     (or export RUNCOMFY_TOKEN=...)
# Then:
#   bash scripts/generate-video.sh               # 8 clips into ./out/shot1..shot8
#
# Default model: HappyHorse 1.0 (best native audio, 15 s per clip).
# Switch with MODEL, e.g. the stronger multi-shot identity of Kling:
#   MODEL=kling/kling-3.0/pro/text-to-video bash scripts/generate-video.sh
#
# Each clip costs RunComfy credits on YOUR account. Regenerate a single shot by
# running its JSON alone; do not edit the prompt text between regenerations or
# the characters change.
set -e

MODEL="${MODEL:-happyhorse/happyhorse-1-0/text-to-video}"
OUT="${OUT:-./out}"

if ! command -v runcomfy >/dev/null 2>&1; then
  echo "runcomfy CLI not found. Install it first:  npm i -g @runcomfy/cli"
  echo "Then sign in:  runcomfy login   (or export RUNCOMFY_TOKEN=...)"
  exit 1
fi

mkdir -p "$OUT"

n=0
for f in scripts/prompts/shot1.json scripts/prompts/shot2.json \
         scripts/prompts/shot3.json scripts/prompts/shot4.json \
         scripts/prompts/shot5.json scripts/prompts/shot6.json \
         scripts/prompts/shot7.json scripts/prompts/shot8.json; do
  n=$((n + 1))
  echo "== shot $n / 8  ($f, model $MODEL)"
  runcomfy run "$MODEL" --input "$(cat "$f")" --output-dir "$OUT/shot$n"
done

echo
echo "All 8 shots are in $OUT/shot1 .. $OUT/shot8."
echo "Stitch them in order (CapCut / iMovie / ffmpeg concat) for the 2:00 film."
