#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
OUT_DIR="$ROOT_DIR/audio"
mkdir -p "$OUT_DIR"

declare -A TRACKS=(
  ["droughtbreak"]="Drought Break CN_padded.wav"
  ["ghastwail"]="Ghastwail_padded.wav"
  ["leaffall"]="Leaffall.wav"
  ["darktime"]="darktime_padded.wav"
  ["burrowdown"]="Burrowdown_master_padded.wav"
  ["aftermath"]="Aftermath CN_padded.wav"
)

declare -A RATIOS=(
  ["16"]="0.5"
  ["33"]="1.0"
  ["45"]="1.35"
)

for slug in "${!TRACKS[@]}"; do
  src="$ROOT_DIR/${TRACKS[$slug]}"
  if [[ ! -f "$src" ]]; then
    echo "Missing master: $src" >&2
    exit 1
  fi

  for rpm in 16 33 45; do
    ratio="${RATIOS[$rpm]}"

    # Digital: clean turntable pitch/speed
    out_dig="$OUT_DIR/${slug}-digital-${rpm}.mp3"
    ffmpeg -y -v error -i "$src" \
      -af "asetrate=44100*${ratio},aresample=44100" \
      -c:a libmp3lame -b:a 192k "$out_dig"

    # Analog: turntable pitch/speed + warm tape/vinyl rolloff
    out_ana="$OUT_DIR/${slug}-analog-${rpm}.mp3"
    ffmpeg -y -v error -i "$src" \
      -af "asetrate=44100*${ratio},aresample=44100,highpass=f=35,lowpass=f=11000,acompressor=threshold=-18dB:ratio=2.5:attack=15:release=180" \
      -c:a libmp3lame -b:a 192k "$out_ana"

    echo "Rendered ${slug} @ ${rpm} RPM (digital + analog)"
  done
done

echo "Done! All 36 MP3 variants rendered to $OUT_DIR"
