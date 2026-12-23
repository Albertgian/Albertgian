// Render one still per scene (mid-shot) for review: node scripts/stills.mjs out/dir [at=0.6]
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import {readFileSync, mkdirSync} from 'node:fs';
const [, , dir, at = '0.6', only, ep = ''] = process.argv;
mkdirSync(dir, {recursive: true});
const lines = JSON.parse(readFileSync(`src/timeline${ep}.json`));
const serveUrl = await bundle({entryPoint: 'src/index.ts'});
const chromiumOptions = {gl: 'swangle'};
const browser = await openBrowser('chrome', {chromiumOptions, browserExecutable: process.env.REMOTION_BROWSER});
const composition = await selectComposition({serveUrl, id: `Main${ep}`, puppeteerInstance: browser});
for (let i = 0; i < lines.length; i++) {
	if (only && !only.split(',').includes(String(i))) continue;
	const l = lines[i];
	const start = Date.now();
	await renderStill({serveUrl, composition, puppeteerInstance: browser, chromiumOptions, frame: Math.round(l.from + (l.to - l.from) * Number(at)), output: `${dir}/s${String(i).padStart(2, '0')}.jpg`, imageFormat: 'jpeg', scale: 0.5});
	console.log(i, Date.now() - start, 'ms');
}
await browser.close({silent: false});
