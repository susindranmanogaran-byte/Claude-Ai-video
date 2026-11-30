import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate } from "remotion";
import { z } from "zod";
import timeline from "./timeline.json";
import { Flash, Footage, Grain } from "./Footage";
import {
  CAPTIONS,
  CaptionLine,
  ChapterTag,
  Creator,
  Hook,
  Hud,
  Outro,
  Progress,
  SafeZoneOverlay,
  TitleCard,
} from "./Graphics";
import { asset } from "./theme";

export const reelSchema = z.object({
  showSafeZone: z.boolean(),
  grade: z.boolean(),
  musicVolume: z.number().min(0).max(1),
  sfxVolume: z.number().min(0).max(1),
});
export type ReelProps = z.infer<typeof reelSchema>;

export const defaultReelProps: ReelProps = {
  showSafeZone: false,
  grade: true,
  musicVolume: 0.6,
  sfxVolume: 0.85,
};

type Sfx = { at: number; file: string; vol: number };

/** Length of each SFX file in frames, so audio tags unmount as soon as they finish. */
const SFX_LEN: Record<string, number> = {
  sfx_tick: 6,
  sfx_pop: 8,
  sfx_glitch: 8,
  sfx_shutter: 10,
  sfx_whoosh: 18,
  sfx_whoosh_rev: 16,
  sfx_shimmer: 50,
  sfx_impact: 80,
  sfx_riser: 110,
};

const chapterFroms = timeline.chapters.map((c) => c.from);

/** Every sound effect, frame-accurate against the cut list. */
const SFX: Sfx[] = [
  // hook: riser into the drop, ticks on each word, swish on each hook cut
  { at: 0, file: "sfx_riser", vol: 0.55 },
  { at: 3, file: "sfx_tick", vol: 0.8 },
  { at: 12, file: "sfx_tick", vol: 0.8 },
  { at: 21, file: "sfx_tick", vol: 0.8 },
  { at: 16, file: "sfx_whoosh", vol: 0.35 },
  { at: 34, file: "sfx_whoosh", vol: 0.35 },
  { at: 52, file: "sfx_whoosh", vol: 0.35 },
  { at: 72, file: "sfx_glitch", vol: 0.7 },
  { at: 72, file: "sfx_impact", vol: 0.45 },
  { at: 84, file: "sfx_pop", vol: 0.5 },
  { at: 96, file: "sfx_whoosh_rev", vol: 0.6 },
  // drop / title card
  { at: 108, file: "sfx_impact", vol: 1 },
  { at: 120, file: "sfx_shimmer", vol: 0.5 },
  { at: 124, file: "sfx_pop", vol: 0.45 },
  ...Array.from({ length: 6 }, (_, i) => ({ at: 126 + i * 4, file: "sfx_tick", vol: 0.25 })),
  // chapter whips
  ...chapterFroms.flatMap((at) => [
    { at: at - 8, file: "sfx_whoosh", vol: 0.75 },
    { at: at + 2, file: "sfx_pop", vol: 0.35 },
  ]),
  // caption pops
  ...CAPTIONS.map((c) => ({ at: c.from, file: "sfx_tick", vol: 0.35 })),
  // creator shot: camera shutter + flash
  { at: 1584, file: "sfx_shutter", vol: 0.9 },
  // outro
  { at: 1612, file: "sfx_whoosh_rev", vol: 0.6 },
  { at: 1620, file: "sfx_impact", vol: 0.9 },
  { at: 1650, file: "sfx_shimmer", vol: 0.45 },
  { at: 1652, file: "sfx_pop", vol: 0.45 },
];

export const PenangReel: React.FC<ReelProps> = ({ showSafeZone, grade, musicVolume, sfxVolume }) => {
  const chapterEnds = [...chapterFroms.slice(1), 1584];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Footage grade={grade} />
      {grade ? <Grain /> : null}

      <Hud />
      <Progress />

      <Sequence from={0} durationInFrames={108} name="Hook">
        <Hook />
      </Sequence>
      <Sequence from={108} durationInFrames={108} name="Title card">
        <TitleCard dur={108} />
      </Sequence>
      <Sequence from={108} durationInFrames={8} name="Drop flash">
        <Flash peak={0.9} len={8} />
      </Sequence>

      {timeline.chapters.map((c, i) => (
        <Sequence key={c.num} from={c.from} durationInFrames={chapterEnds[i] - c.from} name={`Chapter ${c.num}`}>
          <ChapterTag num={c.num} title={c.title} dur={chapterEnds[i] - c.from} />
        </Sequence>
      ))}

      {CAPTIONS.map((c) => (
        <Sequence key={c.from} from={c.from} durationInFrames={c.to - c.from} name={`Caption: ${c.text}`}>
          <CaptionLine c={c} />
        </Sequence>
      ))}

      <Sequence from={1584} durationInFrames={36} name="Creator">
        <Creator dur={36} />
      </Sequence>
      <Sequence from={1584} durationInFrames={6} name="Shutter flash">
        <Flash peak={1} len={6} />
      </Sequence>
      <Sequence from={1620} durationInFrames={180} name="Outro">
        <Outro dur={180} />
      </Sequence>
      <Sequence from={1620} durationInFrames={8} name="Outro flash">
        <Flash peak={0.8} len={8} />
      </Sequence>

      {/* ---------------- audio ---------------- */}
      <Audio
        src={asset("audio/music.mp3")}
        volume={(f) => musicVolume * interpolate(f, [1584, 1590, 1614, 1620], [1, 0.55, 0.55, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })}
      />
      {SFX.map((s, i) => (
        <Sequence key={i} from={s.at} durationInFrames={SFX_LEN[s.file]} name={`sfx ${s.file}`} layout="none">
          <Audio src={asset(`audio/${s.file}.mp3`)} volume={s.vol * sfxVolume} />
        </Sequence>
      ))}

      {showSafeZone ? <SafeZoneOverlay /> : null}
    </AbsoluteFill>
  );
};
