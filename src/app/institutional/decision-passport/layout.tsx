import Link from 'next/link';
import type { ReactNode } from 'react';
import { PassportLogo } from '@/components/shell/twin-logo';
import { DpSubnav } from './nav';
import './passport.css';

export default function DecisionPassportLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="dp-page">
      <div className="dp-wrap">
        <Link className="dp-masthead" href="/institutional/decision-passport">
          <PassportLogo className="dp-masthead__logo" />
        </Link>
        <DpSubnav />
        {children}
      </div>
    </main>
  );
}
