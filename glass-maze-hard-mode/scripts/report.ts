// Writes dist/Glass_Maze_Hard_Mode_Report.json from the verified simulation,
// QC, audio and export checks.
import * as fs from "fs";
import * as path from "path";
import { loadConfig, ROOT } from "../src/config";
import { simulate, metrics, standingAt } from "../src/simulate";
import { recordingHash } from "../src/hash";
import { GATE } from "../src/physics";

const cfg = loadConfig();
const rec = simulate(cfg, cfg.seed);
const m = metrics(cfg, rec);
const read = (f: string) => (fs.existsSync(path.join(ROOT, f)) ? JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8")) : null);
const qc = read("out/qc_report.json");
const ver = read("out/verification.json");
const audio = read("out/audio_report.json");
const sweep = read("out/seed_sweep.json");
const name = (i: number) => cfg.countries[i][1];
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, "config/episode03.json"), "utf8"));
const fr = (t: number) => Math.min(rec.frames - 1, Math.round(t * rec.fps));
const escapes = rec.events.filter((e) => e.type === "escape").sort((a, b) => a.t - b.t);
const crosses = rec.events.filter((e) => e.type === "cross" && e.t <= rec.winnerTime);
const gateName = (c: number) => Object.keys(GATE).find((k) => (GATE as any)[k] === c);
const standings: Record<string, any> = {};
for (let t = 5; t <= 55; t += 5) {
  const s = standingAt(cfg, rec, fr(t));
  standings[`${t}s`] = { mostAdvancedChamber: s.topChamber + 1, marblesInIt: s.topCount, top3: s.order.slice(0, 3).map(name) };
}
const brief = raw.briefOriginal;
const report = {
  project: cfg.project,
  episode: cfg.episode,
  title: cfg.title,
  seed: cfg.seed,
  recordingHash: recordingHash(rec),
  winner: { country: name(rec.winner), code: cfg.countries[rec.winner][0], id: rec.winner, escapeTimeSeconds: +rec.winnerTime.toFixed(4), escapeFrame: Math.ceil(rec.winnerTime * rec.fps) },
  otherEscapesBeforeVideoEnd: escapes.slice(1).map((e) => ({ country: name(e.a), t: +e.t.toFixed(4) })),
  race: {
    firstChamberCrossSeconds: +m.firstCross.toFixed(3),
    forwardCrossesInFirst5s: m.crossesFirst5s,
    firstMarbleInOuterChamberSeconds: +m.firstInOuter.toFixed(3),
    soleLeaders: m.leaders,
    leadChanges: m.leadChanges,
    backwardChamberMoves: m.backward,
    totalChamberCrossings: crosses.length,
    shortcutPasses: m.shortcutPasses,
    shortcutForwardPasses: m.shortcutForward,
    nearMissesAtGoldenExit: m.nearMisses,
    occupiedChambersEvery5s: m.chambersAt,
    standingsEvery5s: standings,
  },
  shortcut: {
    ring: cfg.shortcut.ring + 1,
    events: rec.events.filter((e) => e.type === "gate").map((e) => ({ t: +e.t.toFixed(3), event: gateName(e.b) })),
    secondsDelayedBecauseOccupied: +rec.gateBlockedSeconds.toFixed(3),
    note: "Scripted equally for every marble; closing only advances while no marble is inside the gate span.",
  },
  physics: cfg.physics,
  gravityKeysDeg: raw.gravityKeys,
  rings: cfg.rings.map((r) => ({ id: r.id, name: r.name, material: r.material, color: r.color, radius: r.radius, thickness: r.thickness, direction: r.direction > 0 ? "clockwise" : "counterclockwise", startAngleDeg: r.startAngleDeg, openingOffsetsDeg: r.openingOffsetsDeg, speedKeysDegPerSecond: r.speedKeys, openingKeysDeg: r.openingKeys })),
  bumpers: cfg.bumpers,
  tuningFromStartingDesign: {
    reason:
      "The hard-mode starting design (gravity 1000, restitution 0.60/0.66, ring speeds 52/40/44/34/26/16 deg/s, openings 40/36/24/26/24/20 deg, all openings at 0 deg) let the first marble escape after 11-17 s on every seed tested. A global random + local search over shared parameters (never per-country) found settings that make the race last the full minute while keeping six rings and narrower openings than Episode 02.",
    gravity: { start: brief.physics.gravity, used: cfg.physics.gravity },
    restitution: { start: [brief.physics.marbleRestitution, brief.physics.ringRestitution], used: [cfg.physics.marbleRestitution, cfg.physics.ringRestitution] },
    ringSpeedScale: raw.tuning.speeds,
    openingWidthScale: raw.tuning.opens,
    startingRings: brief.rings,
  },
  seedSelection: {
    method: "scripts/select-seed.ts simulated each seed with the episode configuration for several golden-exit start angles and ranked them only by pacing/quality metrics (escape time, chamber spread, lead changes, backward moves, near misses). Country identities are never inputs. Lower score is better.",
    evaluated: sweep?.evaluated ?? raw.selection?.evaluated,
    chosen: { seed: cfg.seed, goldenExitStartDeg: cfg.rings[cfg.rings.length - 1].startAngleDeg, score: +m.score.toFixed(3) },
    topCandidates: sweep ? sweep.top.slice(0, 6).map((r: any) => ({ seed: r.seed, outerStart: r.outerStart, score: r.score, winSeconds: r.tWin })) : null,
  },
  countries: cfg.countries.map(([code, n], i) => ({ id: i, code, name: n })),
  qc,
  audio,
  videoVerification: ver,
};
const out = path.join(ROOT, "dist/Glass_Maze_Hard_Mode_Report.json");
fs.writeFileSync(out, JSON.stringify(report, null, 1));
console.log(out);
