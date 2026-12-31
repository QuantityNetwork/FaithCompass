'use client';

import { useId, useState } from 'react';
import { BOND_PRICE, LINES, RUN, YEAR_END, billions, runTest } from '@/lib/cases/silicon-valley-bank';

const TOTAL = YEAR_END.deposits;
const at = (m: number) => `${(m / TOTAL) * 100}%`;
const PRESETS = [
  { label: '9 March: $42B', value: RUN.firstDay },
  { label: 'Both days: over $142B', value: RUN.bothDays },
];

/** How much could leave before the bank had to sell the bonds it had promised to hold? */
export function RunTest() {
  const [asked, setAsked] = useState(RUN.bothDays);
  const [lines, setLines] = useState(true);
  const id = useId();
  const { left } = runTest(asked, lines);
  const parts = [
    { key: 'cash', label: 'Cash', value: YEAR_END.cash, on: true },
    { key: 'afs', label: 'Bonds it could sell, at market value', value: YEAR_END.availableForSale, on: true },
    { key: 'lines', label: 'Borrowing it reported as available', value: LINES, on: lines },
  ];
  return (
    <div className="dtw-meter dtw-run">
      <div>
        <label className="dtw-range" htmlFor={id}>
          <span>Clients ask for</span>
          <strong aria-hidden="true">
            {billions(asked)}, {Math.round((asked / TOTAL) * 100)}% of deposits
          </strong>
        </label>
        <input
          className="dtw-range__in"
          id={id}
          type="range"
          min={0}
          max={173000}
          step={1000}
          value={asked}
          onChange={(e) => setAsked(Number(e.target.value))}
          aria-valuetext={`${billions(asked)}, ${Math.round((asked / TOTAL) * 100)}% of deposits`}
        />
        <p className="dtw-run__set" role="group" aria-label="What happened in March 2023">
          {PRESETS.map((p) => (
            <button key={p.value} type="button" aria-pressed={asked === p.value} onClick={() => setAsked(p.value)}>
              {p.label}
            </button>
          ))}
        </p>
        <fieldset className="dtw-meter__set">
          <legend>Untick if it might not hold</legend>
          <label className={lines ? undefined : 'is-off'}>
            <input type="checkbox" checked={lines} onChange={() => setLines((v) => !v)} />
            <span>
              <span className="dtw-meter__a">Every borrowing line works in time</span>
              <span className="dtw-meter__f">{lines ? 'Assumed' : 'The bank has only its cash and the bonds it can sell'}</span>
            </span>
          </label>
        </fieldset>
      </div>
      <div>
        <div className="dtw-run__bar" aria-hidden="true">
          {parts.filter((p) => p.on).map((p) => (
            <span key={p.key} className={`is-${p.key}`} style={{ width: at(p.value) }} />
          ))}
          <span className="dtw-meter__line" style={{ left: at(asked) }} />
        </div>
        <dl className="dtw-run__key">
          {parts.map((p) => (
            <div key={p.key} className={p.on ? undefined : 'is-out'}>
              <dt>
                <span className={`dtw-run__chip is-${p.key}`} aria-hidden="true" />
                {p.label}
              </dt>
              <dd>{p.on ? billions(p.value) : 'Not counted'}</dd>
            </div>
          ))}
          <div>
            <dt>
              <span className="dtw-run__chip is-asked" aria-hidden="true" />
              What clients ask for
            </dt>
            <dd>{billions(asked)}</dd>
          </div>
        </dl>
        <p className="dtw-meter__say" role="status">
          {left >= 0
            ? `Covered, with ${billions(left)} to spare. The bonds can stay where they are.`
            : `Short by ${billions(-left)}. It must sell bonds it had promised to hold, at about ${Math.round(BOND_PRICE * 100)} cents on the dollar.`}
        </p>
      </div>
    </div>
  );
}
