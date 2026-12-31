import { LOGO_VIEWBOX } from './paths';

/**
 * The AbrahamMoses logo (the "A" mark and the one-line wordmark; the stacked
 * two-line lockup is in public/brand/abrahammoses-logo-stacked*.svg),
 * served as a cached SVG file rather than inlined: the wordmark's outlines are
 * about 20 KB, which every page would otherwise repeat. Both renderings are in
 * the markup and the theme shows one: navy on light, ivory on dark (ds.css).
 */
export function Logo({ height }: { height: number }) {
  const width = Math.round((height * LOGO_VIEWBOX.width) / LOGO_VIEWBOX.height);
  return (
    <span className="brand-logo" role="img" aria-label="AbrahamMoses">
      {/* eslint-disable-next-line @next/next/no-img-element -- a static SVG needs no optimisation pipeline */}
      <img className="on-dark" src="/brand/abrahammoses-logo-ivory.svg" alt="" width={width} height={height} decoding="async" />
      {/* eslint-disable-next-line @next/next/no-img-element -- a static SVG needs no optimisation pipeline */}
      <img className="on-light" src="/brand/abrahammoses-logo-navy.svg" alt="" width={width} height={height} decoding="async" />
    </span>
  );
}
