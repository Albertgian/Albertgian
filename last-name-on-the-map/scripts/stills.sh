#!/bin/bash
# Render review stills at the given seconds into out/stills and tile them.
cd "$(dirname "$0")/.."
rm -rf out/stills && mkdir -p out/stills
cat > out/stills.mjs <<'JS'
import {bundle} from '@remotion/bundler';
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';
const serveUrl = await bundle({entryPoint: 'src/index.ts'});
const browser = await openBrowser('chrome', {chromiumOptions: {gl: 'swangle'}, browserExecutable: process.env.REMOTION_BROWSER});
const composition = await selectComposition({serveUrl, id: 'Main', puppeteerInstance: browser});
let i = 0;
for (const s of process.argv.slice(2)) {
	await renderStill({serveUrl, composition, puppeteerInstance: browser, frame: Math.round(Number(s) * 30), output: `out/stills/s${String(i++).padStart(2, '0')}.png`, chromiumOptions: {gl: 'swangle'}, scale: 0.25});
}
await browser.close({silent: true});
JS
node out/stills.mjs "$@" && ffmpeg -v error -y -pattern_type glob -i 'out/stills/s*.png' -vf "tile=5x$(( ($#+4)/5 ))" -frames:v 1 out/sheet.png
