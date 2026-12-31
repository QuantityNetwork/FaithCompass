'use client';

import { useId, useState } from 'react';
import { READINGS, billions, daysBefore, firstWarning, longDate, shortDate } from '@/lib/cases/silicon-valley-bank';

const SCALE_MAX = 120;
const at = (share: number) => `${(share / SCALE_MAX) * 100}%`;

/** Set the level that should have warned you, and see which filing would have done it. */
export function WarningLine() {
  const [limit, setLimit] = useState(50);
  const id = useId();
  const first = firstWarning(limit);
  return (
    <div className="dtw-meter">
      <label className="dtw-range" htmlFor={id}>
        <span>Warn me when paper losses reach</span>
        <strong aria-hidden="true">{limit}% of equity</strong>
      </label>
      <input
        className="dtw-range__in"
        id={id}
        type="range"
        min={5}
        max={100}
        step={5}
        value={limit}
        onChange={(e) => setLimit(Number(e.target.value))}
        aria-valuetext={`${limit}% of shareholders’ equity`}
      />
      <ol className="dtw-meter__plot dtw-filings" aria-label="Paper losses on the bonds as a share of shareholders’ equity, by the day each report became public">
        {READINGS.map((r) => {
          const over = r.share >= limit;
          return (
            <li className="dtw-meter__row" key={r.source}>
              <p>
                <span>{shortDate(r.filed)}</span>
                <span>
                  {r === first ? 'Warned · ' : over ? 'Over · ' : ''}
                  {billions(r.loss)} · <strong>{Math.round(r.share)}%</strong>
                </span>
              </p>
              <div className="dtw-meter__track" aria-hidden="true">
                <span className={`dtw-meter__fill${over ? ' is-over' : ''}`} style={{ width: at(r.share) }} />
                <span className="dtw-meter__line" style={{ left: at(limit) }} />
              </div>
            </li>
          );
        })}
      </ol>
      <p className="dtw-meter__say" role="status">
        {first ? `You would have been warned on ${longDate(first.filed)}, ${daysBefore(first.filed)} days before the bank was closed.` : 'No report reached this level.'}
      </p>
      <p className="dtw-meter__note">
        Dates are when each report became public. Paper loss: what the bonds cost, less what the market would have paid for
        them.
      </p>
    </div>
  );
}
