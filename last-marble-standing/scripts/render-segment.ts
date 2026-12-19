// Worker: renders frames [from, to) of the episode and encodes them as an
// H.264 segment. Re-simulates deterministically from the config.
//   tsx scripts/render-segment.ts <from> <to> <out.mp4>
import { spawn } from "child_process";
import { createCanvas } from "@napi-rs/canvas";
import { loadConfig } from "../src/config";
import { simulate } from "../src/simulate";
import { Renderer } from "../src/render";
import { buildDirection, drawVideoFrame } from "../src/director";
import { loadNodeAssets } from "../src/node-assets";
import { recordingHash } from "../src/hash";

(async () => {
  const [from, to] = [+process.argv[2], +process.argv[3]];
  const file = process.argv[4];
  const cfg = loadConfig();
  const v = cfg.video;
  const rec = simulate(cfg, cfg.seed);
  const dir = buildDirection(cfg, rec);
  const R = new Renderer(cfg, await loadNodeAssets(cfg), v.width, v.height);
  process.stdout.write(`HASH ${recordingHash(rec)}\n`);
  const ff = spawn("ffmpeg", [
    "-y", "-hide_banner", "-loglevel", "error",
    "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${v.width}x${v.height}`, "-r", String(v.fps), "-i", "-",
    "-vf", "scale=out_color_matrix=bt709:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p",
    "-c:v", "libx264", "-profile:v", "high", "-level:v", "4.2", "-preset", "slow", "-tune", "film",
    "-b:v", v.videoBitrate, "-maxrate", v.maxBitrate, "-bufsize", v.maxBitrate,
    "-x264-params", "keyint=120:min-keyint=60:aq-mode=3",
    "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
    "-r", String(v.fps), "-an", file,
  ], { stdio: ["pipe", "inherit", "inherit"] });
  const canvas = createCanvas(v.width, v.height);
  const ctx = canvas.getContext("2d");
  for (let f = from; f < to; f++) {
    drawVideoFrame(ctx, R, cfg, rec, dir, f);
    const buf = canvas.data();
    if (!ff.stdin.write(Buffer.from(buf))) await new Promise((r) => ff.stdin.once("drain", r));
    if ((f - from) % 120 === 0) process.stdout.write(`PROGRESS ${f}\n`);
  }
  ff.stdin.end();
  await new Promise<void>((res, rej) => ff.on("exit", (c) => (c === 0 ? res() : rej(new Error("ffmpeg failed " + c)))));
  process.stdout.write(`DONE ${from}-${to}\n`);
})();
