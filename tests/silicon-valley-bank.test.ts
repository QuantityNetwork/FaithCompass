import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BOND_PRICE, CLOSED, FILINGS, LINES, PREFERRED, READINGS, RUN, SOURCES, YEAR_END, billions, daysBefore, firstWarning, runTest } from '@/lib/cases/silicon-valley-bank';
import sec from './fixtures/svb-sec-facts.json';

const page = readFileSync(join(__dirname, '../src/app/institutional/cases/silicon-valley-bank/page.tsx'), 'utf8');
const home = readFileSync(join(__dirname, '../src/app/institutional/page.tsx'), 'utf8');

describe('the Silicon Valley Bank case', () => {
  it('uses the figures and filing dates the SEC publishes, as first filed', () => {
    expect(FILINGS.map((f) => ({ accession: f.accession, asOf: f.asOf, cost: f.cost, fair: f.fair, equity: f.equity, filed: SOURCES[f.source].date }))).toEqual(
      sec.filings.map(({ accession, asOf, cost, fair, equity, filed }) => ({ accession, asOf, cost, fair, equity, filed })),
    );
    const last = sec.filings[sec.filings.length - 1];
    expect(YEAR_END).toMatchObject({ deposits: last.deposits, cash: last.cash, availableForSale: last.afs });
    expect(sec.filings.every((f) => f.preferred === PREFERRED)).toBe(true);
    for (const f of FILINGS) expect(SOURCES[f.source].href).toContain(f.accession.replaceAll('-', ''));
  });

  it('shows a figure only from the day it became public', () => {
    for (const f of FILINGS) expect(SOURCES[f.source].date > f.asOf).toBe(true);
    expect(READINGS.map((r) => r.filed)).toEqual([...READINGS.map((r) => r.filed)].sort());
    expect(READINGS.every((r) => r.filed < CLOSED)).toBe(true);
  });

  it('dates the warning at every level the slider offers', () => {
    expect(READINGS.map((r) => Math.round(r.share))).toEqual([6, 44, 71, 103, 95]);
    const when = (l: number) => firstWarning(l)?.filed;
    expect([5, 10, 40, 45, 70, 75, 100].map(when)).toEqual(['2022-03-01', '2022-05-06', '2022-05-06', '2022-08-08', '2022-08-08', '2022-11-07', '2022-11-07']);
    expect(firstWarning(110)).toBeNull();
    expect([daysBefore('2022-08-08'), daysBefore('2022-11-07')]).toEqual([214, 123]);
  });

  it('backs the sentence about borrowing: enough for the first day, short after the second, short at once without the lines', () => {
    expect(LINES).toBe(69400);
    expect(runTest(RUN.firstDay, true).left).toBeGreaterThan(0);
    expect(billions(-runTest(RUN.bothDays, true).left)).toBe('$32.7B');
    expect(billions(-runTest(RUN.firstDay, false).left)).toBe('$2.1B');
    expect(Math.round(BOND_PRICE * 100)).toBe(83);
  });

  it('writes the same figures in its sentences', () => {
    const last = FILINGS[4];
    for (const s of [billions(YEAR_END.uninsuredUs), billions(YEAR_END.uninsuredForeign), billions(YEAR_END.deposits), billions(LINES), billions(last.cost), billions(last.fair), billions(last.equity), `${billions(last.equity - (last.cost - last.fair))} of it`, billions(PREFERRED)]) expect(page, s).toContain(s);
    expect(page).toContain('It ended 9 March about $958M overdrawn');
    expect(page).toContain('Not investment advice');
    expect(page).toContain('We chose these checks knowing how it ended');
    expect(home).toContain('/institutional/cases/silicon-valley-bank');
  });
});
