import * as fs from "fs";
import * as path from "path";
import type { EpisodeConfig } from "./physics";

export const ROOT = path.resolve(__dirname, "..");

export function loadConfig(file = process.env.EPISODE_CONFIG || path.join(ROOT, "config", "episode03.json")): EpisodeConfig {
  const cfg = JSON.parse(fs.readFileSync(file, "utf8")) as EpisodeConfig;
  const arrFile = path.join(path.dirname(file), `arrangement_ep${String(cfg.episode).padStart(2, "0")}.json`);
  if (!cfg.arrangement && fs.existsSync(arrFile)) cfg.arrangement = JSON.parse(fs.readFileSync(arrFile, "utf8")).order;
  // OVERRIDES='{"physics":{"gravity":1000},"rings":{"0":{"startAngleDeg":10}}}' (tuning experiments)
  if (process.env.OVERRIDES) deepMerge(cfg, JSON.parse(process.env.OVERRIDES));
  return cfg;
}

export function deepMerge(dst: any, src: any) {
  for (const k of Object.keys(src)) {
    const v = src[k];
    if (v && typeof v === "object" && !Array.isArray(v) && dst[k] && typeof dst[k] === "object") deepMerge(dst[k], v);
    else dst[k] = v;
  }
}
