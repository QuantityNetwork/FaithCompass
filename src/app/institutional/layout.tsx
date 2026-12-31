import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { TWIN_DESCRIPTION } from '@/lib/decision/product';
import { TWIN_NAME, TWIN_TITLE, twinOrigin } from '@/lib/site/config';

/** Everything the Decision Twin's pages say about themselves to browsers, search engines and link previews. */
export const metadata: Metadata = {
  metadataBase: new URL(twinOrigin()),
  title: { default: TWIN_TITLE, template: `%s · ${TWIN_NAME}` },
  description: TWIN_DESCRIPTION,
  applicationName: TWIN_NAME,
  authors: [{ name: 'Sagolik' }],
  manifest: '/institutional/manifest.webmanifest',
  openGraph: { type: 'website', siteName: TWIN_NAME, title: TWIN_TITLE, description: TWIN_DESCRIPTION },
  twitter: { card: 'summary_large_image', title: TWIN_TITLE, description: TWIN_DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: '#ffffff',
  colorScheme: 'light dark',
};

export default function DecisionTwinLayout({ children }: { children: ReactNode }) {
  return children;
}
