#!/bin/bash
# encode.sh <face frames> <tunnel frames> <wide|tall> : the two shots -> one film, assets/dream/fall-<shape>.mp4 and .webm, and the still it starts from
# 46 frames of the face, 6 of them mixed into the 71 of the shaft (all light by then) = 111 at 24 a second.
set -e; cd "$(dirname "$0")/../../.."; f=$1; t=$2; s=$3; o=assets/dream; size=1280:720; [ "$s" = tall ] && size=540:960; tmp=$(mktemp -d)
# all 46 face frames rendered = used as they are; every other one (a draft) = the ones between are worked out, which tears in the fast push
i=0; for p in $(ls "$f"/f-*.png); do ln -s "$(realpath "$p")" "$tmp/$(printf %03d $i).png"; i=$((i + 1)); done
if [ $i -ge 46 ]; then ffmpeg -loglevel error -y -framerate 24 -i "$tmp/%03d.png" -frames:v 46 -c:v ffv1 "$tmp/f.mkv"
else ffmpeg -loglevel error -y -framerate 12 -i "$tmp/%03d.png" -vf "tpad=stop_mode=clone:stop_duration=0.2,minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1" -frames:v 46 -c:v ffv1 "$tmp/f.mkv"; fi
ffmpeg -loglevel error -y -i "$tmp/f.mkv" -framerate 24 -i "$t/t-%03d.png" -filter_complex "[0]fps=24,scale=$size:flags=lanczos,setsar=1,format=yuv444p,settb=1/24[a];[1]scale=$size:flags=lanczos,setsar=1,format=yuv444p,trim=end_frame=71,settb=1/24[b];[a][b]xfade=transition=fade:duration=0.25:offset=1.666667,noise=alls=6:allf=t,format=yuv420p" -frames:v 111 -c:v ffv1 "$tmp/a.mkv"
ffmpeg -loglevel error -y -i "$tmp/a.mkv" -c:v libx264 -preset veryslow -crf ${CRF:-27} -profile:v high -movflags +faststart -an $o/fall-$s.mp4
ffmpeg -loglevel error -y -i "$tmp/a.mkv" -c:v libvpx-vp9 -crf ${VCRF:-42} -b:v 0 -row-mt 1 -an $o/fall-$s.webm
ffmpeg -loglevel error -y -i "$f/f-000.png" -vf scale=$size -c:v libwebp -quality 88 $o/asleep-$s.webp; rm -r "$tmp"; ls -la $o/*-$s.* | awk '{print $5, $9}'
