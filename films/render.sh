#!/bin/bash
# Renders every loop into ../video. Needs manim (0.22) and ffmpeg on the PATH.
cd "$(dirname "$0")" || exit 1
out=${OUT:-../video}; tmp=$(mktemp -d); mkdir -p "$out"
one() { # scene, file name, second to use as the still picture
    manim render papers.py "$1" --media_dir "$tmp/$1" --disable_caching --progress_bar none -v ERROR || return 1
    src=$(find "$tmp/$1" -name "$1.mp4" | head -1)
    ffmpeg -v error -y -i "$src" -an -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -movflags +faststart "$out/$2.mp4"
    ffmpeg -v error -y -ss "$3" -i "$src" -frames:v 1 -q:v 4 "$out/$2.jpg"
}
if [ $# -gt 0 ]; then one "$@"; exit; fi
one Captions captions 6 & one Sketch sketch 4.5 & one Questions questions 1.5 & one Moments moments 6 & one Anomaly anomaly 5 &
wait
rm -rf "$tmp"
