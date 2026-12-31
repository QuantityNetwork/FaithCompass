import Link from 'next/link';
import { SELLER_LINE, VAT_NOTE, sellerContact, contactHref } from '@/lib/decision/product';
import { DECISION_TWIN_FOOTER_NAV, FOOTER_NAV, twinHref } from '@/lib/site/nav';
import { OPERATOR, SITE_NAME, SITE_TAGLINE, legalContact, twinHome, twinLinkOrigin } from '@/lib/site/config';

/** The production colophon, unchanged in look: logo and gold tagline, gold column heads, legal note. */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="am-wrap">
        <div className="site-footer__brand">
          <Link href="/" aria-label={`${SITE_NAME} home`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- static SVG */}
            <img className="am-only-dark" src="/brand/abrahammoses-logo-ivory.svg" alt="" width={262} height={34} />
            {/* eslint-disable-next-line @next/next/no-img-element -- static SVG */}
            <img className="am-only-light" src="/brand/abrahammoses-logo-navy.svg" alt="" width={262} height={34} />
          </Link>
          <p>{SITE_TAGLINE}</p>
        </div>
        <div className="site-footer__grid">
          {FOOTER_NAV.map((group) => (
            <nav key={group.title} aria-label={`${group.title} (footer)`}>
              <h2>{group.title}</h2>
              <ul>
                {group.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} prefetch={false}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="site-footer__legal">
          <p>
            {SITE_NAME} distinguishes source material, interpretation and machine analysis. Inclusion of a source or
            tradition does not constitute endorsement. {SITE_NAME} is a research product, not an accredited institution;
            records marked provisional have not yet been verified by an editor.
          </p>
          <p>
            {OPERATOR.statement} © {new Date().getFullYear()} {OPERATOR.name}.
          </p>
        </div>
      </div>
    </footer>
  );
}

/** The Decision Twin's own footer: its pages, the seller, and what the product is not. */
export function DecisionTwinFooter() {
  const contact = sellerContact(legalContact().general);
  const href = contactHref(contact);
  const origin = twinLinkOrigin();
  return (
    <footer className="site-footer">
      <div className="am-wrap">
        <div className="site-footer__brand">
          <Link href={twinHome()} className="dtw-brand" aria-label="Decision Twin home">
            <span className="dtw-brand__n">Decision Twin</span>
            <span className="dtw-brand__by">by Sagolik</span>
          </Link>
        </div>
        <div className="site-footer__grid">
          {DECISION_TWIN_FOOTER_NAV.map((group) => (
            <nav key={group.title} aria-label={`${group.title} (footer)`}>
              <h2>{group.title}</h2>
              <ul>
                {group.links.map((l) => (
                  <li key={l.href}>
                    <Link href={twinHref(origin, l.href)} prefetch={false}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="site-footer__legal">
          <p>
            Decision support only: you keep responsibility for your decisions. It is not financial, legal or investment
            advice, and a Decision Passport is not an audit opinion, a regulatory approval or a certification.
          </p>
          <p>
            Seller: {SELLER_LINE}. Contact: {href ? <a href={href}>{contact}</a> : contact}. {VAT_NOTE}. ©{' '}
            {new Date().getFullYear()} {OPERATOR.name}.
          </p>
        </div>
      </div>
    </footer>
  );
}
