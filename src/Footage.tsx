import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  useCurrentFrame,
} from "remotion";
import timeline from "./timeline.json";
import { C, WIN, asset } from "./theme";

export type ShotKind = "hook" | "chapter" | "cut";

export type PlacedShot = {
  id: string;
  from: number;
  frames: number;
  kind: ShotKind;
};

const chapterStarts = new Set(timeline.chapters.map((c) => c.from));

/** Absolute start frame of every shot, derived from timeline.json. */
export const SHOTS: PlacedShot[] = (() => {
  let at = 0;
  return timeline.shots.map((s) => {
    const kind: ShotKind = s.id.startsWith("h")
      ? "hook"
      : chapterStarts.has(at) || at === timeline.markers.hookEnd || at === timeline.markers.outro
        ? "chapter"
        : "cut";
    const placed = { id: s.id, from: at, frames: s.frames, kind };
    at += s.frames;
    return placed;
  });
})();

const shotAt = (f: number): PlacedShot => {
  for (let i = SHOTS.length - 1; i >= 0; i--) if (f >= SHOTS[i].from) return SHOTS[i];
  return SHOTS[0];
};

const out = Easing.out(Easing.cubic);

/**
 * Colour grade. Done in-composition (not baked) so it stays editable:
 * - lifted contrast + richer saturation, slight exposure pull for highlights
 * - teal pushed into shadows, warm amber into mids/highlights (soft-light layers)
 * - vignette to pull the eye to centre
 */
export const GRADE_FILTER = "contrast(1.14) saturate(1.2) brightness(0.97)";

const GradeLayers: React.FC = () => (
  <>
    <AbsoluteFill
      style={{
        background:
          "linear-gradient(180deg, rgba(6,52,66,0.5) 0%, rgba(6,52,66,0.12) 45%, rgba(8,40,52,0.55) 100%)",
        mixBlendMode: "soft-light",
      }}
    />
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(ellipse 70% 55% at 55% 45%, rgba(255,170,90,0.4) 0%, rgba(255,170,90,0) 70%)",
        mixBlendMode: "soft-light",
      }}
    />
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(ellipse 90% 80% at 50% 50%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.45) 100%)",
      }}
    />
  </>
);

/** Clean graded backdrop (no blurred footage behind the frame). */
const Backdrop: React.FC = () => (
  <AbsoluteFill
    style={{
      background:
        "radial-gradient(ellipse 120% 60% at 50% 45%, #10303a 0%, #08171d 55%, #04090c 100%)",
    }}
  />
);

/**
 * All footage is one continuous, pre-cut stream (public/media/footage.mp4), so the
 * player never has to load a new file at a cut. Per-shot moves are applied here.
 */
const Window: React.FC<{ grade: boolean }> = ({ grade }) => {
  const frame = useCurrentFrame();
  const shot = shotAt(frame);
  const f = frame - shot.from;
  const p = f / shot.frames;

  let scale =
    shot.kind === "hook"
      ? interpolate(f, [0, shot.frames], [1.16, 1.03], { easing: out })
      : interpolate(p, [0, 1], [1.0, 1.06]);
  let x = 0;
  if (shot.kind === "chapter") {
    x = interpolate(f, [0, 8], [-140, 0], { extrapolateRight: "clamp", easing: out });
  } else if (shot.kind === "cut") {
    scale *= interpolate(f, [0, 6], [1.03, 1], { extrapolateRight: "clamp", easing: out });
  }

  return (
    <div
      style={{
        position: "absolute",
        left: WIN.x,
        top: WIN.y,
        width: WIN.w,
        height: WIN.h,
        overflow: "hidden",
        background: "#000",
        boxShadow: "0 30px 80px rgba(0,0,0,0.6)",
      }}
    >
      <OffthreadVideo
        src={asset("media/footage.mp4")}
        muted
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `translateX(${x}px) scale(${scale})`,
          filter: grade ? GRADE_FILTER : undefined,
        }}
      />
      {grade ? <GradeLayers /> : null}
    </div>
  );
};

/** Animated film grain from 4 pre-baked noise tiles (cheap in both render and preview). */
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.06 }) => {
  const f = useCurrentFrame();
  const i = f % 4;
  const ox = (f * 73) % 256;
  const oy = (f * 151) % 256;
  return (
    <AbsoluteFill
      style={{
        backgroundImage: `url(${asset(`grain/grain${i}.png`)})`,
        backgroundPosition: `${ox}px ${oy}px`,
        mixBlendMode: "overlay",
        opacity,
        pointerEvents: "none",
      }}
    >
      <div style={{ display: "none" }}>
        {[0, 1, 2, 3].map((k) => (
          <Img key={k} src={asset(`grain/grain${k}.png`)} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** Warm light-leak sweep across the window on chapter changes. */
const LightLeak: React.FC = () => {
  const f = useCurrentFrame();
  const x = interpolate(f, [0, 22], [-60, 160], { extrapolateRight: "clamp" });
  const o = interpolate(f, [0, 4, 14, 22], [0, 0.75, 0.4, 0], { extrapolateRight: "clamp" });
  return (
    <div
      style={{
        position: "absolute",
        left: WIN.x,
        top: WIN.y,
        width: WIN.w,
        height: WIN.h,
        overflow: "hidden",
        mixBlendMode: "screen",
        opacity: o,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse 45% 90% at ${x}% 40%, rgba(255,140,60,0.9), rgba(255,90,40,0.35) 45%, rgba(0,0,0,0) 75%)`,
        }}
      />
    </div>
  );
};

/** Quick white flash for hook cuts / hits. */
export const Flash: React.FC<{ peak?: number; len?: number }> = ({ peak = 0.7, len = 5 }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, len], [peak, 0], { extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ background: C.white, opacity: o, mixBlendMode: "screen" }} />;
};

export const Footage: React.FC<{ grade: boolean }> = ({ grade }) => (
  <AbsoluteFill>
    <Backdrop />
    <Window grade={grade} />
    {SHOTS.filter((s) => s.kind === "chapter").map((s) => (
      <Sequence key={`leak-${s.id}`} from={s.from} durationInFrames={24} name="light leak">
        <LightLeak />
      </Sequence>
    ))}
    {SHOTS.filter((s) => s.kind === "hook" && s.from > 0).map((s) => (
      <Sequence key={`flash-${s.id}`} from={s.from} durationInFrames={6} name="flash">
        <Flash peak={0.55} len={4} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
