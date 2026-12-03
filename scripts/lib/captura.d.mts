export const MAX_RETRY_WAIT_MS: number;
export const DEFAULT_RETRY_WAIT_MS: number;
export const LOCK_STALE_MS: number;

export interface Robots {
  groups: { agents: string[]; rules: { allow: boolean; path: string }[] }[];
}
export function parseRobots(text: string): Robots;
export function robotsAllows(robots: Robots, agents: string[], urlPath: string): boolean;
export function looksLikeRobots(text: unknown): boolean;
export function looksBlocked(html: unknown): boolean;
export function retryAfterMs(value: unknown, now?: number): number | null;

export interface StorePolicy {
  name?: string;
  domain?: string;
  hosts: string[];
  paused?: boolean;
  pausedReason?: string;
  productPaths: string[];
  maxPagesPerRun: number;
  minIntervalMs: number;
  robotsReviewed?: string | null;
  basis?: string;
}
export interface CapturePolicy {
  agents: string[];
  stores: Record<string, StorePolicy>;
}
export interface ScrapeResult {
  status?: number | null;
  html?: string;
  retryAfter?: string | null;
  error?: string | null;
}
export type VisitResult = { ok: true; html: string } | { ok: false; suspended: boolean; reason: string };
export function createCapture(deps: {
  policy: CapturePolicy;
  loadRobots: (host: string) => Promise<{ status: number; text: string }>;
  scrape: (url: string) => Promise<ScrapeResult>;
  sleep: (ms: number) => Promise<void>;
  now?: () => number;
  log?: (line: string) => void;
}): {
  visit(storeId: string, url: string): Promise<VisitResult>;
  report(): Record<string, { visits: number; suspended: string | null }>;
  isSuspended(storeId: string): boolean;
};

export function acquireLock(file: string, options?: { now?: () => number; isAlive?: (pid: number) => boolean; pid?: number }): Promise<boolean>;
export function releaseLock(file: string): Promise<void>;
