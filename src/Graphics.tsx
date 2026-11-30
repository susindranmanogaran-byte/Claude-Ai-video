import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import timeline from "./timeline.json";
import { C, F, H, SAFE, W, WIN } from "./theme";

const out = Easing.out(Easing.cubic);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const shadow = "0 6px 30px rgba(0,0,0,0.55), 0 2px 6px rgba(0,0,0,0.5)";

const useSpring = (delay: number, damping = 14, mass = 0.6) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: f - delay, fps, config: { damping, mass, stiffness: 170 } });
};

/** Fade/slide-out helper for the last n frames of a sequence. */
const useExit = (dur: number, n = 8) => {
  const f = useCurrentFrame();
  return interpolate(f, [dur - n, dur], [1, 0], clamp);
};

/* ------------------------------------------------------------------ HOOK */
const PopWord: React.FC<{ text: string; delay: number; style?: React.CSSProperties }> = ({
  text,
  delay,
  style,
}) => {
  const s = useSpring(delay, 12);
  return (
    <span
      style={{
        display: "inline-block",
        transform: `translateY(${(1 - s) * 40}px) scale(${0.6 + 0.4 * s})`,
        opacity: Math.min(1, s * 1.5),
        marginRight: 22,
        ...style,
      }}
    >
      {text}
    </span>
  );
};

export const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const slam = interpolate(f, [72, 78], [2.4, 1], { ...clamp, easing: out });
  const slamO = interpolate(f, [72, 74], [0, 1], clamp);
  const glitch = f >= 72 && f < 80 ? (f % 2 === 0 ? 14 : -10) : 0;
  const exit = interpolate(f, [100, 108], [1, 0], clamp);
  const line1Y = interpolate(f, [72, 80], [0, -215], { ...clamp, easing: out });
  const line1S = interpolate(f, [72, 80], [1, 0.72], { ...clamp, easing: out });
  const cy = WIN.y + WIN.h / 2;
  return (
    <AbsoluteFill style={{ opacity: exit }}>
      {/* darken window a touch so type reads */}
      <div
        style={{
          position: "absolute",
          left: WIN.x,
          top: WIN.y,
          width: WIN.w,
          height: WIN.h,
          background: "radial-gradient(ellipse at center, rgba(0,0,0,0.45), rgba(0,0,0,0.1) 70%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: cy - 60,
          left: SAFE.left,
          width: W - SAFE.left - SAFE.right,
          textAlign: "center",
          fontFamily: F.body,
          fontWeight: 800,
          fontSize: 76,
          color: C.white,
          letterSpacing: 1,
          textShadow: shadow,
          textTransform: "uppercase",
          transform: `translate(40px, ${line1Y}px) scale(${line1S})`,
        }}
      >
        <PopWord text="You've" delay={3} />
        <PopWord text="never" delay={12} />
        <PopWord text="seen" delay={21} style={{ marginRight: 0 }} />
      </div>
      {f >= 72 ? (
        <div
          style={{
            position: "absolute",
            top: cy - 190,
            left: SAFE.left,
            width: W - SAFE.left - SAFE.right,
            textAlign: "center",
            transform: `translateX(40px) scale(${slam})`,
            opacity: slamO,
          }}
        >
          <div style={{ position: "relative", display: "inline-block" }}>
            {glitch !== 0 ? (
              <>
                <BigWord color="#ff3b5c" dx={glitch} opacity={0.8} />
                <BigWord color="#2ee6ff" dx={-glitch} opacity={0.8} />
              </>
            ) : null}
            <BigWord color={C.white} dx={0} opacity={1} />
          </div>
          <div
            style={{
              fontFamily: F.serif,
              fontStyle: "italic",
              fontSize: 96,
              color: C.gold,
              marginTop: -20,
              textShadow: shadow,
              opacity: interpolate(f, [84, 90], [0, 1], clamp),
              transform: `translateY(${interpolate(f, [84, 92], [24, 0], { ...clamp, easing: out })}px)`,
            }}
          >
            like this.
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const BigWord: React.FC<{ color: string; dx: number; opacity: number }> = ({ color, dx, opacity }) => (
  <div
    style={{
      position: dx === 0 ? "relative" : "absolute",
      inset: 0,
      fontFamily: F.display,
      fontSize: 260,
      lineHeight: 1,
      letterSpacing: 6,
      color,
      opacity,
      transform: `translateX(${dx}px)`,
      textShadow: dx === 0 ? shadow : "none",
      mixBlendMode: dx === 0 ? "normal" : "screen",
    }}
  >
    PENANG
  </div>
);

/* ------------------------------------------------------------- TITLE CARD */
const Pin: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size * 1.3} viewBox="0 0 24 31">
    <path
      d="M12 0C5.4 0 0 5.3 0 11.9 0 20.6 12 31 12 31s12-10.4 12-19.1C24 5.3 18.6 0 12 0z"
      fill={C.gold}
    />
    <circle cx="12" cy="12" r="4.6" fill={C.ink} />
  </svg>
);

const COORDS = "5.4141° N   100.3288° E";

export const TitleCard: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const exit = useExit(dur, 10);
  const kicker = interpolate(f, [4, 14], [0, 1], clamp);
  const reveal = interpolate(f, [8, 22], [100, 0], { ...clamp, easing: out });
  const pin = useSpring(12, 9, 0.7);
  const typed = Math.max(0, Math.floor((f - 18) * 1.4));
  const lineW = interpolate(f, [10, 30], [0, 260], { ...clamp, easing: out });
  return (
    <AbsoluteFill style={{ opacity: exit }}>
      <div style={{ position: "absolute", top: SAFE.top + 30, left: SAFE.left, width: 880 }}>
        <div
          style={{
            fontFamily: F.body,
            fontWeight: 700,
            fontSize: 30,
            letterSpacing: 10,
            color: C.gold,
            opacity: kicker,
            transform: `translateY(${(1 - kicker) * 14}px)`,
          }}
        >
          PULAU PINANG · MALAYSIA
        </div>
        <div style={{ overflow: "hidden", paddingBottom: 10 }}>
          <div
            style={{
              fontFamily: F.serif,
              fontStyle: "italic",
              fontSize: 104,
              lineHeight: 1.1,
              color: C.white,
              textShadow: shadow,
              transform: `translateY(${reveal}%)`,
            }}
          >
            Pearl of the Orient
          </div>
        </div>
        <div style={{ height: 3, width: lineW, background: C.gold, marginTop: 4 }} />
      </div>

      <div
        style={{
          position: "absolute",
          top: WIN.y + WIN.h + 50,
          left: SAFE.left,
          display: "flex",
          alignItems: "center",
          gap: 22,
        }}
      >
        <div style={{ transform: `translateY(${(1 - pin) * -60}px)`, opacity: Math.min(1, pin * 2) }}>
          <Pin size={44} />
        </div>
        <div
          style={{
            fontFamily: F.body,
            fontWeight: 500,
            fontSize: 38,
            letterSpacing: 3,
            color: C.white,
            textShadow: shadow,
            whiteSpace: "pre",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {COORDS.slice(0, typed)}
          <span style={{ opacity: f % 16 < 8 ? 1 : 0, color: C.gold }}>{typed < COORDS.length ? "▍" : ""}</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------ CHAPTER TAG */
export const ChapterTag: React.FC<{ num: string; title: string; dur: number }> = ({ num, title, dur }) => {
  const f = useCurrentFrame();
  const n = useSpring(2, 15);
  const wipe = interpolate(f, [6, 18], [0, 100], { ...clamp, easing: out });
  const line = interpolate(f, [10, 26], [0, 1], { ...clamp, easing: out });
  const exit = useExit(dur, 8);
  return (
    <div
      style={{
        position: "absolute",
        top: SAFE.top + 24,
        left: SAFE.left,
        display: "flex",
        alignItems: "flex-end",
        gap: 26,
        opacity: exit,
      }}
    >
      <div
        style={{
          fontFamily: F.display,
          fontSize: 168,
          lineHeight: 0.9,
          color: "transparent",
          WebkitTextStroke: `2.5px ${C.white}`,
          opacity: n,
          transform: `translateY(${(1 - n) * 50}px)`,
        }}
      >
        {num}
      </div>
      <div style={{ paddingBottom: 14 }}>
        <div
          style={{
            fontFamily: F.body,
            fontWeight: 700,
            fontSize: 24,
            letterSpacing: 8,
            color: C.gold,
            opacity: line,
          }}
        >
          CHAPTER {num} / 04
        </div>
        <div
          style={{
            fontFamily: F.body,
            fontWeight: 800,
            fontSize: 60,
            letterSpacing: 4,
            color: C.white,
            textShadow: shadow,
            clipPath: `inset(0 ${100 - wipe}% 0 0)`,
            whiteSpace: "nowrap",
          }}
        >
          {title}
        </div>
        <div style={{ height: 3, background: C.gold, width: 240 * line, marginTop: 6 }} />
      </div>
    </div>
  );
};

/* --------------------------------------------------------------- CAPTIONS */
export type Caption = { from: number; to: number; text: string; hi: string[] };

export const CAPTIONS: Caption[] = [
  { from: 258, to: 342, text: "Where the island meets the mainland", hi: ["island"] },
  { from: 342, to: 396, text: "Every crossing, a postcard", hi: ["postcard"] },
  { from: 402, to: 648, text: "Sea breeze. Street food. Good company.", hi: ["Street", "food."] },
  { from: 648, to: 1026, text: "From above, the island comes alive", hi: ["alive"] },
  { from: 1032, to: 1422, text: "Rainforest wrapped around the city", hi: ["Rainforest"] },
  { from: 1422, to: 1818, text: "Homes tucked into the hills", hi: ["hills"] },
  { from: 1824, to: 1998, text: "Where the city meets the sky", hi: ["sky"] },
];

export const CaptionLine: React.FC<{ c: Caption }> = ({ c }) => {
  const f = useCurrentFrame();
  const dur = c.to - c.from;
  const exit = useExit(dur, 6);
  const words = c.text.split(" ");
  const { fps } = useVideoConfig();
  return (
    <div
      style={{
        position: "absolute",
        top: WIN.y + WIN.h + 44,
        left: SAFE.left,
        width: W - SAFE.left - SAFE.right,
        fontFamily: F.body,
        fontWeight: 800,
        fontSize: 58,
        lineHeight: 1.15,
        color: C.white,
        textShadow: shadow,
        opacity: exit,
        transform: `translateY(${(1 - exit) * 16}px)`,
      }}
    >
      {words.map((w, i) => {
        const s = spring({ frame: f - i * 3, fps, config: { damping: 13, mass: 0.5, stiffness: 190 } });
        const isHi = c.hi.includes(w);
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              marginRight: 16,
              opacity: Math.min(1, s * 1.4),
              transform: `translateY(${(1 - s) * 26}px)`,
              color: isHi ? C.gold : C.white,
              fontFamily: isHi ? F.serif : F.body,
              fontStyle: isHi ? "italic" : "normal",
              fontWeight: isHi ? 400 : 800,
              fontSize: isHi ? 66 : 58,
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------ DRONE HUD */
export const Hud: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const M = timeline.markers;
  const inGroove = f >= M.titleEnd && f < M.creator;
  const beatPhase = (f % timeline.framesPerBeat) / timeline.framesPerBeat;
  const pulse = inGroove ? Math.exp(-beatPhase * 7) : 0;
  const o = interpolate(f, [M.hookEnd, M.hookEnd + 12, M.outro - 10, M.outro + 2], [0, 1, 1, 0], clamp);
  const t = Math.max(0, f - M.hookEnd);
  const tc = `${String(Math.floor(t / fps / 60)).padStart(2, "0")}:${String(Math.floor(t / fps) % 60).padStart(2, "0")}:${String(t % fps).padStart(2, "0")}`;
  const inset = 28 - pulse * 6;
  const arm = 46;
  const bw = 3;
  // right edge of HUD stays clear of the TikTok/IG action rail
  const rightEdge = W - SAFE.right - 20;
  const corner = (x: number, y: number, sx: number, sy: number) => (
    <div
      style={{
        position: "absolute",
        left: sx > 0 ? x : x - arm,
        top: sy > 0 ? y : y - arm,
        width: arm,
        height: arm,
        borderLeft: sx > 0 ? `${bw}px solid ${C.white}` : undefined,
        borderRight: sx < 0 ? `${bw}px solid ${C.white}` : undefined,
        borderTop: sy > 0 ? `${bw}px solid ${C.white}` : undefined,
        borderBottom: sy < 0 ? `${bw}px solid ${C.white}` : undefined,
        opacity: 0.85,
      }}
    />
  );
  const label: React.CSSProperties = {
    position: "absolute",
    fontFamily: F.body,
    fontWeight: 700,
    fontSize: 22,
    letterSpacing: 3,
    color: C.white,
    textShadow: "0 1px 6px rgba(0,0,0,0.7)",
    fontVariantNumeric: "tabular-nums",
  };
  const top = WIN.y + inset;
  const bot = WIN.y + WIN.h - inset;
  const left = SAFE.left - 20 + inset;
  const right = rightEdge - inset;
  return (
    <AbsoluteFill style={{ opacity: o }}>
      {corner(left, top, 1, 1)}
      {corner(right, top, -1, 1)}
      {corner(left, bot, 1, -1)}
      {corner(right, bot, -1, -1)}
      <div style={{ ...label, left: left + 64, top: top + 8 }}>
        <span style={{ color: "#ff4d4d", opacity: f % 30 < 18 ? 1 : 0.15 }}>●</span> REC
      </div>
      <div style={{ ...label, right: W - right + 64, top: top + 8 }}>{tc}</div>
      <div style={{ ...label, left: left + 64, top: bot - 34 }}>PENANG · MY</div>
      <div style={{ ...label, right: W - right + 64, top: bot - 34 }}>5.41°N 100.33°E</div>
      {/* centre crosshair */}
      <div
        style={{
          position: "absolute",
          left: (left + right) / 2 - 14,
          top: WIN.y + WIN.h / 2 - 1,
          width: 28,
          height: 2,
          background: "rgba(255,255,255,0.55)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: (left + right) / 2 - 1,
          top: WIN.y + WIN.h / 2 - 14,
          width: 2,
          height: 28,
          background: "rgba(255,255,255,0.55)",
        }}
      />
    </AbsoluteFill>
  );
};

/** Thin gold progress bar riding the top edge of the footage window. */
export const Progress: React.FC = () => {
  const f = useCurrentFrame();
  const total = timeline.durationInFrames;
  const o = interpolate(f, [timeline.markers.hookEnd, timeline.markers.hookEnd + 12], [0, 1], clamp);
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: WIN.y - 4,
        height: 4,
        width: (f / total) * W,
        background: `linear-gradient(90deg, ${C.gold}, #ffe2a8)`,
        opacity: o,
        boxShadow: `0 0 12px ${C.gold}`,
      }}
    />
  );
};

/* ------------------------------------------------------------- CREATOR */
export const Creator: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const s = useSpring(2, 14);
  const exit = useExit(dur, 4);
  return (
    <AbsoluteFill style={{ opacity: exit }}>
      <div
        style={{
          position: "absolute",
          top: WIN.y + WIN.h + 40,
          left: SAFE.left,
          transform: `translateX(${(1 - s) * -60}px)`,
          opacity: s,
        }}
      >
        <div style={{ fontFamily: F.body, fontWeight: 700, fontSize: 26, letterSpacing: 9, color: C.gold }}>
          BEHIND THE LENS
        </div>
        <div style={{ fontFamily: F.serif, fontStyle: "italic", fontSize: 84, color: C.white, textShadow: shadow }}>
          M. Susindran
        </div>
      </div>
      {/* viewfinder freeze frame border */}
      <div
        style={{
          position: "absolute",
          left: WIN.x + 18,
          top: WIN.y + 18,
          width: WIN.w - 36,
          height: WIN.h - 36,
          border: `3px solid rgba(255,255,255,${interpolate(f, [0, 3, 30], [0, 0.9, 0.5], clamp)})`,
        }}
      />
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- OUTRO */
const Bookmark: React.FC = () => (
  <svg width="40" height="50" viewBox="0 0 24 30">
    <path d="M3 2h18v26l-9-6-9 6z" fill="none" stroke={C.gold} strokeWidth="2.6" strokeLinejoin="round" />
  </svg>
);

export const Outro: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const letters = "PENANG".split("");
  const track = interpolate(f, [0, dur], [10, 34]);
  const cta = useSpring(30, 14);
  const follow = useSpring(44, 14);
  const fade = interpolate(f, [dur - 24, dur], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: SAFE.top + 6,
          left: SAFE.left,
          width: W - SAFE.left - SAFE.right,
          textAlign: "center",
          transform: "translateX(40px)",
        }}
      >
        <div style={{ display: "inline-flex", overflow: "hidden", letterSpacing: track }}>
          {letters.map((l, i) => {
            const s = spring({ frame: f - 2 - i * 3, fps, config: { damping: 15, mass: 0.6, stiffness: 160 } });
            return (
              <span
                key={i}
                style={{
                  fontFamily: F.display,
                  fontSize: 200,
                  lineHeight: 1.05,
                  color: C.white,
                  display: "inline-block",
                  transform: `translateY(${(1 - s) * 110}%)`,
                  textShadow: shadow,
                }}
              >
                {l}
              </span>
            );
          })}
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          top: WIN.y + WIN.h + 40,
          left: SAFE.left,
          width: W - SAFE.left - SAFE.right,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            opacity: cta,
            transform: `translateY(${(1 - cta) * 30}px)`,
          }}
        >
          <Bookmark />
          <div style={{ fontFamily: F.body, fontWeight: 800, fontSize: 52, color: C.white, textShadow: shadow }}>
            Save this for your <span style={{ fontFamily: F.serif, fontStyle: "italic", fontWeight: 400, color: C.gold, fontSize: 60 }}>next trip</span>
          </div>
        </div>
        <div
          style={{
            marginTop: 18,
            fontFamily: F.body,
            fontWeight: 500,
            fontSize: 34,
            letterSpacing: 2,
            color: "rgba(247,244,238,0.85)",
            opacity: follow,
            transform: `translateY(${(1 - follow) * 20}px)`,
          }}
        >
          Follow for more of Malaysia from above
        </div>
      </div>
      <AbsoluteFill style={{ background: "#000", opacity: fade }} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------- SAFE ZONE GUIDE */
export const SafeZoneOverlay: React.FC = () => {
  const zone = (style: React.CSSProperties, text: string) => (
    <div
      style={{
        position: "absolute",
        background: "rgba(255,40,80,0.28)",
        border: "2px dashed rgba(255,80,110,0.9)",
        color: "#fff",
        fontFamily: F.body,
        fontWeight: 700,
        fontSize: 24,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        ...style,
      }}
    >
      {text}
    </div>
  );
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {zone({ left: 0, top: 0, width: W, height: SAFE.top }, "TOP UI · 220px")}
      {zone({ left: 0, top: H - SAFE.bottom, width: W, height: SAFE.bottom }, "CAPTION / USERNAME / SOUND · 420px")}
      {zone(
        { left: W - SAFE.right, top: SAFE.top, width: SAFE.right, height: H - SAFE.top - SAFE.bottom },
        "ACTION RAIL",
      )}
      {zone({ left: 0, top: SAFE.top, width: SAFE.left, height: H - SAFE.top - SAFE.bottom }, "")}
    </AbsoluteFill>
  );
};
