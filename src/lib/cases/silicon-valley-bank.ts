/**
 * A finished investment case from public documents: what the case for owning Silicon Valley Bank's parent rested on,
 * and when its own filings stopped supporting it. Collected by hand from the filings; amounts in US$ millions as filed.
 * tests/silicon-valley-bank.test.ts checks them against the SEC's own data (tests/fixtures/svb-sec-facts.json).
 */
const EDGAR = 'https://www.sec.gov/Archives/edgar/data/719739';

export const SOURCES = {
  ar2021: { name: 'Annual report 2021 (10-K)', short: 'Annual report 2021', by: 'SVB Financial Group', date: '2022-03-01', href: `${EDGAR}/000071973922000023/sivb-20211231.htm` },
  q1: { name: 'Quarterly report, Q1 2022 (10-Q)', short: 'Q1 2022 report', by: 'SVB Financial Group', date: '2022-05-06', href: `${EDGAR}/000071973922000040/sivb-20220331.htm` },
  q2: { name: 'Quarterly report, Q2 2022 (10-Q)', short: 'Q2 2022 report', by: 'SVB Financial Group', date: '2022-08-08', href: `${EDGAR}/000071973922000055/sivb-20220630.htm` },
  q3: { name: 'Quarterly report, Q3 2022 (10-Q)', short: 'Q3 2022 report', by: 'SVB Financial Group', date: '2022-11-07', href: `${EDGAR}/000071973922000081/sivb-20220930.htm` },
  ar2022: { name: 'Annual report 2022 (10-K)', short: 'Annual report 2022', by: 'SVB Financial Group', date: '2023-02-24', href: `${EDGAR}/000071973923000021/sivb-20221231.htm` },
  letter: { name: 'Letter to stakeholders (8-K, exhibit 99.3)', short: 'Letter, 8 March 2023', by: 'SVB Financial Group', date: '2023-03-08', href: `${EDGAR}/000119312523064680/d430920dex993.htm` },
  order: {
    name: 'Order taking possession of property and business',
    short: 'Regulator’s order',
    by: 'California Department of Financial Protection and Innovation',
    date: '2023-03-10',
    href: 'https://dfpi.ca.gov/wp-content/uploads/sites/337/2023/03/DFPI-Orders-Silicon-Valley-Bank-03102023.pdf',
  },
  fed: {
    name: 'Review of the supervision and regulation of Silicon Valley Bank',
    short: 'Federal Reserve review',
    by: 'Federal Reserve Board',
    date: '2023-04-28',
    href: 'https://www.federalreserve.gov/publications/files/svb-review-20230428.pdf',
  },
} as const;
export type SourceId = keyof typeof SOURCES;

/** The day the regulator closed the bank (the order). */
export const CLOSED = '2023-03-10';

export interface Filing {
  source: SourceId;
  accession: string;
  /** Balance sheet date. The figures became public on the source's date. */
  asOf: string;
  /** Held-to-maturity bonds: amortised cost, and what the market would have paid. */
  cost: number;
  fair: number;
  /** Total SVBFG stockholders' equity, preferred shares included. */
  equity: number;
  pages: string;
}

export const FILINGS: Filing[] = [
  { source: 'ar2021', accession: '0000719739-22-000023', asOf: '2021-12-31', cost: 98202, fair: 97227, equity: 16236, pages: '98, 129' },
  { source: 'q1', accession: '0000719739-22-000040', asOf: '2022-03-31', cost: 98713, fair: 91667, equity: 15980, pages: '4, 15' },
  { source: 'q2', accession: '0000719739-22-000055', asOf: '2022-06-30', cost: 95820, fair: 84579, equity: 15918, pages: '4, 15' },
  { source: 'q3', accession: '0000719739-22-000081', asOf: '2022-09-30', cost: 93292, fair: 77370, equity: 15509, pages: '4, 15' },
  { source: 'ar2022', accession: '0000719739-23-000021', asOf: '2022-12-31', cost: 91327, fair: 76169, equity: 16004, pages: '95, 125' },
];
export const PREFERRED = 3646;

/** Year-end 2022 (annual report 2022, pp. 80, 87, 95). Bonds available for sale are at market value. */
export const YEAR_END = {
  deposits: 173109,
  uninsuredUs: 151500,
  uninsuredForeign: 13900,
  cash: 13803,
  availableForSale: 26069,
  /** Federal Home Loan Bank, Federal Reserve discount window, federal funds lines, repurchase agreements. */
  lines: [25900, 5300, 3200, 35000],
};
export const LINES = YEAR_END.lines.reduce((a, b) => a + b, 0);

/**
 * What clients moved to withdraw on 9 March 2023 (the order), and with the “over $100 billion” the bank expected the next
 * day (the review, p. 4). In fact it was already about $958M overdrawn at the end of the first day (the order).
 */
export const RUN = { firstDay: 42000, bothDays: 142000 };

export interface Reading {
  source: SourceId;
  filed: string;
  loss: number;
  equity: number;
  /** Paper loss as a percentage of equity. */
  share: number;
}
export const READINGS: Reading[] = FILINGS.map((f) => {
  const loss = f.cost - f.fair;
  return { source: f.source, filed: SOURCES[f.source].date, loss, equity: f.equity, share: (loss / f.equity) * 100 };
});

export const daysBefore = (date: string, end = CLOSED) => Math.round((Date.parse(end) - Date.parse(date)) / 86_400_000);

/** The first filing in which the paper loss reached `limit` percent of equity. */
export const firstWarning = (limit: number): Reading | null => READINGS.find((r) => r.share >= limit) ?? null;

/** What each dollar of the held-to-maturity bonds, at cost, would have fetched at year-end 2022. */
export const LAST = FILINGS[FILINGS.length - 1];
export const BOND_PRICE = LAST.fair / LAST.cost;

/** Cash the bank could raise without touching the bonds it had promised to hold, less what clients ask for. */
export function runTest(asked: number, linesWork: boolean): { raised: number; left: number } {
  const raised = YEAR_END.cash + YEAR_END.availableForSale + (linesWork ? LINES : 0);
  return { raised, left: raised - asked };
}

export const billions = (m: number, digits = 1) => `$${(m / 1000).toFixed(digits)}B`;
const date = (iso: string, month: 'long' | 'short') => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month, year: 'numeric', timeZone: 'UTC' });
export const longDate = (iso: string) => date(iso, 'long');
export const shortDate = (iso: string) => date(iso, 'short');
