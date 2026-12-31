import type { Metadata } from 'next';
import Link from 'next/link';
import { AssumptionMeter } from '@/components/decision-twin/assumption-meter';
import { FRONT_ASSUMPTIONS, FRONT_CASE, LEVERAGE_LIMIT, STRESS_DECLINE, frontFindings, frontScenarios } from '@/lib/decision/front';
import { READINGS, billions, daysBefore, firstWarning, longDate } from '@/lib/cases/silicon-valley-bank';
import { PILOT_ENQUIRY_SUBJECT, PLANS, TWIN_DESCRIPTION, contactHref, sellerContact } from '@/lib/decision/product';
import { TWIN_TITLE, legalContact, twinHomePath } from '@/lib/site/config';
import './twin.css';

export const metadata: Metadata = {
  title: { absolute: TWIN_TITLE },
  description: TWIN_DESCRIPTION,
  alternates: { canonical: twinHomePath() },
};

const STEPS = [
  {
    name: 'Evidence workspace',
    href: '/institutional/workspace',
    text: 'Import the documents. Each one is fingerprinted on arrival and split into numbered passages, so a citation always points to exact words.',
  },
  {
    name: 'Deep Analysis',
    href: '/institutional/workspace/deep-analysis',
    text: 'See what the documents say, where they contradict each other and what is missing, with the passage behind every finding.',
  },
  {
    name: 'Decision Room',
    href: '/institutional/decision-room',
    text: 'One person proposes a decision and cites the evidence. A second person, never the proposer, approves or rejects it.',
  },
  {
    name: 'Decision Passport',
    href: '/institutional/decision-passport',
    text: 'The reviewed result becomes a signed record. Anyone you give it to can check, offline, that nothing in it has changed.',
  },
];

export default function DecisionTwinHome() {
  const passed = firstWarning(100)!;
  const findings = frontFindings();
  const pilot = PLANS.find((p) => p.id === 'pilot')!;
  const ask = contactHref(sellerContact(legalContact().general), PILOT_ENQUIRY_SUBJECT);
  return (
    <main id="main" className="dtw">
      <section className="dtw-hero" aria-labelledby="dtw-title">
        <div className="am-wrap dtw-hero__in">
          <div>
            <h1 id="dtw-title">Know what a decision rests on before you approve it.</h1>
            <p className="dtw-lead">
              The Decision Twin keeps one record per decision: the evidence it cites, the assumptions behind it, who
              reviewed it, and what would have to be wrong for it to fail.
            </p>
            <p className="dtw-actions">
              <Link className="dtw-btn dtw-btn--solid" href="/institutional/decision-room/sample">
                Open the sample room
              </Link>
              <Link className="dtw-btn" href="#pilot">
                See the pilot
              </Link>
            </p>
          </div>
          <section className="dtw-case" aria-labelledby="dtw-case-title">
            <p className="dtw-case__k">Fictional sample: a {FRONT_CASE.facility} loan</p>
            <h2 id="dtw-case-title">Any one of these can be wrong. No two can.</h2>
            <AssumptionMeter assumptions={FRONT_ASSUMPTIONS} scenarios={frontScenarios()} limit={LEVERAGE_LIMIT} stressDecline={STRESS_DECLINE} />
          </section>
        </div>
      </section>

      <section className="dtw-sec am-wrap" aria-labelledby="dtw-real">
        <header>
          <h2 id="dtw-real">A real case: Silicon Valley Bank</h2>
          <p>
            It was closed on 10 March 2023. A report it had published {daysBefore(passed.filed)} days earlier already showed
            paper losses on its bonds larger than all its equity.
          </p>
        </header>
        <dl className="dtw-real">
          {[READINGS[0], passed].map((r) => (
            <div key={r.source}>
              <dt>Reported {longDate(r.filed)}</dt>
              <dd>{Math.round(r.share)}%</dd>
              <dd>
                {billions(r.loss)} of paper losses against {billions(r.equity)} of equity
              </dd>
            </div>
          ))}
        </dl>
        <p className="dtw-actions">
          <Link className="dtw-btn" href="/institutional/cases/silicon-valley-bank">
            See what the case rested on
          </Link>
        </p>
      </section>

      <section className="dtw-sec am-wrap" aria-labelledby="dtw-found">
        <header>
          <h2 id="dtw-found">Ten documents, five things the committee should know</h2>
          <p>
            From the sample loan above. The Decision Twin separates a real conflict from two figures that only look like one,
            and says what a person has to do next.
          </p>
        </header>
        <ul className="dtw-found">
          {findings.map((f) => (
            <li key={f.id}>
              <p className="dtw-found__k">{f.kind}</p>
              <h3>{f.title}</h3>
              <dl>
                <div>
                  <dt>{f.a.doc}</dt>
                  <dd>{f.a.value}</dd>
                </div>
                <div>
                  <dt>{f.b ? f.b.doc : 'The appraisal it cites'}</dt>
                  <dd>{f.b ? f.b.value : 'Not provided'}</dd>
                </div>
              </dl>
              <p className="dtw-found__do">{f.action}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="dtw-sec am-wrap" aria-labelledby="dtw-how">
        <header>
          <h2 id="dtw-how">From documents to a record you can check</h2>
          <p>Four parts, used in this order. A person makes every approval.</p>
        </header>
        <ol className="dtw-steps">
          {STEPS.map((s) => (
            <li key={s.name}>
              <h3>
                <Link href={s.href}>{s.name}</Link>
              </h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="dtw-sec am-wrap" aria-labelledby="dtw-today">
        <header>
          <h2 id="dtw-today">Where it stands today</h2>
          <p>This is an early product. These are the first things a risk team would ask.</p>
        </header>
        <div className="dtw-today">
          <div>
            <h3>Works now</h3>
            <ul>
              <li>Private workspaces for named members</li>
              <li>Review by a second person, enforced by the system</li>
              <li>Signed passports that can be checked and revoked</li>
              <li>A public sample room on fictional data</li>
              <li>A real case from public filings, collected by hand</li>
            </ul>
          </div>
          <div>
            <h3>Not in place</h3>
            <ul>
              <li>No customers yet, and no institution has validated it</li>
              <li>No ISO 27001 or SOC 2, and no external penetration test</li>
              <li>No scheduled database backups</li>
              <li>No connections to your own systems</li>
            </ul>
          </div>
          <p>
            <Link href="/institutional/trust">Trust and security, with every known gap</Link>
          </p>
        </div>
      </section>

      <section className="dtw-pilot" id="pilot" aria-labelledby="dtw-pilot-title">
        <div className="am-wrap dtw-pilot__in">
          <div>
            <h2 id="dtw-pilot-title">Try it on one real decision</h2>
            <p>
              A 90-day pilot that starts on a date agreed with you in writing. Client data is used only under a written
              agreement.
            </p>
          </div>
          <div>
            <p className="dtw-price">
              {pilot.price} <span>one-off</span>
            </p>
            <ul>
              {pilot.includes.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <p className="dtw-actions">
              <Link className="dtw-btn dtw-btn--solid" href="/institutional/decision-twin#pricing">
                Read the pilot terms
              </Link>
              {ask ? (
                <a className="dtw-btn" href={ask}>
                  Ask a question
                </a>
              ) : null}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
