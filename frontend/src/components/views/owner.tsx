"use client";
import { EquityChart, Kpi, Panel, Shell } from "@/components/dash";
import { ist, pct, START, stats, usd, useEquity, useSnapshot, useTrades } from "@/lib/data";

export function OwnerView() {
  const { data: snap } = useSnapshot();
  const { data: eq = [] } = useEquity();
  const { data: trades = [] } = useTrades();
  const s = stats(trades, eq);
  const equity = snap?.equity ?? START;
  const ret = (equity / START - 1) * 100;
  const invested = equity - (snap?.cash ?? START);
  return (
    <Shell>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-gradient-to-br from-violet-600/30 via-[#0c1233] to-cyan-500/10 p-6 lg:col-span-1">
          <div className="text-xs uppercase tracking-wider text-slate-300">Portfolio today</div>
          <div className="mt-2 text-4xl font-semibold tabular-nums">{usd(equity, 0)}</div>
          <div className={`mt-1 text-lg ${ret >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{pct(ret)} <span className="text-sm text-slate-400">since $100,000</span></div>
          <div className="mt-4 text-xs text-slate-400">Updated {ist(snap?.as_of)}</div>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:col-span-2">
          <Kpi label="Completed trades" value={String(s.closed)} sub="committee needs 20" />
          <Kpi label="Win rate" value={s.winRate === undefined ? "-" : `${s.winRate.toFixed(0)}%`} />
          <Kpi label="Realised profit" value={usd(s.realized)} tone={s.realized >= 0 ? "up" : "down"} />
          <Kpi label="Worst drop from peak" value={pct(s.maxDrawdown)} tone="down" />
          <Kpi label="Invested now" value={usd(invested, 0)} sub={`${snap?.positions.length ?? 0} positions, max 10% each`} />
          <Kpi label="Running cost" value="$0.00 / day" sub="free tiers only" />
        </div>
      </div>
      <div className="mt-4"><Panel title="Portfolio progress"><EquityChart data={eq} /></Panel></div>
    </Shell>
  );
}
