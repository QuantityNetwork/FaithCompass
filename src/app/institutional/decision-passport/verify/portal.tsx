'use client';
import { useRef, useState } from 'react';

interface Check { id: string; status: 'pass' | 'fail' | 'uncheckable'; detail: string; explanation: string }
interface Result { verdict: string; summary: string; passport_sha256: string | null; checks: Check[]; notes: string[]; error?: string }

const SAMPLES = [
  { label: 'Approved draft (unsigned)', href: '/decision-passport/samples/approved-draft.bundle.json' },
  { label: 'Issued, test key', href: '/decision-passport/samples/issued-test-key.bundle.json' },
  { label: 'Tampered finding', href: '/decision-passport/samples/tampered-finding.bundle.json' },
];

export function VerifyPortal() {
  const [text, setText] = useState('');
  const [lookup, setLookup] = useState('');
  const [deep, setDeep] = useState<unknown>(undefined);
  const [deepName, setDeepName] = useState<string | null>(null);
  const [busy, setBusy] = useState<'load' | 'verify' | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  const revision = useRef(0);

  /** Any change to what is being checked withdraws the verdict; answers that arrive for the earlier content are dropped. */
  function changed(): number {
    setResult(null);
    setError(null);
    setBusy(null);
    return ++revision.current;
  }

  function fail(message: string) {
    changed();
    setError(message);
  }

  async function during<T>(what: 'load' | 'verify', work: () => Promise<T>, done: (value: T) => void, failure: string) {
    const mine = changed();
    setBusy(what);
    try {
      const value = await work();
      if (mine === revision.current) done(value);
    } catch {
      if (mine === revision.current) setError(failure);
    } finally {
      if (mine === revision.current) setBusy(null);
    }
  }

  const run = (body: Record<string, unknown>) =>
    during(
      'verify',
      async () => {
        const res = await fetch('/api/passport/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
        return { res, json: await res.json() };
      },
      ({ res, json }) => (res.ok ? setResult(json) : setError(json.error ?? `HTTP ${res.status}`)),
      'The verification service could not be reached. You can verify offline with the Go verifier.',
    );

  const loadSample = (href: string, into: (s: string) => void) =>
    during(
      'load',
      async () => {
        const res = await fetch(href);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      },
      into,
      'The sample could not be loaded. Try again.',
    );

  function verifyText() {
    let bundle: unknown;
    try {
      bundle = JSON.parse(text);
    } catch {
      return fail('The pasted text is not JSON. Paste a whole .bundle.json file.');
    }
    run({ bundle, ...(deep !== undefined ? { deepAnalysis: deep } : {}) });
  }

  function verifyLookup() {
    const v = lookup.trim();
    if (/^[0-9a-fA-F]{64}$/.test(v)) run({ sha256: v.toLowerCase() });
    else if (v.startsWith('DP1-')) run({ id: v });
    else fail('Give a passport ID (DP1-…) or a 64-hex SHA-256.');
  }

  function readFile(f: File | undefined, into: (s: string) => void) {
    if (!f) return;
    if (f.size > 4_000_000) return fail('The file is larger than 4 MB.');
    during('load', () => f.text(), into, 'The file could not be read.');
  }

  function attachDeepAnalysis(json: string, name: string) {
    try {
      setDeep(JSON.parse(json));
      setDeepName(name);
    } catch {
      fail('The Deep Analysis file is not JSON.');
    }
  }

  return (
    <div>
      <div className="dp-form">
        <label>
          Passport bundle (paste JSON)
          <textarea value={text} onChange={(e) => (changed(), setText(e.target.value))} spellCheck={false} placeholder='{"bundle":"abrahammoses-decision-passport-bundle", …}' />
        </label>
        <div className="dp-row">
          <label>
            …or upload a .bundle.json file
            <input type="file" accept=".json,application/json" onChange={(e) => readFile(e.target.files?.[0], setText)} />
          </label>
          <label>
            Optional: the Deep Analysis bundle it is bound to
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                readFile(f, (json) => attachDeepAnalysis(json, f!.name));
              }}
            />
          </label>
        </div>
        {deepName ? <p className="dp-muted">Cross-check with {deepName}.</p> : null}
        <div className="dp-row">
          <button className="dp-btn dp-btn--primary" type="button" disabled={busy !== null || !text.trim()} onClick={verifyText}>
            {busy === 'verify' ? 'Verifying…' : 'Verify bundle'}
          </button>
          <span className="dp-muted">Samples:</span>
          {SAMPLES.map((s) => (
            <button key={s.href} className="dp-btn" type="button" disabled={busy !== null} onClick={() => loadSample(s.href, setText)}>
              {s.label}
            </button>
          ))}
          <button
            className="dp-btn"
            type="button"
            disabled={busy !== null}
            onClick={() => loadSample('/decision-passport/samples/deep-analysis-sample.bundle.json', (json) => attachDeepAnalysis(json, 'the sample Deep Analysis bundle'))}
          >
            Sample Deep Analysis
          </button>
        </div>
        <label>
          …or look up a passport ID or SHA-256 in the registry
          <input type="text" value={lookup} onChange={(e) => (changed(), setLookup(e.target.value))} placeholder="DP1-… or 64 hex digits" spellCheck={false} />
        </label>
        <div className="dp-row">
          <button className="dp-btn" type="button" disabled={busy !== null || !lookup.trim()} onClick={verifyLookup}>
            Look up
          </button>
        </div>
      </div>
      {error ? (
        <p className="dp-notice" role="alert">
          {error}
        </p>
      ) : null}
      {result ? <Verdict r={result} /> : null}
    </div>
  );
}

function Verdict({ r }: { r: Result }) {
  const bad = ['INVALID', 'REVOKED', 'UNSUPPORTED', 'NOT_FOUND'].includes(r.verdict);
  return (
    <section className={`dp-verdict${bad ? ' dp-verdict--bad' : ''}`} aria-live="polite" aria-label="Verification result">
      <div className="dp-verdict__head">
        <h2>Verdict</h2>
        {r.passport_sha256 ? <span>SHA-256 {r.passport_sha256}</span> : null}
      </div>
      <div className="dp-verdict__body">
        <p className="dp-verdict__word">{r.verdict}</p>
        <p>{r.summary}</p>
        {r.checks.length ? (
          <div className="dp-scroll">
            <table className="dp-table">
              <thead>
                <tr><th scope="col">Check</th><th scope="col">Result</th><th scope="col">Detail</th><th scope="col">What it means</th></tr>
              </thead>
              <tbody>
                {r.checks.map((c) => (
                  <tr key={c.id}>
                    <th scope="row"><code>{c.id}</code></th>
                    <td><span className={`dp-status dp-status--${c.status}`}>{c.status === 'uncheckable' ? 'not checked' : c.status}</span></td>
                    <td><code>{c.detail}</code></td>
                    <td>{c.explanation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {r.notes.length ? <ul>{r.notes.map((n) => <li key={n} className="dp-muted">{n}</li>)}</ul> : null}
      </div>
    </section>
  );
}
