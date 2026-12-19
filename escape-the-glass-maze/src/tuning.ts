// Global tuning transform used by the seed/parameter search. All parameters
// are global (geometry, speeds, gravity); none refers to a country.
import type { EpisodeConfig, Key } from "./physics";

export interface Tuning {
  speed?: number; // scale of every ring speed
  speeds?: number[]; // per-ring speed scale
  open?: number; // scale of inner (rings 1-4) opening widths
  opens?: number[]; // per-ring opening scale
  g?: number; // gravity magnitude
  starts?: number[]; // ring start angles (deg)
  damping?: number;
  e?: number; // marble restitution (walls +0.06)
}

export function applyTuning(base: EpisodeConfig, P: Tuning): EpisodeConfig {
  const cfg: EpisodeConfig = JSON.parse(JSON.stringify(base));
  cfg.rings.forEach((r, k) => {
    const sp = (P.speeds?.[k] ?? 1) * (P.speed ?? 1);
    r.speedKeys = r.speedKeys.map(([t, v]) => [t, +(v * sp).toFixed(3)] as Key);
    const op = (P.opens?.[k] ?? 1) * (k < cfg.rings.length - 1 ? P.open ?? 1 : 1);
    r.openingKeys = r.openingKeys.map(([t, v]) => [t, +(v * op).toFixed(3)] as Key);
    if (P.starts) r.startAngleDeg = P.starts[k];
  });
  if (P.g) cfg.physics.gravity = P.g;
  if (P.damping) cfg.physics.linearDamping = P.damping;
  if (P.e !== undefined) {
    cfg.physics.marbleRestitution = P.e;
    cfg.physics.ringRestitution = Math.min(0.95, P.e + 0.06);
  }
  return cfg;
}
