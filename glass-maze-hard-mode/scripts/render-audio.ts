// Offline ASMR mix for the episode, driven entirely by recorded physics
// events. Writes out/audio_raw.wav and the loudness-normalised out/audio.wav
// (-18 LUFS integrated, true peak <= -1.5 dBTP, 48 kHz stereo, exactly 60 s).
import * as fs from "fs";
import * as path from "path";
import { execFileSync } from "child_process";
import { loadConfig, ROOT } from "../src/config";
import { simulate, Recording } from "../src/simulate";
import { buildDirection } from "../src/director";
import { EpisodeConfig, rng, smoothstep, GATE } from "../src/physics";
import * as A from "../src/audio";

export function mixEpisode(cfg: EpisodeConfig, rec: Recording) {
  const dur = cfg.video.durationSeconds;
  const N = Math.round(dur * A.SR);
  const out: A.Stereo = { L: new Float32Array(N), R: new Float32Array(N) };
  const vol = cfg.audio;
  const dir = buildDirection(cfg, rec);
  const cx = cfg.layout.arenaX;
  const panOf = (x: number) => Math.max(-1, Math.min(1, ((x - cx) / 470) * 0.62));
  const present = (t: number) => 1 - 0.6 * smoothstep((t - dir.liftStart) / 0.8); // presentation focus

  // ---- impacts: marble/marble ticks, ring clinks (tone per ring), bumper pops
  const raw: A.ImpactIn[] = rec.events
    .filter((e) => (e.type === "mm" || e.type === "mr" || e.type === "mb") && e.t < dur)
    .map((e) => ({ t: e.t, type: e.type as any, ring: e.type === "mr" ? e.b : 0, x: e.x, s: e.s }));
  const impacts = A.thinImpacts(raw);
  let k = 0;
  for (const e of impacts) {
    const R = rng(1000 + k++);
    let g = A.impactGain(e.s);
    // 43-44 s onward: individual marble sounds become clearer (mechanics drop)
    g *= 1 + 0.15 * smoothstep(e.t - 43);
    g *= present(e.t);
    let v: A.ModalVoice;
    if (e.type === "mm") { v = A.marbleTick(e.s, R); g *= vol.marbleMarble; }
    else if (e.type === "mr") { v = A.ringClink(e.s, e.ring, R); g *= vol.marbleRing * (e.ring === cfg.rings.length - 1 ? 0.85 : 1); }
    else { v = A.bumperTick(e.s, R); g *= vol.bumper; }
    A.addVoice(out, Math.round(e.t * A.SR), v, g * 0.5, panOf(e.x), 77 + k);
  }

  // ---- magnetic bumpers rising: soft ceramic pop
  for (const e of rec.events.filter((e) => e.type === "bumperUp")) {
    A.addVoice(out, Math.round(e.t * A.SR), A.bumperTick(260, rng(300 + e.b)), 0.18 * vol.bumper, panOf(e.x), 310 + e.b);
  }

  // ---- shortcut gate: lock mechanism (synchronised with the visual lock turn),
  //      unlock click + glass slide, closing slide + soft locking click
  const sc = cfg.shortcut;
  const gateEv = rec.events.filter((e) => e.type === "gate");
  const gx = gateEv.length ? gateEv[0].x : cx;
  A.addVoice(out, Math.round(sc.lockAt * A.SR), A.gateClick(rng(400), 0.8), 0.16 * vol.gate, panOf(gx), 401);
  for (const e of gateEv) {
    const at = Math.round(e.t * A.SR);
    if (e.b === GATE.OPEN) {
      A.addVoice(out, at, A.gateClick(rng(410)), 0.26 * vol.gate, panOf(e.x), 411);
      A.addVoice(out, at + Math.round(0.07 * A.SR), A.gateClick(rng(412), 0.7), 0.18 * vol.gate, panOf(e.x), 413);
      A.renderSlide(out, at + Math.round(0.05 * A.SR), sc.openDuration + 0.15, 0.05 * vol.gate, panOf(e.x), 414, true);
    } else if (e.b === GATE.CLOSING) {
      A.renderSlide(out, at, sc.closeDuration + 0.15, 0.04 * vol.gate, panOf(e.x), 415, false);
    } else if (e.b === GATE.CLOSED) {
      A.addVoice(out, at, A.gateClick(rng(420), 0.75), 0.22 * vol.gate, panOf(e.x), 421);
    }
  }

  // ---- escapes: glass drop (the winner's drop is the clear accent)
  for (const e of rec.events.filter((e) => e.type === "escape")) {
    const win = e.a === rec.winner;
    A.addVoice(out, Math.round(e.t * A.SR), A.escapeDrop(rng(5000 + e.a)), (win ? 0.5 : 0.22) * vol.escape * (win ? 1 : present(e.t)), panOf(e.x) * 0.8, 900 + e.a);
  }

  // ---- rolling texture driven by real wall contact, control rate = frame rate
  const F = rec.frames;
  const cl = new Float32Array(F), cr = new Float32Array(F), sp = new Float32Array(F);
  for (let f = 0; f < F; f++) {
    const t = f / rec.fps;
    // 11-12 s: rolling along the sapphire boundary is emphasised
    const lift = 1 + 0.25 * smoothstep((t - 11) / 0.6) * (1 - smoothstep((t - 12.4) / 0.6));
    const fade = present(t);
    cl[f] = Math.min(4, rec.roll[f * 3]) * lift * fade;
    cr[f] = Math.min(4, rec.roll[f * 3 + 1]) * lift * fade;
    sp[f] = rec.roll[f * 3 + 2];
  }
  A.renderRolling(out, cl, cr, rec.fps, 0.05 * vol.rolling, 31337);

  // ---- precision bearing texture: follows ring speeds (stronger when ring 2
  //      speeds up at 10-11 s), -4 dB from 43 s, fades with the deceleration
  const mech = (t: number) => vol.mechanical * 0.07 * (1 - 0.37 * smoothstep(t - 43)) * (1 - smoothstep((t - dir.winnerTime - 0.7) / 1.4)) * smoothstep(t / 0.4);
  A.renderMechanical(out, sp.map((v) => v * 1.8), rec.fps, mech, 4242);

  // ---- winner: three delicate resonant notes, final decay into the loop
  const notes = [1046.5, 1318.5, 1568.0];
  notes.forEach((f, j) => A.addVoice(out, Math.round((dir.winnerTextAt + j * 0.22) * A.SR), A.crystalNote(f, 0.36 + j * 0.05), 0.3 * vol.winner, (j - 1) * 0.18, 71 + j));

  const hpL = A.Biquad.highpass(35), hpR = A.Biquad.highpass(35);
  for (let i = 0; i < N; i++) { out.L[i] = hpL.run(out.L[i]); out.R[i] = hpR.run(out.R[i]); }
  const fe = Math.round(0.02 * A.SR);
  for (let i = 0; i < fe; i++) { const g = (fe - i) / fe; out.L[N - fe + i] *= g; out.R[N - fe + i] *= g; }
  return { out, impacts: impacts.length, rawImpacts: raw.length };
}

/** Smooth look-ahead limiter (no clipping, no clicks). */
export function limit(s: A.Stereo, ceiling: number) {
  const n = s.L.length;
  const look = Math.round(0.003 * A.SR);
  const rel = Math.exp(-1 / (0.08 * A.SR));
  const need = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = Math.max(Math.abs(s.L[i]), Math.abs(s.R[i]));
    need[i] = p > ceiling ? ceiling / p : 1;
  }
  // running minimum over the look-ahead window, then smooth release
  let g = 1;
  const gain = new Float32Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let m = need[i];
    gain[i] = m;
  }
  const minWin = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let m = 1;
    for (let j = i; j < Math.min(n, i + look); j++) if (gain[j] < m) m = gain[j];
    minWin[i] = m;
  }
  for (let i = 0; i < n; i++) {
    const target = minWin[i];
    g = target < g ? target : target + (g - target) * rel;
    s.L[i] *= g;
    s.R[i] *= g;
  }
}

export function writeWav(file: string, s: A.Stereo) {
  const n = s.L.length;
  const buf = Buffer.alloc(44 + n * 8);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 8, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(3, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(A.SR, 24); buf.writeUInt32LE(A.SR * 8, 28); buf.writeUInt16LE(8, 32); buf.writeUInt16LE(32, 34);
  buf.write("data", 36); buf.writeUInt32LE(n * 8, 40);
  for (let i = 0; i < n; i++) { buf.writeFloatLE(s.L[i], 44 + i * 8); buf.writeFloatLE(s.R[i], 48 + i * 8); }
  fs.writeFileSync(file, buf);
}

function measure(file: string) {
  const r = execFileSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }) as any;
  return r;
}
function measureStderr(file: string): { I: number; TP: number } {
  const res = require("child_process").spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8" });
  const txt: string = res.stderr;
  const sum = txt.slice(txt.lastIndexOf("Summary:"));
  const I = parseFloat(/I:\s+(-?[\d.]+) LUFS/.exec(sum)![1]);
  const TP = parseFloat(/Peak:\s+(-?[\d.]+) dBFS/.exec(sum)![1]);
  return { I, TP };
}
void measure;

export function renderAudio(cfg: EpisodeConfig, rec: Recording, outDir: string) {
  fs.mkdirSync(outDir, { recursive: true });
  const t0 = Date.now();
  const { out, impacts, rawImpacts } = mixEpisode(cfg, rec);
  console.log(`mixed ${impacts} impact voices (from ${rawImpacts} physics impacts) in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  const rawFile = path.join(outDir, "audio_raw.wav");
  // iterate: limit -> measure -> linear gain to target LUFS -> verify true peak
  const target = cfg.video.targetLUFS, tpMax = cfg.video.truePeak;
  let ceiling = 1.0;
  let final: A.Stereo | null = null;
  for (let it = 0; it < 8; it++) {
    const s = { L: out.L.slice(), R: out.R.slice() };
    limit(s, ceiling);
    writeWav(rawFile, s);
    const m = measureStderr(rawFile);
    const gainDb = target - m.I;
    const tpAfter = m.TP + gainDb;
    console.log(`  pass ${it}: ceiling ${ceiling.toFixed(4)} I ${m.I.toFixed(2)} LUFS TP ${m.TP.toFixed(2)} dBTP -> gain ${gainDb.toFixed(2)} dB, TP after ${tpAfter.toFixed(2)}`);
    if (tpAfter <= tpMax) {
      const g = Math.pow(10, gainDb / 20);
      for (let i = 0; i < s.L.length; i++) { s.L[i] *= g; s.R[i] *= g; }
      final = s;
      break;
    }
    ceiling *= Math.pow(10, (tpMax - tpAfter - 0.3) / 20);
  }
  if (!final) throw new Error("could not meet loudness / true-peak targets");
  const file = path.join(outDir, "audio.wav");
  writeWav(file, final);
  const m = measureStderr(file);
  console.log(`audio.wav: integrated ${m.I.toFixed(2)} LUFS, true peak ${m.TP.toFixed(2)} dBTP, ${final.L.length / A.SR} s`);
  fs.writeFileSync(path.join(outDir, "audio_report.json"), JSON.stringify({ integratedLUFS: m.I, truePeakDBTP: m.TP, impactVoices: impacts, physicsImpacts: rawImpacts, seconds: final.L.length / A.SR }, null, 1));
  return { file, ...m };
}

if (require.main === module) {
  const cfg = loadConfig();
  renderAudio(cfg, simulate(cfg, cfg.seed), path.join(ROOT, "out"));
}
