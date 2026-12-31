'use client';

import { useSelectedLayoutSegments } from 'next/navigation';

/**
 * The page's place in the app, e.g. `/institutional` for the Decision Twin's homepage. Not usePathname(): on the
 * Decision Twin's own address that page is `/`, and the browser would disagree with the server-rendered HTML.
 * Only for components rendered by the root layout.
 */
export function useAppPath(): string {
  return `/${useSelectedLayoutSegments().join('/')}`;
}
