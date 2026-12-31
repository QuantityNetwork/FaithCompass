'use client';

import type { ReactNode } from 'react';
import { frontFor } from '@/lib/site/nav';
import { useAppPath } from './app-path';

/** Shows the part of the shell that belongs to the page's side. */
export function FrontSwitch({ record, twin }: { record: ReactNode; twin: ReactNode }) {
  return frontFor(useAppPath()) === 'decision-twin' ? twin : record;
}
