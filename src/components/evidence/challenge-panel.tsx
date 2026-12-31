'use client';

import { useState } from 'react';
import type { AssessmentChallenge } from '@/lib/evidence/schema';
import { certaintyLabel, epistemicFromScore } from '@/lib/evidence/format';
import { certaintyFor } from '@/lib/evidence/taxonomy';
import { EPISTEMIC_META } from '@/lib/epistemic';

/**
 * Challenge Assessment.
 *
 * Submits an adversarial pass over the claim as a *proposal* for editorial
 * review. It does not change the published assessment: only an editor other
 * than the proposer can approve that. `history` lists challenges that editors
 * have approved, with the previous score kept visible next to the revised one.
 */
export function ChallengePanel({
  claimId,
  history,
  wordsOnly = false,
}: {
  claimId: string;
  history: AssessmentChallenge[];
  /** Interpretive or theological claim: show the outcome in words, never as figures. */
  wordsOnly?: boolean;
}) {
  const [running, setRunning] = useState(false);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setRunning(true);
    setError(null);
    try {
      const res = await fetch(`/api/evidence/claims/${encodeURIComponent(claimId)}/challenge`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'idempotency-key': crypto.randomUUID() },
        body: '{}',
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? `Request failed (${res.status})`);
      setSubmitted(body?.message ?? 'Your challenge was recorded as a proposal for editorial review.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The challenge could not be completed.');
    } finally {
      setRunning(false);
    }
  }

  const shown = history;

  return (
    <div className="panel panel--inset">
      <div className="panel__title">Challenge Assessment</div>
      <p className="small muted" style={{ maxWidth: '62ch', marginTop: 0 }}>
        Identify the weakest assumptions in the current assessment, construct the strongest
        reasonable opposing interpretation, re-examine source quality and independence, and
        re-score. A challenge is submitted as a proposal for editorial review; the published
        assessment changes only if an editor approves it. A challenge may raise confidence as
        well as lower it. The previous score is always preserved.
      </p>

      <button className="button" onClick={run} disabled={running || submitted !== null}>
        {running ? 'Submitting…' : submitted ? 'Proposal submitted' : 'Challenge Assessment'}
      </button>

      {submitted ? (
        <p className="small" role="status" style={{ marginTop: 16 }}>
          {submitted}
        </p>
      ) : null}

      {error ? (
        <p className="small" style={{ color: 'var(--rust-text)', marginTop: 16 }}>
          {error}
        </p>
      ) : null}

      {shown.length > 0 ? (
        <div style={{ marginTop: 28 }}>
          {shown.map((c) => (
            <ChallengeRecord key={c.id} challenge={c} wordsOnly={wordsOnly} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** A challenge is recorded with internal calibration figures; the site states the outcome in words. */
const certaintyWord = (score: number | null) => (score === null ? 'Not assessed' : certaintyLabel(certaintyFor(score)));

function ChallengeRecord({ challenge, wordsOnly = false }: { challenge: AssessmentChallenge; wordsOnly?: boolean }) {
  const words = (score: number | null) => {
    const s = epistemicFromScore(score);
    return s ? EPISTEMIC_META[s].label : 'Not assessed';
  };
  if (wordsOnly) {
    return (
      <div className="notice" style={{ marginTop: 0 }}>
        <div className="tiny" style={{ color: 'var(--gold)', marginBottom: 14 }}>
          Assessment challenged · {challenge.outcome}
        </div>
        <Field label="Previous assessment">{words(challenge.previousScore)}</Field>
        <Field label="Revised assessment">{words(challenge.revisedScore)}</Field>
        <Field label="Reason">{challenge.challengeReasoning}</Field>
        <Field label="Strongest opposing case">{challenge.strongestOpposingCase}</Field>
      </div>
    );
  }
  return (
    <div className="notice" style={{ marginTop: 0 }}>
      <div className="tiny" style={{ color: 'var(--gold)', marginBottom: 14 }}>
        Assessment challenged · {challenge.outcome}
      </div>

      <div style={{ display: 'flex', gap: 44, flexWrap: 'wrap', marginBottom: 20 }}>
        <div>
          <div className="profile__label">Previous assessment</div>
          <div className="profile__band" style={{ color: 'var(--ink-muted)' }}>
            {certaintyWord(challenge.previousScore)}
          </div>
        </div>
        <div>
          <div className="profile__label">Revised assessment</div>
          <div className="profile__band">{certaintyWord(challenge.revisedScore)}</div>
        </div>
      </div>

      <Field label="Reason">{challenge.challengeReasoning}</Field>
      <Field label="Strongest opposing case">{challenge.strongestOpposingCase}</Field>
      <Field label="Weakest assumptions">
        <ul className="reasons reasons--neutral" style={{ marginTop: 6 }}>
          {challenge.weakestAssumptions.map((a, i) => (
            <li key={i}>{a}</li>
          ))}
        </ul>
      </Field>
      {challenge.sourceQualityFindings.length > 0 ? (
        <Field label="Source quality findings">
          <ul className="reasons reasons--neutral" style={{ marginTop: 6 }}>
            {challenge.sourceQualityFindings.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </Field>
      ) : null}
      <p className="small faint" style={{ marginBottom: 0 }}>
        {challenge.modelProvider} · {challenge.modelVersion} ·{' '}
        {new Date(challenge.createdAt).toISOString().slice(0, 16).replace('T', ' ')}
      </p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <div className="compare__row-label" style={{ marginTop: 0 }}>
        {label}
      </div>
      <div className="small">{children}</div>
    </div>
  );
}
