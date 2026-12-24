// Writes dist/Escape_The_Glass_Maze_Report.json from the verified simulation,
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
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, "config/episode02.json"), "utf8"));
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
  deviationsFromBriefValues: {
    reason:
      "With the brief's initial values (gravity 1050, restitution 0.76/0.82, ring speeds 48/36/42/30/18 deg/s, all openings at 0 deg) every tested seed reached the golden exit in 7-22 s. The brief allows adjusting physics, geometry and speeds; a global random/local search over shared parameters (never per-country) found a pacing that lasts the full minute.",
    gravity: { brief: brief.physics.gravity, used: cfg.physics.gravity },
    restitution: { brief: [brief.physics.marbleRestitution, brief.physics.ringRestitution], used: [cfg.physics.marbleRestitution, cfg.physics.ringRestitution] },
    ringSpeedScale: raw.tuning.speeds,
    openingWidthScale: raw.tuning.opens,
    briefRings: brief.rings,
    unchanged: "Radii 160/230/300/370/440, wall thickness 10, marble radius 17, opening counts, rotation directions, golden exit 24 -> 34 deg at 49-50 s, dt 1/240 s, friction and damping.",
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
const out = path.join(ROOT, "dist/Escape_The_Glass_Maze_Report.json");
fs.writeFileSync(out, JSON.stringify(report, null, 1));
console.log(out);
