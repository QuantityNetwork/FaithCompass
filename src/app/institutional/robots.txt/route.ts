import { split } from '@/lib/site/fronts.mjs';
import { twinUrl } from '@/lib/site/config';

export const dynamic = 'force-dynamic';

/** robots.txt of the Decision Twin's own address (rewritten from /robots.txt there; see fronts.mjs). */
export function GET() {
  const sitemap = twinUrl(split() ? '/sitemap.xml' : '/institutional/sitemap.xml');
  return new Response(`User-Agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${sitemap}\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
