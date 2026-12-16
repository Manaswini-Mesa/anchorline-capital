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

// Public trade journal written by the GitHub Actions worker (no secrets in it).
const BASE =
  process.env.NEXT_PUBLIC_STATE_BASE_URL ??
  "https://raw.githubusercontent.com/Manaswini-Mesa/anchorline-capital/main/state";

export const FAMILIES = 14;
export const START = 100_000;

export type Position = {
  symbol: string; qty: number; avg_entry: number; price: number; market_value: number;
  unrealized_pl: number; unrealized_pct: number; weight_pct: number;
};
export type Snapshot = {
  as_of: string; market_open: boolean; next_open: string; next_close: string; equity: number; cash: number;
  starting_capital: number; positions: Position[]; kill_switch: boolean;
  rules: { max_position_pct: number; max_hold_days: number; min_cash_pct: number; paused: boolean; blocked_symbols: string[] };
};
export type Trade = {
  id: string; symbol: string; qty: number; status: string; decided_at: string; opened_at?: string; closed_at?: string;
  entry_price?: number; exit_price?: number; pnl?: number; pnl_pct?: number; reason: string; exit_reason?: string;
  news: { headline: string; url: string; source: string; published_at: string; events: string[]; score: number; trust: number };
};
export type Decision = { at: string; symbol: string; type: string; status: string; reasons: string[]; headline?: string; url?: string; score?: number };
export type Run = { started_at: string; finished_at?: string; seconds?: number; news_scanned?: number; signals?: number; notes?: string[] };
export type RuleChange = { received_at: string; from: string; subject: string; applied?: string[]; flagged?: string[] };

async function get<T>(name: string, fallback: T): Promise<T> {
  const r = await fetch(`${BASE}/${name}?t=${Math.floor(Date.now() / 60_000)}`, { cache: "no-store" });
  if (r.status === 404) return fallback;
  if (!r.ok) throw new Error(`${name}: HTTP ${r.status}`);
  return (await r.json()) as T;
}

const opts = { refetchInterval: 60_000 };
export const useSnapshot = () => useQuery({ queryKey: ["snap"], queryFn: () => get<Snapshot | null>("portfolio.json", null), ...opts });
export const useTrades = () => useQuery({ queryKey: ["trades"], queryFn: () => get<Trade[]>("trades.json", []), ...opts });
export const useEquity = () =>
  useQuery({ queryKey: ["equity"], queryFn: () => get<{ t: string; equity: number; cash: number }[]>("equity_history.json", []), ...opts });
export const useDecisions = () => useQuery({ queryKey: ["dec"], queryFn: () => get<Decision[]>("decisions.json", []), ...opts });
export const useRuns = () => useQuery({ queryKey: ["runs"], queryFn: () => get<Run[]>("runs.json", []), ...opts });
export const useRuleChanges = () => useQuery({ queryKey: ["rules"], queryFn: () => get<RuleChange[]>("rule_changes.json", []), ...opts });

export const usd = (n: number | undefined, d = 2) =>
  n === undefined || Number.isNaN(n) ? "-" : n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: d, minimumFractionDigits: d });
export const pct = (n: number | undefined, d = 2) => (n === undefined ? "-" : `${n >= 0 ? "+" : ""}${n.toFixed(d)}%`);
export const ist = (iso?: string) =>
  iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) + " IST" : "-";

export function stats(trades: Trade[], equity: { equity: number }[]) {
  const closed = trades.filter((t) => t.status === "closed");
  const wins = closed.filter((t) => (t.pnl ?? 0) > 0);
  const losses = closed.filter((t) => (t.pnl ?? 0) <= 0);
  const gross = (xs: Trade[]) => xs.reduce((a, t) => a + (t.pnl ?? 0), 0);
  let peak = START, mdd = 0;
  for (const e of equity) { peak = Math.max(peak, e.equity); mdd = Math.min(mdd, (e.equity / peak - 1) * 100); }
  return {
    closed: closed.length, open: trades.filter((t) => ["open", "pending_exit", "pending_entry"].includes(t.status)).length,
    winRate: closed.length ? (wins.length / closed.length) * 100 : undefined,
    realized: gross(closed), profitFactor: gross(losses) ? gross(wins) / Math.abs(gross(losses)) : undefined, maxDrawdown: mdd,
  };
}
