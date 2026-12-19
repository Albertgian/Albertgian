// Writes the English SRT from the same caption cues the film burns in (src/overlay/captions.ts).
import {buildSync} from 'esbuild';
import {writeFileSync, mkdirSync} from 'fs';
const out = buildSync({entryPoints: ['src/overlay/captions.ts'], bundle: true, format: 'cjs', platform: 'node', write: false, external: ['three'], loader: {'.json': 'json'}});
const m = {exports: {}}; new Function('module', 'exports', 'require', out.outputFiles[0].text)(m, m.exports, (await import('module')).createRequire(import.meta.url));
const path = process.argv[2] || 'out/Myth_or_Real_EP02_English.srt';
writeFileSync(path, m.exports.toSRT(m.exports.CUES));
console.log(`wrote ${path}: ${m.exports.CUES.length} cues`);
