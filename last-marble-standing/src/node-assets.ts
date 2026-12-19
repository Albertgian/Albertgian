import * as fs from "fs";
import * as path from "path";
import { createCanvas, loadImage, GlobalFonts } from "@napi-rs/canvas";
import type { Assets } from "./render";
import type { EpisodeConfig } from "./physics";
import { ROOT } from "./config";

export async function loadNodeAssets(cfg: EpisodeConfig): Promise<Assets> {
  GlobalFonts.registerFromPath(path.join(ROOT, "assets/fonts/Inter-Black.otf"), "InterBlack");
  GlobalFonts.registerFromPath(path.join(ROOT, "assets/fonts/Inter-ExtraBold.otf"), "InterXB");
  const flags: Assets["flags"] = {};
  for (const [code] of cfg.countries) {
    const dir = path.join(ROOT, "assets/flags");
    flags[code] = {
      lo: await loadImage(path.join(dir, `${code}_96.png`)),
      hi: await loadImage(path.join(dir, `${code}_512.png`)),
      rect: await loadImage(path.join(dir, `${code}_4x3.png`)),
    };
  }
  const colors = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/flags/colors.json"), "utf8"));
  return { flags, colors, createCanvas: (w, h) => createCanvas(w, h), fontBlack: "InterBlack", fontBold: "InterXB" };
}
