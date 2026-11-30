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
      : chapterStarts.has(at) || s.id === "s02" || s.id === "s16"
        ? "chapter"
        : "cut";
    const placed = { id: s.id, from: at, frames: s.frames, kind };
    at += s.frames;
    return placed;
  });
})();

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
          "linear-gradient(180deg, rgba(6,52,66,0.55) 0%, rgba(6,52,66,0.15) 45%, rgba(8,40,52,0.6) 100%)",
        mixBlendMode: "soft-light",
      }}
    />
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(ellipse 70% 55% at 55% 45%, rgba(255,170,90,0.42) 0%, rgba(255,170,90,0) 70%)",
        mixBlendMode: "soft-light",
      }}
    />
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(ellipse 85% 75% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)",
      }}
    />
  </>
);

const Shot: React.FC<{ shot: PlacedShot; grade: boolean }> = ({ shot, grade }) => {
  const f = useCurrentFrame();
  const src = asset(`media/${shot.id}.mp4`);
  const p = f / shot.frames;

  // Ken Burns drift; hook shots punch in hard and settle.
  let scale =
    shot.kind === "hook"
      ? interpolate(f, [0, shot.frames], [1.22, 1.04], { easing: out })
      : interpolate(p, [0, 1], [1.02, 1.09]);
  let x = 0;
  let blur = 0;
  if (shot.kind === "chapter") {
    // whip-pan entrance with motion blur
    x = interpolate(f, [0, 9], [-220, 0], { extrapolateRight: "clamp", easing: out });
    blur = interpolate(f, [0, 9], [22, 0], { extrapolateRight: "clamp" });
  } else if (shot.kind === "cut") {
    scale *= interpolate(f, [0, 6], [1.04, 1], { extrapolateRight: "clamp", easing: out });
  }
  const filter = [grade ? GRADE_FILTER : "", blur ? `blur(${blur}px)` : ""].join(" ").trim() || undefined;

  return (
    <AbsoluteFill>
      {/* blurred, darkened full-frame backdrop of the same shot */}
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <OffthreadVideo
          src={src}
          muted
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: `scale(1.35)`,
            filter: `blur(42px) brightness(0.42) saturate(1.25)`,
          }}
        />
      </AbsoluteFill>
      {/* main footage window */}
      <div
        style={{
          position: "absolute",
          left: WIN.x,
          top: WIN.y,
          width: WIN.w,
          height: WIN.h,
          overflow: "hidden",
          boxShadow: "0 30px 80px rgba(0,0,0,0.55)",
        }}
      >
        <OffthreadVideo
          src={src}
          muted
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: `translateX(${x}px) scale(${scale})`,
            filter,
          }}
        />
        {grade ? <GradeLayers /> : null}
      </div>
    </AbsoluteFill>
  );
};

/** Animated film grain from 4 pre-baked noise tiles (cheap in both render and preview). */
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.075 }) => {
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
      {/* preload all tiles so the render never waits on a swap */}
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
  const o = interpolate(f, [0, 4, 14, 22], [0, 0.85, 0.5, 0], { extrapolateRight: "clamp" });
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
  <AbsoluteFill style={{ background: "#000" }}>
    {SHOTS.map((s) => (
      <Sequence key={s.id} from={s.from} durationInFrames={s.frames} name={`shot ${s.id}`}>
        <Shot shot={s} grade={grade} />
      </Sequence>
    ))}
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
