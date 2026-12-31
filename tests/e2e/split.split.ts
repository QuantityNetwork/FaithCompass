/**
 * The production arrangement: AbrahamMoses and the Decision Twin on two addresses, from one build
 * (src/lib/site/fronts.mjs). Redirects and canonical links are fixed at build time, so this needs its own build:
 *
 *   npm run test:e2e:split
 */
import { type ChildProcess, spawn } from 'node:child_process';
import { request } from 'node:http';
import { join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { type Browser, chromium } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '../..');
const PORT = 3417;
const RECORD = `http://record.localhost:${PORT}`;
const TWIN = `http://twin.localhost:${PORT}`;
let server: ChildProcess;
let browser: Browser;

/** One request, no redirects followed. The host goes in the header, so the test needs no DNS for *.localhost. */
function get(url: string): Promise<{ status: number; location: string | undefined; type: string; body: string }> {
  const u = new URL(url);
  return new Promise((resolve, reject) => {
    const r = request({ host: '127.0.0.1', port: PORT, path: u.pathname + u.search, headers: { host: u.host } }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (d) => (body += d));
      res.on('end', () => resolve({ status: res.statusCode!, location: res.headers.location, type: res.headers['content-type'] ?? '', body }));
    });
    r.on('error', reject);
    r.end();
  });
}
const head = (html: string, re: RegExp) => html.match(re)?.[1];

beforeAll(async () => {
  const manifest = join(ROOT, '.next/routes-manifest.json');
  if (!existsSync(manifest) || !readFileSync(manifest, 'utf8').includes(TWIN)) throw new Error('This build is not split. Run `npm run test:e2e:split`, which builds it.');
  server = spawn(join(ROOT, 'node_modules/.bin/next'), ['start', '-p', String(PORT)], {
    cwd: ROOT,
    env: { ...process.env, ABRAHAMMOSES_PUBLIC_ORIGIN: RECORD, DECISION_TWIN_PUBLIC_ORIGIN: TWIN, NEXT_TELEMETRY_DISABLED: '1' },
    stdio: 'ignore',
  });
  for (let i = 0; i < 60; i++) {
    if (await get(`${RECORD}/api/v1`).then((r) => r.status === 200, () => false)) break;
    await new Promise((r) => setTimeout(r, 500));
  }
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined) });
});
afterAll(async () => {
  await browser?.close();
  server?.kill();
});

describe('the Decision Twin’s address', () => {
  it('has its own homepage, robots, sitemap, icon, manifest and 404, none of them the record’s', async () => {
    const home = await get(`${TWIN}/`);
    expect(home.status).toBe(200);
    expect(head(home.body, /<title>([^<]+)</)).toBe('Decision Twin by Sagolik');
    expect(head(home.body, /<link rel="canonical" href="([^"]+)"/)).toBe(TWIN);
    expect(head(home.body, /property="og:image" content="([^"]+)"/)).toContain(`${TWIN}/institutional/opengraph-image`);
    expect((await get(`${TWIN}/robots.txt`)).body).toContain(`Sitemap: ${TWIN}/sitemap.xml`);
    expect((await get(`${TWIN}/manifest.webmanifest`)).body).not.toContain('AbrahamMoses');
    const urls = [...(await get(`${TWIN}/sitemap.xml`)).body.matchAll(/<loc>([^<]+)</g)].map((m) => m[1]);
    expect(urls).toContain(`${TWIN}/`);
    for (const u of urls) {
      const r = await get(u);
      expect(r.status, u).toBe(200);
      expect(new URL(head(r.body, /<link rel="canonical" href="([^"]+)"/)!).href, u).toBe(new URL(u).href);
    }
    for (const p of ['/nothing-here', '/nothing/here', '/institutional/nothing-here']) {
      const r = await get(`${TWIN}${p}`);
      expect(r.status, p).toBe(404);
      expect(r.body, p).toContain('Page not found · Decision Twin');
      expect(head(r.body, /<title>([^<]+)</), p).not.toContain('AbrahamMoses');
    }
  });

  it('sends the record’s pages and endpoints to the record, query included', async () => {
    for (const p of ['/research', '/claims/AM-CLAIM-000187?rev=2', '/libraries', '/api/v1/claims?limit=1', '/mcp', '/search-index.json']) expect(await get(`${TWIN}${p}`), p).toMatchObject({ status: 308, location: `${RECORD}${p}` });
    expect((await get(`${TWIN}/institutional`)).location).toMatch(/\/$/);
    expect((await get(`${TWIN}/privacy`)).location).toMatch(/\/institutional\/privacy$/);
  });
});

describe('the record’s address', () => {
  it('sends Decision Twin pages to their own address and keeps its own', async () => {
    expect(await get(`${RECORD}/institutional`)).toMatchObject({ status: 308, location: `${RECORD}/libraries` });
    for (const p of ['/institutional/decision-room/sample?r=P3', '/institutional/decision-room/passport/DP1-x', '/institutional/decision-twin/terms', '/institutional/trust/dpa', '/institutional/privacy']) expect(await get(`${RECORD}${p}`), p).toMatchObject({ status: 308, location: `${TWIN}${p}` });
    expect((await get(`${RECORD}/sitemap.xml`)).body).not.toContain('/institutional');
    const home = await get(`${RECORD}/`);
    expect(home.body.match(/href="http:\/\/twin\.localhost[^"]*"/g)).toEqual([`href="${TWIN}/"`]);
  });

  it('answers what issued passports name on both addresses, and keeps members’ pages until sign-in has moved', async () => {
    for (const o of [RECORD, TWIN]) {
      expect((await get(`${o}/.well-known/abrahammoses-passport-keys.json`)).status, o).toBe(200);
      expect((await get(`${o}/api/institutional/decision-room/case`)).status, o).toBe(200);
      for (const p of ['/institutional/workspace', '/institutional/workspace/sign-in', '/institutional/workspace/deep-analysis', '/institutional/decision-room']) expect((await get(`${o}${p}`)).status, `${o}${p}`).toBe(200);
    }
  });
});

describe('in a browser', () => {
  it('moves between the two sites and shows each its own menu, without console errors', async () => {
    const page = await browser.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    const front = () => page.locator('header.am-hdr').getAttribute('data-front');
    await page.goto(`${TWIN}/`, { waitUntil: 'networkidle' });
    expect(await front()).toBe('decision-twin');
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Trust' }).click();
    await page.waitForURL(`${TWIN}/institutional/trust`);
    await page.locator('a.dtw-brand').first().click();
    await page.waitForURL(`${TWIN}/`);
    expect(await front()).toBe('decision-twin');
    expect(await page.locator('main').innerText()).not.toContain('AbrahamMoses');
    await page.getByRole('link', { name: 'See what the case rested on' }).click();
    await page.waitForURL(`${TWIN}/institutional/cases/silicon-valley-bank`);
    expect(await front()).toBe('decision-twin');
    await page.goto(`${RECORD}/`, { waitUntil: 'networkidle' });
    expect(await front()).toBe('abrahammoses');
    await page.locator(`main a[href="${TWIN}/"]`).click();
    await page.waitForURL(`${TWIN}/`);
    // A members' page on the earlier address: Decision Twin menu, whose links lead to the Decision Twin's own address.
    for (const path of ['/institutional/workspace/sign-in', '/institutional/decision-room', '/institutional/workspace/deep-analysis']) {
      await page.goto(`${RECORD}${path}`, { waitUntil: 'networkidle' });
      expect(await front(), path).toBe('decision-twin');
      expect(await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Trust' }).getAttribute('href')).toBe(`${TWIN}/institutional/trust`);
    }
    expect(errors).toEqual([]);
    await page.close();
  });
});
