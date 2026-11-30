import { staticFile } from "remotion";
import "@fontsource/anton/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/inter/latin-800.css";
import "@fontsource/playfair-display/latin-400-italic.css";

/** Resolves a file in /public. The browser preview sets window.__ASSET_BASE__. */
export const asset = (p: string): string => {
  const base =
    typeof window !== "undefined"
      ? (window as unknown as { __ASSET_BASE__?: string }).__ASSET_BASE__
      : undefined;
  return base !== undefined ? base + p : staticFile(p);
};

export const W = 1080;
export const H = 1920;

/**
 * Safe zone shared by TikTok + Instagram Reels (1080x1920):
 * - top 220px: status bar / "Following | For You" / Reels header
 * - bottom 420px: caption, username, sound, nav bar
 * - right 140px: like / comment / share rail (TikTok is widest)
 * - left 60px: breathing room
 */
export const SAFE = { top: 220, bottom: 420, left: 60, right: 140 };
export const SAFE_BOX = {
  x: SAFE.left,
  y: SAFE.top,
  w: W - SAFE.left - SAFE.right,
  h: H - SAFE.top - SAFE.bottom,
};

// The footage window (4:3) sits inside the safe band so nothing important is covered.
export const WIN = { x: 0, y: 470, w: 1080, h: 810 };

export const C = {
  gold: "#FFC66E",
  teal: "#7FE3D6",
  ink: "#0A0F12",
  white: "#F7F4EE",
};

export const F = {
  display: "Anton, Impact, sans-serif",
  body: "Inter, Helvetica, Arial, sans-serif",
  serif: "'Playfair Display', Georgia, serif",
};
