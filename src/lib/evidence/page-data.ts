/**
 * Loaders shared by an evidence page and its generateMetadata.
 *
 * Every read of the evidence store can be a billed database query, so each loader is memoised for
 * the length of one request: describing a page for search engines costs no extra read.
 */
import { cache } from 'react';
import type { Metadata } from 'next';
import { ensureSeeded } from './bootstrap';
import { getStore } from './store';

export const loadAnalysisBySlug = cache(async (slug: string) => {
  await ensureSeeded();
  return getStore().getAnalysisBySlug(slug);
});

export const loadAnalysis = cache(async (id: string) => {
  await ensureSeeded();
  return getStore().getAnalysis(id);
});

export const loadClaim = cache(async (id: string) => {
  await ensureSeeded();
  return getStore().findClaim(id);
});

/** Cut at a word boundary, for titles and descriptions. */
export function clip(text: string, max: number): string {
  const t = text.replace(/\s+/g, ' ').trim();
  return t.length <= max ? t : `${t.slice(0, max - 1).replace(/\s+\S*$/, '').replace(/[,;:.–—-]+$/, '')}…`;
}

/** Title, description and the page's own canonical address. */
export function evidenceMetadata(title: string, description: string, path: string): Metadata {
  const d = clip(description, 160);
  return { title, description: d, alternates: { canonical: path }, openGraph: { title, description: d } };
}
