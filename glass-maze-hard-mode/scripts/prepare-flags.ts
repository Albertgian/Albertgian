// Rasterises the 40 country flags from the open-source `flag-icons` SVG set
// (MIT licence, square 1x1 variants) into local PNG textures.
import * as fs from "fs";
import * as path from "path";
import { Resvg } from "@resvg/resvg-js";
import { loadConfig, ROOT } from "../src/config";

const cfg = loadConfig();
const src = path.join(ROOT, "node_modules", "flag-icons", "flags", "1x1");
const dst = path.join(ROOT, "assets", "flags");
fs.mkdirSync(dst, { recursive: true });
const colors: Record<string, [number, number, number]> = {};
for (const [code] of cfg.countries) {
  const svg = fs.readFileSync(path.join(src, `${code}.svg`), "utf8");
  for (const size of [96, 256, 512]) {
    const png = new Resvg(svg, { fitTo: { mode: "width", value: size } }).render();
    fs.writeFileSync(path.join(dst, `${code}_${size}.png`), png.asPng());
    if (size === 96) {
      // average colour inside the central disc (what the marble shows)
      const px = png.pixels;
      let r = 0, g = 0, b = 0, c = 0;
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        if ((x - 47.5) ** 2 + (y - 47.5) ** 2 > 44 ** 2) continue;
        const i = (y * size + x) * 4;
        r += px[i]; g += px[i + 1]; b += px[i + 2]; c++;
      }
      colors[code] = [Math.round(r / c), Math.round(g / c), Math.round(b / c)];
    }
  }
}
// rectangular 4:3 flags for the winner card / thumbnail
for (const [code] of cfg.countries) {
  const svg = fs.readFileSync(path.join(ROOT, "node_modules", "flag-icons", "flags", "4x3", `${code}.svg`), "utf8");
  fs.writeFileSync(path.join(dst, `${code}_4x3.png`), new Resvg(svg, { fitTo: { mode: "width", value: 480 } }).render().asPng());
  fs.writeFileSync(path.join(dst, `${code}_4x3_small.png`), new Resvg(svg, { fitTo: { mode: "width", value: 160 } }).render().asPng());
}
fs.writeFileSync(path.join(dst, "colors.json"), JSON.stringify(colors, null, 1));
fs.copyFileSync(path.join(ROOT, "node_modules", "flag-icons", "LICENSE"), path.join(dst, "LICENSE-flag-icons.txt"));
console.log(`rasterised ${cfg.countries.length} flags`);
