# Penang reel (Remotion)

75s 9:16 drone reel of Penang for TikTok / Instagram Reels, built in Remotion.

## Setup
1. Download the 7 source clips from the Drive folder into `raw/` as `clip01.mp4` … `clip07.mp4` (in time order).
2. `npm install`
3. `python3 scripts/cut_footage.py` cuts the shots listed in `src/timeline.json` into one sharpened stream, `public/media/footage.mp4`.
4. `python3 scripts/synth_audio.py` regenerates the original music bed and SFX (already committed in `public/audio/`).

## Use
- `npm run studio` opens Remotion Studio to tweak props (safe-zone overlay, grade, music/SFX volume).
- `npm run preview:build` builds the browser preview into `dist/preview/`.
- `npm run render` renders the final MP4 to `out/penang-reel.mp4`.

## Layout
- Safe zone: top 220px, bottom 420px, right 140px kept clear (TikTok + IG UI).
- Edit list and chapter timing: `src/timeline.json`. Captions and SFX cues: `src/Graphics.tsx`, `src/PenangReel.tsx`.
