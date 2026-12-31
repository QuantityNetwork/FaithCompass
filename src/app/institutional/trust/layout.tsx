import type { ReactNode } from 'react';
import { TrustSubnav } from './nav';
import '../decision-passport/passport.css';
import './trust.css';

export default function TrustLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="dp-page tr-page">
      <div className="dp-wrap">
        {/* Names the product on a printout; on screen the site header does. */}
        <p className="dp-printname">Decision Twin by Sagolik</p>
        <TrustSubnav />
        {children}
      </div>
    </main>
  );
}
