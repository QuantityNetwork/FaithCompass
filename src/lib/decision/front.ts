/**
 * What the Decision Twin homepage shows, computed by the same engine as the sample room (synthetic case).
 * Nothing here is typed in by hand: tests/two-fronts.test.ts checks the page's sentences against these results.
 */
import { CASE, DOCUMENTS, docValue } from './case';
import { CLASS_LABEL, contradictionsView } from './contradictions';
import { DEFAULT_ASSUMPTIONS, HISTORICAL_GROWTH, PREMISES, evaluate, type PremiseId } from './engine';

export interface FrontAssumption {
  id: PremiseId;
  holds: string;
  fails: string;
}

export interface FrontScenario {
  /** Assumptions set aside in this scenario. */
  rejected: PremiseId[];
  expected: number;
  stress: number;
  expectedMet: boolean;
  stressMet: boolean;
}

const D = DEFAULT_ASSUMPTIONS;

export const LEVERAGE_LIMIT = D.covMax;
export const STRESS_DECLINE = docValue('DOC-04', 'stress_ebitda_decline');

export const FRONT_ASSUMPTIONS: FrontAssumption[] = [
  { id: 'P1', holds: `Revenue grows ${D.growth}%`, fails: `Growth stays at last year’s ${HISTORICAL_GROWTH}%` },
  { id: 'P2', holds: `EBITDA margin reaches ${D.margin}%`, fails: `Margin stays at last year’s ${docValue('DOC-01', 'ebitda_margin_fy2025')}%` },
  { id: 'P3', holds: 'The largest customer renews', fails: `Half of its ${D.concentration}% share of revenue is lost` },
];

/** All eight combinations; bit n of the index says whether assumption n is set aside. */
export function frontScenarios(): FrontScenario[] {
  const ids = PREMISES.map((p) => p.id);
  return Array.from({ length: 2 ** ids.length }, (_, mask) => {
    const rejected = ids.filter((_id, n) => mask & (1 << n));
    const ev = evaluate({ ...D, rejected });
    return {
      rejected,
      expected: Number(ev['m.leverage'].value),
      stress: Number(ev['m.stressLeverage'].value),
      expectedMet: ev['k.leverage'].status === 'MET',
      stressMet: ev['k.stress'].status === 'MET',
    };
  });
}

type Side = NonNullable<ReturnType<typeof contradictionsView>[number]['b']>;

/** Values that need their measure spelled out to make sense outside the sample room. */
const IN_WORDS: Record<string, (v: Side['value']) => string> = {
  'DOC-02.top_customer_volume_growth': (v) => `${v}% growth`,
  'DOC-05.addback_cap': (v) => (v === 'None' ? 'Add-backs: no cap' : `Add-backs: ${v}`),
  'DOC-06.addback_cap': (v) => `Add-backs: up to ${v}`,
};

/** What a person does next, without the sample room's internal codes. */
const NEXT: Record<string, string> = {
  'X-01': 'Reconcile the two before the committee relies on either.',
  'X-02': 'Ask management for the customer’s orders, and test the loan without the renewal.',
  'X-03': 'Nothing to fix. The figures cover different periods and use different definitions.',
  'X-04': 'Obtain the appraisal before relying on the collateral value.',
  'X-05': 'Counsel and the deal team agree on one definition.',
};

function sideText(s: Side): string {
  const v = s.value;
  const words = IN_WORDS[`${s.doc}.${s.field}`];
  if (words) return words(v);
  if (typeof v !== 'number') return String(v);
  if (s.unit === '$M') return `$${v.toFixed(1)}M`;
  return s.unit === '%' ? `${v}%` : [v, s.unit].filter(Boolean).join(' ');
}

export function frontFindings() {
  return contradictionsView().map((c) => ({
    id: c.id,
    kind: CLASS_LABEL[c.class],
    title: c.title,
    a: { doc: c.a.docTitle, label: c.a.label, value: sideText(c.a) },
    b: c.b ? { doc: c.b.docTitle, label: c.b.label, value: sideText(c.b) } : null,
    action: NEXT[c.id],
  }));
}

export const FRONT_CASE = { facility: `$${CASE.facility.total}M`, documents: DOCUMENTS.length };
