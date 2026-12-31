import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FRONT_ASSUMPTIONS, FRONT_CASE, LEVERAGE_LIMIT, STRESS_DECLINE, frontFindings, frontScenarios } from '@/lib/decision/front';
import { DECISION_TWIN_FOOTER_NAV, DECISION_TWIN_SECTIONS, FOOTER_NAV, NAV_SECTIONS, frontFor, sectionFor } from '@/lib/site/nav';

const read = (p: string) => readFileSync(join(__dirname, '..', p), 'utf8');

describe('two front doors', () => {
  it('puts every page behind one door', () => {
    for (const p of ['/', '/research', '/claims/AM-CLAIM-000187', '/evidence', '/about', '/institutional', '/privacy', '/developers']) expect(frontFor(p), p).toBe('abrahammoses');
    for (const p of ['/decision-twin', '/institutional/decision-room/sample', '/institutional/workspace/sign-in', '/institutional/trust', '/institutional/decision-twin/terms']) expect(frontFor(p), p).toBe('decision-twin');
    expect(sectionFor('/institutional')?.label).toBe('About');
    expect(sectionFor('/institutional/decision-room/sample')?.label).toBe('Decision Room');
    expect(sectionFor('/decision-twin')).toBeUndefined();
  });

  it('keeps each menu and footer to its own side', () => {
    for (const l of [...NAV_SECTIONS.flatMap((s) => [s, ...s.pages]), ...FOOTER_NAV.flatMap((g) => g.links)]) expect(frontFor(l.href.split('#')[0]), l.href).toBe('abrahammoses');
    for (const l of [...DECISION_TWIN_SECTIONS.flatMap((s) => [s, ...s.pages]), ...DECISION_TWIN_FOOTER_NAV.flatMap((g) => g.links)]) expect(frontFor(l.href.split('#')[0]), l.href).toBe('decision-twin');
  });

  it('links each homepage to the other exactly once', () => {
    expect(read('src/app/page.tsx').match(/\/decision-twin|\/institutional\//g)).toEqual(['/decision-twin']);
    expect(read('src/app/decision-twin/page.tsx').match(/href="\/"/g)).toHaveLength(1);
  });
});

describe('the Decision Twin homepage says what the engine computes', () => {
  const page = read('src/app/decision-twin/page.tsx');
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
