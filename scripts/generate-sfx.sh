#!/usr/bin/env bash
set -euo pipefail
OUT="public/assets/audio/sfx"
mkdir -p "$OUT"

gen() {
  local name="$1"
  local filter="$2"
  ffmpeg -y -f lavfi -i "$filter" -c:a libopus -b:a 96k "$OUT/${name}.ogg" -loglevel error
}

gen shoot "sine=frequency=640:duration=0.08,afade=t=out:st=0.04:d=0.04"
gen pop "sine=frequency=380:duration=0.12,afade=t=out:st=0.06:d=0.06"
gen combo "sine=frequency=740:duration=0.14,afade=t=out:st=0.06:d=0.08"
gen bomb "anoisesrc=d=0.35:c=pink,afade=t=out:st=0.2:d=0.15,volume=0.4"
gen roundEnd "sine=frequency=440:duration=0.2,afade=t=out:st=0.1:d=0.1"
gen tap "sine=frequency=1200:duration=0.04,afade=t=out:st=0.02:d=0.02"

echo "SFX OGG em $OUT"