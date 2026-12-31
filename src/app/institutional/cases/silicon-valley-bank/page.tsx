import type { Metadata } from 'next';
import Link from 'next/link';
import { RunTest } from '@/components/decision-twin/run-test';
import { WarningLine } from '@/components/decision-twin/warning-line';
import { SOURCES, longDate, type SourceId } from '@/lib/cases/silicon-valley-bank';
import { contactHref, sellerContact } from '@/lib/decision/product';
import { legalContact, twinHomePath } from '@/lib/site/config';
import '../../twin.css';
import './case.css';

const TITLE = 'Silicon Valley Bank: a real case';
const DESCRIPTION = 'What the case for owning Silicon Valley Bank rested on, and when its own public filings stopped supporting it.';
export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/institutional/cases/silicon-valley-bank' },
  openGraph: { title: TITLE, description: DESCRIPTION, url: '/institutional/cases/silicon-valley-bank' },
};

function Cite({ s, p }: { s: SourceId; p?: string }) {
  return (
    <a className="dtw-cite" href={SOURCES[s].href}>
      {SOURCES[s].short}
      {p ? `, p. ${p}` : ''}
    </a>
  );
}

const REASONS = [
  {
    claim: 'The deposits will stay',
    rests: 'Everything below rests on this.',
    said: (
      <>
        <p>“Our client deposits base is, and historically has been, our primary source of liquidity funding.”</p>
        <p>The same report puts $151.5B of its $173.1B in deposits above the US insurance limit, and calls $13.9B more uninsured.</p>
        <Cite s="ar2022" p="80 and 87" />
      </>
    ),
    happened: (
      <>
        <p>Clients moved to withdraw $42B on 9 March 2023. The bank expected over $100B more the next day.</p>
        <Cite s="order" /> <Cite s="fed" p="4" />
      </>
    ),
  },
  {
    claim: 'If they leave, the bank can borrow',
    rests: 'The only backup if the first reason fails.',
    said: (
      <>
        <p>Four sources of borrowing, $69.4B in all, reported as unused and available.</p>
        <Cite s="ar2022" p="87" />
      </>
    ),
    happened: (
      <>
        <p>
          It ended 9 March about $958M overdrawn. It “had limited collateral pledged to the Federal Reserve’s discount window”
          and “had not conducted test transactions”.
        </p>
        <Cite s="order" /> <Cite s="fed" p="60" />
      </>
    ),
  },
  {
    claim: 'So it can hold its bonds until they mature',
    rests: 'Needs the first reason or the second.',
    said: (
      <>
        <p>Bonds that cost $91.3B are carried “at cost with no adjustments for changes in fair value”. The market would have paid $76.2B.</p>
        <Cite s="ar2022" p="65 and 95" />
      </>
    ),
    happened: (
      <>
        <p>It “was not able to monetize (immediately raise funds against) its investment securities”.</p>
        <Cite s="fed" p="60" />
      </>
    ),
  },
  {
    claim: 'So the equity is really there',
    rests: 'Needs the third reason.',
    said: (
      <>
        <p>Equity of $16.0B. With the bonds at market value, $0.8B of it would have been left, before tax.</p>
        <Cite s="ar2022" p="95" />
      </>
    ),
    happened: (
      <>
        <p>On 8 March the bank called itself “well-capitalized, with a high-quality, liquid balance sheet and peer-leading capital ratios”. It was closed on 10 March.</p>
        <Cite s="letter" /> <Cite s="order" />
      </>
    ),
  },
];

const PEERS = [
  ['Core capital (CET1), share of risk-weighted assets', '12%', '10%'],
  ['Deposits without insurance, share of all deposits', '94%', '41%'],
  ['Bonds carried at cost, share of all securities', '78%', '42%'],
];

export default function SiliconValleyBankCase() {
  const ask = contactHref(sellerContact(legalContact().general), 'Silicon Valley Bank case');
  return (
    <main id="main" className="dtw dtw-svb">
      <section className="dtw-hero" aria-labelledby="svb-title">
        <div className="am-wrap dtw-hero__in">
          <div>
            <h1 id="svb-title">When did the case for owning Silicon Valley Bank stop holding?</h1>
            <p className="dtw-lead">
              The bank was closed on 10 March 2023. Its own reports had shown the problem for months. Set your limit and see
              when they would have warned you.
            </p>
            <p className="dtw-svb__not">A finished case from public documents. Not investment advice.</p>
          </div>
          <section className="dtw-case" aria-labelledby="svb-warn">
            <h2 id="svb-warn">In November 2022, paper losses on its bonds passed all its equity</h2>
            <WarningLine />
          </section>
        </div>
      </section>

      <section className="dtw-sec am-wrap" aria-labelledby="svb-rests">
        <header>
          <h2 id="svb-rests">Four reasons, and all of them needed the first</h2>
          <p>
            We wrote this case for owning the shares from the bank’s own statements. It is not any fund’s actual reasoning.
          </p>
        </header>
        <ol className="dtw-reasons">
          {REASONS.map((r) => (
            <li key={r.claim}>
              <div>
                <h3>{r.claim}</h3>
                <p>{r.rests}</p>
              </div>
              <div>
                <h4>What the filings said</h4>
                {r.said}
              </div>
              <div>
                <h4>What happened</h4>
                {r.happened}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="dtw-sec am-wrap" aria-labelledby="svb-run">
        <header>
          <h2 id="svb-run">Even with every borrowing line, the second day was too much</h2>
          <p>
            This uses the bank’s own year-end figures and is generous to it: some of the borrowing was secured by the same
            bonds, so part of the money is counted twice. In fact it ran out on the first day.
          </p>
        </header>
        <div className="dtw-case">
          <RunTest />
        </div>
      </section>

      <section className="dtw-sec am-wrap" aria-labelledby="svb-peers">
        <header>
          <h2 id="svb-peers">Its capital ratio looked better than its peers’</h2>
          <p>The risk was in who the depositors were and how the bonds were counted.</p>
        </header>
        <table className="dtw-peers">
          <thead>
            <tr>
              <th scope="col">End of 2022</th>
              <th scope="col">Silicon Valley Bank’s group</th>
              <th scope="col">Large US banks</th>
            </tr>
          </thead>
          <tbody>
            {PEERS.map(([k, a, b]) => (
              <tr key={k}>
                <th scope="row">{k}</th>
                <td>{a}</td>
                <td>{b}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="dtw-svb__src">
          <Cite s="fed" p="23" />. Large US banks: weighted average of groups with over $100B in assets, leaving out the few the
          Federal Reserve supervises as systemically important.
        </p>
      </section>

      <section className="dtw-sec am-wrap" aria-labelledby="svb-limits">
        <header>
          <h2 id="svb-limits">Read this with care</h2>
        </header>
        <div className="dtw-today">
          <div>
            <h3>What this case does not show</h3>
            <ul>
              <li>We chose these checks knowing how it ended. Nobody in 2022 did.</li>
              <li>A warning is a reason to look again, not a forecast that a bank will fail.</li>
              <li>Losses are before tax. Equity includes $3.6B of preferred shares.</li>
              <li>
                California’s regulator wrote that the bank was “in sound financial condition prior to March 9, 2023”.{' '}
                <Cite s="order" />
              </li>
              <li>It is about SVB Financial Group and its bank as they were until March 2023, not the business that carries the name today.</li>
            </ul>
          </div>
          <div>
            <h3>What the Decision Twin can do with a case like this</h3>
            <ul>
              <li>Works now: cite the exact passage behind each reason</li>
              <li>Works now: strike out a source and see what loses its support</li>
              <li>Works now: approval by a second person, and a signed record</li>
              <li>Not built: testing your own numbers in a private room, as on this page</li>
              <li>Not built: reading new filings and warning you. We collected this case by hand.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="dtw-sec am-wrap" aria-labelledby="svb-ask">
        <header>
          <h2 id="svb-ask">Would a warning like this have changed something you own?</h2>
          <p>We are deciding what to build next, and would like to hear from people who make these decisions.</p>
        </header>
        <p className="dtw-actions">
          {ask ? (
            <a className="dtw-btn dtw-btn--solid" href={ask}>
              Tell us
            </a>
          ) : null}
          <Link className="dtw-btn" href={`${twinHomePath()}#pilot`}>
            See the pilot
          </Link>
        </p>
      </section>

      <section className="dtw-sec am-wrap" aria-labelledby="svb-sources">
        <header>
          <h2 id="svb-sources">Every source</h2>
        </header>
        <ul className="dtw-sources">
          {Object.values(SOURCES).map((s) => (
            <li key={s.href}>
              <a href={s.href}>{s.name}</a>
              <span>{s.by}</span>
              <span>{longDate(s.date)}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
