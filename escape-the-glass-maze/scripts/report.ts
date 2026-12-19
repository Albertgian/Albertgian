// Writes dist/Simulation_Report.json from the verified simulation + QC + export checks.
import * as fs from "fs";
import * as path from "path";
import { loadConfig, ROOT } from "../src/config";
import { simulate, metrics } from "../src/simulate";
import { recordingHash } from "../src/hash";

const cfg = loadConfig();
const rec = simulate(cfg, cfg.seed);
const m = metrics(cfg, rec);
const read = (f: string) => (fs.existsSync(path.join(ROOT, f)) ? JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8")) : null);
const qc = read("out/qc_report.json");
const ver = read("out/verification.json");
const audio = read("out/audio_report.json");
const sweep = read("out/seed_sweep.json");
const name = (i: number) => cfg.countries[i][1];
const elims = rec.events.filter((e) => e.type === "elim").sort((a, b) => a.t - b.t);
const report = {
  project: "LAST MARBLE STANDING",
  episode: cfg.episode,
  title: cfg.subtitle,
  seed: cfg.seed,
  recordingHash: recordingHash(rec),
  winner: { country: name(rec.winner), code: cfg.countries[rec.winner][0], decidedAtSeconds: +elims[elims.length - 1].t.toFixed(4) },
  eliminationOrder: elims.map((e, k) => ({ out: k + 1, finishingPlace: cfg.countries.length - k, country: name(e.a), code: cfg.countries[e.a][0], timeSeconds: +e.t.toFixed(4), frame: Math.ceil(e.t * 60) })),
  survivorsEvery5Seconds: Object.fromEntries(m.survivorsEvery5s.map((v, k) => [`${(k + 1) * 5}s`, v])),
  milestones: {
    firstEliminationSeconds: +m.firstElim.toFixed(3),
    tenRemainSeconds: +m.t10.toFixed(3),
    fiveRemainSeconds: +m.t5.toFixed(3),
    threeRemainSeconds: +m.t3.toFixed(3),
    twoRemainSeconds: +m.t2.toFixed(3),
    finalEliminationSeconds: +m.tWin.toFixed(3),
    secondsHeldAt: Object.fromEntries(Object.entries(m.dwell).map(([k, v]) => [k, +(v as number).toFixed(3)])),
  },
  quality: {
    nearMisses: m.nearMisses,
    maxMarbleSpeedPxPerSecond: +m.maxSpeed.toFixed(1),
    maxPenetrationPx: +m.maxPenetration.toFixed(3),
    longestQuietSeconds: +m.longestQuiet.toFixed(2),
    physicsImpactsPerSecond: +m.impactsPerSecond.toFixed(1),
    timingScore: +m.score.toFixed(3),
  },
  seedSelection: {
    method: "scripts/select-seed.ts simulated seeds 1-6000 with the episode configuration and ranked them only by timing/quality metrics (never by winning country). Lower score is better.",
    topCandidates: sweep ? sweep.slice(0, 5).map((r: any) => ({ seed: r.seed, score: +r.score.toFixed(2), winSeconds: +r.tWin.toFixed(2) })) : null,
  },
  physics: cfg.physics,
  rings: cfg.rings.map((r) => ({ id: r.id, name: r.name, radius: r.radius, thickness: r.thickness, direction: r.direction > 0 ? "clockwise" : "counterclockwise", startAngleDeg: r.startAngleDeg, openings: r.openingOffsetsDeg.length, speedKeysDegPerSecond: r.speedKeys, openingKeysDeg: r.openingKeys })),
  bumpers: cfg.bumpers,
  tuningNote: cfg.tuningNote,
  countries: cfg.countries.map(([code, n], i) => ({ id: i, code, name: n })),
  qc,
  audio,
  videoVerification: ver,
};
const out = path.join(ROOT, "dist/Simulation_Report.json");
fs.writeFileSync(out, JSON.stringify(report, null, 1));
console.log(out);
