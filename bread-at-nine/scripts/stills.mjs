// Render one check frame per shot: node scripts/stills.mjs <outdir> <frame> <frame> ...
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
const [, , out, ...frames] = process.argv;
const serveUrl = await bundle({entryPoint: 'src/index.tsx'});
const chromiumOptions = {gl: 'swangle'};
const browser = await openBrowser('chrome', {chromiumOptions});
const composition = await selectComposition({serveUrl, id: 'Main', puppeteerInstance: browser});
for (const f of frames) {
	await renderStill({serveUrl, composition, frame: Number(f), output: `${out}/f${String(f).padStart(4, '0')}.jpg`, imageFormat: 'jpeg', scale: 0.33, puppeteerInstance: browser, chromiumOptions, timeoutInMilliseconds: 120000});
}
await browser.close({silent: true});
