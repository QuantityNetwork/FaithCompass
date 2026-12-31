import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { clip, evidenceMetadata, loadClaim } from '@/lib/evidence/page-data';
import { AnalysisReviewNotice, Page } from '@/components/evidence/primitives';
import { Logo } from '@/components/brand/logo';
import { analysisReviewState, certaintyDefinition, certaintyLabel, interpretiveAssessment, isInterpretiveClaim } from '@/lib/evidence/format';

export const dynamic = 'force-dynamic';

/** The card restates the claim page, so search engines are pointed there. */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const found = await loadClaim(id);
  if (!found) return {};
  const claim = found.analysis.claims[found.claimIndex];
  return evidenceMetadata(`Evidence card: ${clip(claim.statement, 66)}`, claim.summary, `/evidence/claim/${id}`);
}

/**
 * Shareable Evidence Card.
 *
 * Deliberately austere. The card carries the claim, its assessment in words, the reason and
 * the count of alternatives considered — enough to be worth sharing, not enough
 * to be mistaken for the assessment itself. It always links back to the
 * evidence, because a confidence figure travelling without its ledger is the
 * thing this product is trying to replace.
 */
export default async function CardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const found = await loadClaim(id);
  if (!found) notFound();

  const { analysis, claimIndex } = found;
  const claim = analysis.claims[claimIndex];
  const words = isInterpretiveClaim(claim) ? interpretiveAssessment(claim) : null;
  const review = analysisReviewState(analysis);
  const alternatives =
    claim.interpretations.length || claim.whyThisScore.alternativeInterpretations.length;

  return (
    <Page narrow>
      <AnalysisReviewNotice analysis={analysis} />
      <div className="share-card">
        <Logo height={32} />
        <div className="wordmark__rule" style={{ marginTop: 10 }}>
          Evidence Intelligence
        </div>

        <div className="share-card__rule" />

        <p className="eyebrow eyebrow--muted" style={{ marginBottom: 8 }}>
          {analysis.title}
        </p>

        <p className="profile__label">Claim</p>
        <h1 style={{ font: 'inherit', fontSize: 21, lineHeight: 1.45, color: 'var(--ink-strong)', margin: '8px 0 0' }}>
          “{claim.statement}”
        </h1>

        <div className="share-card__rule" />

        {words ? (
          <>
            <p className="profile__label">Assessment</p>
            <p className="profile__band profile__band--words" style={{ marginTop: 12 }}>
              {words.label}
            </p>
            <p className="small muted" style={{ marginTop: 14 }}>
              {words.definition} An interpretive or theological claim is described in words, never given a figure.
            </p>
          </>
        ) : claim.overallConfidence === null ? (
          <>
            <p className="profile__label">Assessment</p>
            <p className="profile__band profile__band--na" style={{ marginTop: 12 }}>
              Not directly scorable under historical method
            </p>
            <p className="small muted" style={{ marginTop: 14 }}>
              This claim is not the kind of proposition historical or textual method can
              adjudicate. No numerical evidence confidence is issued.
            </p>
          </>
        ) : (
          <>
            <p className="profile__label">Assessment</p>
            <p className="profile__band" style={{ marginTop: 12 }}>
              {certaintyLabel(claim.certainty)}
            </p>
            <p className="small faint" style={{ marginTop: 10 }}>
              {certaintyDefinition(claim.certainty)} An assessment of evidential support, not a
              probability that the claim is true.
            </p>
          </>
        )}

        <p className="tiny" style={{ marginTop: 22, color: 'var(--ink-muted)' }}>
          {review.label}
        </p>

        <p className="profile__label" style={{ marginTop: 26 }}>
          Why
        </p>
        <p className="small" style={{ marginTop: 8 }}>
          {claim.whyThisScore.conclusion}
        </p>

        {alternatives > 0 ? (
          <p className="small faint" style={{ marginTop: 18 }}>
            {alternatives} alternative{alternatives === 1 ? '' : 's'} considered.
          </p>
        ) : null}

        <div className="share-card__rule" />

        <Link className="button" href={`/evidence/claim/${claim.id}`}>
          View evidence →
        </Link>
      </div>
    </Page>
  );
}
