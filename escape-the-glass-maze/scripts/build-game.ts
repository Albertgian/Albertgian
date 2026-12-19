// Bundles the playable game into one self-contained HTML file (flags, fonts,
// physics, renderer and audio synthesis embedded; works offline).
import * as fs from "fs";
import * as path from "path";
import { build } from "esbuild";
import { loadConfig, ROOT } from "../src/config";

(async () => {
  const cfg = loadConfig();
  const b64 = (f: string) => fs.readFileSync(path.join(ROOT, f)).toString("base64");
  const flags: Record<string, { lo: string; hi: string; rect: string }> = {};
  for (const [code] of cfg.countries) {
    flags[code] = {
      lo: `data:image/png;base64,${b64(`assets/flags/${code}_96.png`)}`,
      hi: `data:image/png;base64,${b64(`assets/flags/${code}_256.png`)}`,
      rect: `data:image/png;base64,${b64(`assets/flags/${code}_4x3_small.png`)}`,
    };
  }
  const colors = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/flags/colors.json"), "utf8"));
  const res = await build({
    entryPoints: [path.join(ROOT, "game/main.ts")],
    bundle: true, minify: true, format: "iife", target: "es2020", write: false,
    define: { __CONFIG__: JSON.stringify(cfg), __FLAGS__: JSON.stringify(flags), __COLORS__: JSON.stringify(colors) },
  });
  const js = res.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
  const html = fs.readFileSync(path.join(ROOT, "game/index.html"), "utf8")
    .replace("__FONT_BLACK__", b64("assets/fonts/subset/Inter-Black.woff2"))
    .replace("__FONT_XB__", b64("assets/fonts/subset/Inter-ExtraBold.woff2"))
    .replace("__SCRIPT__", () => js);
  fs.mkdirSync(path.join(ROOT, "dist"), { recursive: true });
  const out = path.join(ROOT, "dist/Escape_The_Glass_Maze_Game.html");
  fs.writeFileSync(out, html);
  console.log(`${out} (${(html.length / 1024).toFixed(0)} KB)`);
})();
