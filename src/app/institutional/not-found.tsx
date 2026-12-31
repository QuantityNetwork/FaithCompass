import type { Metadata } from 'next';
import Link from 'next/link';
import { TWIN_NAME, twinHome } from '@/lib/site/config';

// A "not found" page takes the root layout's title template and icons, which are the record's: name its own.
export const metadata: Metadata = {
  title: { absolute: `Page not found · ${TWIN_NAME}` },
  icons: { icon: '/brand/decision-twin/icon-192.png', apple: '/brand/decision-twin/icon-192.png' },
};

export default function DecisionTwinNotFound() {
  return (
    <main id="main" className="shell shell--narrow page">
      <h1 className="display">There is no page at this address.</h1>
      <p className="lede">If you followed a link to a Decision Passport, check that the whole ID was copied.</p>
      <div className="button-row">
        <Link className="button" href={twinHome()}>
          Decision Twin home
        </Link>
        <Link className="button button--quiet" href="/institutional/decision-passport/verify">
          Verify a passport
        </Link>
      </div>
    </main>
  );
}
