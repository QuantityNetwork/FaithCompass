/**
 * Every navigation link on the site, in one place.
 *
 * Two sites share this app (src/lib/site/fronts.mjs): the scholarly record and the Decision Twin, each with its own
 * address, menu, masthead and footer. `frontFor` says which one a page belongs to. Every page belongs to exactly one
 * front, and to at most one section of that front's menu; the section bar under the header lists a section's pages.
 *
 * tests/site-links.test.ts resolves each internal href against the app's
 * routes, so a link to a page that does not exist fails the build.
 */

/**
 * The Decision Passport hub (/institutional/decision-passport). Its slot in the Decision Twin menu is shown
 * while `live` is true (site-links.test.ts fails on a dead link).
 */
export const DECISION_PASSPORT_HUB: { href: string; label: string; live: boolean } = { href: '/institutional/decision-passport', label: 'Decision Passport', live: true };

export interface NavLink {
  href: string;
  label: string;
}

export interface NavSection extends NavLink {
  /** Path prefixes that belong to this section (for aria-current and the section bar). */
  match: string[];
  /** The section's pages, shown in the section bar and the footer. */
  pages: NavLink[];
  /** These pages draw their own section menu, so the bar under the header stays away. */
  ownBar?: boolean;
}

export const NAV_SECTIONS: NavSection[] = [
  {
    href: '/research',
    label: 'Research',
    match: ['/research'],
    pages: [
      { href: '/research', label: 'Research workspace' },
      { href: '/research/torah-permanence', label: 'Torah permanence' },
      { href: '/research/priesthood-new-covenant', label: 'Priesthood' },
      { href: '/research/ibrahim-heirs-and-revelation', label: 'Ibrāhīm and revelation' },
      { href: '/research/restoration-priesthood-authority', label: 'Restoration and authority' },
    ],
  },
  {
    href: '/claims',
    label: 'Evidence',
    match: ['/claims', '/evidence', '/covenants', '/doctrine', '/traditions', '/corpus', '/changelog'],
    pages: [
      { href: '/claims', label: 'Claim ledger' },
      { href: '/corpus', label: 'Source library' },
      { href: '/covenants', label: 'Covenant map' },
      { href: '/doctrine', label: 'Doctrine graph' },
      { href: '/traditions', label: 'Traditions' },
      { href: '/evidence', label: 'Evidence assessments' },
      { href: '/changelog', label: 'Changelog' },
    ],
  },
  {
    href: '/compare',
    label: 'Compare',
    match: ['/compare'],
    pages: [{ href: '/compare', label: 'Compare traditions' }],
  },
  {
    href: '/methodology',
    label: 'Methodology',
    match: ['/methodology', '/hermeneutics', '/system'],
    pages: [
      { href: '/methodology', label: 'Methodology' },
      { href: '/hermeneutics', label: 'Hermeneutics and assumptions' },
      { href: '/system', label: 'The AbrahamMoses System' },
    ],
  },
  {
    href: '/developers',
    label: 'Developers',
    match: ['/developers', '/status'],
    pages: [
      { href: '/developers', label: 'Developers' },
      { href: '/developers#mcp', label: 'MCP server' },
      { href: '/api/v1', label: 'REST API' },
      { href: '/api/v1/openapi.json', label: 'OpenAPI' },
      { href: '/status', label: 'Status' },
    ],
  },
  {
    href: '/about',
    label: 'About',
    match: ['/about', '/libraries', '/privacy', '/terms'],
    pages: [
      { href: '/about', label: 'About and governance' },
      { href: '/libraries', label: 'For libraries and faculties' },
      { href: '/privacy', label: 'Privacy' },
      { href: '/terms', label: 'Terms' },
    ],
  },
];

/** The Decision Twin's homepage in the app, and its own menu. On its own address the homepage is `/`. */
export const DECISION_TWIN_HOME = '/institutional';
export const DECISION_TWIN_SECTIONS: NavSection[] = [
  {
    href: '/institutional/decision-room',
    label: 'Decision Room',
    match: ['/institutional/decision-room', '/institutional/cases'],
    pages: [
      { href: '/institutional/decision-room', label: 'Your rooms' },
      { href: '/institutional/decision-room/sample', label: 'Sample room' },
      { href: '/institutional/cases/silicon-valley-bank', label: 'Silicon Valley Bank case' },
    ],
  },
  {
    href: '/institutional/workspace/deep-analysis',
    label: 'Deep Analysis',
    match: ['/institutional/workspace/deep-analysis'],
    pages: [{ href: '/institutional/workspace/deep-analysis', label: 'Deep Analysis' }],
  },
  ...(DECISION_PASSPORT_HUB.live
    ? [
        {
          href: DECISION_PASSPORT_HUB.href,
          label: DECISION_PASSPORT_HUB.label,
          match: [DECISION_PASSPORT_HUB.href],
          ownBar: true,
          pages: [
            { href: DECISION_PASSPORT_HUB.href, label: 'What it is' },
            { href: '/institutional/decision-passport/verify', label: 'Verify a passport' },
            { href: '/institutional/decision-passport/policy', label: 'Passport policy' },
          ],
        },
      ]
    : []),
  {
    href: '/institutional/trust',
    label: 'Trust',
    match: ['/institutional/trust'],
    ownBar: true,
    pages: [
      { href: '/institutional/trust', label: 'Trust and security' },
      { href: '/institutional/trust/subprocessors', label: 'Subprocessors' },
      { href: '/institutional/trust/dpa', label: 'Data processing' },
      { href: '/institutional/trust/questionnaire', label: 'Security questionnaire' },
    ],
  },
  {
    href: '/institutional/decision-twin',
    label: 'Pilot',
    match: ['/institutional/decision-twin', '/institutional/privacy'],
    pages: [
      { href: '/institutional/decision-twin', label: 'Status, plans and pricing' },
      { href: '/institutional/decision-twin/terms', label: 'Terms of Sale' },
      { href: '/institutional/privacy', label: 'Privacy' },
    ],
  },
];

/**
 * A Decision Twin menu link. `origin` is the Decision Twin's own address ('' where one host serves both sides), so the
 * menu leads there from any host. Pages that need a signed-in member stay on the host the member signed in at.
 */
export function twinHref(origin: string, href: string): string {
  return /^\/institutional\/(workspace(\/|$)|decision-room$)/.test(href) ? href : `${origin}${href}`;
}

export type Front = 'abrahammoses' | 'decision-twin';

/** Which side a page belongs to, from its place in the app (not the address in the browser: see useAppPath). */
export function frontFor(appPath: string): Front {
  return appPath === DECISION_TWIN_HOME || appPath.startsWith(`${DECISION_TWIN_HOME}/`) ? 'decision-twin' : 'abrahammoses';
}

export const PRIMARY_NAV: NavLink[] = NAV_SECTIONS.map(({ href, label }) => ({ href, label }));

export const FOOTER_NAV: Array<{ title: string; links: NavLink[] }> = NAV_SECTIONS.map((s) => ({
  title: s.label,
  links: s.pages,
}));

export const DECISION_TWIN_FOOTER_NAV: Array<{ title: string; links: NavLink[] }> = [
  ...DECISION_TWIN_SECTIONS.map((s) => ({ title: s.label, links: s.pages })),
  { title: 'Members', links: [{ href: '/institutional/workspace', label: 'Evidence workspace' }, { href: '/institutional/workspace/sign-in', label: 'Sign in' }] },
];

/** The section a path belongs to, if any. */
export function sectionFor(pathname: string): NavSection | undefined {
  const sections = frontFor(pathname) === 'decision-twin' ? DECISION_TWIN_SECTIONS : NAV_SECTIONS;
  return sections.find((s) => s.match.some((m) => pathname === m || pathname.startsWith(`${m}/`)));
}
