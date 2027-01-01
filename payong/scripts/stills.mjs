// Render selected frames: node scripts/stills.mjs <outDir> <frame,frame,...>
import {bundle} from '@remotion/bundler';
import {selectComposition, renderStill} from '@remotion/renderer';
import path from 'node:path';
const [out, list] = process.argv.slice(2);
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const browserExecutable = process.env.REMOTION_BROWSER || null;
const chromiumOptions = {gl: 'swangle'};
const composition = await selectComposition({serveUrl, id: 'Main', browserExecutable, chromiumOptions, timeoutInMilliseconds: 120000});
for (const f of list.split(',').map(Number)) {
  const t = Date.now();
  await renderStill({serveUrl, composition, frame: f, output: path.join(out, `f${String(f).padStart(4, '0')}.jpg`), imageFormat: 'jpeg', scale: 0.4, browserExecutable, chromiumOptions, timeoutInMilliseconds: 120000});
  console.log(f, Date.now() - t, 'ms');
}
