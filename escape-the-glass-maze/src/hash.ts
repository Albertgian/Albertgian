import type { Recording } from "./simulate";
/** FNV-1a hash over the recorded frame data (determinism check across processes). */
export function recordingHash(rec: Recording): string {
  let h = 0x811c9dc5;
  const feed = (a: Float32Array | Int16Array) => {
    const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
    for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193); }
  };
  feed(rec.marbles); feed(rec.rings); feed(rec.grav); feed(rec.gate);
  return (h >>> 0).toString(16).padStart(8, "0");
}
