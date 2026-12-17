"use client";
import { Allocation, C, EquityArea, Glide, PnlBars, Spark } from "@/components/charts";
import { Kpi, Panel, Shell } from "@/components/dash";
import { FAMILIES, pct, START, usd, useEquity, useSnapshot, useTrades } from "@/lib/data";

export function FamilyView() {
  const { data: snap } = useSnapshot();
  const { data: eq = [] } = useEquity();
  const { data: trades = [] } = useTrades();
  const share = 1 / FAMILIES;
  const equity = snap?.equity ?? START;
  const cash = snap?.cash ?? START;
  const mine = equity * share;
  const ret = (equity / START - 1) * 100;
  const recent = [...trades].filter((t) => t.status !== "entry_failed").sort((a, b) => b.decided_at.localeCompare(a.decided_at)).slice(0, 6);
  const series = eq.slice(-200).map((e) => e.equity * share);
  return (
    <Shell title="Family view" sub="Representative family view: one of 14 families, each holding an equal 1/14 share. Read-only.">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Your family's share" sub={`started at ${usd(START * share)}`} chart={<Spark data={series} />}>
          <Glide value={mine} fmt={(v) => usd(v)} />
        </Kpi>
        <Kpi label="Gain / loss" tone={ret >= 0 ? "up" : "down"} sub={pct(ret)} chart={<Spark data={series.map((v) => v - START * share)} color={ret >= 0 ? C.pos : C.neg} />}>
          <Glide value={mine - START * share} fmt={(v) => usd(v)} />
        </Kpi>
        <Kpi label="Share in cash" sub={`${((cash / equity) * 100).toFixed(1)}% of your share`}
          chart={<div className="h-2 overflow-hidden rounded-full bg-[#333]"><div className="h-full rounded-full bg-lav transition-all duration-1000" style={{ width: `${(cash / equity) * 100}%` }} /></div>}>
          <Glide value={cash * share} fmt={(v) => usd(v)} />
        </Kpi>
        <Kpi label="Share invested" sub={`${snap?.positions.length ?? 0} companies, max 10% each`}
          chart={<div className="h-2 overflow-hidden rounded-full bg-[#333]"><div className="h-full rounded-full bg-lime transition-all duration-1000" style={{ width: `${(1 - cash / equity) * 100}%` }} /></div>}>
          <Glide value={(equity - cash) * share} fmt={(v) => usd(v)} />
        </Kpi>
      </div>
      <div className="mt-3 grid gap-3 xl:grid-cols-12">
        <Panel title="Your share over time" right="dashed line = starting value" className="xl:col-span-8"><EquityArea data={eq} scale={share} h={300} /></Panel>
        <Panel title="What your share holds" className="xl:col-span-4"><Allocation positions={snap?.positions ?? []} cash={cash} scale={share} h={300} /></Panel>
      </div>
      <div className="mt-3 grid gap-3 xl:grid-cols-2">
        <Panel title="Profit or loss per trade, for your family"><PnlBars trades={trades} scale={share} h={240} /></Panel>
        <Panel title="Recent activity and why">
          <ul className="space-y-3 text-[12.5px]">
            {recent.map((t) => (
              <li key={t.id} className="row-in rounded-lg border border-edge bg-[#18181b] p-3">
                <div className="flex items-center gap-2"><b>{t.status === "closed" ? "Sold" : "Bought"} {t.symbol}</b>
                  {t.pnl !== undefined && <span className={`font-mono ${t.pnl >= 0 ? "text-up" : "text-down"}`}>{usd(t.pnl * share)}</span>}</div>
                <div className="text-mute">Because: {t.news.headline} (<a className="text-lime hover:underline" href={t.news.url} target="_blank" rel="noreferrer">source</a>)</div>
              </li>
            ))}
            {!recent.length && <li className="text-mute">No activity yet. Trades happen only during US market hours (8 pm-2:30 am IST).</li>}
          </ul>
        </Panel>
      </div>
    </Shell>
  );
}
