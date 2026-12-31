// Render the full video: node scripts/render.mjs
import {bundle} from '@remotion/bundler';
import {selectComposition, renderMedia} from '@remotion/renderer';
import path from 'node:path';
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const chromiumOptions = {gl: 'swangle'};
const composition = await selectComposition({serveUrl, id: 'Main', chromiumOptions, timeoutInMilliseconds: 120000});
let last = -1;
await renderMedia({serveUrl, composition, codec: 'h264', crf: 17, concurrency: 4, chromiumOptions, jpegQuality: 94, audioBitrate: '256k',
  timeoutInMilliseconds: 120000, outputLocation: 'out/ang-payong.mp4',
  onProgress: ({progress}) => { const p = Math.floor(progress * 10); if (p !== last) { last = p; console.log(`${p * 10}%`); } }});
console.log('DONE');
