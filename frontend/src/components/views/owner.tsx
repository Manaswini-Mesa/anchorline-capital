"use client";
import { EquityArea, Glide } from "@/components/charts";
import { Kpi, Panel, Shell, tint } from "@/components/dash";
import { arrow, ist, pct, PILOT_TARGET, START, stats, usd, useEquity, useSnapshot, useTrades } from "@/lib/data";

export function OwnerView() {
  const { data: snap } = useSnapshot();
  const { data: eq = [] } = useEquity();
  const { data: trades = [] } = useTrades();
  const s = stats(trades, eq);
  const equity = snap?.equity ?? START;
  const ret = (equity / START - 1) * 100;
  return (
    <Shell title="Owner summary" sub="How the pilot is doing, in one place.">
      <div className="grid gap-2 lg:grid-cols-4">
        <div className="rounded-xl border border-edge p-5 lg:col-span-2" style={{ background: tint("amber", 0.22) }}>
          <div className="text-[10px] font-medium uppercase tracking-widest text-[#f2b84b]">Portfolio today</div>
          <div className="mt-1 font-mono text-3xl tabular-nums"><Glide value={equity} fmt={(v) => usd(v, 0)} /></div>
          <div className={`mt-1 font-mono text-base ${ret >= 0 ? "text-up" : "text-down"}`}>{arrow(ret)} <Glide value={ret} fmt={(v) => pct(v)} /> <span className="font-public text-xs text-mute">since $100,000</span></div>
          <div className="mt-2 text-[10px] text-mute">Updated {ist(snap?.as_of)}</div>
        </div>
        <Kpi label="Completed trades" accent="lav" sub={`committee needs ${PILOT_TARGET} · win rate ${s.winRate === undefined ? "-" : `${s.winRate.toFixed(0)}%`}`}>{s.closed} / {PILOT_TARGET}</Kpi>
        <Kpi label="Running cost" accent="teal" sub="free tiers only">$0.00 / day</Kpi>
      </div>
      <Panel title="Portfolio value over time" accent="amber" className="mt-2" right={`realised profit ${usd(s.realized)}`}><EquityArea data={eq} h={280} /></Panel>
    </Shell>
  );
}
