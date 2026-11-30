"""Cuts the shots in src/timeline.json from raw/clipNN.mp4 into ONE continuous
footage file (public/media/footage.mp4), upscaled with lanczos + contrast-adaptive
sharpening. One stream = no loading/stalling at cuts in the preview player.
Usage: python3 scripts/cut_footage.py [--preview]
"""
import json, os, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tl = json.load(open(os.path.join(ROOT, "src/timeline.json")))
ROTATED = {"01"}  # clip 1 was exported sideways
tmp = tempfile.mkdtemp()
parts = []
for s in tl["shots"]:
    vf = "transpose=2," if s["clip"] in ROTATED else ""
    vf += ("fps=30,hqdn3d=1.2:1.2:3:3,scale=1080:608:flags=lanczos,cas=0.75,"
           "unsharp=3:3:0.35:3:3:0,setsar=1")
    out = os.path.join(tmp, s["id"] + ".mkv")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(s["start"]),
                    "-i", os.path.join(ROOT, "raw", f"clip{s['clip']}.mp4"),
                    "-frames:v", str(s["frames"]), "-vf", vf, "-an",
                    "-c:v", "libx264", "-crf", "10", "-preset", "fast", out], check=True)
    parts.append(out)
lst = os.path.join(tmp, "list.txt")
open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
os.makedirs(os.path.join(ROOT, "public/media"), exist_ok=True)
dst = os.path.join(ROOT, "public/media/footage.mp4")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst,
                "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-tune", "film",
                "-g", "15", "-pix_fmt", "yuv420p", "-movflags", "+faststart", dst], check=True)
print("footage ->", dst)
