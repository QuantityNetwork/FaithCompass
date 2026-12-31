'use client';

import { useId, useState } from 'react';
import type { FrontAssumption, FrontScenario } from '@/lib/decision/front';

const SCALE_MAX = 4.5;
const pct = (x: number) => `${(Math.min(x, SCALE_MAX) / SCALE_MAX) * 100}%`;
const x2 = (n: number) => `${n.toFixed(2)}x`;
const COUNT = ['All three assumptions hold', 'One assumption is wrong', 'Two assumptions are wrong', 'All three assumptions are wrong'];

function verdict(s: FrontScenario): string {
  const head = COUNT[s.rejected.length];
  if (s.expectedMet && s.stressMet) return `${head}. Debt stays within the limit, even in the stress case.`;
  if (s.expectedMet) return `${head}. Debt still fits the expected case, but breaks the limit in the stress case.`;
  return `${head}. Debt breaks the limit.`;
}

/** Switch the case's three assumptions off and on, and see whether the loan still fits its debt limit. */
export function AssumptionMeter({
  assumptions,
  scenarios,
  limit,
  stressDecline,
}: {
  assumptions: FrontAssumption[];
  scenarios: FrontScenario[];
  limit: number;
  stressDecline: number;
}) {
  const [mask, setMask] = useState(0);
  const id = useId();
  const now = scenarios[mask];
  const rows = [
    { key: 'expected', label: 'Expected case', value: now.expected, met: now.expectedMet },
    { key: 'stress', label: 'Stress case', value: now.stress, met: now.stressMet },
  ];
  return (
    <div className="dtw-meter">
      <fieldset className="dtw-meter__set">
        <legend>Untick what might not hold</legend>
        {assumptions.map((a, n) => {
          const off = Boolean(mask & (1 << n));
          return (
            <label key={a.id} className={off ? 'is-off' : undefined}>
              <input type="checkbox" checked={!off} onChange={() => setMask((m) => m ^ (1 << n))} aria-describedby={`${id}-${a.id}`} />
              <span>
                <span className="dtw-meter__a">{a.holds}</span>
                <span className="dtw-meter__f" id={`${id}-${a.id}`}>
                  {off ? a.fails : 'Assumed'}
                </span>
              </span>
            </label>
          );
        })}
      </fieldset>
      <div className="dtw-meter__plot" role="group" aria-label={`Debt compared with earnings (EBITDA), against a limit of ${x2(limit)}`}>
        <p className="dtw-meter__y">
          Debt ÷ EBITDA
          <span className="dtw-meter__limit" style={{ left: pct(limit) }}>
            Limit {x2(limit)}
          </span>
        </p>
        {rows.map((r) => (
          <div className="dtw-meter__row" key={r.key}>
            <p>
              <span>{r.label}</span>
              <span>
                <strong>{x2(r.value)}</strong> {r.met ? 'within the limit' : 'over the limit'}
              </span>
            </p>
            <div className="dtw-meter__track" aria-hidden="true">
              <span className={`dtw-meter__fill${r.met ? '' : ' is-over'}`} style={{ width: pct(r.value) }} />
              <span className="dtw-meter__line" style={{ left: pct(limit) }} />
            </div>
          </div>
        ))}
      </div>
      <p className="dtw-meter__say" role="status">
        {verdict(now)}
      </p>
      <details className="dtw-meter__table">
        <summary>All eight combinations</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">What turns out wrong</th>
              <th scope="col">Expected</th>
              <th scope="col">Stress</th>
              <th scope="col">Limit {x2(limit)}</th>
            </tr>
          </thead>
          <tbody>
            {scenarios.map((s) => (
              <tr key={s.rejected.join('+') || 'none'}>
                <th scope="row">
                  {s.rejected.length
                    ? s.rejected.map((r) => ({ P1: 'Growth', P2: 'Margin', P3: 'Customer' })[r]).join(', ')
                    : 'Nothing'}
                </th>
                <td>{x2(s.expected)}</td>
                <td>{x2(s.stress)}</td>
                <td>{s.expectedMet && s.stressMet ? 'Within' : 'Over in the stress case'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      <p className="dtw-meter__note">Fictional company and documents. The stress case takes {stressDecline}% off earnings.</p>
    </div>
  );
}
