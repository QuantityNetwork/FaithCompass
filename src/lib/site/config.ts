/**
 * Site identity and the canonical origin.
 *
 * Every URL the site prints — in API responses, the MCP manifest, the
 * developer documentation, canonical links and the sitemap — comes from
 * canonicalOrigin(), so the documented host and the serving host cannot drift
 * apart the way abrahammoses.org and am.sagolik.com did. The status page
 * reports whether the origin is configured and whether requests arrive on it.
 */

import { TWIN_BASE, split } from './fronts.mjs';

export const SITE_NAME = 'AbrahamMoses';
export const SITE_TAGLINE = 'Structured Theological Intelligence';
export const SITE_DESCRIPTION =
  'A structured theological research record: sources, claims, covenants, doctrine and traditions, with every conclusion traceable to its source and open to challenge.';

/**
 * The operator as shown publicly (owner instruction 2026-10-21): "Sagolik" only, never the owner's personal name,
 * and never described as a company, AB, registered entity or VAT-registered.
 */
export const OPERATOR = {
  name: 'Sagolik',
  location: 'Halmstad, Sweden',
  statement: 'AbrahamMoses is written, built and operated by Sagolik, Halmstad, Sweden. All intellectual property rights in AbrahamMoses are reserved.',
};

/** Minor versions are additive; see CHANGELOG.md. 1.1 (2026-10-20): epistemic_status fields, headline_confidence deprecated. */
export const API_VERSION = '1.1';
export const MCP_SERVER_VERSION = '1.0.0';

function trim(origin: string): string {
  return origin.replace(/\/+$/, '');
}

/**
 * A Vercel preview names itself: its branch URL, which is stable across pushes, or failing that
 * its deployment URL. Otherwise a preview would print the project's production domain, which
 * serves a different build and possibly a different app.
 */
function vercelPreviewHost(): string | null {
  if (process.env.VERCEL_ENV !== 'preview') return null;
  return process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL || null;
}

/** Where the configured canonical origin came from, for the status page. */
export function canonicalOriginSource(): 'configured' | 'vercel-preview' | 'vercel-production' | 'fallback' {
  if (process.env.ABRAHAMMOSES_PUBLIC_ORIGIN) return 'configured';
  if (vercelPreviewHost()) return 'vercel-preview';
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return 'vercel-production';
  return 'fallback';
}

export function canonicalOrigin(): string {
  if (process.env.ABRAHAMMOSES_PUBLIC_ORIGIN) return trim(process.env.ABRAHAMMOSES_PUBLIC_ORIGIN);
  const preview = vercelPreviewHost();
  if (preview) return `https://${trim(preview)}`;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${trim(process.env.VERCEL_PROJECT_PRODUCTION_URL)}`;
  return 'http://localhost:3000';
}

/**
 * Earlier canonical origins that keep serving the same deployment after a domain move
 * (ABRAHAMMOSES_LEGACY_ORIGINS, comma-separated, e.g. `https://abraham.sagolik.com`).
 * They are listed as secondary servers in the OpenAPI document and named on the developer
 * page, so clients configured with them know they still work; the status page treats a
 * request arriving on one as expected. Empty unless configured; never includes the canonical origin.
 */
export function legacyOrigins(): string[] {
  const canonical = canonicalOrigin();
  return (process.env.ABRAHAMMOSES_LEGACY_ORIGINS ?? '')
    .split(',')
    .map((o) => trim(o.trim()))
    .filter((o) => /^https?:\/\/[^/\s]+$/.test(o) && o !== canonical)
    .filter((o, i, all) => all.indexOf(o) === i);
}

export function absoluteUrl(path: string): string {
  return `${canonicalOrigin()}${path.startsWith('/') ? path : `/${path}`}`;
}

/** The Decision Twin's own site (see fronts.mjs). */
export const TWIN_NAME = 'Decision Twin';
export const TWIN_TITLE = 'Decision Twin by Sagolik';

/** The origin of the Decision Twin's pages: its own address, or this host where one host serves both sides. */
export function twinOrigin(): string {
  return split()?.twin ?? canonicalOrigin();
}

export function twinUrl(path: string): string {
  return `${twinOrigin()}${path.startsWith('/') ? path : `/${path}`}`;
}

/** The Decision Twin's homepage path on its own origin. */
export function twinHomePath(): string {
  return split() ? '/' : TWIN_BASE;
}

/** Prefix for links to the Decision Twin's pages: its address when it has its own, else nothing (see twinHref). */
export function twinLinkOrigin(): string {
  return split()?.twin ?? '';
}

/** Links between the two homepages: absolute when they are two sites. */
export function twinHome(): string {
  const s = split();
  return s ? `${s.twin}/` : TWIN_BASE;
}
export function recordHome(): string {
  const s = split();
  return s ? `${s.record}/` : '/';
}

/** Where Google sign-in still works until it accepts the Decision Twin's address; null once it has moved or is not split. */
export function previousSignInOrigin(): string | null {
  const s = split();
  return s && !s.signInMoved ? s.record : null;
}

/** Contact addresses published in the legal pages, when the operator has configured them. */
export function legalContact(): { privacy: string | null; general: string | null } {
  return {
    // Without a dedicated privacy address, privacy requests go to the operator's contact address.
    privacy: process.env.ABRAHAMMOSES_PRIVACY_CONTACT || process.env.ABRAHAMMOSES_CONTACT || null,
    general: process.env.ABRAHAMMOSES_CONTACT || null,
  };
}
