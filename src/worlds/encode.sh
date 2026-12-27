#!/bin/bash
# encode.sh <frames folder> <scene> [crf]  : rendered frames -> assets/films/<scene>.mp4, .webm and .webp (the last frame)
# Frames are rendered at 12 a second; the in-between ones are worked out from their motion, for 24.
set -e; cd "$(dirname "$0")/../.."; in=$1; s=$2; q=${3:-25}; t=$(mktemp -d); mkdir -p assets/films; i=0
step=2; for f in $(ls "$in"/$s-*.png); do n=$(basename "$f" .png); n=$((10#${n##*-})); if ((n % step == 0)) || [ "$f" = "$(ls "$in"/$s-*.png | tail -1)" ]; then ln -s "$(realpath "$f")" "$t/$(printf %03d $i).png"; i=$((i + 1)); fi; done
last="$(ls "$in"/$s-*.png | tail -1)"; g="noise=alls=5:allf=t,format=yuv420p"; key=48; [ "$s" = city ] && key=3
ffmpeg -loglevel error -y -framerate 12 -i "$t/%03d.png" -vf "minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,$g" -c:v ffv1 "$t/a.mkv"
ffmpeg -loglevel error -y -i "$t/a.mkv" -c:v libx264 -preset veryslow -crf $q -g $key -profile:v high -movflags +faststart -an assets/films/$s.mp4
ffmpeg -loglevel error -y -i "$t/a.mkv" -c:v libvpx-vp9 -crf $((q + 17)) -b:v 0 -g $key -row-mt 1 -an assets/films/$s.webm
ffmpeg -loglevel error -y -i "$last" -c:v libwebp -quality 80 assets/films/$s.webp; rm -r "$t"; ls -la assets/films/$s.* | awk '{print $5, $9}'
