type Env = Record<string, string | undefined>;
type Host = { type: 'host'; value: string };
export interface FrontRedirect {
  source: string;
  has: Host[];
  destination: string;
  permanent: boolean;
}
export interface FrontRewrite {
  source: string;
  has: Host[];
  destination: string;
}
export interface Split {
  twin: string;
  record: string;
  twinHost: string;
  recordHosts: string[];
  signInMoved: boolean;
}
export const TWIN_BASE: string;
export const RECORD_PAGES: string[];
export const RECORD_APIS: string[];
export function split(env?: Env): Split | null;
export function frontRedirects(env?: Env): FrontRedirect[];
export function frontRewrites(env?: Env): { beforeFiles: FrontRewrite[]; fallback: FrontRewrite[] };
