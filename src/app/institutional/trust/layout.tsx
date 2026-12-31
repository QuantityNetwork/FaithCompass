import type { ReactNode } from 'react';
import { TwinPrintLogo } from '@/components/shell/twin-logo';
import { TrustSubnav } from './nav';
import '../decision-passport/passport.css';
import './trust.css';

export default function TrustLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="dp-page tr-page">
      <div className="dp-wrap">
        {/* Names the product on a printout; on screen the site header does. */}
        <TwinPrintLogo className="dp-printname" />
        <TrustSubnav />
        {children}
      </div>
    </main>
  );
}
