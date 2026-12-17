"use client";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

/** Current time, read only in the browser (keeps prerendering deterministic). */
export function useNow(intervalMs = 30_000): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

// Public trade journal written by the live runner (no secrets in it).
const REPO = "Manaswini-Mesa/anchorline-capital";
const RAW = `https://raw.githubusercontent.com/${REPO}`;

export const FAMILIES = 14;
export const START = 100_000;
export const PILOT_TARGET = 20;

export type Position = {
  symbol: string; qty: number; avg_entry: number; price: number; market_value: number;
  unrealized_pl: number; unrealized_pct: number; weight_pct: number;
};
export type Tick = { symbol: string; price: number; change_pct: number | null };
export type Bar = { t: string; c: number; v: number };
export type Snapshot = {
  as_of: string; market_open: boolean; next_open: string; next_close: string; equity: number; cash: number;
  starting_capital: number; positions: Position[]; kill_switch: boolean; tape?: Tick[]; spy?: Bar[];
  rules: { max_position_pct: number; max_hold_days: number; min_cash_pct: number; paused: boolean; blocked_symbols: string[] };
};
export type Trade = {
  id: string; symbol: string; qty: number; status: string; decided_at: string; opened_at?: string; closed_at?: string;
  entry_price?: number; exit_price?: number; pnl?: number; pnl_pct?: number; reason: string; exit_reason?: string;
  news: { headline: string; url: string; source: string; published_at: string; events: string[]; score: number; trust: number };
};
export type Decision = { at: string; symbol: string; type: string; status: string; reasons: string[]; headline?: string; url?: string; score?: number };
export type Run = { started_at: string; finished_at?: string; seconds?: number; news_scanned?: number; signals?: number; notes?: string[]; kind?: string };
export type RuleChange = { received_at: string; from: string; subject: string; applied?: string[]; flagged?: string[] };

/**
 * Newest commit id on main. Conditional requests (ETag, 304) do not count against GitHub's
 * public rate limit, so polling every 15 s is cheap. Files are then read at that exact commit,
 * which avoids the 5-minute cache on the branch URL. Falls back to the branch if rate-limited.
 */
async function latestSha(): Promise<string> {
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/commits/main`, {
      cache: "no-cache",
      headers: { Accept: "application/vnd.github.sha" },
    });
    if (r.ok) return (await r.text()).trim();
  } catch {
    /* network hiccup: use the branch */
  }
  return "main";
}

export function useSha() {
  return useQuery({ queryKey: ["sha"], queryFn: latestSha, refetchInterval: 30_000, staleTime: 20_000 });
}

function useState_<T>(name: string, fallback: T) {
  const { data: sha } = useSha();
  return useQuery({
    queryKey: ["state", name, sha],
    enabled: !!sha,
    placeholderData: (prev) => prev,
    staleTime: sha === "main" ? 30_000 : Infinity,
    refetchInterval: sha === "main" ? 60_000 : false,
    queryFn: async (): Promise<T> => {
      const r = await fetch(`${RAW}/${sha}/state/${name}`, { cache: sha === "main" ? "no-store" : "force-cache" });
      if (r.status === 404) return fallback;
      if (!r.ok) throw new Error(`${name}: HTTP ${r.status}`);
      return (await r.json()) as T;
    },
  });
}

export const useSnapshot = () => useState_<Snapshot | null>("portfolio.json", null);
export const useTrades = () => useState_<Trade[]>("trades.json", []);
export const useEquity = () => useState_<{ t: string; equity: number; cash: number }[]>("equity_history.json", []);
export const useDecisions = () => useState_<Decision[]>("decisions.json", []);
export const useRuns = () => useState_<Run[]>("runs.json", []);
export const useRuleChanges = () => useState_<RuleChange[]>("rule_changes.json", []);
export const useTrust = () => useState_<Record<string, number>>("source_trust.json", {});

/** Compact candle from the runner: [unix seconds, open, high, low, close, volume]. */
export type Candle = [number, number, number, number, number, number];
export type NewsItem = { headline: string; url: string; source: string; at: string; raw: number; events: string[] };
export type Quote = {
  symbol: string; name: string; price: number; prev_close: number | null; change: number | null; change_pct: number | null;
  open: number | null; high: number | null; low: number | null; volume: number | null; ret5d: number | null;
  sma20_dist: number | null; vol_ratio: number | null; news_count: number; held: boolean; index: boolean; spark: number[];
  news: NewsItem[]; score: number; view: "BULLISH" | "BEARISH" | "NEUTRAL";
  parts: { news: number; momentum: number; trend: number; today: number; volume: number }; news_sentiment: number;
};
export type Market = {
  as_of: string; weights: Record<string, number>; articles_scanned: number; sources: string[];
  symbols: Quote[]; bars_5m: Record<string, Candle[]>; bars_1d: Record<string, Candle[]>;
};
export const useMarket = () => useState_<Market | null>("market.json", null);

export const UP = "#0ecb81";
export const DOWN = "#f6465d";
export const tone = (n: number | null | undefined) => ((n ?? 0) >= 0 ? "text-up" : "text-down");
export const arrow = (n: number | null | undefined) => ((n ?? 0) >= 0 ? "▲" : "▼");
export const compact = (n: number | null | undefined) =>
  n === null || n === undefined ? "-" : Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);

export const usd = (n: number | undefined | null, d = 2) =>
  n === undefined || n === null || Number.isNaN(n) ? "-" : n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: d, minimumFractionDigits: d });
export const pct = (n: number | undefined | null, d = 2) => (n === undefined || n === null ? "-" : `${n >= 0 ? "+" : ""}${n.toFixed(d)}%`);
export const ist = (iso?: string) =>
  iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) + " IST" : "-";
export const hhmm = (iso: string, tz = "Asia/Kolkata") =>
  new Date(iso).toLocaleTimeString("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit" });
export const nice = (code: string) => code.toLowerCase().replaceAll("_", " ");

export function stats(trades: Trade[], equity: { equity: number }[]) {
  const closed = trades.filter((t) => t.status === "closed");
  const wins = closed.filter((t) => (t.pnl ?? 0) > 0);
  const losses = closed.filter((t) => (t.pnl ?? 0) <= 0);
  const gross = (xs: Trade[]) => xs.reduce((a, t) => a + (t.pnl ?? 0), 0);
  let peak = START, mdd = 0;
  for (const e of equity) { peak = Math.max(peak, e.equity); mdd = Math.min(mdd, (e.equity / peak - 1) * 100); }
  return {
    closed: closed.length, wins: wins.length, losses: losses.length,
    open: trades.filter((t) => ["open", "pending_exit", "pending_entry"].includes(t.status)).length,
    winRate: closed.length ? (wins.length / closed.length) * 100 : undefined,
    realized: gross(closed), profitFactor: gross(losses) ? gross(wins) / Math.abs(gross(losses)) : undefined, maxDrawdown: mdd,
  };
}
