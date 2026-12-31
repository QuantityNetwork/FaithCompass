/**
 * Two sites, one deployment: AbrahamMoses (the scholarly record) and the Decision Twin (Sagolik's finance product),
 * each on its own address.
 *
 * The split is on when both DECISION_TWIN_PUBLIC_ORIGIN and ABRAHAMMOSES_PUBLIC_ORIGIN are set and differ. Then:
 * - the Decision Twin's address shows its homepage at `/`, its own robots.txt, sitemap, icon and 404, and sends the
 *   record's pages and APIs to the record;
 * - the record's addresses send every /institutional/* page to the Decision Twin.
 * Without it (local, previews) one host serves both sides, with the Decision Twin's homepage at /institutional.
 *
 * Until Google sign-in accepts the new address (Firebase → Authentication → Settings → Authorised domains), the pages
 * that need a signed-in member also stay reachable on the record's address. Set DECISION_TWIN_SIGN_IN_MOVED=1 to
 * redirect those too.
 *
 * Machine endpoints under /api that belong to the Decision Twin (/api/institutional, /api/passport, /api/workspaces,
 * /api/deep-analysis) and the passport keys in /.well-known answer on every address: issued passports name them.
 *
 * Plain JavaScript because next.config.mjs imports it; tests/two-fronts.test.ts covers it.
 */

/** Where the Decision Twin's pages live in the app. */
export const TWIN_BASE = '/institutional';

/** The record's own pages (first path segment). tests/two-fronts.test.ts checks this against src/app. */
export const RECORD_PAGES = [
  'about', 'changelog', 'claims', 'compare', 'corpus', 'covenants', 'developers', 'doctrine', 'evidence', 'hermeneutics',
  'libraries', 'methodology', 'research', 'status', 'system', 'traditions',
];
/** The record's machine endpoints and data files. */
export const RECORD_APIS = ['api/v1', 'api/public', 'api/evidence', 'mcp', 'search-index.json'];

/** Pages that need a signed-in member: the workspace, its sign-in page, Deep Analysis and the members' Decision Room. */
const MEMBER_PAGES = 'workspace$|workspace/|decision-room$';

function origin(value) {
  const v = (value ?? '').trim().replace(/\/+$/, '');
  return /^https?:\/\/[^/\s]+$/.test(v) ? v : null;
}
const hostname = (o) => new URL(o).hostname;

/** The two addresses, or null when one host serves both sides. */
export function split(env = process.env) {
  const twin = origin(env.DECISION_TWIN_PUBLIC_ORIGIN);
  const record = origin(env.ABRAHAMMOSES_PUBLIC_ORIGIN);
  if (!twin || !record || hostname(twin) === hostname(record)) return null;
  const legacy = (env.ABRAHAMMOSES_LEGACY_ORIGINS ?? '').split(',').map(origin).filter(Boolean);
  const recordHosts = [...new Set([record, ...legacy].map(hostname))].filter((h) => h !== hostname(twin));
  return { twin, record, twinHost: hostname(twin), recordHosts, signInMoved: env.DECISION_TWIN_SIGN_IN_MOVED === '1' };
}

const on = (host) => [{ type: 'host', value: host }];

export function frontRedirects(env = process.env) {
  const s = split(env);
  if (!s) return [];
  const twin = on(s.twinHost);
  const inner = s.signInMoved ? `${TWIN_BASE}/:path+` : `${TWIN_BASE}/:path((?!${MEMBER_PAGES}).+)`;
  return [
    // On the Decision Twin's address.
    { source: TWIN_BASE, has: twin, destination: '/', permanent: true },
    { source: '/privacy', has: twin, destination: `${TWIN_BASE}/privacy`, permanent: true },
    { source: '/terms', has: twin, destination: `${TWIN_BASE}/decision-twin/terms`, permanent: true },
    ...[...RECORD_PAGES, ...RECORD_APIS].map((p) => ({ source: `/${p}/:path*`, has: twin, destination: `${s.record}/${p}/:path*`, permanent: true })),
    // On the record's addresses. /institutional was the record's own governance page before the split.
    ...s.recordHosts.flatMap((h) => [
      { source: TWIN_BASE, has: on(h), destination: `${s.record}/libraries`, permanent: true },
      { source: inner, has: on(h), destination: `${s.twin}${TWIN_BASE}/:path${s.signInMoved ? '+' : ''}`, permanent: true },
    ]),
  ];
}

export function frontRewrites(env = process.env) {
  const s = split(env);
  if (!s) return { beforeFiles: [], fallback: [] };
  const has = on(s.twinHost);
  return {
    beforeFiles: [
      { source: '/', has, destination: TWIN_BASE },
      { source: '/robots.txt', has, destination: `${TWIN_BASE}/robots.txt` },
      { source: '/sitemap.xml', has, destination: `${TWIN_BASE}/sitemap.xml` },
      { source: '/favicon.ico', has, destination: '/brand/decision-twin/favicon.ico' },
      { source: '/manifest.webmanifest', has, destination: `${TWIN_BASE}/manifest.webmanifest` },
    ],
    // Anything the app does not have: the Decision Twin's own "not found", not the record's.
    fallback: [{ source: '/:path((?!_next/|api/).+)', has, destination: `${TWIN_BASE}/not-found` }],
  };
}
