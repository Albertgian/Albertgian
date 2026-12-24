// ESCAPE THE GLASS MAZE: HARD MODE — playable browser version.
// Same deterministic physics (src/physics.ts), same renderer (src/render.ts)
// and the same synthesised glass voices (src/audio.ts) as the video.
//
// Player controls: pick a country, start / pause, restart, ASMR sound,
// drag on the maze to tilt gravity (rate limited exactly like the video),
// one shortcut activation per run, replay of the winning attempt (every
// input is recorded per physics step), and new maze configurations
// (random seed + random ring start angles).

import { World, EpisodeConfig, smoothstep, smootherstep, keyed, rng, DEG, wrapPi } from "../src/physics";
import { Renderer, Assets, DEFAULT_LOOK, Look, MarbleView, RingView, BumperView, drawGlassMarble } from "../src/render";
import * as A from "../src/audio";

declare const __CONFIG__: EpisodeConfig;
declare const __FLAGS__: Record<string, { lo: string; hi: string; rect: string }>;
declare const __COLORS__: Record<string, [number, number, number]>;

const baseCfg: EpisodeConfig = __CONFIG__;
const W = 1080, H = 1920;
const SHORTCUT_HOLD = 4;
const TILT_LIMIT = 40 * DEG;

// ------------------------------------------------------------ DOM
const stage = document.getElementById("stage") as HTMLDivElement;
const canvas = document.getElementById("view") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const $ = (id: string) => document.getElementById(id) as HTMLElement;
const bStart = $("btnStart"), bRestart = $("btnRestart"), bMaze = $("btnMaze"), bReplay = $("btnReplay");
const bSound = $("btnSound"), bPick = $("btnPick"), bShortcut = $("btnShortcut");
const picker = $("picker"), grid = $("grid"), seedLabel = $("seedLabel");

function fit() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const h = Math.min(vh, (vw * 16) / 9);
  stage.style.height = `${h}px`;
  stage.style.width = `${(h * 9) / 16}px`;
  stage.style.setProperty("--u", `${h / 1920}px`);
}
window.addEventListener("resize", fit);
fit();
document.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}

let R: Renderer;
const names = baseCfg.countries.map((c) => c[1].toUpperCase());

// ------------------------------------------------------------ maze configurations
interface Maze { seed: number; starts: number[] }
const defaultMaze: Maze = { seed: baseCfg.seed, starts: baseCfg.rings.map((r) => r.startAngleDeg) };
function cfgFor(m: Maze): EpisodeConfig {
  return { ...baseCfg, seed: m.seed, rings: baseCfg.rings.map((r, k) => ({ ...r, startAngleDeg: m.starts[k] })) };
}
function randomMaze(): Maze {
  return { seed: 1 + Math.floor(Math.random() * 999999), starts: baseCfg.rings.map(() => Math.floor(Math.random() * 360)) };
}

// ------------------------------------------------------------ state
type Phase = "ready" | "running" | "paused" | "over";
type Input = { step: number; g?: number | null; shortcut?: true };
interface RunRecord { maze: Maze; pick: number; inputs: Input[]; winner: number; time: number }

let maze = defaultMaze;
let cfg = cfgFor(maze);
let pick = baseCfg.countries.findIndex((c) => c[0] === baseCfg.featuredCountry);
let world: World;
let phase: Phase = "ready";
let acc = 0;
let lastTs = 0;
let inputs: Input[] = [];
let replay: Input[] | null = null;
let replaying = false;
let replaySource: RunRecord | null = null;
let evIndex = 0;
let winnerAt = -1;
let winnerFrom: [number, number] = [0, 0];
let pickRank = 0;
let bestRun: RunRecord | null = null; // last run the player's country won
let lastRun: RunRecord | null = null;
let rollLevel = 0;
let lastCross: { i: number; t: number; fwd: boolean } | null = null;
// gravity tilt: what the player asks for (null = follow the scripted gravity keys)
let dragTarget: number | null = null;
let appliedDrag: number | null = null;
let wantShortcut = false;
let keyTilt = 0;

function newWorld() {
  cfg = cfgFor(maze);
  world = new World(cfg, maze.seed, { manualShortcut: true });
  acc = 0;
  evIndex = 0;
  inputs = [];
  winnerAt = -1;
  dragTarget = null;
  appliedDrag = null;
  wantShortcut = false;
  lastCross = null;
  seedLabel.textContent = maze === defaultMaze ? `EPISODE MAZE · SEED ${maze.seed}` : `MAZE ${maze.seed}`;
  updateShortcutButton();
}

function setPhase(p: Phase) {
  phase = p;
  bStart.textContent = p === "running" ? "PAUSE" : p === "paused" ? "RESUME" : p === "over" ? "PLAY AGAIN" : "START";
  bPick.toggleAttribute("disabled", p === "running" || p === "paused");
  bMaze.toggleAttribute("disabled", p === "running" || p === "paused");
  bReplay.toggleAttribute("disabled", !(bestRun || lastRun) || p === "running");
  bReplay.textContent = bestRun ? "REPLAY WIN" : "REPLAY LAST";
  updateShortcutButton();
}

function start(rep: RunRecord | null = null) {
  if (rep) {
    maze = rep.maze;
    pick = rep.pick;
    replay = rep.inputs.slice();
    replaySource = rep;
    replaying = true;
  } else {
    replay = null;
    replaying = false;
  }
  newWorld();
  markPick();
  ensureAudio();
  setPhase("running");
}

function updateShortcutButton() {
  if (!world) return;
  const used = world.gateState !== "idle" || isFinite(world.gateOpenAt);
  bShortcut.textContent = replaying ? "REPLAYING…" : used ? "SHORTCUT USED" : "OPEN SHORTCUT ×1";
  bShortcut.toggleAttribute("disabled", replaying || used || phase !== "running");
  bShortcut.classList.toggle("on", !used && phase === "running" && !replaying);
}

// ------------------------------------------------------------ simulation
function stepWorld(dt: number) {
  acc += Math.min(dt, 0.1);
  const h = cfg.physics.dt;
  let guard = 0;
  while (acc >= h && guard++ < 40) {
    const s = world.stepIndex;
    if (replay) {
      while (replay.length && replay[0].step === s) {
        const inp = replay.shift()!;
        if (inp.g !== undefined) appliedDrag = inp.g;
        if (inp.shortcut) world.triggerShortcut(SHORTCUT_HOLD);
      }
    } else if (winnerAt < 0) {
      const target = keyTilt !== 0 ? world.gravAngle + keyTilt * 60 * DEG : dragTarget;
      const q = target === null ? null : Math.round(target / (0.5 * DEG)) * 0.5 * DEG;
      if (q !== appliedDrag) {
        appliedDrag = q;
        inputs.push({ step: s, g: q });
      }
      if (wantShortcut) {
        wantShortcut = false;
        if (world.triggerShortcut(SHORTCUT_HOLD)) { inputs.push({ step: s, shortcut: true }); updateShortcutButton(); }
      }
    }
    // hard mode: the player may lean gravity at most ±40° away from the scripted direction
    // with no input the lean is zero and the run is the scripted episode exactly
    const scripted = keyed(cfg.gravityKeys, world.time) * DEG;
    world.gravLeanTarget = appliedDrag === null ? 0 : Math.max(-TILT_LIMIT, Math.min(TILT_LIMIT, wrapPi(appliedDrag - scripted)));
    world.step();
    acc -= h;
  }
  consumeEvents();
  if (world.winner >= 0 && winnerAt < 0) {
    winnerAt = world.time;
    const w = world.winner;
    winnerFrom = [world.x[w], world.y[w]];
    pickRank = rankOf(pick);
    const run: RunRecord = { maze, pick, inputs: replaying && replaySource ? replaySource.inputs : inputs.slice(), winner: w, time: world.time };
    if (!replaying) {
      lastRun = run;
      if (w === pick) bestRun = run;
    }
    setTimeout(() => { if (phase === "running") setPhase("over"); }, 2200);
    playWinner();
  }
}

/** Race position: chamber first, then distance from the centre. */
function rankOf(i: number): number {
  if (world.winner === i) return 1;
  const prog = (k: number) => (world.state[k] !== 0 ? 1e6 + (k === world.winner ? 1 : 0) : world.chamber[k] * 1000 + Math.hypot(world.x[k] - world.cx, world.y[k] - world.cy));
  const me = prog(i);
  let r = 1;
  for (let k = 0; k < world.n; k++) if (k !== i && prog(k) > me) r++;
  return r;
}

function consumeEvents() {
  const evs = world.events;
  const frame: { s: number; x: number; type: string; b: number }[] = [];
  for (; evIndex < evs.length; evIndex++) {
    const e = evs[evIndex];
    if (e.type === "mm" || e.type === "mr" || e.type === "mb") frame.push({ s: e.s, x: e.x, type: e.type, b: e.b });
    else if (e.type === "gate") playVoice("gate", 0.5, pan(e.x), 0);
    else if (e.type === "escape") playVoice("escape", e.a === world.winner ? 0.7 : 0.35, pan(e.x), 0);
    else if (e.type === "cross" && e.a === pick) lastCross = { i: e.a, t: e.t, fwd: e.b > e.s };
  }
  frame.sort((a, b) => b.s - a.s);
  for (const e of frame.slice(0, 3)) {
    if (e.s < 55) continue;
    playVoice(e.type, A.impactGain(e.s) * 0.5, pan(e.x) * 0.6, e.s, e.b);
  }
  let r = 0;
  for (let i = 0; i < world.n; i++) if (world.state[i] === 0 && world.contactWall[i]) r += Math.min(world.rollSpeed[i], 900) / 900;
  rollLevel += (r - rollLevel) * 0.2;
}
const pan = (x: number) => Math.max(-1, Math.min(1, (x - baseCfg.layout.arenaX) / 460));

// ------------------------------------------------------------ audio
let ac: AudioContext | null = null;
let master: GainNode | null = null;
let soundOn = false;
const bank: Record<string, AudioBuffer[]> = {};
let rollGain: GainNode | null = null, mechGain: GainNode | null = null;

function voiceBuffer(v: A.ModalVoice, seedv: number): AudioBuffer {
  const n = Math.round(v.dur * A.SR);
  const s: A.Stereo = { L: new Float32Array(n), R: new Float32Array(n) };
  A.addVoice(s, 0, v, 1.414, 0, seedv);
  const b = ac!.createBuffer(1, n, A.SR);
  b.copyToChannel(s.L as Float32Array<ArrayBuffer>, 0);
  return b;
}

function ensureAudio() {
  if (ac) { if (soundOn) ac.resume(); return; }
  const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
  if (!Ctx) return;
  ac = new Ctx({ sampleRate: A.SR }) as AudioContext;
  master = ac.createGain();
  master.gain.value = soundOn ? 0.9 : 0;
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -10; comp.ratio.value = 4; comp.attack.value = 0.002; comp.release.value = 0.12;
  master.connect(comp).connect(ac.destination);
  const Rn = rng(99);
  bank.mm = [120, 220, 380, 600, 800, 140, 300, 520].map((s, k) => voiceBuffer(A.marbleTick(s, Rn), 10 + k));
  for (let ring = 0; ring < baseCfg.rings.length; ring++) bank["mr" + ring] = [150, 300, 500, 750, 220, 640].map((s, k) => voiceBuffer(A.ringClink(s, ring, Rn), 40 + ring * 10 + k));
  bank.mb = [150, 350, 600].map((s, k) => voiceBuffer(A.bumperTick(s, Rn), 80 + k));
  bank.gate = [0, 1].map((k) => voiceBuffer(A.gateClick(Rn, 1 - k * 0.25), 88 + k));
  bank.escape = [0, 1, 2].map((k) => voiceBuffer(A.escapeDrop(Rn), 90 + k));
  bank.win = [1046.5, 1318.5, 1568].map((f, k) => voiceBuffer(A.crystalNote(f, 0.36 + k * 0.05), 95 + k));
  const len = A.SR * 2;
  const roll: A.Stereo = { L: new Float32Array(len), R: new Float32Array(len) };
  A.renderRolling(roll, new Float32Array([1, 1]), new Float32Array([1, 1]), 1, 0.05, 7);
  const mech: A.Stereo = { L: new Float32Array(len), R: new Float32Array(len) };
  A.renderMechanical(mech, new Float32Array([0.8, 0.8]), 1, () => 0.012, 8);
  const loop = (s: A.Stereo, g: GainNode) => {
    const b = ac!.createBuffer(2, len, A.SR);
    const xf = 2400;
    for (let i = 0; i < xf; i++) { const k = i / xf; s.L[i] = s.L[i] * k + s.L[len - xf + i] * (1 - k); s.R[i] = s.R[i] * k + s.R[len - xf + i] * (1 - k); }
    b.copyToChannel(s.L.subarray(0, len - xf) as Float32Array<ArrayBuffer>, 0);
    b.copyToChannel(s.R.subarray(0, len - xf) as Float32Array<ArrayBuffer>, 1);
    const src = ac!.createBufferSource();
    src.buffer = b; src.loop = true; src.loopEnd = (len - xf) / A.SR;
    src.connect(g).connect(master!);
    src.start();
  };
  rollGain = ac.createGain(); rollGain.gain.value = 0;
  mechGain = ac.createGain(); mechGain.gain.value = 0;
  loop(roll, rollGain);
  loop(mech, mechGain);
}

function playVoice(type: string, gain: number, p: number, strength: number, ring = 0) {
  if (!ac || !soundOn || !master) return;
  const key = type === "mr" ? "mr" + ring : type;
  const arr = bank[key];
  if (!arr) return;
  const idx = type === "gate" || type === "escape" ? Math.floor(Math.random() * arr.length) : Math.min(arr.length - 1, Math.floor((strength / 900) * arr.length + Math.random() * 2));
  const src = ac.createBufferSource();
  src.buffer = arr[idx];
  src.playbackRate.value = 0.97 + Math.random() * 0.06;
  const g = ac.createGain();
  const v = baseCfg.audio as any;
  g.gain.value = gain * (type === "mm" ? v.marbleMarble : type === "mr" ? v.marbleRing : type === "mb" ? v.bumper : type === "gate" ? v.gate : v.escape);
  const pn = ac.createStereoPanner();
  pn.pan.value = Math.max(-1, Math.min(1, p));
  src.connect(g).connect(pn).connect(master);
  src.start();
}
function playWinner() {
  if (!ac || !soundOn || !master) return;
  bank.win.forEach((b, k) => {
    const s = ac!.createBufferSource();
    s.buffer = b;
    const g = ac!.createGain();
    g.gain.value = 0.32;
    s.connect(g).connect(master!);
    s.start(ac!.currentTime + 1.3 + k * 0.22);
  });
}
function updateTextures() {
  if (!ac || !rollGain || !mechGain) return;
  const t = ac.currentTime;
  const live = phase === "running" && winnerAt < 0;
  rollGain.gain.setTargetAtTime(live ? Math.sqrt(rollLevel) * 0.55 * (baseCfg.audio as any).rolling : 0, t, 0.05);
  mechGain.gain.setTargetAtTime(live ? (baseCfg.audio as any).mechanical * 3 : 0, t, 0.2);
}

// ------------------------------------------------------------ drawing
function look(): Look {
  const t = world.time;
  const lk: Look = { ...DEFAULT_LOOK };
  const gs = world.gateState;
  // the shortcut is hinted while it is still available
  const hint = gs === "idle" && phase === "running" && !replaying ? 0.25 + 0.1 * Math.sin(t * 3) : 0;
  const active = gs === "opening" || gs === "open" || gs === "closing" ? 1 : 0;
  lk.gateGlow = Math.max(hint, active);
  lk.gateU = world.gateU;
  lk.lockTurn = gs === "idle" ? 0 : Math.PI / 2;
  if (gs === "open") lk.gateProgress = Math.max(0, (world.gateCloseAt - t) / SHORTCUT_HOLD);
  const outer = world.rings[world.rings.length - 1];
  const exitA = outer.phase + outer.offsets[0];
  const top = Math.max(...Array.from(world.chamber).filter((_, i) => world.state[i] === 0), 0);
  lk.exitGlow = top === world.rings.length - 1 ? 0.6 : 0.15;
  lk.exitTravel = 0;
  lk.exitTravelAngle = exitA;
  lk.marbleContrast = 0.3;
  return lk;
}

function draw() {
  const t = world.time;
  const marbles: MarbleView[] = [];
  for (let i = 0; i < world.n; i++) {
    const st = world.state[i];
    let alpha = 1;
    if (st >= 1 && i !== world.winner) alpha = 1 - smoothstep((t - world.escapeTime[i] - 0.25) / 0.6);
    marbles.push({ x: world.x[i], y: world.y[i], ang: world.ang[i], state: alpha <= 0 ? 2 : st === 2 && i === world.winner ? 1 : st, alpha, selected: i === pick && st === 0 });
  }
  const rings: RingView[] = world.rings.map((r) => ({ phase: r.phase, half: r.half.slice() }));
  const bs = world.bumperStrength(t);
  const bumpers: BumperView[] = world.bumpers.map((b) => {
    const rise = b.up ? smoothstep((t - b.upTime) / cfg.bumpers.riseDuration) : 0;
    return { x: b.x, y: b.y, r: b.r, rise, field: rise * bs };
  });
  const lk = look();
  const showWinner = winnerAt >= 0 && t > winnerAt + 0.4;
  R.drawBackground(ctx, lk);
  R.drawWorld(ctx, rings, marbles, bumpers, lk, showWinner ? world.winner : -1);
  R.drawGravityDial(ctx, 1006, 1452, world.gravAngle, appliedDrag !== null ? 1 : 0.8);
  // finger / tilt indicator
  if (appliedDrag !== null && !showWinner) {
    const a = appliedDrag;
    ctx.save();
    ctx.strokeStyle = "rgba(255,212,117,0.55)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(world.cx, world.cy, 500, a - 0.12, a + 0.12);
    ctx.stroke();
    ctx.restore();
  }

  const L = cfg.layout;
  const uiA = showWinner ? 1 - smoothstep((t - winnerAt - 0.4) / 0.4) : 1;
  // title slot
  if (phase === "ready") {
    R.text(ctx, "PICK YOUR COUNTRY", L.titleX, L.titleY - 10, { size: 68, spacing: 2, outline: 6, shadow: 20, gradient: ["#FFFFFF", "#D5EAE4"] });
    R.text(ctx, "DRAG TO TILT GRAVITY · MAX 40°", L.titleX, L.titleY + 62, { size: 28, font: R.A.fontBold, spacing: 2, color: "#E9CF98", alpha: 0.85, shadow: 8 });
  } else if (t < 3.5 && !showWinner) {
    R.text(ctx, "HARD MODE", L.titleX, L.titleY, { size: 70, spacing: 2, outline: 6, shadow: 20, gradient: ["#FFF4D6", "#E2B866"], alpha: 1 - smoothstep((t - 3.1) / 0.4) });
  } else if (!showWinner && world.gateState !== "idle" && world.gateState !== "closed") {
    R.text(ctx, "SHORTCUT OPEN", L.titleX, L.titleY, { size: 70, spacing: 2, outline: 6, shadow: 20, gradient: ["#FFF4D6", "#E2B866"], alpha: uiA });
  }
  // your pick + chamber progress (true live state)
  if (!showWinner) {
    const NR = baseCfg.rings.length;
    const ch = world.state[pick] === 0 ? world.chamber[pick] + 1 : NR;
    const pickTxt = `${names[pick]} · CHAMBER ${ch} OF ${baseCfg.rings.length}`;
    const w = R.measure(ctx, pickTxt, 30, R.A.fontBold, 2);
    R.flagChip(ctx, pick, L.titleX - w / 2 - 30, L.progressY, 17, uiA, 1);
    R.text(ctx, pickTxt, L.titleX + 12, L.progressY, { size: 30, font: R.A.fontBold, spacing: 2, color: "#F4FBF8", alpha: uiA, shadow: 8 });
    const cols = baseCfg.rings.map((r) => r.color);
    for (let k = 0; k < NR; k++) {
      ctx.globalAlpha = uiA * (k < ch ? 1 : 0.22);
      ctx.fillStyle = cols[k];
      ctx.fillRect(L.titleX - (NR * 74 - 12) / 2 + k * 74, L.progressY + 30, 62, 7);
    }
    ctx.globalAlpha = 1;
    if (lastCross && t - lastCross.t < 1.3) {
      const a = smoothstep((t - lastCross.t) / 0.1) * (1 - smoothstep((t - lastCross.t - 1.0) / 0.3));
      R.text(ctx, lastCross.fwd ? "ADVANCED!" : "PUSHED BACK", L.titleX, L.progressY + 72, { size: 26, font: R.A.fontBold, spacing: 3, color: lastCross.fwd ? "#7DF5D3" : "#FF9EB8", alpha: a });
    }
    const mm = Math.floor(t / 60), ss = t - mm * 60;
    R.text(ctx, `${mm}:${ss.toFixed(1).padStart(4, "0")}`, 120, 1452, { size: 34, font: R.A.fontBold, spacing: 2, color: "#D5EAE4", alpha: 0.75 * uiA });
  }
  if (phase === "paused") R.text(ctx, "PAUSED", L.titleX, 1560, { size: 40, spacing: 4, color: "#EEF3FA", alpha: 0.85 });
  if (replaying && !showWinner) R.text(ctx, "REPLAY", 960, 1530, { size: 26, font: R.A.fontBold, spacing: 4, color: "#E9CF98", alpha: 0.8 });
  if (showWinner) drawWinnerCard(t);
}

function drawWinnerCard(t: number) {
  const w = world.winner;
  const k = smootherstep((t - winnerAt - 0.4) / 0.9);
  ctx.fillStyle = `rgba(8,2,5,${(0.7 * k).toFixed(3)})`;
  ctx.fillRect(0, 0, W, H);
  const tx = 540, ty = 900;
  const g = ctx.createRadialGradient(tx, ty, 0, tx, ty, 420);
  g.addColorStop(0, `rgba(255,212,117,${(0.32 * k).toFixed(3)})`);
  g.addColorStop(1, "rgba(255,212,117,0)");
  ctx.fillStyle = g;
  ctx.fillRect(tx - 420, ty - 420, 840, 840);
  const x = winnerFrom[0] + (tx - winnerFrom[0]) * k, y = winnerFrom[1] + (ty - winnerFrom[1]) * k;
  const rad = 17 + 133 * k;
  ctx.save();
  ctx.translate(x, y);
  drawGlassMarble(ctx, rad, R.A.flags[cfg.countries[w][0]].hi);
  ctx.restore();
  const a = smoothstep((t - winnerAt - 1.1) / 0.3);
  R.text(ctx, "WINNER", 540, 300, { size: 118, spacing: 6, gradient: ["#FFF4D6", "#D9AC57"], outline: 8, shadow: 26, alpha: a });
  let size = 66;
  while (R.measure(ctx, names[w], size, R.A.fontBlack, 2) > 860 && size > 36) size -= 2;
  R.text(ctx, names[w], 540, 1150, { size, spacing: 2, outline: 6, shadow: 16, alpha: a });
  R.text(ctx, `ESCAPED IN ${winnerAt.toFixed(2)} S`, 540, 1225, { size: 30, font: R.A.fontBold, spacing: 3, color: "#D5EAE4", alpha: a });
  const place = w === pick ? "YOUR COUNTRY ESCAPED FIRST!" : `YOUR PICK WAS #${pickRank} OF ${world.n}`;
  R.text(ctx, place, 540, 1300, { size: 40, spacing: 2, gradient: ["#FFF4D6", "#E2B866"], outline: 5, alpha: a });
}

// ------------------------------------------------------------ loop
function frame(ts: number) {
  const dt = lastTs ? (ts - lastTs) / 1000 : 0;
  lastTs = ts;
  if (phase === "running" || (phase === "over" && world.time < winnerAt + 3)) stepWorld(dt);
  draw();
  updateTextures();
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------ controls
bStart.addEventListener("click", () => {
  if (phase === "ready" || phase === "over") start();
  else if (phase === "running") setPhase("paused");
  else if (phase === "paused") { lastTs = 0; setPhase("running"); }
});
bRestart.addEventListener("click", () => start());
bMaze.addEventListener("click", () => {
  maze = randomMaze();
  replay = null;
  replaying = false;
  newWorld();
  setPhase("ready");
});
bReplay.addEventListener("click", () => { const r = bestRun ?? lastRun; if (r) start(r); });
bShortcut.addEventListener("click", () => { if (phase === "running" && !replaying) wantShortcut = true; });
bSound.addEventListener("click", () => {
  soundOn = !soundOn;
  ensureAudio();
  if (ac) { if (soundOn) ac.resume(); master!.gain.setTargetAtTime(soundOn ? 0.9 : 0, ac.currentTime, 0.03); }
  bSound.textContent = soundOn ? "ASMR: ON" : "ASMR: OFF";
  bSound.classList.toggle("on", soundOn);
});
bPick.addEventListener("click", () => picker.classList.add("open"));
$("pickClose").addEventListener("click", () => picker.classList.remove("open"));

function toWorld(e: PointerEvent): [number, number] {
  const rect = canvas.getBoundingClientRect();
  return [((e.clientX - rect.left) / rect.width) * W, ((e.clientY - rect.top) / rect.height) * H];
}
let dragging = false;
canvas.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  const [px, py] = toWorld(e);
  if (phase === "running" && !replaying) {
    dragging = true;
    canvas.setPointerCapture(e.pointerId);
    dragTarget = Math.atan2(py - world.cy, px - world.cx);
  } else if (phase === "ready") {
    for (let i = 0; i < world.n; i++) if (Math.hypot(world.x[i] - px, world.y[i] - py) < cfg.physics.marbleRadius + 4) { pick = i; markPick(); }
  }
});
canvas.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const [px, py] = toWorld(e);
  dragTarget = Math.atan2(py - world.cy, px - world.cx);
});
const endDrag = () => { dragging = false; dragTarget = null; };
canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointercancel", endDrag);
window.addEventListener("keydown", (e) => {
  if (e.code === "Space") { e.preventDefault(); bStart.click(); }
  else if (e.code === "KeyS" || e.code === "ArrowUp") bShortcut.click();
  else if (e.code === "ArrowLeft") keyTilt = 1;
  else if (e.code === "ArrowRight") keyTilt = -1;
});
window.addEventListener("keyup", (e) => { if (e.code === "ArrowLeft" || e.code === "ArrowRight") keyTilt = 0; });

const pickButtons: { ci: number; el: HTMLElement }[] = [];
function markPick() {
  for (const p of pickButtons) p.el.classList.toggle("sel", p.ci === pick);
}

// ------------------------------------------------------------ boot
(async () => {
  const flags: Assets["flags"] = {};
  await Promise.all(baseCfg.countries.map(async ([code]) => {
    const f = __FLAGS__[code];
    flags[code] = { lo: await loadImg(f.lo), hi: await loadImg(f.hi), rect: await loadImg(f.rect) };
  }));
  await document.fonts.load("72px InterBlack");
  await document.fonts.load("34px InterXB");
  const assets: Assets = {
    flags,
    colors: __COLORS__,
    createCanvas: (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; },
    fontBlack: "InterBlack",
    fontBold: "InterXB",
  };
  R = new Renderer(baseCfg, assets, W, H);
  const order = baseCfg.countries.map((_, i) => i).sort((a, b) => baseCfg.countries[a][1].localeCompare(baseCfg.countries[b][1]));
  for (const i of order) {
    const b = document.createElement("button");
    b.innerHTML = `<img src="${__FLAGS__[baseCfg.countries[i][0]].lo}" alt=""><span>${baseCfg.countries[i][1]}</span>`;
    b.addEventListener("click", () => { pick = i; markPick(); picker.classList.remove("open"); });
    grid.appendChild(b);
    pickButtons.push({ ci: i, el: b });
  }
  newWorld();
  markPick();
  setPhase("ready");
  $("loading").remove();
  requestAnimationFrame(frame);
  (window as any).__game = { get world() { return world; }, get phase() { return phase; }, get runs() { return { bestRun, lastRun }; } };
})();

