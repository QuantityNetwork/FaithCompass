import type { MetadataRoute } from 'next';
import { twinHomePath, twinUrl } from '@/lib/site/config';

// Rendered per request, like the record's sitemap. On the Decision Twin's own address this is /sitemap.xml.
export const dynamic = 'force-dynamic';

const PAGES = [
  '/institutional/decision-twin',
  '/institutional/decision-twin/terms',
  '/institutional/decision-room',
  '/institutional/decision-room/sample',
  '/institutional/cases/silicon-valley-bank',
  '/institutional/decision-passport',
  '/institutional/decision-passport/anatomy',
  '/institutional/decision-passport/verify',
  '/institutional/decision-passport/keys',
  '/institutional/decision-passport/revocations',
  '/institutional/decision-passport/verifier',
  '/institutional/decision-passport/policy',
  '/institutional/decision-passport/standards',
  '/institutional/decision-passport/spec',
  '/institutional/trust',
  '/institutional/trust/subprocessors',
  '/institutional/trust/dpa',
  '/institutional/trust/questionnaire',
  '/institutional/privacy',
];

/** The Decision Twin's public pages. The workspace, Deep Analysis and sign-in are noindex and stay out. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: twinUrl(twinHomePath()), changeFrequency: 'weekly', priority: 1 },
    ...PAGES.map((path) => ({ url: twinUrl(path), changeFrequency: 'monthly' as const, priority: 0.7 })),
  ];
}
