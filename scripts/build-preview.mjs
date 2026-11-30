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

// lighter preview proxies (720p wide) so the page loads fast
for (const f of readdirSync(path.join(root, "public/media"))) {
  execFileSync("ffmpeg", [
    "-v", "error", "-y", "-i", path.join(root, "public/media", f),
    "-vf", "scale=720:-2", "-c:v", "libx264", "-preset", "medium", "-crf", "25",
    "-g", "10", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an",
    path.join(out, "media", f),
  ]);
}
cpSync(path.join(root, "public/audio"), path.join(out, "audio"), { recursive: true });
cpSync(path.join(root, "public/grain"), path.join(out, "grain"), { recursive: true });
copyFileSync(path.join(root, "scripts/preview.html"), path.join(out, "index.html"));
console.log("preview built ->", out);
