import type { ReactNode } from 'react';
import { DpSubnav } from './nav';
import './passport.css';

export default function DecisionPassportLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="dp-page">
      <div className="dp-wrap">
        {/* Names the product on a printout; on screen the site header does. */}
        <p className="dp-printname">Decision Twin by Sagolik</p>
        <DpSubnav />
        {children}
      </div>
    </main>
  );
}
