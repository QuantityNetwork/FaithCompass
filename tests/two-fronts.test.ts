import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { googleAcceptsHost } from '@/lib/firebase/google';
import { RECORD_APIS, RECORD_PAGES, frontRedirects, frontRewrites, split } from '@/lib/site/fronts.mjs';
import { FRONT_ASSUMPTIONS, FRONT_CASE, LEVERAGE_LIMIT, STRESS_DECLINE, frontFindings, frontScenarios } from '@/lib/decision/front';
import { DECISION_TWIN_FOOTER_NAV, DECISION_TWIN_SECTIONS, FOOTER_NAV, NAV_SECTIONS, frontFor, sectionFor, twinHref } from '@/lib/site/nav';

const read = (p: string) => readFileSync(join(__dirname, '..', p), 'utf8');
function files(dir: string): string[] {
  return readdirSync(join(__dirname, '..', dir)).flatMap((e) => {
    const p = join(dir, e);
    return statSync(join(__dirname, '..', p)).isDirectory() ? files(p) : /\.tsx?$/.test(e) ? [p] : [];
  });
}

describe('two sites', () => {
  it('puts every page on one side', () => {
    for (const p of ['/', '/research', '/claims/AM-CLAIM-000187', '/evidence', '/about', '/libraries', '/privacy', '/developers', '/institutionalised']) expect(frontFor(p), p).toBe('abrahammoses');
    for (const p of ['/institutional', '/institutional/decision-room/sample', '/institutional/workspace/sign-in', '/institutional/privacy', '/institutional/decision-twin/terms']) expect(frontFor(p), p).toBe('decision-twin');
    expect(sectionFor('/libraries')?.label).toBe('About');
    expect(sectionFor('/institutional/decision-room/sample')?.label).toBe('Decision Room');
    expect(sectionFor('/institutional')).toBeUndefined();
  });

  it('keeps each menu and footer to its own side', () => {
    for (const l of [...NAV_SECTIONS.flatMap((s) => [s, ...s.pages]), ...FOOTER_NAV.flatMap((g) => g.links)]) expect(frontFor(l.href.split('#')[0]), l.href).toBe('abrahammoses');
    for (const l of [...DECISION_TWIN_SECTIONS.flatMap((s) => [s, ...s.pages]), ...DECISION_TWIN_FOOTER_NAV.flatMap((g) => g.links)]) expect(frontFor(l.href.split('#')[0]), l.href).toBe('decision-twin');
  });

  it('links each homepage to the other exactly once, and nothing else on the record’s pages to the Decision Twin', () => {
    expect(read('src/app/page.tsx').match(/twinHome\(\)|\/institutional/g)).toEqual(['twinHome()']);
    expect(read('src/app/institutional/page.tsx').match(/recordHome\(\)/g)).toHaveLength(1);
    for (const f of files('src/app').filter((f) => !f.startsWith('src/app/institutional/') && !f.startsWith('src/app/api/'))) expect(read(f), f).not.toMatch(/href=["'{`]+\/institutional/);
  });

  it('never calls the Decision Twin “AbrahamMoses”, outside the frozen passport format and one note in the terms', () => {
    const allowed: Record<string, RegExp> = {
      'src/app/institutional/page.tsx': /<Link href=\{recordHome\(\)\}>AbrahamMoses<\/Link>/g,
      'src/app/institutional/privacy/page.tsx': /and AbrahamMoses, a\s+research site/g,
      'src/app/institutional/decision-twin/terms/page.tsx': /It was called “AbrahamMoses Decision Twin” until/g,
      'src/app/institutional/decision-passport/spec/page.tsx': /"AbrahamMoses revocation list v1|earlier name, AbrahamMoses\./g,
      'src/app/institutional/decision-passport/anatomy/page.tsx': /AbrahamMoses Decision Passport issuance v2/g,
      'src/lib/decision/product.ts': /called "AbrahamMoses Decision Twin" until/g,
    };
    const ours = [...files('src/app/institutional'), ...['decision', 'decision-room', 'decision-twin', 'deep-analysis', 'passport', 'workspace'].flatMap((d) => files(`src/components/${d}`)), ...files('src/lib/trust'), 'src/lib/decision/product.ts'];
    for (const f of ours) expect(allowed[f] ? read(f).replace(allowed[f], '') : read(f), f).not.toMatch(/AbrahamMoses|Sagolik Institutional|\/brand\/(abrahammoses|decision-room|decision-passport|deep-analysis)/);
  });
});

describe('one address each', () => {
  const env = { DECISION_TWIN_PUBLIC_ORIGIN: 'https://twin.example/', ABRAHAMMOSES_PUBLIC_ORIGIN: 'https://record.example', ABRAHAMMOSES_LEGACY_ORIGINS: 'https://old.example, https://record.example' };

  it('is off unless both addresses are set and differ', () => {
    for (const e of [{}, { ...env, DECISION_TWIN_PUBLIC_ORIGIN: '' }, { ...env, ABRAHAMMOSES_PUBLIC_ORIGIN: undefined }, { ...env, DECISION_TWIN_PUBLIC_ORIGIN: 'https://record.example' }, { ...env, DECISION_TWIN_PUBLIC_ORIGIN: 'twin.example' }]) {
      expect(split(e)).toBeNull();
      expect(frontRedirects(e)).toEqual([]);
      expect(frontRewrites(e)).toEqual({ beforeFiles: [], fallback: [] });
    }
    expect(split(env)).toEqual({ twin: 'https://twin.example', record: 'https://record.example', twinHost: 'twin.example', recordHosts: ['record.example', 'old.example'], signInMoved: false });
  });

  it('knows every page and endpoint of the record, so none is served on the Decision Twin’s address', () => {
    const own = new Set(['institutional', 'privacy', 'terms', 'api', '.well-known']);
    const dirs = readdirSync(join(__dirname, '../src/app'), { withFileTypes: true }).filter((d) => d.isDirectory() && !own.has(d.name)).map((d) => d.name);
    expect([...RECORD_PAGES, ...RECORD_APIS.filter((a) => !a.startsWith('api/'))].sort()).toEqual(dirs.sort());
    const twinApis = ['deep-analysis', 'institutional', 'passport', 'workspaces'];
    const apis = readdirSync(join(__dirname, '../src/app/api')).filter((d) => !twinApis.includes(d));
    expect(RECORD_APIS.filter((a) => a.startsWith('api/')).map((a) => a.slice(4)).sort()).toEqual(apis.sort());
  });

  it('keeps the members’ pages on the record’s address until sign-in has moved', () => {
    const rule = (e: Record<string, string>) => frontRedirects(e).find((r) => r.has[0].value === 'record.example' && r.source !== '/institutional')!.source;
    const m = new RegExp(`^${rule(env).replace('/:path', '/')}$`);
    for (const p of ['workspace', 'workspace/sign-in', 'workspace/deep-analysis', 'decision-room']) expect(`/institutional/${p}`, p).not.toMatch(m);
    for (const p of ['decision-room/sample', 'decision-room/passport/DP1-x', 'decision-passport', 'trust/dpa', 'privacy', 'workspaces']) expect(`/institutional/${p}`, p).toMatch(m);
    expect(rule({ ...env, DECISION_TWIN_SIGN_IN_MOVED: '1' })).toBe('/institutional/:path+');
    expect(twinHref('https://twin.example', '/institutional/trust')).toBe('https://twin.example/institutional/trust');
    for (const p of ['/institutional/decision-room', '/institutional/workspace/sign-in']) expect(twinHref('https://twin.example', p)).toBe(p);
    expect(twinHref('', '/institutional/trust')).toBe('/institutional/trust');
  });

  it('asks Firebase’s own question about the sign-in address', () => {
    const list = ['localhost', 'AbrahamMoses.com'];
    expect(googleAcceptsHost('abrahammoses.com', list)).toBe(true);
    expect(googleAcceptsHost('www.abrahammoses.com', list)).toBe(true);
    expect(googleAcceptsHost('decisiontwin.sagolik.com', list)).toBe(false);
    expect(googleAcceptsHost('decisiontwin.sagolik.com', [...list, 'decisiontwin.sagolik.com'])).toBe(true);
    expect(googleAcceptsHost('notabrahammoses.com', list)).toBe(false);
    expect(googleAcceptsHost('decisiontwin.sagolik.com', null)).toBeNull();
  });
});

describe('the Decision Twin homepage says what the engine computes', () => {
  const page = read('src/app/institutional/page.tsx');
  const scenarios = frontScenarios();

  it('“Any one of these can be wrong. No two can.”', () => {
    expect(page).toContain('Any one of these can be wrong. No two can.');
    expect(scenarios).toHaveLength(8);
    for (const s of scenarios) {
      expect(s.stressMet, s.rejected.join('+')).toBe(s.rejected.length < 2);
      expect(s.expectedMet).toBe(true);
      expect(s.stress <= LEVERAGE_LIMIT).toBe(s.stressMet);
    }
    expect(scenarios.map((s) => s.stress.toFixed(2))).toEqual(['3.04', '3.28', '3.33', '3.58', '3.42', '3.68', '3.74', '4.03']);
  });

  it('“Ten documents, five things the committee should know”', () => {
    expect(page).toContain('Ten documents, five things the committee should know');
    expect(FRONT_CASE).toEqual({ facility: '$120M', documents: 10 });
    const f = frontFindings();
    expect(f).toHaveLength(5);
    expect(f[0]).toMatchObject({ kind: 'Confirmed conflict', a: { value: '$124.0M' }, b: { value: '$118.0M' } });
    expect(f.filter((x) => x.b === null)).toHaveLength(1);
    expect([f[1].a.value, f[4].a.value, f[4].b!.value]).toEqual(['15% growth', 'Add-backs: no cap', 'Add-backs: up to 10% of EBITDA']);
    for (const x of f) expect(x.action, x.id).toMatch(/^[A-Z][^()]+\.$/);
    expect(JSON.stringify(f.map((x) => [x.title, x.a, x.b, x.action]))).not.toMatch(/\b(P\d|X-0\d|Q\d|DOC-\d+)\b/);
  });

  it('names the fallback behind each assumption', () => {
    expect(FRONT_ASSUMPTIONS.map((a) => [a.holds, a.fails])).toEqual([
      ['Revenue grows 12%', 'Growth stays at last year’s 4%'],
      ['EBITDA margin reaches 17.5%', 'Margin stays at last year’s 16%'],
      ['The largest customer renews', 'Half of its 22% share of revenue is lost'],
    ]);
    expect(STRESS_DECLINE).toBe(20);
  });
});
