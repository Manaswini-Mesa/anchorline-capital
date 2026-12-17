"use client";
import { EquityArea, Glide } from "@/components/charts";
import { Kpi, Panel, Shell } from "@/components/dash";
import { arrow, FAMILIES, pct, START, tone, usd, useEquity, useSnapshot, useTrades } from "@/lib/data";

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
  return (
    <Shell title="Family view" sub="Representative family view: one of 14 families, each holding an equal 1/14 share. Read-only.">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Kpi label="Your family's share" accent="teal" sub={`started at ${usd(START * share)}`}><Glide value={mine} fmt={(v) => usd(v)} /></Kpi>
        <Kpi label="Gain / loss" accent={ret >= 0 ? "up" : "down"} tone={ret >= 0 ? "up" : "down"} sub={`${arrow(ret)} ${pct(ret)}`}><Glide value={mine - START * share} fmt={(v) => usd(v)} /></Kpi>
        <Kpi label="Invested / cash" accent="lav" sub={`${snap?.positions.length ?? 0} companies, max 10% each`}>{((1 - cash / equity) * 100).toFixed(0)}% / {((cash / equity) * 100).toFixed(0)}%</Kpi>
      </div>
      <Panel title="Your share over time" accent="teal" className="mt-2" right="dashed line = starting value"><EquityArea data={eq} scale={share} h={260} /></Panel>
      <Panel title="What happened and why" accent="lav" className="mt-2">
        <ul className="space-y-2 text-[12.5px]">
          {recent.map((t) => (
            <li key={t.id} className="flex flex-wrap items-baseline gap-x-2 border-t border-[#1b1b1f] pt-2 first:border-0 first:pt-0">
              <span className={`rounded px-1.5 font-mono text-[10px] ${t.status === "closed" ? "bg-downbg text-down" : "bg-upbg text-up"}`}>{t.status === "closed" ? "SOLD" : "BOUGHT"}</span>
              <b>{t.symbol}</b>
              {t.pnl !== undefined && <span className={`font-mono ${tone(t.pnl)}`}>{arrow(t.pnl)} {usd(t.pnl * share)} for your family</span>}
              <span className="text-mute">because: {t.news.headline} (<a className="text-lime hover:underline" href={t.news.url} target="_blank" rel="noreferrer">source</a>)</span>
            </li>
          ))}
          {!recent.length && <li className="text-mute">No activity yet. Trades happen only while the US market is open (8 pm-2:30 am IST).</li>}
        </ul>
      </Panel>
    </Shell>
  );
}
