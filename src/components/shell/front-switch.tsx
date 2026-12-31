'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { frontFor } from '@/lib/site/nav';

/** Shows the part of the shell that belongs to the page's front door. */
export function FrontSwitch({ record, twin }: { record: ReactNode; twin: ReactNode }) {
  return frontFor(usePathname() ?? '/') === 'decision-twin' ? twin : record;
}
