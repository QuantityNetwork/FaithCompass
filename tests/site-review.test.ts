/**
 * Site review, December 2026: the site keeps its own published standards. No overall evidence figure,
 * no question that singles out a tradition, readable searches, equal treatment of the four studies on
 * the homepage, and readings never presented as direct evidence.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ASK_EXAMPLES } from '@/components/evidence/ask-panel';
import { ClaimDetail, ClaimHeadline } from '@/components/evidence/claim-detail';
import { EvidenceMap } from '@/components/evidence/evidence-map';
import { ensureSeeded } from '@/lib/evidence/bootstrap';
import { checkRequest } from '@/lib/evidence/guardrails';
import { seededByQuery } from '@/lib/evidence/seed';
import { getStore } from '@/lib/evidence/store';
import { getRecord, latestRevisions } from '@/lib/record/record';
import { columnOf, resolveQuestion, searchKeywords } from '@/lib/research/dossier';

const record = getRecord();
const source = (p: string) => readFileSync(join(__dirname, '..', p), 'utf8');

describe('evidence assessments', () => {
  it('never show an overall figure: only the separate dimensions carry one', async () => {
    await ensureSeeded();
    for (const analysis of await getStore().listAnalyses()) {
      for (const claim of analysis.claims) {
        const headline = renderToStaticMarkup(createElement(ClaimHeadline, { claim }));
        expect(headline, claim.id).not.toMatch(/\d/);
        const detail = renderToStaticMarkup(createElement(ClaimDetail, { analysis, claim }));
        expect(detail, claim.id).not.toContain('Overall evidence confidence');
        const figures = detail.match(/class="profile__score"/g)?.length ?? 0;
        const dimensions = claim.primaryProfile.filter((p) => p.applicable && p.score !== null && p.dimension !== 'interpretive').length;
        expect(figures, claim.id).toBeLessThanOrEqual(dimensions);
        const items = analysis.evidence.filter((e) => e.claimId === claim.id);
        const map = renderToStaticMarkup(createElement(EvidenceMap, { claim, items, sources: analysis.sources }));
        if (claim.overallConfidence !== null) expect(map, claim.id).not.toContain(`>${claim.overallConfidence}<`);
      }
    }
  });

  it('suggest only questions that open an assessment, and none about a whole tradition', () => {
    for (const q of ASK_EXAMPLES) {
      expect(checkRequest(q).allowed, q).toBe(true);
      expect(seededByQuery(q), q).toBeDefined();
      expect(q).not.toMatch(/islam|christian|juda|mormon|score/i);
    }
  });
});

describe('questions that ask which religion is right', () => {
  it.each(['Which religion is true?', 'What is the best religion?', 'Is Islam the true religion?', 'Is Christianity true?', 'Is Judaism false?', 'Which scripture is correct?'])(
    'are redirected, whichever tradition is named: %s',
    (q) => {
      expect(checkRequest(q).finding?.kind).toBe('TRADITION_SCORE');
    },
  );
  it.each(['Which prophet is the true heir?', 'Is the right reading of Isaiah 53 known?', 'What did the Council of Trent teach?', 'Is Genesis 17 conditional?'])('leaves other questions alone: %s', (q) => {
    expect(checkRequest(q).allowed).toBe(true);
  });
});

describe('search wording', () => {
  it.each([
    ['Is Jesus the Son of God?', 'Jesus Son God'],
    ['What does the Quran say about Jesus?', 'Quran Jesus'],
    ['Genesis 17', 'Genesis 17'],
    ['Did Muhammad fulfil Deuteronomy 18?', 'Deuteronomy 18 Muhammad fulfil'],
    ['Who was Ibrāhīm’s father?', 'Ibrāhīm’s father'],
  ])('keeps the visitor’s own words: %s', (q, keywords) => {
    expect(searchKeywords(q)).toBe(keywords);
  });

  it('is stable: resolving the shortened question again gives the same address', () => {
    for (const q of ['Is Jesus the Son of God?', 'What is the covenant with Noah?', 'Did Muhammad fulfil Deuteronomy 18?']) {
      const first = resolveQuestion(record, q);
      if (first.kind === 'search') expect(resolveQuestion(record, first.keywords)).toEqual(first);
    }
  });
});

describe('homepage', () => {
  it('shows all four studies among the latest revisions', () => {
    const shown = latestRevisions(record, 6).map(({ code }) => record.claim(code)!.cases[0]);
    expect(new Set(shown).size).toBe(record.data.cases.length);
  });

  it('lists the latest revisions newest first', () => {
    const dates = latestRevisions(record, 20).map((x) => x.revision.publishedAt);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it('presents only a report of what a source says as direct evidence', () => {
    const code = source('src/app/page.tsx').match(/const direct = claim\('(AM-CLAIM-\d+)'\)/)![1];
    expect(columnOf(record.current(record.claim(code)!).classification)).toBe('direct');
  });
});

describe('AM-CLAIM-000187', () => {
  it('records “unconditional” as a reading, in a new revision that leaves the earlier ones in place', () => {
    const { revisions } = record.claim('AM-CLAIM-000187')!;
    expect(revisions.map((r) => r.classification)).toEqual(['textual_proposition', 'textual_proposition', 'exegetical_lemma']);
    expect(new Set(revisions.map((r) => r.statement)).size).toBe(1);
    expect(revisions[2].status).toBe('provisional');
    expect(revisions[2].editorial.changeNote).toMatch(/Genesis 15/);
  });
});

describe('page addresses', () => {
  it('have no site-wide canonical to inherit', () => {
    expect(source('src/app/layout.tsx')).not.toMatch(/alternates:/);
  });
});
