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
        <div className="rounded-3xl bg-lime p-6 text-[#161616] lg:col-span-1">
          <div className="font-poppins text-[15px] font-medium">Portfolio today</div>
          <div className="mt-2 font-poppins text-4xl font-medium tabular-nums xl:text-5xl">{usd(equity, 0)}</div>
          <div className={"mt-1 text-lg font-medium"}>{pct(ret)} <span className="text-sm opacity-70">since $100,000</span></div>
          <div className="mt-4 text-xs opacity-70">Updated {ist(snap?.as_of)}</div>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:col-span-2">
          <Kpi label="Completed trades" value={String(s.closed)} sub="committee needs 20" />
          <Kpi label="Win rate" value={s.winRate === undefined ? "-" : `${s.winRate.toFixed(0)}%`} />
          <Kpi label="Realised profit" value={usd(s.realized)} tone={s.realized >= 0 ? "up" : "down"} />
          <Kpi label="Worst drop from peak" value={pct(s.maxDrawdown)} tone={s.maxDrawdown < 0 ? "down" : undefined} />
          <Kpi label="Invested now" value={usd(invested, 0)} sub={`${snap?.positions.length ?? 0} positions, max 10% each`} />
          <Kpi label="Running cost" value="$0.00 / day" sub="free tiers only" />
        </div>
      </div>
      <div className="mt-4"><Panel title="Portfolio progress"><EquityChart data={eq} /></Panel></div>
    </Shell>
  );
}
