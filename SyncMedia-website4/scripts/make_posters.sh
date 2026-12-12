#!/bin/sh
# Make a small still image (poster) for every ad video, shown while the video loads.
# Needs ffmpeg. Run after adding new videos:  sh SyncMedia-website4/scripts/make_posters.sh
set -e
SITE="$(cd "$(dirname "$0")/.." && pwd)"
mkdir -p "$SITE/posters"
for v in "$SITE"/videos/*.mp4; do
  out="$SITE/posters/$(basename "$v" .mp4).jpg"
  [ -f "$out" ] && continue
  # frame at 1s (or the first frame for very short clips), 640px wide
  ffmpeg -v error -y -ss 1 -i "$v" -frames:v 1 -vf "scale=640:-2" -q:v 5 "$out" \
    || ffmpeg -v error -y -i "$v" -frames:v 1 -vf "scale=640:-2" -q:v 5 "$out"
  [ -s "$out" ] || ffmpeg -v error -y -i "$v" -frames:v 1 -vf "scale=640:-2" -q:v 5 "$out"
  echo "poster: $(basename "$out")"
done
