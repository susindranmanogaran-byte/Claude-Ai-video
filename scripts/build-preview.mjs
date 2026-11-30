// Bundles the Remotion composition into a browser preview (Remotion Player) — no render.
// Usage: node scripts/build-preview.mjs   ->  dist/preview/
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readdirSync, rmSync, copyFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const out = path.join(root, "dist/preview");
rmSync(out, { recursive: true, force: true });
mkdirSync(path.join(out, "media"), { recursive: true });

await build({
  entryPoints: [path.join(root, "scripts/preview-entry.tsx")],
  bundle: true,
  minify: true,
  format: "iife",
  outfile: path.join(out, "app.js"),
  loader: { ".woff2": "file", ".woff": "file" },
  assetNames: "fonts/[name]",
  define: { "process.env.NODE_ENV": '"production"' },
  jsx: "automatic",
});

// one continuous footage stream, 2-pass so it fits the 15MB-per-file artifact limit
const src = path.join(root, "public/media/footage.mp4");
const dst = path.join(out, "media/footage.mp4");
const common = ["-c:v", "libx264", "-preset", "slow", "-b:v", "1450k", "-maxrate", "2200k", "-bufsize", "3000k", "-g", "30", "-an"];
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", src, ...common, "-pass", "1", "-passlogfile", path.join(out, "x264"), "-f", "null", "/dev/null"]);
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", src, ...common, "-pass", "2", "-passlogfile", path.join(out, "x264"), "-pix_fmt", "yuv420p", "-movflags", "+faststart", dst]);
for (const f of readdirSync(out)) if (f.startsWith("x264")) rmSync(path.join(out, f));
cpSync(path.join(root, "public/audio"), path.join(out, "audio"), { recursive: true });
cpSync(path.join(root, "public/grain"), path.join(out, "grain"), { recursive: true });
copyFileSync(path.join(root, "scripts/preview.html"), path.join(out, "index.html"));
console.log("preview built ->", out);
