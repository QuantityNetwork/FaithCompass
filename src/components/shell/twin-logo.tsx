/* eslint-disable @next/next/no-img-element -- static SVG */

/**
 * The owner's Decision Twin and Decision Passport logos, traced from the supplied artwork
 * (scripts/brand/trace_sagolik.py). The originals are made for white; the on-dark files are the same outlines with the
 * navy parts light.
 */
const DIR = '/brand/decision-twin';
const TWIN = { width: 1644, height: 284 };

/** `compact`: on a phone, the logo without the "by Sagolik" line, too small to read there; on the narrowest, its mark. */
export function TwinLogo({ compact = false }: { compact?: boolean }) {
  const img = (theme: 'light' | 'dark') => {
    const end = theme === 'dark' ? '-on-dark' : '';
    return (
      <picture className={`dtw-logo dtw-logo--${theme}`}>
        {compact ? <source media="(max-width: 340px)" srcSet={`${DIR}/decision-twin-mark${end}.svg`} /> : null}
        {compact ? <source media="(max-width: 480px)" srcSet={`${DIR}/decision-twin-compact${end}.svg`} /> : null}
        <img src={`${DIR}/decision-twin-logo-${theme === 'dark' ? 'on-dark' : 'by-sagolik'}.svg`} alt="" {...TWIN} />
      </picture>
    );
  };
  return (
    <>
      {img('light')}
      {img('dark')}
    </>
  );
}

/** Names the product on a printout, where the site header is not shown. */
export function TwinPrintLogo({ className }: { className: string }) {
  return <img className={className} src={`${DIR}/decision-twin-logo-by-sagolik.svg`} alt="Decision Twin by Sagolik" {...TWIN} />;
}

export function PassportLogo({ className }: { className: string }) {
  return <img className={className} src={`${DIR}/decision-passport-logo-by-sagolik.svg`} alt="Decision Passport by Sagolik" width={1806} height={309} />;
}
