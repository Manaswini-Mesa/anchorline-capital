"use client";
import { EquityChart, Empty, Kpi, Panel, Shell } from "@/components/dash";
import { FAMILIES, ist, pct, START, usd, useEquity, useSnapshot, useTrades } from "@/lib/data";

export function FamilyView() {
  const { data: snap } = useSnapshot();
  const { data: eq = [] } = useEquity();
  const { data: trades = [] } = useTrades();
  const share = 1 / FAMILIES;
  const equity = snap?.equity ?? START;
  const mine = equity * share;
  const ret = (equity / START - 1) * 100;
  const recent = [...trades].filter((t) => t.status !== "entry_failed").sort((a, b) => b.decided_at.localeCompare(a.decided_at)).slice(0, 8);
  return (
    <Shell>
      <div className="mb-4 rounded-xl border border-violet-400/20 bg-violet-500/10 p-4 text-sm text-violet-100">
        Representative family view: <b>one of 14 families</b>, holding an equal 1/14 share ({usd(START * share)} of the $100,000 practice portfolio). Read-only.
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Your family's share" value={usd(mine)} sub={`as of ${ist(snap?.as_of)}`} />
        <Kpi label="Gain / loss" value={usd(mine - START * share)} tone={ret >= 0 ? "up" : "down"} sub={pct(ret)} />
        <Kpi label="Share in cash" value={usd((snap?.cash ?? START) * share)} />
        <Kpi label="Share invested" value={usd((equity - (snap?.cash ?? START)) * share)} sub={`${snap?.positions.length ?? 0} companies`} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2"><Panel title="Your share over time"><EquityChart data={eq} scale={share} /></Panel></div>
        <Panel title="What your share holds">
          {snap?.positions.length ? <ul className="space-y-2 text-sm">{snap.positions.map((p) => (
            <li key={p.symbol} className="flex justify-between"><b>{p.symbol}</b><span className="tabular-nums">{usd(p.market_value * share)} <span className={p.unrealized_pct >= 0 ? "text-emerald-300" : "text-rose-300"}>{pct(p.unrealized_pct)}</span></span></li>))}</ul>
            : <Empty text="All in cash right now." />}
        </Panel>
      </div>
      <div className="mt-4"><Panel title="Recent activity and why">
        {recent.length ? <ul className="space-y-3 text-sm">{recent.map((t) => (
          <li key={t.id}><b>{t.status === "closed" ? "Sold" : "Bought"} {t.symbol}</b>{t.pnl !== undefined && <span className={t.pnl >= 0 ? " text-emerald-300" : " text-rose-300"}> {usd(t.pnl * share)} for your family</span>}
            <div className="text-slate-400">Because: {t.news.headline} (<a className="text-cyan-300 hover:underline" href={t.news.url} target="_blank" rel="noreferrer">source</a>)</div></li>))}</ul>
          : <Empty text="No activity yet." />}
      </Panel></div>
    </Shell>
  );
}
