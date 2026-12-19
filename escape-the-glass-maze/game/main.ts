// LAST MARBLE STANDING — playable browser version.
// Same deterministic physics (src/physics.ts), same renderer (src/render.ts)
// and the same synthesised glass voices (src/audio.ts) as the video.

import { World, EpisodeConfig, TAU, smoothstep, smootherstep, keyed, Key, rng } from "../src/physics";
import { Renderer, Assets, DEFAULT_LOOK, Look, MarbleView, RingView, BumperView, drawGlassMarble } from "../src/render";
import * as A from "../src/audio";

declare const __CONFIG__: EpisodeConfig;
declare const __FLAGS__: Record<string, { lo: string; hi: string; rect: string }>;
declare const __COLORS__: Record<string, [number, number, number]>;

const cfg: EpisodeConfig = __CONFIG__;
const W = 1080, H = 1920;
const CH_USES = 3;
const REVERSE_SECONDS = 1.2;

// ------------------------------------------------------------ DOM
const stage = document.getElementById("stage") as HTMLDivElement;
const canvas = document.getElementById("view") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const $ = (id: string) => document.getElementById(id) as HTMLElement;
const bStart = $("btnStart"), bRestart = $("btnRestart"), bSeed = $("btnSeed"), bReplay = $("btnReplay");
const bSound = $("btnSound"), bPick = $("btnPick"), bChallenge = $("btnChallenge");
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
// prevent page scroll / zoom gestures while playing
document.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });

// ------------------------------------------------------------ assets
function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}

let R: Renderer;
const names = cfg.countries.map((c) => c[1].toUpperCase());

// ------------------------------------------------------------ state
type Phase = "ready" | "running" | "paused" | "over";
interface RoundInput { step: number }
interface RoundRecord { seed: number; pick: number; challenge: boolean; inputs: RoundInput[]; winner: number; order: number[] }

let seed = cfg.seed;
let pick = cfg.countries.findIndex((c) => c[0] === cfg.featuredCountry);
let challenge = false;
let world: World;
let phase: Phase = "ready";
let acc = 0;
let lastTs = 0;
let inputs: RoundInput[] = [];
let replayInputs: RoundInput[] | null = null;
let usesLeft = CH_USES;
let reverseUntil = -1;
let evIndex = 0;
let elims: { i: number; t: number }[] = [];
let lastRecord: RoundRecord | null = null;
let winnerAt = -1;
let msg: { text: string; t: number; dur: number } | null = null;
let rollLevel = 0;

function newWorld() {
  world = new World(cfg, seed);
  acc = 0;
  evIndex = 0;
  elims = [];
  inputs = [];
  usesLeft = CH_USES;
  reverseUntil = -1;
  winnerAt = -1;
  msg = null;
  seedLabel.textContent = `SEED ${seed}`;
}

function setPhase(p: Phase) {
  phase = p;
  bStart.textContent = p === "running" ? "PAUSE" : p === "paused" ? "RESUME" : p === "over" ? "PLAY AGAIN" : "START";
  bPick.toggleAttribute("disabled", p === "running" || p === "paused");
  bChallenge.toggleAttribute("disabled", p === "running" || p === "paused");
  bReplay.toggleAttribute("disabled", !lastRecord);
}

function start(replay: RoundRecord | null = null) {
  if (replay) {
    seed = replay.seed;
    pick = replay.pick;
    challenge = replay.challenge;
    replayInputs = replay.inputs.slice();
  } else replayInputs = null;
  newWorld();
  updateChallengeButton();
  ensureAudio();
  setPhase("running");
}

// ------------------------------------------------------------ challenge
function reverse() {
  if (phase !== "running" || !challenge || replayInputs || usesLeft <= 0 || world.time < reverseUntil) return;
  inputs.push({ step: world.stepIndex });
  applyReverse();
}
function applyReverse() {
  usesLeft--;
  reverseUntil = world.time + REVERSE_SECONDS;
  world.rings[1].speedScaleTarget = -1;
  playUi(880);
}
function updateChallengeButton() {
  bChallenge.textContent = challenge ? "CHALLENGE: ON" : "CHALLENGE: OFF";
  bChallenge.classList.toggle("on", challenge);
}

// ------------------------------------------------------------ simulation
function stepWorld(dt: number) {
  acc += Math.min(dt, 0.1);
  const h = cfg.physics.dt;
  let guard = 0;
  while (acc >= h && guard++ < 40) {
    if (replayInputs && replayInputs.length && replayInputs[0].step === world.stepIndex) {
      replayInputs.shift();
      applyReverse();
    }
    if (reverseUntil > 0 && world.time >= reverseUntil) {
      world.rings[1].speedScaleTarget = 1;
      reverseUntil = -1;
    }
    world.step();
    acc -= h;
  }
  consumeEvents();
  if (world.winner >= 0 && winnerAt < 0) {
    winnerAt = world.time;
    lastRecord = { seed, pick, challenge, inputs: inputs.slice(), winner: world.winner, order: elims.map((e) => e.i) };
    setTimeout(() => { if (phase === "running") setPhase("over"); }, 1800);
    playWinner();
  }
}

function consumeEvents() {
  const evs = world.events;
  const frame: { s: number; x: number; type: string; b: number }[] = [];
  for (; evIndex < evs.length; evIndex++) {
    const e = evs[evIndex];
    if (e.type === "elim") {
      elims.push({ i: e.a, t: e.t });
      const left = world.n - elims.length;
      if (left === 10 || left === 5 || left === 3) msg = { text: `FINAL ${left}`, t: world.time, dur: 2.2 };
      if (left === 2) msg = { text: "FINAL DUEL", t: world.time, dur: 99 };
      playVoice("elim", 0.42, (e.x - 540) / 540, 0);
    } else if (e.type === "mm" || e.type === "mr" || e.type === "mb") frame.push({ s: e.s, x: e.x, type: e.type, b: e.b });
  }
  // keep the mix clear: only the strongest few impacts per frame
  frame.sort((a, b) => b.s - a.s);
  for (const e of frame.slice(0, 3)) {
    if (e.s < 55) continue;
    playVoice(e.type, A.impactGain(e.s) * 0.5, ((e.x - 540) / 540) * 0.6, e.s, e.b);
  }
  // rolling level from wall-contact speeds
  let r = 0;
  for (let i = 0; i < world.n; i++) if (world.state[i] === 0 && world.contactWall[i]) r += Math.min(world.rollSpeed[i], 900) / 900;
  rollLevel += (r - rollLevel) * 0.2;
}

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
  for (let ring = 0; ring < 3; ring++) bank["mr" + ring] = [150, 300, 500, 750, 220, 640].map((s, k) => voiceBuffer(A.ringClink(s, ring, Rn), 40 + ring * 10 + k));
  bank.mb = [150, 350, 600].map((s, k) => voiceBuffer(A.bumperTick(s, Rn), 80 + k));
  bank.elim = [0, 1, 2].map((k) => voiceBuffer(A.eliminationPlink(Rn), 90 + k));
  bank.win = [1046.5, 1318.5, 1568].map((f, k) => voiceBuffer(A.crystalNote(f, 0.36 + k * 0.04), 95 + k));
  // looping rolling + mechanical textures
  const len = A.SR * 2;
  const roll: A.Stereo = { L: new Float32Array(len), R: new Float32Array(len) };
  A.renderRolling(roll, new Float32Array([1, 1]), new Float32Array([1, 1]), 1, 0.05, 7);
  const mech: A.Stereo = { L: new Float32Array(len), R: new Float32Array(len) };
  A.renderMechanical(mech, new Float32Array([0.8, 0.8]), 1, () => 0.012, 8);
  const loop = (s: A.Stereo, g: GainNode) => {
    const b = ac!.createBuffer(2, len, A.SR);
    // crossfade the loop seam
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

function playVoice(type: string, gain: number, pan: number, strength: number, ring = 0) {
  if (!ac || !soundOn || !master) return;
  const key = type === "mr" ? "mr" + ring : type;
  const arr = bank[key];
  if (!arr) return;
  const idx = type === "elim" ? Math.floor(Math.random() * arr.length) : Math.min(arr.length - 1, Math.floor((strength / 900) * arr.length + Math.random() * 2));
  const src = ac.createBufferSource();
  src.buffer = arr[idx];
  src.playbackRate.value = 0.97 + Math.random() * 0.06;
  const g = ac.createGain();
  g.gain.value = gain * (type === "mm" ? cfg.audio.marbleMarble : type === "mr" ? cfg.audio.marbleRing : type === "mb" ? cfg.audio.bumper : cfg.audio.elimination);
  const p = ac.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, pan));
  src.connect(g).connect(p).connect(master);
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
    s.start(ac!.currentTime + 1.2 + k * 0.2);
  });
}
function playUi(freq: number) {
  if (!ac || !soundOn || !master) return;
  const s = ac.createBufferSource();
  s.buffer = voiceBuffer(A.crystalNote(freq, 0.12), 5);
  const g = ac.createGain();
  g.gain.value = 0.15;
  s.connect(g).connect(master);
  s.start();
}
function updateTextures() {
  if (!ac || !rollGain || !mechGain) return;
  const t = ac.currentTime;
  const live = phase === "running" && winnerAt < 0;
  rollGain.gain.setTargetAtTime(live ? Math.sqrt(rollLevel) * 0.55 * cfg.audio.rolling : 0, t, 0.05);
  mechGain.gain.setTargetAtTime(live ? cfg.audio.mechanical * 3 : 0, t, 0.2);
}

// ------------------------------------------------------------ drawing
function look(): Look {
  const t = world.time;
  const lk: Look = { ...DEFAULT_LOOK };
  lk.outerBright = smoothstep(t - 10);
  lk.specBoost = smoothstep(t - 18);
  const left = world.activeCount;
  lk.marbleContrast = left <= 10 ? 0.8 : 0;
  lk.bgDim = left <= 10 ? 0.8 : 0;
  lk.outerGold = left <= 3 ? 1 : smoothstep(t - 49);
  lk.travelHighlight = t > 28 && winnerAt < 0 ? smoothstep((t - 28) / 1.2) : 0;
  lk.travelAngle = -Math.PI * 0.75 + (t - 28) * 1.9;
  return lk;
}

function draw() {
  const t = world.time;
  const marbles: MarbleView[] = [];
  for (let i = 0; i < world.n; i++) {
    const st = world.state[i];
    let alpha = 1;
    if (st === 1) alpha = 1 - smoothstep((t - world.elimTime[i] - 0.2) / 0.6);
    marbles.push({ x: world.x[i], y: world.y[i], ang: world.ang[i], state: alpha <= 0 ? 2 : st, alpha, selected: i === pick && st === 0 });
  }
  const rings: RingView[] = world.rings.map((r) => ({ phase: r.phase, halfOpen: r.halfOpen }));
  const bs = world.bumperStrength(t);
  const bumpers: BumperView[] = world.bumpers.map((b) => {
    const rise = b.up ? smoothstep((t - b.upTime) / cfg.bumpers.riseDuration) : 0;
    return { x: b.x, y: b.y, r: b.r, rise, field: rise * bs };
  });
  const lk = look();
  const showWinner = winnerAt >= 0 && t > winnerAt + 0.3;
  R.drawBackground(ctx, lk);
  R.drawWorld(ctx, rings, marbles, bumpers, lk, showWinner ? world.winner : -1);

  const L = cfg.layout;
  // counter
  const left = world.activeCount;
  const ca = showWinner ? 1 - smoothstep((t - winnerAt - 0.3) / 0.4) : 1;
  const lastE = elims.length ? elims[elims.length - 1].t : -9;
  const u = (t - lastE) / 0.18;
  const pulse = u >= 0 && u <= 1 ? 1 + 0.08 * Math.sin(Math.PI * u) : 1;
  R.text(ctx, String(left), L.counterX, L.counterY - 16, { size: 108, gradient: ["#FBEBC4", "#D7B067"], outline: 7, shadow: 22, alpha: ca, scale: pulse });
  R.text(ctx, left === 1 ? "COUNTRY LEFT" : "COUNTRIES LEFT", L.counterX, L.counterY + 62, { size: 34, font: R.A.fontBold, color: "#E9EEF6", spacing: 3, alpha: ca * 0.92, shadow: 10 });
  // pick + challenge line
  if (!showWinner) {
    const pickTxt = `YOUR PICK · ${names[pick]}` + (challenge ? `   ·   REVERSE ×${usesLeft}` : "");
    R.text(ctx, pickTxt, L.titleX, 444, { size: 26, font: R.A.fontBold, spacing: 2, color: "#F3E2B8", alpha: 0.9, shadow: 8 });
  }
  // title slot
  if (phase === "ready") {
    R.text(ctx, "PICK YOUR COUNTRY", L.titleX, L.titleY, { size: 72, spacing: 2, outline: 6, shadow: 20, gradient: ["#FFFFFF", "#DCE6F2"] });
  } else if (msg && t - msg.t < msg.dur && !showWinner) {
    const a = smoothstep((t - msg.t) / 0.18) * (1 - smoothstep((t - msg.t - msg.dur + 0.25) / 0.25));
    R.text(ctx, msg.text, L.titleX, L.titleY, { size: 72, spacing: 2, outline: 6, shadow: 20, gradient: ["#FFF1CC", "#E2B866"], alpha: a });
  } else if (t < 4 && phase !== "over") {
    R.text(ctx, "WHO WILL SURVIVE?", L.titleX, L.titleY, { size: 72, spacing: 2, outline: 6, shadow: 20, gradient: ["#FFF1CC", "#E2B866"], alpha: 1 - smoothstep((t - 3.6) / 0.4) });
  }
  // elimination feed
  const recent = elims.length ? elims[elims.length - 1] : null;
  if (recent && t - recent.t < 1.5 && !showWinner) {
    const age = t - recent.t;
    const a = smoothstep(age / 0.12) * (1 - smoothstep((age - 1.25) / 0.25));
    const name = names[recent.i];
    const w = R.measure(ctx, name, 38, R.A.fontBlack, 1);
    const x0 = L.titleX - (48 + w + 18 + 60) / 2;
    R.flagChip(ctx, recent.i, x0 + 17, 1482, 17, a);
    R.text(ctx, name, x0 + 48 + w / 2, 1482, { size: 38, spacing: 1, alpha: a, outline: 4 });
    R.text(ctx, recent.i === pick ? "YOUR PICK OUT" : "OUT", x0 + 48 + w + 18 + (recent.i === pick ? 110 : 30), 1483, { size: 24, font: R.A.fontBold, spacing: 3, color: "#FF9EA8", alpha: a * 0.9 });
  }
  if (phase === "paused") R.text(ctx, "PAUSED", L.titleX, 1552, { size: 40, spacing: 4, color: "#EEF3FA", alpha: 0.85 });

  if (showWinner) drawWinnerCard(t);
}

function drawWinnerCard(t: number) {
  const w = world.winner;
  const k = smootherstep((t - winnerAt - 0.3) / 0.9);
  ctx.fillStyle = `rgba(3,7,18,${(0.66 * k).toFixed(3)})`;
  ctx.fillRect(0, 0, W, H);
  const tx = cfg.layout.arenaX, ty = 860;
  const g = ctx.createRadialGradient(tx, ty, 0, tx, ty, 420);
  g.addColorStop(0, `rgba(255,214,140,${(0.34 * k).toFixed(3)})`);
  g.addColorStop(1, "rgba(255,196,110,0)");
  ctx.fillStyle = g;
  ctx.fillRect(tx - 420, ty - 420, 840, 840);
  const x = world.x[w] + (tx - world.x[w]) * k, y = world.y[w] + (ty - world.y[w]) * k;
  const rad = 22 + 136 * k;
  ctx.save();
  ctx.translate(x, y);
  drawGlassMarble(ctx, rad, R.A.flags[cfg.countries[w][0]].hi, 0);
  ctx.restore();
  const a = smoothstep((t - winnerAt - 1.0) / 0.3);
  R.text(ctx, "WINNER", cfg.layout.titleX, 300, { size: 118, spacing: 6, gradient: ["#FFF3D1", "#D9AC57"], outline: 8, shadow: 26, alpha: a });
  let size = 66;
  while (R.measure(ctx, names[w], size, R.A.fontBlack, 2) > 860 && size > 36) size -= 2;
  R.text(ctx, names[w], cfg.layout.titleX, 1112, { size, spacing: 2, outline: 6, shadow: 16, alpha: a });
  const place = w === pick ? "YOUR COUNTRY WON!" : `YOUR PICK FINISHED #${world.n - elims.findIndex((e) => e.i === pick)}`;
  R.text(ctx, place, cfg.layout.titleX, 1210, { size: 40, spacing: 2, gradient: ["#FFF1CC", "#E2B866"], outline: 5, alpha: a });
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
bSeed.addEventListener("click", () => {
  seed = 1 + Math.floor(Math.random() * 999999);
  newWorld();
  setPhase("ready");
});
bReplay.addEventListener("click", () => { if (lastRecord) start(lastRecord); });
bSound.addEventListener("click", () => {
  soundOn = !soundOn;
  ensureAudio();
  if (ac) { if (soundOn) ac.resume(); master!.gain.setTargetAtTime(soundOn ? 0.9 : 0, ac.currentTime, 0.03); }
  bSound.textContent = soundOn ? "SOUND: ON" : "SOUND: OFF";
  bSound.classList.toggle("on", soundOn);
});
bChallenge.addEventListener("click", () => { challenge = !challenge; updateChallengeButton(); });
bPick.addEventListener("click", () => picker.classList.add("open"));
$("pickClose").addEventListener("click", () => picker.classList.remove("open"));
canvas.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  if (phase === "running") reverse();
  else if (phase === "ready") {
    // tap a marble to pick it
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W, py = ((e.clientY - rect.top) / rect.height) * H;
    for (let i = 0; i < world.n; i++) if (Math.hypot(world.x[i] - px, world.y[i] - py) < cfg.physics.marbleRadius + 4) { pick = i; markPick(); }
  }
});
window.addEventListener("keydown", (e) => {
  if (e.code === "Space") { e.preventDefault(); if (phase === "running") reverse(); else bStart.click(); }
});

const pickButtons: { ci: number; el: HTMLElement }[] = [];
function markPick() {
  for (const p of pickButtons) p.el.classList.toggle("sel", p.ci === pick);
}

// ------------------------------------------------------------ boot
(async () => {
  const flags: Assets["flags"] = {};
  await Promise.all(cfg.countries.map(async ([code]) => {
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
  R = new Renderer(cfg, assets, W, H);
  // picker grid (alphabetical)
  const order = cfg.countries.map((c, i) => i).sort((a, b) => cfg.countries[a][1].localeCompare(cfg.countries[b][1]));
  for (const i of order) {
    const b = document.createElement("button");
    b.innerHTML = `<img src="${__FLAGS__[cfg.countries[i][0]].lo}" alt=""><span>${cfg.countries[i][1]}</span>`;
    b.addEventListener("click", () => { pick = i; markPick(); picker.classList.remove("open"); });
    grid.appendChild(b);
    pickButtons.push({ ci: i, el: b });
  }
  newWorld();
  markPick();
  setPhase("ready");
  $("loading").remove();
  requestAnimationFrame(frame);
})();

void TAU; void keyed; void (0 as unknown as Key);
