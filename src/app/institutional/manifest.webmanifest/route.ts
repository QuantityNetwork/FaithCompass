import { TWIN_DESCRIPTION } from '@/lib/decision/product';
import { TWIN_NAME, twinHomePath } from '@/lib/site/config';

export const dynamic = 'force-static';

export function GET() {
  const icon = (size: number, purpose?: string) => ({ src: `/brand/decision-twin/icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png', ...(purpose ? { purpose } : {}) });
  return Response.json(
    {
      name: TWIN_NAME,
      short_name: TWIN_NAME,
      description: TWIN_DESCRIPTION,
      start_url: twinHomePath(),
      display: 'standalone',
      background_color: '#ffffff',
      theme_color: '#091121',
      icons: [icon(192), icon(512), icon(512, 'maskable')],
    },
    { headers: { 'content-type': 'application/manifest+json' } },
  );
}
