#!/bin/bash
# id clip start frames rotate
cut() { id=$1; c=$2; ss=$3; n=$4; rot=$5
  vf="fps=30"; [ "$rot" = 1 ] && vf="transpose=2,$vf"
  vf="$vf,scale=1080:-2:flags=lanczos,hqdn3d=1.5:1.5:4:4,unsharp=5:5:0.6:5:5:0.0"
  ffmpeg -v error -y -ss $ss -i raw/clip$c.mp4 -frames:v $n -vf "$vf" -an -c:v libx264 -preset slow -crf 20 -g 15 -pix_fmt yuv420p -movflags +faststart public/media/$id.mp4
  echo "$id $(ffprobe -v error -count_frames -show_entries stream=nb_read_frames,width,height -of csv=p=0 public/media/$id.mp4)"
}
cut h1 01 21.0 18 1 & cut h2 03 30.0 18 0 & cut h3 05 14.0 18 0 & cut h4 02 20.0 18 0 & wait
cut h5 06 32.0 36 0 & cut s02 04 8.0 108 0 & cut s03 01 9.75 63 1 & cut s04 01 14.0 48 1 & wait
cut s05 01 15.7 54 1 & cut s06 02 15.0 108 0 & cut s07 02 4.0 72 0 & cut s08 03 0.0 144 0 & wait
cut s09 03 13.0 108 0 & cut s10 04 0.0 144 0 & cut s11 05 4.0 180 0 & cut s12 06 14.0 162 0 & wait
cut s13 06 27.0 144 0 & cut s14 07 0.0 144 0 & cut s15 01 18.55 36 1 & cut s16 07 9.0 180 0 & wait
