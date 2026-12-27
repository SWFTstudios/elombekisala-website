#!/bin/bash
# encode.sh <frames folder> <scene> [crf] : rendered frames -> assets/films/<scene>.mp4, .webm and .webp (the last frame)
# Service shots: 16, 31, 46, 61 or 91 frames (91 = every frame rendered, for fast motion), the rest worked out between them, there and back = a loop of about 7 seconds that starts and ends on the still.
# The street (city): 25 frames, one between each two, one way, with a keyframe every third frame so scrolling can wind it.
set -e; cd "$(dirname "$0")/../.."; in=$1; s=$2; q=${3:-26}; t=$(mktemp -d); mkdir -p assets/films; i=0
for f in $(ls "$in"/$s-*.png); do n=$(basename "$f" .png); n=$((10#${n##*-})); if [ "$s" != city ] || ((n % 2 == 0)) || ((n == 47)); then ln -s "$(realpath "$f")" "$t/$(printf %03d $i).png"; i=$((i + 1)); fi; done
last="$(ls "$in"/$s-*.png | tail -1)"; mi="mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1"; key=72
if [ "$s" = city ]; then key=3; ffmpeg -loglevel error -y -framerate 12 -i "$t/%03d.png" -vf "minterpolate=fps=24:$mi,noise=alls=4:allf=t,format=yuv420p" -c:v ffv1 "$t/a.mkv"
else ffmpeg -loglevel error -y -framerate $(((i - 1) * 24 / 90)) -i "$t/%03d.png" -vf "tpad=stop_mode=clone:stop_duration=0.5,minterpolate=fps=24:$mi,trim=end_frame=91,setpts=PTS-STARTPTS" -c:v ffv1 "$t/f.mkv"
  ffmpeg -loglevel error -y -i "$t/f.mkv" -filter_complex "split[a][b];[a]reverse[r];[r][b]concat,noise=alls=4:allf=t,format=yuv420p" -c:v ffv1 "$t/a.mkv"; fi
ffmpeg -loglevel error -y -i "$t/a.mkv" -c:v libx264 -preset veryslow -crf $q -g $key -profile:v high -movflags +faststart -an assets/films/$s.mp4 &
ffmpeg -loglevel error -y -i "$t/a.mkv" -c:v libvpx-vp9 -crf $((q + 16)) -b:v 0 -g $key -row-mt 1 -an assets/films/$s.webm; wait
ffmpeg -loglevel error -y -i "$last" -c:v libwebp -quality 82 assets/films/$s.webp; rm -r "$t"; ls -la assets/films/$s.* | awk '{print $5, $9}'
