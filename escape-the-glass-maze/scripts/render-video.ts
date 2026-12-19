// Full pipeline: simulate -> audio mix -> parallel frame render/encode ->
// concat + AAC mux (fast-start) -> ffprobe verification.
//   npx tsx scripts/render-video.ts [--workers 4]
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import { spawn, spawnSync } from "child_process";
import { loadConfig, ROOT } from "../src/config";
import { simulate } from "../src/simulate";
import { renderAudio } from "./render-audio";
import { recordingHash } from "../src/hash";
import { verifyVideo } from "./verify";

(async () => {
  const cfg = loadConfig();
  const v = cfg.video;
  const frames = Math.round(v.durationSeconds * v.fps);
  const wi = process.argv.indexOf("--workers");
  const workers = wi > 0 ? +process.argv[wi + 1] : Math.min(4, os.cpus().length);
  const out = path.join(ROOT, "out");
  const dist = path.join(ROOT, "dist");
  fs.mkdirSync(out, { recursive: true });
  fs.mkdirSync(dist, { recursive: true });
  const t0 = Date.now();

  const rec = simulate(cfg, cfg.seed, { stepLog: true });
  const hash = recordingHash(rec);
  // full-rate step log (x, y, vx, vy, angle, state per marble per 1/240 s step)
  fs.writeFileSync(path.join(out, "simulation_steps.f32"), Buffer.from(rec.stepLog!.buffer));
  console.log(`simulated seed ${cfg.seed}: ${rec.steps} steps, recording hash ${hash}, winner ${cfg.countries[rec.winner][1]} at ${rec.winnerTime.toFixed(3)} s`);

  const audio = renderAudio(cfg, rec, out);

  const per = Math.ceil(frames / workers);
  const segs: string[] = [];
  await Promise.all(Array.from({ length: workers }, (_, w) => {
    const from = w * per, to = Math.min(frames, (w + 1) * per);
    const seg = path.join(out, `segment_${w}.mp4`);
    segs.push(seg);
    return new Promise<void>((res, rej) => {
      const p = spawn(process.execPath, ["--import", "tsx", path.join(ROOT, "scripts/render-segment.ts"), String(from), String(to), seg], { stdio: ["ignore", "pipe", "inherit"] });
      p.stdout.on("data", (d: Buffer) => {
        for (const line of d.toString().trim().split("\n")) {
          if (line.startsWith("HASH") && line.split(" ")[1] !== hash) { console.error(`worker ${w} hash mismatch: ${line}`); p.kill(); rej(new Error("non-deterministic")); }
          if (line.startsWith("PROGRESS") || line.startsWith("DONE")) console.log(`  worker ${w}: ${line}`);
        }
      });
      p.on("exit", (c) => (c === 0 ? res() : rej(new Error(`worker ${w} failed`))));
    });
  }));
  console.log(`frames rendered + encoded in ${((Date.now() - t0) / 1000).toFixed(0)} s`);

  const list = path.join(out, "segments.txt");
  fs.writeFileSync(list, segs.map((s) => `file '${s}'`).join("\n"));
  const mp4 = path.join(dist, `Escape_The_Glass_Maze_EP${String(cfg.episode).padStart(2, "0")}.mp4`);
  const r = spawnSync("ffmpeg", [
    "-y", "-hide_banner", "-loglevel", "error",
    "-f", "concat", "-safe", "0", "-i", list, "-i", audio.file,
    "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
    "-c:a", "aac", "-b:a", v.audioBitrate, "-ar", String(v.sampleRate), "-ac", "2",
    "-t", String(v.durationSeconds), "-movflags", "+faststart", mp4,
  ], { stdio: "inherit" });
  if (r.status !== 0) throw new Error("mux failed");
  segs.forEach((s) => fs.unlinkSync(s));
  const ver = verifyVideo(mp4, cfg);
  fs.writeFileSync(path.join(out, "verification.json"), JSON.stringify({ recordingHash: hash, ...ver }, null, 1));
  console.log(JSON.stringify(ver, null, 1));
  console.log(`total ${((Date.now() - t0) / 1000).toFixed(0)} s -> ${mp4}`);
})();
