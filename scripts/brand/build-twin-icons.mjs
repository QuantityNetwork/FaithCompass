/**
 * The Decision Twin's browser icons and link-preview image, from the owner's logo (traced by trace_sagolik.py): its two
 * heads on white for the icons, the whole logo with the homepage headline in Figtree for the preview.
 *
 *   node scripts/brand/build-twin-icons.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const font = readFileSync(join(ROOT, 'public/fonts/de42cfb9a3b980ae-s.p.woff2')).toString('base64');
const NAVY = '#000c48';
const svg = (name) => `data:image/svg+xml;base64,${readFileSync(join(ROOT, `public/brand/decision-twin/${name}.svg`)).toString('base64')}`;
const MARK = svg('decision-twin-mark');
const LOGO = svg('decision-twin-logo-by-sagolik');
const head = `<style>@font-face{font-family:F;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:300 900}*{box-sizing:border-box;margin:0}body{font-family:F}img{display:block}</style>`;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await browser.newPage();
async function shot(width, height, html) {
  await page.setViewportSize({ width, height });
  await page.setContent(`${head}${html}`);
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  return page.screenshot({ omitBackground: true });
}
/** `radius` and `mark`: shares of the side. Maskable and Apple icons are full squares; the system rounds and crops them. */
const icon = (size, radius, mark) =>
  shot(size, size, `<div style="width:${size}px;height:${size}px;border-radius:${size * radius}px;background:#fff;display:grid;place-items:center"><img src="${MARK}" style="width:${size * mark}px"></div>`);
const put = (p, buf) => writeFileSync(join(ROOT, p), buf);

for (const size of [192, 512]) put(`public/brand/decision-twin/icon-${size}.png`, await icon(size, 0, 0.64));
put('src/app/institutional/icon.png', await icon(96, 0.18, 0.86));
put('src/app/institutional/apple-icon.png', await icon(180, 0, 0.72));

// favicon.ico: PNGs at the three sizes browsers and Windows use, in an ICO container.
const pngs = [];
for (const size of [16, 32, 48]) pngs.push([size, await icon(size, 0.18, 0.92)]);
const dir = Buffer.alloc(6 + 16 * pngs.length);
dir.writeUInt16LE(1, 2);
dir.writeUInt16LE(pngs.length, 4);
let offset = dir.length;
pngs.forEach(([size, png], i) => {
  const at = 6 + 16 * i;
  dir.writeUInt8(size, at);
  dir.writeUInt8(size, at + 1);
  dir.writeUInt16LE(1, at + 4);
  dir.writeUInt16LE(32, at + 6);
  dir.writeUInt32LE(png.length, at + 8);
  dir.writeUInt32LE(offset, at + 12);
  offset += png.length;
});
put('public/brand/decision-twin/favicon.ico', Buffer.concat([dir, ...pngs.map(([, png]) => png)]));

put(
  'src/app/institutional/opengraph-image.png',
  await shot(
    1200,
    630,
    `<div style="width:1200px;height:630px;background:#fff;color:${NAVY};padding:80px 84px;display:flex;flex-direction:column;justify-content:space-between">
      <img src="${LOGO}" style="width:640px">
      <p style="font-weight:600;font-size:76px;line-height:1.08;letter-spacing:-0.025em;max-width:1000px">Know what a decision rests on before you approve it.</p>
    </div>`,
  ),
);
await browser.close();
