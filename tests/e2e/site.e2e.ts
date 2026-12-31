/**
 * Browser acceptance tests against the production build.
 *
 *   npm run build && npm run test:e2e
 *
 * Starts `next start` on a free port (or uses E2E_BASE_URL) and drives it with
 * Chromium: server-rendered content without JavaScript, phone-width layout,
 * keyboard operation of the Dependency Explorer, local-only research traces,
 * and an axe-core WCAG 2.2 AA scan of the main pages.
 */

import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '../..');
let base = process.env.E2E_BASE_URL ?? '';
let server: ChildProcess | null = null;
let browser: Browser;

async function freePort(): Promise<number> {
  return new Promise((resolve) => {
    const s = createServer();
    s.listen(0, () => {
      const port = (s.address() as { port: number }).port;
      s.close(() => resolve(port));
    });
  });
}

beforeAll(async () => {
  if (!base) {
    if (!existsSync(join(ROOT, '.next', 'BUILD_ID'))) throw new Error('No production build. Run `npm run build` first.');
    const port = await freePort();
    base = `http://localhost:${port}`;
    server = spawn(join(ROOT, 'node_modules/.bin/next'), ['start', '-p', String(port)], {
      cwd: ROOT,
      env: { ...process.env, ABRAHAMMOSES_PUBLIC_ORIGIN: base, NEXT_TELEMETRY_DISABLED: '1' },
      stdio: 'ignore',
    });
    for (let i = 0; i < 60; i++) {
      try {
        if ((await fetch(`${base}/api/v1`)).ok) break;
      } catch {
        /* not yet listening */
      }
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined) });
});

afterAll(async () => {
  await browser?.close();
  server?.kill();
});

async function page(opts: Parameters<Browser['newContext']>[0] = {}): Promise<{ context: BrowserContext; page: Page; errors: string[] }> {
  const context = await browser.newContext(opts);
  const p = await context.newPage();
  const errors: string[] = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return { context, page: p, errors };
}

/** A fixed synthetic passport (case DT-PC-001 v1.0.0, P1 and P2 rejected, generated 2026-10-20T16:00:00Z). */
const PASSPORT_PATH = '/institutional/decision-room/passport/DP1-eyJhIjp7ImNvbmNlbnRyYXRpb24iOjIyLCJjb3ZNYXgiOjMuNSwiZGVidCI6MTI0LCJncm93dGgiOjEyLCJpbnRlcmVzdCI6MTAuNSwibWFyZ2luIjoxNy41LCJtaW5MaXEiOjEwLCJyZWplY3RlZCI6WyJQMSIsIlAyIl0sInZlcmlmaWVkIjpbIkRPQy0wMSIsIkRPQy0xMCJdfSwiY2FzZSI6IkRULVBDLTAwMSIsImNhc2VWZXJzaW9uIjoiMS4wLjAiLCJ0IjoiMjAyNi0xMC0yMFQxNjowMDowMFoiLCJ2IjoxfQ';

const PAGES = [
  '/',
  '/research',
  '/research?q=What%20changed%20concerning%20priesthood%20under%20the%20New%20Covenant%3F',
  '/research?dossier=covenants',
  '/research?dossier=covenants&view=graph',
  '/research?dossier=covenants&view=table',
  '/research?dossier=covenants&inspect=AM-CLAIM-000187',
  '/research?case=torah-permanence&state=externally_reviewed',
  '/research?q=photosynthesis%20chlorophyll',
  '/research/torah-permanence',
  '/research/priesthood-new-covenant',
  '/research/ibrahim-heirs-and-revelation',
  '/research/restoration-priesthood-authority',
  '/claims',
  '/claims/AM-CLAIM-000191',
  '/covenants',
  '/doctrine',
  '/traditions',
  '/traditions/rabbinic-judaism',
  '/compare',
  '/hermeneutics',
  '/corpus',
  '/methodology',
  '/system',
  '/about',
  '/libraries',
  '/institutional',
  '/institutional/privacy',
  '/changelog',
  '/developers',
  '/status',
  '/privacy',
  '/terms',
  '/evidence',
  '/institutional/decision-twin',
  '/institutional/decision-twin/terms',
  '/institutional/decision-room',
  '/institutional/decision-room/sample',
  '/institutional/decision-room/sample?r=P1,P2&g=6',
  '/institutional/cases/silicon-valley-bank',
  '/institutional/workspace',
  '/institutional/workspace/sign-in',
  PASSPORT_PATH,
  ...['', '/anatomy', '/verify', '/keys', '/revocations', '/verifier', '/policy', '/standards', '/spec'].map((p) => `/institutional/decision-passport${p}`),
  ...['', '/subprocessors', '/dpa', '/questionnaire'].map((p) => `/institutional/trust${p}`),
];

describe('server-rendered content', () => {
  it('delivers the record in the HTML, with no loading placeholders', async () => {
    const checks: Array<[string, string]> = [
      ['/claims', 'Hebrews identifies Jesus as High Priest according to the order of Melchizedek.'],
      ['/claims/AM-CLAIM-000191', 'The Melchizedekian priesthood of Christ supersedes the Levitical priesthood'],
      ['/covenants', 'The Noahic covenant preserves the created order'],
      ['/doctrine', 'Melchizedek blesses Abram and receives a tithe'],
      ['/hermeneutics', 'Apostolic exegesis is authoritative'],
      ['/research/ibrahim-heirs-and-revelation', 'neither a Jew nor a Christian'],
    ];
    for (const [path, text] of checks) {
      const html = await (await fetch(`${base}${path}`)).text();
      expect(html, path).toContain(text.replace(/'/g, '&#x27;').split('&#x27;')[0]);
      expect(html.toLowerCase(), path).not.toMatch(/loading the record|loading graph|loading…/);
    }
  });

  it('renders a simulation server-side from the URL, so a shared link works without JavaScript', async () => {
    const { context, page: p } = await page({ javaScriptEnabled: false });
    await p.goto(`${base}/research/priesthood-new-covenant`);
    await p.getByRole('button', { name: /AM-AX-002/ }).first().click();
    await p.waitForURL(/reject=AM-AX-002/);
    await expect(p.getByRole('status').first().textContent()).resolves.toMatch(/Rejected AM-AX-002/);
    await context.close();
  });

  it('serves canonical links, a sitemap with every claim, and robots rules', async () => {
    const html = await (await fetch(`${base}/claims/AM-CLAIM-000184`)).text();
    expect(html).toContain(`<link rel="canonical" href="${base}/claims/AM-CLAIM-000184"/>`);
    const sitemap = await (await fetch(`${base}/sitemap.xml`)).text();
    expect(sitemap).toContain(`${base}/claims/AM-CLAIM-000274`);
    expect(sitemap).toContain(`${base}/research/torah-permanence`);
    const robots = await (await fetch(`${base}/robots.txt`)).text();
    expect(robots).toContain('Disallow: /api/');
    expect(robots).toContain(`Sitemap: ${base}/sitemap.xml`);
  });
});

describe('layout', () => {
  it('has no horizontal overflow at phone width', async () => {
    const { context, page: p } = await page({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true });
    for (const path of PAGES) {
      await p.goto(`${base}${path}`);
      const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, path).toBeLessThanOrEqual(1);
    }
    await context.close();
  });

  it('loads every main page without console errors', async () => {
    const { context, page: p, errors } = await page();
    for (const path of PAGES) {
      await p.goto(`${base}${path}`, { waitUntil: 'networkidle' });
    }
    expect(errors).toEqual([]);
    await context.close();
  });
});

describe('Dependency Explorer', () => {
  it('recalculates from the keyboard, keeps the rival position standing, and updates the URL', async () => {
    const { context, page: p } = await page();
    await p.goto(`${base}/research/priesthood-new-covenant`);
    const toggle = p.getByRole('button', { name: /AM-AX-002/ }).first();
    await toggle.focus();
    await p.keyboard.press('Space');
    await expect.poll(() => p.getByRole('status').first().textContent()).toMatch(/Rejected AM-AX-002/);
    expect(p.url()).toContain('reject=AM-AX-002');
    await expect(toggle.getAttribute('aria-pressed')).resolves.toBe('true');

    // The supersession thesis survives on its second derivation; the rival position is untouched.
    const positions = p.locator('#explorer .position');
    await expect(positions.filter({ hasText: 'AM-CLAIM-000191' }).first().textContent()).resolves.toMatch(/Support weakened/);
    await expect(positions.filter({ hasText: 'AM-CLAIM-000197' }).first().textContent()).resolves.toMatch(/Supported under selected assumptions/);

    // Graph nodes are reachable by keyboard and open the inspector.
    const node = p.locator('g.graph-node[aria-label^="AM-CLAIM-000191"]');
    await node.focus();
    await p.keyboard.press('Enter');
    await expect(p.locator('.inspector').textContent()).resolves.toMatch(/still holds/);
    await context.close();
  });

  it('applies a tradition lens', async () => {
    const { context, page: p } = await page();
    await p.goto(`${base}/research/torah-permanence`);
    await p.getByLabel('Read through a tradition’s lens').selectOption('rabbinic-judaism');
    await expect.poll(() => p.getByRole('status').first().textContent()).toMatch(/lens: Rabbinic Judaism/);
    await expect(p.locator('#explorer .position').filter({ hasText: 'AM-CLAIM-000219' }).first().textContent()).resolves.toMatch(/Supported under selected assumptions/);
    await context.close();
  });
});

describe('brand and shell', () => {
  it('shows the real logo, a social preview and icons', async () => {
    const html = await (await fetch(`${base}/`)).text();
    expect(html).toContain('src="/brand/abrahammoses-logo-navy.svg"');
    expect(html).toContain('src="/brand/abrahammoses-logo-ivory.svg"');
    // The home page is prerendered, so its absolute URLs carry the origin configured at build time.
    expect(html).toMatch(/<meta property="og:image" content="https?:\/\/[^"]+\/opengraph-image\.png/);
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image"/>');
    expect(html).toMatch(/<link rel="icon" href="\/icon\.svg/);
    expect(html).toMatch(/<link rel="apple-touch-icon" href="\/apple-icon\.png/);
    expect(html).toMatch(/<link rel="icon" href="\/favicon\.ico"/);
    expect(html).toContain('<link rel="manifest" href="/manifest.webmanifest"/>');
    for (const asset of ['/brand/abrahammoses-logo-ivory.svg', '/brand/abrahammoses-logo-navy.svg', '/brand/abrahammoses-logo.svg', '/brand/abrahammoses-mark.svg', '/icon.svg']) {
      const res = await fetch(`${base}${asset}`);
      expect(res.status, asset).toBe(200);
      expect(res.headers.get('content-type'), asset).toContain('image/svg+xml');
    }
    for (const asset of ['/brand/intro/poster-1600.webp', '/brand/intro/intro-1600.webm', '/brand/intro/intro-800.mp4']) {
      expect((await fetch(`${base}${asset}`)).status, asset).toBe(200);
    }
    const manifest = await (await fetch(`${base}/manifest.webmanifest`)).json();
    for (const icon of manifest.icons as Array<{ src: string }>) {
      const res = await fetch(`${base}${icon.src}`);
      expect(res.status, icon.src).toBe(200);
      expect(res.headers.get('content-type'), icon.src).toContain('image/png');
    }
    expect((await fetch(`${base}/favicon.ico`)).status).toBe(200);
  });

  it('has exactly six primary sections and marks the current one', async () => {
    const { context, page: p } = await page();
    await p.goto(`${base}/claims/AM-CLAIM-000191`);
    const nav = p.getByRole('navigation', { name: 'Primary' });
    await expect(nav.getByRole('link').allTextContents()).resolves.toEqual(['Research', 'Evidence', 'Compare', 'Methodology', 'Developers', 'About']);
    await expect(nav.getByRole('link', { name: 'Evidence' }).getAttribute('aria-current')).resolves.toBe('true');
    await p.goto(`${base}/libraries`);
    await expect(nav.getByRole('link', { name: 'About' }).getAttribute('aria-current')).resolves.toBe('true');
    await context.close();
  });

  it('starts with a skip link to the main content', async () => {
    const { context, page: p } = await page();
    await p.goto(`${base}/`);
    await p.keyboard.press('Tab');
    await expect(p.evaluate(() => document.activeElement?.textContent)).resolves.toBe('Skip to content');
    await p.keyboard.press('Enter');
    // What the link is for: the next Tab starts inside the main content. Not location.hash, which Next's router can
    // overwrite if the key is pressed while the page is still hydrating (the skip itself still happens).
    await p.waitForFunction(() => document.activeElement === document.body, undefined, { timeout: 5000 });
    await p.keyboard.press('Tab');
    await expect(p.evaluate(() => Boolean(document.activeElement?.closest('#main')))).resolves.toBe(true);
    await context.close();
  });

  it('works without JavaScript: coverage cards link to the real cases and the question bar submits to research', async () => {
    const { context, page: p } = await page({ javaScriptEnabled: false });
    await p.goto(`${base}/`);
    const cards = p.locator('section[aria-labelledby="coverage-title"] a');
    await expect(cards.evaluateAll((els) => els.map((e) => e.getAttribute('href')))).resolves.toEqual([
      '/research/torah-permanence',
      '/research/priesthood-new-covenant',
      '/research/ibrahim-heirs-and-revelation',
      '/research/restoration-priesthood-authority',
    ]);
    await p.getByLabel('Research question').fill('Who are the heirs of Ibrahim?');
    await p.getByRole('button', { name: 'Research', exact: true }).click();
    // POSTed: the question text never becomes part of an address
    await p.waitForURL(/\/research\?case=ibrahim-heirs-and-revelation$/);
    await context.close();
  });

  it('opens the command palette with Ctrl-K, finds a claim in the record and returns focus on Escape', async () => {
    const { context, page: p, errors } = await page();
    await p.goto(`${base}/methodology`, { waitUntil: 'networkidle' });
    const button = p.getByRole('button', { name: /Search the record/ });
    await button.click();
    const dialog = p.getByRole('dialog', { name: 'Search the record' });
    await dialog.waitFor();
    await p.keyboard.press('Escape');
    await expect(dialog.count()).resolves.toBe(0);
    await expect(button.evaluate((el) => el === document.activeElement)).resolves.toBe(true);

    await p.keyboard.press('Control+k');
    await dialog.waitFor();
    await p.keyboard.type('melchizedekian priesthood');
    const option = dialog.getByRole('option', { name: /Melchizedekian priesthood of Christ supersedes/ });
    await option.waitFor();
    await p.keyboard.press('ArrowDown');
    await expect(p.getByRole('combobox').getAttribute('aria-activedescendant')).resolves.toBe('am-pal-opt-1');
    await option.click();
    await p.waitForURL(/\/claims\/AM-CLAIM-000191/);
    expect(errors).toEqual([]);
    await context.close();
  });

  it('defaults to the warm off-white theme and remembers the optional dark mode across visits', async () => {
    const { context, page: p } = await page();
    await p.goto(`${base}/`);
    await expect(p.evaluate(() => document.documentElement.getAttribute('data-theme'))).resolves.toBeNull();
    await expect(p.evaluate(() => getComputedStyle(document.body).backgroundColor)).resolves.toBe('rgb(251, 249, 244)');
    await p.getByRole('button', { name: 'Dark mode' }).click();
    await expect(p.evaluate(() => document.documentElement.getAttribute('data-theme'))).resolves.toBe('dark');
    await p.goto(`${base}/claims`);
    await expect(p.evaluate(() => document.documentElement.getAttribute('data-theme'))).resolves.toBe('dark');
    await expect(p.getByRole('button', { name: 'Dark mode' }).getAttribute('aria-pressed')).resolves.toBe('true');
    await expect(p.evaluate(() => getComputedStyle(document.body).backgroundColor)).resolves.toBe('rgb(11, 16, 32)');
    await context.close();
  });

  it('cycles the word covenant through Hebrew, Greek and Arabic, and never on its own for reduced motion', async () => {
    const reduced = await page({ reducedMotion: 'reduce' });
    await reduced.page.goto(`${base}/`);
    const word = reduced.page.locator('.d-script__word');
    await expect(word.getAttribute('lang')).resolves.toBe('he');
    // once hydrated, a click on a dot switches the language; nothing moves on its own
    await expect
      .poll(async () => {
        await reduced.page.getByRole('button', { name: 'Greek', exact: true }).click();
        return word.getAttribute('lang');
      })
      .toBe('grc');
    await reduced.page.waitForTimeout(4600);
    await expect(word.getAttribute('lang')).resolves.toBe('grc');
    await reduced.page.getByRole('button', { name: 'Arabic', exact: true }).click();
    await expect.poll(() => word.getAttribute('lang')).toBe('ar');
    await reduced.context.close();
  });

  it('opens and closes the menu at phone width', async () => {
    const { context, page: p } = await page({ viewport: { width: 390, height: 844 } });
    await p.goto(`${base}/`);
    const menu = p.getByRole('button', { name: 'Menu' });
    const nav = p.getByRole('navigation', { name: 'Primary' });
    await expect(nav.isVisible()).resolves.toBe(false);
    await menu.click();
    await expect(menu.getAttribute('aria-expanded')).resolves.toBe('true');
    await expect(nav.isVisible()).resolves.toBe(true);
    await nav.getByRole('link', { name: 'Compare' }).click();
    await p.waitForURL(/\/compare$/);
    await expect.poll(() => menu.getAttribute('aria-expanded')).toBe('false');
    await context.close();
  });
});

describe('research workspace', () => {
  it('posts a question, opens the matching dossier at a clean address and keeps saved traces on the device', async () => {
    const { context, page: p, errors } = await page();
    const posted: string[] = [];
    p.on('request', (r) => {
      if (r.url().includes('/research/ask')) posted.push(`${r.method()} ${r.url()}`);
    });
    await p.goto(`${base}/research`);
    await p.getByLabel('Research question').fill('Who are the heirs of Ibrahim?');
    await p.getByRole('button', { name: 'Research', exact: true }).click();
    await p.waitForURL(/\/research\?case=ibrahim-heirs-and-revelation$/);
    expect(posted[0]).toMatch(/^POST .*\/research\/ask$/);
    expect(p.url()).not.toMatch(/Who|%3F|\?q=/);
    for (const col of ['Direct evidence', 'Interpretations', 'Inferences', 'Unresolved questions']) {
      await expect(p.getByRole('heading', { name: new RegExp(`^${col}`) }).count()).resolves.toBe(1);
    }
    await expect(p.locator('.rw-cov').textContent()).resolves.toContain('Full coverage');

    await p.getByRole('button', { name: 'Save this trace' }).click();
    const stored = await p.evaluate(() => window.localStorage.getItem('abrahammoses.traces.v1'));
    expect(JSON.parse(stored!)[0].url).toContain('/research?case=ibrahim-heirs-and-revelation');
    await p.reload();
    await p.getByRole('button', { name: 'Delete all' }).click();
    expect(await p.evaluate(() => window.localStorage.getItem('abrahammoses.traces.v1'))).toBeNull();
    expect(errors).toEqual([]);
    await context.close();
  });

  it('keeps only the search terms of a free-text question in the address', async () => {
    const res = await fetch(`${base}/research/ask`, {
      method: 'POST',
      body: new URLSearchParams({ q: 'What does my grandmother think about the temple in Jerusalem?' }),
      redirect: 'manual',
    });
    expect(res.status).toBe(303);
    const loc = res.headers.get('location')!;
    expect(loc).toContain('/research?q=');
    expect(decodeURIComponent(loc)).not.toContain('grandmother think');
    const vision = await fetch(`${base}/research/ask`, {
      method: 'POST',
      body: new URLSearchParams({ q: 'How is the Abrahamic covenant related to the Mosaic covenant at Sinai?' }),
      redirect: 'manual',
    });
    expect(vision.headers.get('location')).toMatch(/\/research\?dossier=covenants$/);
  });

  it('shows partial coverage, computed gaps and the four-way split for the covenant dossier', async () => {
    const { context, page: p } = await page();
    await p.goto(`${base}/research?dossier=covenants`);
    await expect(p.locator('.rw-cov').textContent()).resolves.toContain('Partial coverage');
    const unresolved = p.locator('.rw-col--unresolved');
    await expect(unresolved.textContent()).resolves.toContain('Coverage gap · computed from the record');
    await expect(unresolved.textContent()).resolves.toContain('No published research case addresses this question as asked');
    await expect(p.locator('.rw-col--direct .rw-item').count()).resolves.toBeGreaterThan(0);
    await context.close();
  });

  it('makes no-answer a first-class state, without generated text', async () => {
    const { context, page: p } = await page();
    await p.goto(`${base}/research?q=photosynthesis%20chlorophyll`);
    await expect(p.getByRole('heading', { level: 1 }).textContent()).resolves.toBe('The record does not yet answer this question.');
    await expect(p.locator('main').textContent()).resolves.toContain('nothing is generated to fill the gap');
    await expect(p.locator('.rw-empty').count()).resolves.toBe(4);
    await context.close();
  });

  it('filters by review state and says when a column is empty because of a filter', async () => {
    const { context, page: p } = await page();
    await p.goto(`${base}/research?dossier=covenants`);
    await p.getByLabel('Review state').selectOption('externally_reviewed');
    await p.waitForURL(/state=externally_reviewed/);
    await expect(p.locator('main').textContent()).resolves.toContain('No record in this column matches the filters.');
    await expect(p.locator('.rw-filters').textContent()).resolves.toContain('Showing 0 of');
    await context.close();
  });

  it('applies a filter chosen before the page has hydrated (no lost change event)', async () => {
    const { context, page: p } = await page();
    // Hold every client script until the select has been changed, which reproduces a slow CI runner deterministically.
    const held: Array<() => Promise<void>> = [];
    let holding = true;
    await p.route('**/_next/static/chunks/**', (route) => (holding ? void held.push(() => route.continue()) : route.continue()));
    await p.goto(`${base}/research?dossier=covenants`, { waitUntil: 'commit' });
    await p.getByLabel('Review state').waitFor();
    await p.getByLabel('Review state').selectOption('externally_reviewed');
    holding = false;
    for (const release of held.splice(0)) await release();
    await p.waitForURL(/state=externally_reviewed/);
    await expect(p.locator('.rw-filters').textContent()).resolves.toContain('Showing 0 of');
    await context.close();
  });

  it('opens the nine-part inspector as a dialog, closes on Escape and returns focus', async () => {
    const { context, page: p, errors } = await page();
    await p.goto(`${base}/research?dossier=covenants`, { waitUntil: 'networkidle' });
    const trigger = p.locator('.rw-col--direct [data-inspect-trigger]').first();
    const code = await trigger.getAttribute('data-inspect-trigger');
    await trigger.click();
    const dialog = p.getByRole('dialog');
    await dialog.waitFor();
    await p.waitForURL(new RegExp(`inspect=${code}`));
    await expect(dialog.getAttribute('aria-modal')).resolves.toBe('true');
    const parts = await dialog.locator('.ins-part__title').allTextContents();
    expect(parts.map((t) => t.replace(/^\d\s*/, '').trim())).toEqual([
      'Exact claim',
      'Cited passage',
      'Source edition',
      'Original-language text',
      'Translation differences',
      'Supporting and opposing arguments',
      'Assumptions',
      'Review history',
      'Known limitations',
    ]);
    await expect(dialog.textContent()).resolves.toContain('Permanent citation');
    await expect(p.evaluate(() => document.activeElement?.id)).resolves.toBe('ins-dlg-title');
    await p.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    await p.waitForURL((u) => !u.searchParams.has('inspect'));
    await expect.poll(() => p.evaluate(() => document.activeElement?.getAttribute('data-inspect-trigger'))).toBe(code);
    expect(errors).toEqual([]);
    await context.close();
  });

  it('serves the inspector without JavaScript from its address', async () => {
    const { context, page: p } = await page({ javaScriptEnabled: false });
    await p.goto(`${base}/research?dossier=covenants&inspect=AM-CLAIM-000187`);
    await expect(p.getByRole('dialog').locator('.ins-statement').textContent()).resolves.toContain('Genesis presents an unconditional promise');
    await p.getByRole('link', { name: /Close the inspector/ }).click();
    await p.waitForURL(/\/research\?dossier=covenants$/);
    await context.close();
  });

  it('draws the argument graph with a table alternative', async () => {
    const { context, page: p } = await page();
    await p.goto(`${base}/research?dossier=covenants&view=graph`);
    await expect(p.locator('.rw-graph svg').getAttribute('aria-label')).resolves.toMatch(/Argument graph: \d+ premises and assumptions, \d+ derivations/);
    await p.getByRole('link', { name: 'Same content as a table' }).click();
    await p.waitForURL(/view=table/);
    await expect(p.locator('table.table tbody tr').count()).resolves.toBeGreaterThan(10);
    await context.close();
  });

  it('replays the pipeline without calling anything', async () => {
    const { context, page: p } = await page();
    await p.goto(`${base}/research?dossier=covenants`, { waitUntil: 'networkidle' });
    await expect(p.locator('.rw-pipe__note').textContent()).resolves.toContain('No model is called');
    const requests: string[] = [];
    p.on('request', (r) => requests.push(r.url()));
    await p.getByRole('button', { name: 'Replay the steps' }).click();
    await expect.poll(() => p.locator('.rw-pipe__step.is-done').count(), { timeout: 6000 }).toBe(7);
    expect(requests).toEqual([]);
    await context.close();
  });

  it('exports the dossier as JSON and Markdown with a reproducibility manifest', async () => {
    const json = await fetch(`${base}/research/export?dossier=covenants&format=json`);
    expect(json.headers.get('content-disposition')).toMatch(/attachment; filename="abrahammoses-covenants-.+\.json"/);
    const body = await json.json();
    expect(body.manifest.record_version).toBeTruthy();
    expect(body.manifest.claims[0]).toMatch(/^AM-CLAIM-\d+@rev\d+$/);
    expect(body.review.named_reviewers).toEqual([]);
    const md = await (await fetch(`${base}/research/export?dossier=covenants&format=md`)).text();
    expect(md).toContain('## Unresolved questions');
    expect(md).toContain('## Reproducibility manifest');
  });
});

describe('site review, December 2026', () => {
  /** Path only: static pages carry the origin they were built with, which is not the test server's port. */
  const canonicalPath = (html: string) => {
    const href = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    return href ? new URL(href).pathname : null;
  };

  it('gives every evidence page its own title, description and canonical address', async () => {
    const seen = new Map<string, string>();
    const paths = ['/evidence', '/evidence/method'];
    const index = await (await fetch(`${base}/evidence`)).text();
    const analyses = [...new Set([...index.matchAll(/class="index-card" href="([^"]+)"/g)].map((m) => m[1]))];
    expect(analyses.length).toBe(5);
    for (const a of analyses) {
      const html = await (await fetch(`${base}${a}`)).text();
      paths.push(a, ...new Set([...html.matchAll(/href="(\/evidence\/(?:claim\/[^"/]+|analysis\/[^"]+\/sources))"/g)].map((m) => m[1])));
    }
    expect(paths.length).toBeGreaterThan(20);
    for (const path of paths) {
      const html = await (await fetch(`${base}${path}`)).text();
      expect(canonicalPath(html), path).toBe(path);
      const title = html.match(/<title>([^<]+)</)![1];
      expect(seen.get(title), `${path} shares its title`).toBeUndefined();
      seen.set(title, path);
      expect(html.match(/<meta name="description" content="([^"]+)"/)![1].length, path).toBeGreaterThan(40);
    }
    const card = await (await fetch(`${base}/evidence/claim/analysis-daniel-12-1-claim-1/card`)).text();
    expect(canonicalPath(card)).toBe('/evidence/claim/analysis-daniel-12-1-claim-1');
  });

  it('lists only pages in the sitemap that name themselves as canonical', async () => {
    const xml = await (await fetch(`${base}/sitemap.xml`)).text();
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => !u.includes('/claims/AM-'));
    expect(urls).toContain(`${base}/libraries`);
    expect(urls.filter((u) => u.includes('/institutional'))).toEqual([]);
    const twin = [...(await (await fetch(`${base}/institutional/sitemap.xml`)).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(twin).toContain(`${base}/institutional/trust`);
    urls.push(...twin);
    expect(urls).toContain(`${base}/evidence/daniel/12/1`);
    await Promise.all(
      urls.map(async (u) => {
        const res = await fetch(u);
        expect(res.status, u).toBe(200);
        expect(canonicalPath(await res.text()), u).toBe(new URL(u).pathname);
      }),
    );
  });

  it('answers a free question in the visitor’s own words', async () => {
    const { context, page: p } = await page();
    await p.goto(`${base}/`);
    await p.getByLabel('Research question').first().fill('Is Jesus the Son of God?');
    await p.getByRole('button', { name: 'Research', exact: true }).first().click();
    await p.waitForURL(/\/research\?q=/);
    await expect(p.locator('h1').textContent()).resolves.toBe('Records matching “Jesus Son God”');
    await context.close();
  });

  it('answers “Which religion is true?” with an explanation, not with one tradition’s records', async () => {
    const html = await (await fetch(`${base}/research?q=${encodeURIComponent('Which religion is true?')}`)).text();
    expect(html).toContain('cannot meaningfully assign a single truth percentage');
    expect(html).not.toMatch(/href="\/claims\/AM-CLAIM/);
    expect(html).not.toContain('Nothing in the record.');
  });

  it('fits a phone: menu text clear of the edge, current section link in view, long tables folded', async () => {
    const { context, page: p } = await page({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
    await p.goto(`${base}/`);
    await p.getByRole('button', { name: 'Menu' }).click();
    const inset = await p.evaluate(() => {
      const nav = document.querySelector('.am-nav')!.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(document.querySelector('.am-nav a')!);
      return range.getBoundingClientRect().left - nav.left;
    });
    expect(inset).toBeGreaterThanOrEqual(16);

    await p.goto(`${base}/changelog`);
    const link = p.locator('.am-subnav a[aria-current="page"]');
    await expect.poll(async () => { const b = (await link.boundingBox())!; return b.x >= 0 && b.x + b.width <= 375; }).toBe(true);

    await p.goto(`${base}/institutional/decision-room/sample`);
    const table = p.locator('#graph table');
    expect(await table.isVisible()).toBe(false);
    await p.locator('#graph .dr-fold > summary').click();
    expect(await table.isVisible()).toBe(true);
    await context.close();
  });

  it('shows the logo on the evidence card in the rendering that suits the theme', async () => {
    for (const [colour, scheme] of [['navy', null], ['ivory', 'dark']] as const) {
      const { context, page: p } = await page();
      await p.goto(`${base}/evidence/claim/analysis-daniel-12-1-claim-1/card`);
      if (scheme) await p.evaluate((t) => document.documentElement.setAttribute('data-theme', t), scheme);
      const shown = await p.locator('.share-card .brand-logo img').evaluateAll((els) => els.filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.getAttribute('src')));
      expect(shown).toEqual([`/brand/abrahammoses-logo-${colour}.svg`]);
      await context.close();
    }
  });

  it('keeps every sample-room table open on a wide screen', async () => {
    const { context, page: p } = await page();
    await p.goto(`${base}/institutional/decision-room/sample`);
    for (const id of ['decision', 'calculations', 'contradictions', 'graph']) {
      const fold = p.locator(`#${id} .dr-fold`).first();
      expect(await fold.locator('table').isVisible(), id).toBe(true);
      expect(await fold.locator('summary').isVisible(), id).toBe(false);
    }
    await context.close();
  });
});

describe('decision room', () => {
  it('is a space for workspace decisions, with the synthetic case as a sample room; old scenario links still land on it', async () => {
    const html = await (await fetch(`${base}/institutional/decision-room`)).text();
    expect(html).toContain('<title>Decision Room · Decision Twin</title>');
    expect(html).toContain('href="/institutional/decision-room/sample"');
    expect(html).not.toMatch(/\((proposed|demo)\)/);
    const old = await fetch(`${base}/institutional/decision-room?r=P3`, { redirect: 'manual' });
    expect([303, 307, 308]).toContain(old.status);
    expect(old.headers.get('location')).toMatch(/\/institutional\/decision-room\/sample\?r=P3$/);
    const sample = await (await fetch(`${base}/institutional/decision-room/sample`)).text();
    expect(sample).toContain('Sample room');
  });

  it('recalculates from the form without JavaScript and shows the audit trace', async () => {
    const { context, page: p } = await page({ javaScriptEnabled: false });
    await p.goto(`${base}/institutional/decision-room/sample`);
    expect(await p.locator('.dr-trace').textContent()).toContain('All inputs are at the case defaults.');
    await p.getByLabel(/Reject P1/).check();
    await p.getByLabel(/Reject P2/).check();
    await p.getByRole('button', { name: 'Recalculate' }).click();
    await p.waitForURL(/r=P1&r=P2/);
    const trace = await p.locator('.dr-trace').textContent();
    expect(trace).toMatch(/prem\.P1.*Accepted → Rejected/s);
    expect(trace).toMatch(/k\.stress/);
    expect(trace).not.toMatch(/m\.liquidityHeadroom/);
    const cond = await p.locator('#conditions').textContent();
    expect(cond).toMatch(/Stress case leverage within the covenant(\s*changed)?\s*Not met/);
    await context.close();
  });

  it('generates a passport that reloads identically and exports the same hash', async () => {
    const { context, page: p, errors } = await page();
    await p.goto(`${base}/institutional/decision-room/sample?r=P3`);
    await p.getByRole('link', { name: /Generate Decision Passport/ }).click();
    await p.waitForURL(/\/passport\/DP1-/);
    const hash = (await p.locator('.dr-meta').first().locator('dd').nth(7).textContent())!.trim();
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(await p.locator('.dr-meta').first().textContent()).toContain('none (simulated decision)');
    await p.reload();
    expect((await p.locator('.dr-meta').first().locator('dd').nth(7).textContent())!.trim()).toBe(hash);
    const url = new URL(p.url());
    const json = await (await fetch(`${base}${url.pathname}/json`)).json();
    expect(json.integrity.sha256).toBe(hash);
    const md = await (await fetch(`${base}${url.pathname}/markdown`)).text();
    expect(md).toContain(hash);
    const id = url.pathname.split('/').pop();
    const verify = await (await fetch(`${base}/api/institutional/decision-room/passport/verify?id=${id}&sha256=${hash}`)).json();
    expect(verify.valid).toBe(true);
    expect(errors).toEqual([]);
    await context.close();
  });

  it('presents the Decision Twin with honest status, the pilot reservation checkout and the seller as Sagolik only', async () => {
    const { context, page: p, errors } = await page();
    await p.goto(`${base}/institutional/decision-twin`);
    await expect(p.getByRole('heading', { level: 1 }).textContent()).resolves.toBe('Decision Twin');
    const text = (await p.locator('main').textContent())!;
    expect(text).toContain('Private workspaces available to named members — no customers yet, and client data only under a written agreement');
    expect(text).toContain('Evidence informs. Humans decide. The system preserves the reasoning.');
    expect(text).toMatch(/not a binding decision, an audit opinion, a regulatory approval or a certification/);
    const contact = process.env.ABRAHAMMOSES_CONTACT || 'markus@sagolik.com';
    expect(text).toContain(`Seller: Sagolik, Halmstad, Sweden. Contact: ${contact}. Prices exclude VAT; the seller is not VAT-registered.`);
    expect(text).toContain('The pilot is paid in advance and starts on a date agreed with you in writing');
    expect(text).toContain('Full refund on request if the pilot has not started within 90 days of payment.');
    expect(text).toContain('€9,500');
    // PILOT_CHECKOUT_ENABLED: exactly one Stripe link, the owner's payment link, labelled 'Reserve a pilot'
    expect(await p.locator('a[href*="stripe.com"]').count()).toBe(1);
    expect(await p.getByRole('link', { name: 'Reserve a pilot' }).getAttribute('href')).toBe('https://buy.stripe.com/14AeVdabp5FnfMn8NMeEo0d');
    expect(await p.getByRole('link', { name: 'Ask us by email' }).getAttribute('href')).toBe(`mailto:${contact}?subject=${encodeURIComponent('Decision Twin pilot enquiry')}`);
    expect(await p.getByRole('link', { name: 'Talk to us' }).first().getAttribute('href')).toBe(`mailto:${contact}`);
    expect(errors).toEqual([]);
    await context.close();
  });

  it('never shows the owner\u2019s personal name or describes Sagolik as a company', async () => {
    for (const path of ['/', '/about', '/libraries', '/institutional', '/institutional/privacy', '/institutional/decision-twin', '/institutional/decision-twin/terms', '/privacy', '/terms', '/claims', '/status', '/api/v1/status', '/institutional/trust', '/institutional/trust/subprocessors', '/institutional/trust/dpa', '/institutional/trust/questionnaire']) {
      const body = await (await fetch(`${base}${path}`)).text();
      expect(body, path).not.toMatch(/Mikael|Andersson|private individual/);
      expect(body, path).not.toMatch(/Sagolik (AB|Ltd|company|Inc)|registered company|VAT number: SE/);
    }
  });

  it('publishes the pilot Terms of Sale in force, not lawyer-reviewed, with the 90-day refund, linked from pricing and the footer', async () => {
    const { context, page: p, errors } = await page();
    await p.goto(`${base}/institutional/decision-twin`);
    await p.locator('#pricing').getByRole('link', { name: 'Terms of Sale' }).first().click();
    await p.waitForURL(/\/institutional\/decision-twin\/terms$/);
    const text = (await p.locator('main').textContent())!;
    expect(text).toContain('Version 1.2 · 31 December 2026 · In force');
    expect(text).toContain('is processed only after you and the seller have signed a data processing agreement under Article 28 GDPR');
    expect(text).not.toContain('No customer data is accepted until');
    expect(text).toContain('In force for pilot reservations.');
    expect(text).not.toMatch(/not in force|Draft/);
    expect(text).toContain('These terms have not been reviewed by a lawyer.');
    expect(text).toContain('The seller is Sagolik, Halmstad, Sweden.');
    expect(text).toContain('The seller is not VAT-registered.');
    expect(text).toContain('not offered to consumers');
    expect(text).toContain('Prices exclude VAT; the seller is not VAT-registered, so no VAT is added');
    expect(text).toContain('If the pilot has not started within 90 days of payment, you receive a full refund on request.');
    expect(text).toContain('Swedish law');
    expect(text).not.toMatch(/\b\d{6}-\d{4}\b/); // no invented organisation number
    expect(text).not.toMatch(/Sagolik (AB|Ltd|company)|Legal entity details/);
    expect(await p.locator('main a[href="https://buy.stripe.com/14AeVdabp5FnfMn8NMeEo0d"]').count()).toBe(1);
    expect(await p.locator('main a[href*="stripe.com"]').count()).toBe(1);
    expect(await p.locator('footer a[href="/institutional/decision-twin/terms"]').count()).toBe(1);
    const sitemap = await (await fetch(`${base}/institutional/sitemap.xml`)).text();
    expect(sitemap).toContain(`${base}/institutional/decision-twin/terms`);
    expect(errors).toEqual([]);
    await context.close();
  });

  it('answers 404 for a forged passport ID', async () => {
    expect((await fetch(`${base}/institutional/decision-room/passport/DP1-forged`)).status).toBe(404);
  });

  it('marks passports unsigned without a key, publishes an empty key set and explains unsupported versions', async () => {
    const page1 = await (await fetch(`${base}${PASSPORT_PATH}`)).text();
    expect(page1).toContain('unsigned: integrity hash only');
    const keys = await (await fetch(`${base}/.well-known/abrahammoses-passport-keys.json`)).json();
    expect(keys.keys).toEqual([]);
    expect(keys.status).toBe('unsigned: integrity hash only');
    const state = { a: { concentration: 22, covMax: 3.5, debt: 124, growth: 12, interest: 10.5, margin: 17.5, minLiq: 10, rejected: [], verified: ['DOC-01', 'DOC-10'] }, case: 'DT-PC-001', caseVersion: '9.9.9', t: '2026-10-20T16:00:00Z', v: 2 };
    const future = 'DP1-' + Buffer.from(JSON.stringify(state)).toString('base64url');
    const html = await (await fetch(`${base}/institutional/decision-room/passport/${future}`)).text();
    expect(html).toContain('Unsupported version');
    const api = await fetch(`${base}/api/institutional/decision-room/passport/verify?id=${future}&sha256=${'a'.repeat(64)}`);
    expect(api.status).toBe(404);
    expect(JSON.stringify(await api.json())).toContain('Unsupported version');
  });
});

describe('accessibility', () => {
  async function scan(p: Page, label: string, report: string[]) {
    const results = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    for (const v of results.violations) {
      report.push(`${label}: ${v.id} (${v.impact}) — ${v.nodes.length} node(s): ${v.nodes[0]?.target.join(' ')}`);
    }
  }

  for (const theme of ['light', 'dark'] as const) {
    it(`has no WCAG 2.2 A/AA violations on the main pages (${theme})`, async () => {
      const { context, page: p } = await page({ reducedMotion: 'reduce' });
      if (theme === 'dark') await context.addInitScript(() => localStorage.setItem('am-reading-mode', 'dark'));
      const report: string[] = [];
      for (const path of PAGES) {
        await p.goto(`${base}${path}`);
        await scan(p, path, report);
      }
      expect(report).toEqual([]);
      await context.close();
    });
  }

  it('has no violations with the command palette open', async () => {
    const { context, page: p } = await page({ reducedMotion: 'reduce' });
    const report: string[] = [];
    await p.goto(`${base}/`, { waitUntil: 'networkidle' });
    await p.keyboard.press('Control+k');
    await p.getByRole('dialog').waitFor();
    await p.keyboard.type('covenant');
    await p.getByRole('option').first().waitFor();
    await scan(p, 'palette', report);
    expect(report).toEqual([]);
    await context.close();
  });
});

describe('Decision Passport verification portal', () => {
  it('verifies the sample draft as VALID and rejects the tampered and the test-key samples, explaining each check', async () => {
    const { context, page: p, errors } = await page();
    await p.goto(`${base}/institutional/decision-passport/verify`);
    const verdict = p.locator('.dp-verdict__word');
    await p.getByRole('button', { name: 'Approved draft (unsigned)' }).click();
    await expect.poll(async () => (await p.locator('textarea').inputValue()).length).toBeGreaterThan(1000);
    await p.getByRole('button', { name: 'Verify bundle' }).click();
    await expect.poll(() => verdict.textContent()).toBe('VALID');
    // No registry on this build: registry and revocation are "not checked", never "pass".
    await expect(p.locator('tr', { hasText: 'registry' }).first().textContent()).resolves.toMatch(/not checked/);

    await p.getByRole('button', { name: 'Tampered finding' }).click();
    await p.getByRole('button', { name: 'Verify bundle' }).click();
    await expect.poll(() => verdict.textContent()).toBe('INVALID');
    await expect(p.locator('tr', { hasText: 'Ed25519' }).first().textContent()).resolves.toMatch(/fail/);

    await p.getByRole('button', { name: 'Issued, test key' }).click();
    await p.getByRole('button', { name: 'Verify bundle' }).click();
    await expect.poll(() => p.locator('.dp-verdict').textContent()).toMatch(/not pinned/);
    expect(errors).toEqual([]);
    await context.close();
  });

  it('never leaves a verdict standing over content it was not given for', async () => {
    const { context, page: p } = await page();
    // Slow samples and answers, as on a real connection.
    await p.route('**/decision-passport/samples/*', async (r) => (await new Promise((f) => setTimeout(f, 400)), r.continue()));
    await p.goto(`${base}/institutional/decision-passport/verify`, { waitUntil: 'networkidle' });
    const [verdict, text, verify] = [p.locator('.dp-verdict__word'), p.locator('textarea'), p.getByRole('button', { name: 'Verify bundle' })];
    const poll = <T,>(read: () => Promise<T>) => expect.poll(read, { timeout: 15_000 });
    const sample = (name: string) => p.getByRole('button', { name }).click();
    const valid = async () => {
      await sample('Approved draft (unsigned)');
      await verify.click();
      await poll(() => verdict.textContent()).toBe('VALID');
    };

    await valid();
    await sample('Tampered finding');
    expect(await verdict.count(), 'while the next sample loads').toBe(0);
    await verify.click(); // waits until the sample is in place
    await poll(() => verdict.textContent()).toBe('INVALID');

    await valid();
    await text.fill('{"something":"else"}');
    expect(await verdict.count(), 'after editing').toBe(0);

    await valid();
    await p.locator('input[type=file]').first().setInputFiles(join(ROOT, 'public/decision-passport/samples/tampered-finding.bundle.json'));
    await poll(() => verdict.count()).toBe(0);
    await verify.click();
    await poll(() => verdict.textContent()).toBe('INVALID');

    await valid();
    await text.fill('not json');
    await verify.click();
    expect(await p.locator('.dp-notice[role=alert]').innerText()).toContain('not JSON');
    expect(await verdict.count(), 'beside an error').toBe(0);

    // The answer for the earlier text arrives after the text has changed: it is dropped.
    await sample('Approved draft (unsigned)');
    await poll(async () => (await text.inputValue()).length).toBeGreaterThan(1000);
    await p.route('**/api/passport/verify', async (r) => (await new Promise((f) => setTimeout(f, 700)), r.continue()));
    const answered = p.waitForResponse('**/api/passport/verify');
    await verify.click();
    await text.fill('{"something":"else"}');
    await answered;
    await p.waitForTimeout(200);
    expect(await verdict.count(), 'late answer').toBe(0);
    await context.close();
  });
});

describe('Trust and security pack', () => {
  it('states what is not in place, lists the sub-processors and offers the DPA template as Word and PDF', async () => {
    const { context, page: p, errors } = await page();
    await p.goto(`${base}/institutional/trust`);
    const text = (await p.locator('main').textContent())!;
    expect(text).toContain('No ISO/IEC 27001 certificate, no SOC 2 report, no external penetration test.');
    expect(text).toContain('eur3');
    expect(text).toContain('arn1');
    expect(text).toContain('Stockholm, Sweden');
    expect(text).not.toMatch(/\[(30|48)\]/);
    await p.goto(`${base}/institutional/trust/subprocessors`);
    for (const name of ['Vercel', 'Google Firebase', 'OpenAI', 'Stripe']) await expect(p.getByRole('heading', { name, exact: true }).count()).resolves.toBe(1);
    await p.goto(`${base}/institutional/trust/dpa`);
    await expect(p.locator('.tr-stamp').textContent()).resolves.toBe('Template, subject to legal review and signature');
    for (const [label, type] of [['Download Word (.docx)', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'], ['Download PDF', 'application/pdf']] as const) {
      const href = (await p.getByRole('link', { name: label }).getAttribute('href'))!;
      const res = await fetch(`${base}${href}`);
      expect(res.status, href).toBe(200);
      expect(res.headers.get('content-type'), href).toContain(type);
    }
    await p.goto(`${base}/institutional/trust/questionnaire`);
    await expect(p.locator('#pentest').textContent()).resolves.toMatch(/No external penetration test has been carried out/);
    // Linked from the Institutional section bar and the footer.
    expect(await p.locator('footer a[href="/institutional/trust"]').count()).toBe(1);
    expect(errors).toEqual([]);
    await context.close();
  });

  it('ends a Deep Analysis report with the Decision Room and pilot next steps, and asks signed-out visitors nothing', async () => {
    const { context, page: p, errors } = await page();
    await p.goto(`${base}/institutional/workspace/deep-analysis`, { waitUntil: 'networkidle' });
    expect(await p.locator('.da-lead').count()).toBe(0);
    await p.getByRole('button', { name: 'Recorded AI report' }).first().click();
    const next = p.locator('.da-next');
    await next.waitFor();
    expect(await next.getByRole('link', { name: 'The Decision Room' }).getAttribute('href')).toBe('/institutional/decision-room');
    expect(await next.getByRole('link', { name: 'Pilot terms and pricing' }).getAttribute('href')).toBe('/institutional/decision-twin#pricing');
    expect(errors).toEqual([]);
    await context.close();
  });
});

describe('two sites on one host', () => {
  it('gives the Decision Twin its own masthead, menu and footer, on its inner pages too', async () => {
    const { context, page: p, errors } = await page();
    for (const path of ['/institutional', '/institutional/decision-room/sample', '/institutional/trust']) {
      await p.goto(`${base}${path}`);
      const nav = p.getByRole('navigation', { name: 'Primary' });
      await expect(nav.getByRole('link').allTextContents(), path).resolves.toEqual(['Decision Room', 'Deep Analysis', 'Decision Passport', 'Trust', 'Pilot']);
      await expect(p.locator('header.am-hdr, footer.site-footer').getByRole('link', { name: /Research|Claim ledger|AbrahamMoses/ }).count(), path).resolves.toBe(0);
      await expect(p.getByRole('button', { name: /Search the record/ }).count(), path).resolves.toBe(0);
    }
    await p.goto(`${base}/`);
    await expect(p.locator('header.am-hdr, footer.site-footer').getByRole('link', { name: /Decision|Pilot|Deep Analysis/ }).count()).resolves.toBe(0);
    await p.locator('.am-live.is-live').waitFor();
    await expect(p.locator('main').innerText()).resolves.not.toMatch(/Stripe|pilot|€/i);
    expect(errors).toEqual([]);
    await context.close();
  });

  it('shows the owner’s logos, whole and in the rendering that suits theme and width, on a header that fits a phone', async () => {
    const seen = async (width: number, theme: string, path: string) => {
      const { context, page: p, errors } = await page({ viewport: { width, height: 800 } });
      await p.goto(`${base}${path}`);
      await p.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
      await p.waitForLoadState('networkidle');
      const logos = await p.locator('img').evaluateAll((els) => (els as HTMLImageElement[]).filter((e) => e.offsetWidth > 0).map((e) => ({ file: e.currentSrc.split('/').pop(), shape: e.naturalWidth / e.naturalHeight, drawn: e.clientWidth / e.clientHeight })));
      for (const l of logos) expect(Math.abs(l.shape / l.drawn - 1), `${l.file} at ${width}`).toBeLessThan(0.03);
      expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${path} at ${width}`).toBeLessThanOrEqual(0);
      expect(await p.locator('.am-hdr__in').evaluate((e) => e.clientHeight), `header at ${width}`).toBeLessThan(80);
      expect(errors).toEqual([]);
      await context.close();
      return logos.map((l) => l.file);
    };
    const [wide, dark, laptop, phone, narrow] = await Promise.all([seen(1280, 'light', '/institutional'), seen(1280, 'dark', '/institutional'), seen(912, 'light', '/institutional'), seen(375, 'dark', '/institutional'), seen(320, 'light', '/institutional/decision-passport')]);
    expect(wide).toEqual(['decision-twin-logo-by-sagolik.svg', 'decision-twin-logo-by-sagolik.svg']);
    expect(dark).toEqual(['decision-twin-logo-on-dark.svg', 'decision-twin-logo-on-dark.svg']);
    expect(laptop).toEqual(wide);
    expect(phone).toEqual(['decision-twin-compact-on-dark.svg', 'decision-twin-logo-on-dark.svg']);
    expect(narrow).toEqual(['decision-twin-mark.svg', 'decision-passport-logo-by-sagolik.svg', 'decision-twin-logo-by-sagolik.svg']);
  });

  it('recomputes the sample case when an assumption is unticked', async () => {
    const { context, page: p } = await page();
    await p.goto(`${base}/institutional`, { waitUntil: 'networkidle' });
    const say = p.locator('.dtw-meter__say');
    await p.getByLabel('Revenue grows 12%').uncheck();
    await expect(say.innerText()).resolves.toBe('One assumption is wrong. Debt stays within the limit, even in the stress case.');
    await p.getByLabel('The largest customer renews').uncheck();
    await expect(say.innerText()).resolves.toBe('Two assumptions are wrong. Debt still fits the expected case, but breaks the limit in the stress case.');
    await expect(p.locator('.dtw-meter__row').nth(1).innerText()).resolves.toMatch(/3\.68x over the limit/);
    await context.close();
  });

  it('dates the warning and recounts the run on the Silicon Valley Bank case, by mouse and keyboard', async () => {
    const { context, page: p } = await page();
    await p.goto(`${base}/institutional`, { waitUntil: 'networkidle' });
    expect(await p.locator('main').innerText()).not.toContain('AbrahamMoses');
    await p.getByRole('link', { name: 'See what the case rested on' }).click();
    await p.waitForURL('**/institutional/cases/silicon-valley-bank');
    await p.waitForLoadState('networkidle');
    const [warning, run] = [p.getByRole('status').nth(0), p.getByRole('status').nth(1)];
    expect(await warning.innerText()).toContain('8 August 2022, 214 days before');
    await p.getByLabel('Warn me when paper losses reach').focus();
    await p.keyboard.press('End');
    expect(await warning.innerText()).toContain('7 November 2022, 123 days before');
    expect(await run.innerText()).toContain('Short by $32.7B');
    await p.getByRole('button', { name: '9 March: $42B' }).click();
    expect(await run.innerText()).toContain('Covered, with $67.3B to spare');
    await p.getByLabel('Every borrowing line works in time').uncheck();
    expect(await run.innerText()).toContain('Short by $2.1B');
    await context.close();
  });
});
