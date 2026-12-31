/**
 * The Decision Twin's browser icons and link-preview image, typeset in the site's own typeface (Figtree). There is no
 * drawn logo yet: the name is set in plain type everywhere, and these follow it. Replace them when a logo exists.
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
const NAVY = '#091121';
const head = `<style>@font-face{font-family:F;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:300 900}*{box-sizing:border-box;margin:0}body{font-family:F}</style>`;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await browser.newPage();
async function shot(width, height, html, opts = {}) {
  await page.setViewportSize({ width, height });
  await page.setContent(`${head}${html}`);
  await page.evaluate(() => document.fonts.ready);
  return page.screenshot({ omitBackground: true, ...opts });
}
/** `radius`: share of the side. Maskable and Apple icons are full squares; the system rounds them. */
const mark = (size, radius) =>
  shot(size, size, `<div style="width:${size}px;height:${size}px;border-radius:${size * radius}px;background:${NAVY};color:#fff;display:grid;place-items:center;font-weight:650;font-size:${size * 0.5}px;letter-spacing:-0.03em;line-height:1">DT</div>`);
const put = (p, buf) => writeFileSync(join(ROOT, p), buf);

for (const size of [192, 512]) put(`public/brand/decision-twin/icon-${size}.png`, await mark(size, 0));
put('src/app/institutional/icon.png', await mark(96, 0.18));
put('src/app/institutional/apple-icon.png', await mark(180, 0));

// favicon.ico: one 48px PNG in an ICO container.
const png = await mark(48, 0.18);
const ico = Buffer.alloc(22);
ico.writeUInt16LE(1, 2);
ico.writeUInt16LE(1, 4);
ico.writeUInt8(48, 6);
ico.writeUInt8(48, 7);
ico.writeUInt16LE(1, 10);
ico.writeUInt16LE(32, 12);
ico.writeUInt32LE(png.length, 14);
ico.writeUInt32LE(22, 18);
put('public/brand/decision-twin/favicon.ico', Buffer.concat([ico, png]));

put(
  'src/app/institutional/opengraph-image.png',
  await shot(
    1200,
    630,
    `<div style="width:1200px;height:630px;background:${NAVY};color:#fff;padding:84px 88px;display:flex;flex-direction:column;justify-content:space-between">
      <p style="font-weight:600;font-size:84px;line-height:1.06;letter-spacing:-0.025em;max-width:980px">Know what a decision rests on before you approve it.</p>
      <p style="font-size:38px;letter-spacing:-0.01em"><b style="font-weight:600">Decision Twin</b> <span style="color:#b4c0d2">by Sagolik</span></p>
    </div>`,
  ),
);
await browser.close();
