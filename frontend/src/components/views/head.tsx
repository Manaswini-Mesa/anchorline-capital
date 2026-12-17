"use client";
import { ExternalLink } from "lucide-react";
import { ActivityLine, Allocation, C, EquityArea, Glide, HBars, Heatmap, PnlBars, Ring, Spark, SpyChart } from "@/components/charts";
import { Kpi, Panel, Shell, Status } from "@/components/dash";
import {
  hhmm, ist, nice, pct, PILOT_TARGET, START, stats, usd, useDecisions, useEquity, useNow, useRuleChanges, useRuns, useSnapshot,
  useTrades, useTrust,
} from "@/lib/data";

export function HeadView() {
  const { data: snap, error } = useSnapshot();
  const { data: trades = [] } = useTrades();
  const { data: eq = [] } = useEquity();
  const { data: dec = [] } = useDecisions();
  const { data: runs = [] } = useRuns();
  const { data: changes = [] } = useRuleChanges();
  const { data: trust = {} } = useTrust();
  const now = useNow(60_000);
  const s = stats(trades, eq);
  const equity = snap?.equity ?? START;
  const cash = snap?.cash ?? START;
  const ret = (equity / START - 1) * 100;

  const today = now ? new Date(now).toISOString().slice(0, 10) : "";
  const cycles = runs.filter((r) => (r.kind ?? "cycle") === "cycle");
  const runsToday = cycles.filter((r) => r.started_at.startsWith(today));
  const secsToday = runsToday.reduce((a, r) => a + (r.seconds ?? 0), 0);
  const activity = cycles.slice(-120).map((r) => ({ t: r.started_at, news: r.news_scanned ?? 0, signals: r.signals ?? 0 }));

  const entries = dec.filter((d) => d.type === "ENTRY");
  const funnel = [
    { name: "news scanned", value: cycles.reduce((a, r) => a + (r.news_scanned ?? 0), 0) },
    { name: "positive signals", value: cycles.reduce((a, r) => a + (r.signals ?? 0), 0) },
    { name: "passed risk gate", value: entries.filter((d) => d.status === "APPROVED").length },
    { name: "filled trades", value: trades.filter((t) => t.status !== "entry_failed" && t.status !== "pending_entry").length },
    { name: "completed", value: s.closed },
  ];
  const rejections = Object.entries(
    entries.filter((d) => d.status === "REJECTED").flatMap((d) => d.reasons).reduce<Record<string, number>>((m, r) => ((m[r] = (m[r] ?? 0) + 1), m), {}),
  ).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([name, value]) => ({ name: nice(name), value }));
  const trustBars = Object.entries(trust).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, value]) => ({ name, value }));
  const blotter = [...trades].sort((a, b) => b.decided_at.localeCompare(a.decided_at));
  const feed = dec.slice(-14).reverse();

  return (
    <Shell title="Investment Head" sub="Every trade, the news behind it, the risk rules and the running cost, live.">
      {error && <div className="mb-4 rounded-2xl bg-[#4a1f19] p-3 text-sm text-down">Could not load the trade journal: {String(error)}</div>}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi label="Portfolio value" sub={`as of ${ist(snap?.as_of)}`} chart={<Spark data={eq.slice(-200).map((e) => e.equity)} />}>
          <Glide value={equity} fmt={(v) => usd(v)} />
        </Kpi>
        <Kpi label="Return since start" tone={ret >= 0 ? "up" : "down"} sub={`P&L ${usd(equity - START)}`}
          chart={<Spark data={eq.slice(-200).map((e) => e.equity - START)} color={ret >= 0 ? C.pos : C.neg} />}>
          <Glide value={ret} fmt={(v) => pct(v)} />
        </Kpi>
        <Kpi label="Cash buffer" sub={`min ${snap?.rules.min_cash_pct ?? 5}% kept`}
          chart={<div className="h-2 overflow-hidden rounded-full bg-[#333]"><div className="h-full rounded-full bg-lav transition-all duration-1000" style={{ width: `${(cash / equity) * 100}%` }} /></div>}>
          <Glide value={(cash / equity) * 100} fmt={(v) => `${v.toFixed(1)}%`} />
        </Kpi>
        <Kpi label="Completed trades" sub={`${s.open} open now`} chart={<Ring value={s.closed} max={PILOT_TARGET} label={`${s.closed}/${PILOT_TARGET}`} h={86} />}>
          {s.closed}
        </Kpi>
        <Kpi label="Win rate" sub={`${s.wins}W · ${s.losses}L`} chart={<Ring value={s.winRate ?? 0} max={100} label={s.winRate === undefined ? "-" : `${s.winRate.toFixed(0)}%`} color={C.lav} h={86} />}>
          {s.winRate === undefined ? "-" : `${s.winRate.toFixed(0)}%`}
        </Kpi>
        <Kpi label="Running cost today" sub={`${runsToday.length} cycles · ${(secsToday / 60).toFixed(1)} compute-min · free tiers`}
          chart={<Spark data={runsToday.slice(-60).map((r) => r.seconds ?? 0)} color={C.lav} />}>
          $0.00
        </Kpi>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-12">
        <Panel title="Portfolio equity" right={`start $100,000 · now ${usd(equity)}`} className="xl:col-span-8"><EquityArea data={eq} h={280} /></Panel>
        <Panel title="Allocation" right={`${snap?.positions.length ?? 0} positions · cap ${snap?.rules.max_position_pct ?? 10}% each`} className="xl:col-span-4">
          <Allocation positions={snap?.positions ?? []} cash={cash} h={280} />
        </Panel>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-12">
        <Panel title="Market · S&P 500 ETF (SPY), 5-min" right={snap?.spy?.length ? `${snap.spy[snap.spy.length - 1].c.toFixed(2)} · ${hhmm(snap.spy[snap.spy.length - 1].t, "America/New_York")} ET` : ""} className="xl:col-span-6">
          <SpyChart bars={snap?.spy ?? []} h={230} />
        </Panel>
        <Panel title="Position heatmap" right="size = value · colour = P&L" className="xl:col-span-6">
          <Heatmap positions={snap?.positions ?? []} h={230} />
        </Panel>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <Panel title="Signal pipeline" right="news → trades"><HBars data={funnel} color={C.lime} empty="pipeline fills as news arrives" h={210} /></Panel>
        <Panel title="Why trades were refused" right="risk gate"><HBars data={rejections} color={C.neg} empty="no refusals yet" h={210} /></Panel>
        <Panel title="Source trust (learning)" right="1.0 = neutral"><HBars data={trustBars} color={C.lav} empty="trust moves as trades close" fmt={(v) => v.toFixed(2)} h={210} /></Panel>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-12">
        <Panel title="P&L per completed trade" right={`realised ${usd(s.realized)}`} className="xl:col-span-5"><PnlBars trades={trades} h={240} /></Panel>
        <Panel title="Runner heartbeat" right="news scanned & signals per cycle" className="xl:col-span-4"><ActivityLine runs={activity} h={240} /></Panel>
        <Panel title="Live decision feed" right={`${dec.length} checks`} className="xl:col-span-3">
          <ul className="h-[240px] space-y-1.5 overflow-hidden font-mono text-[11px]">
            {feed.map((d, i) => (
              <li key={`${d.at}${d.symbol}${i}`} className="row-in flex items-center gap-2" style={{ animationDelay: `${i * 40}ms` }}>
                <span className="text-dim">{hhmm(d.at)}</span>
                <span className={`w-14 rounded px-1 text-center text-[10px] ${d.status === "APPROVED" ? "bg-lime text-[#161616]" : "bg-[#333331] text-mute"}`}>{d.type === "EXIT" ? "EXIT" : d.status === "APPROVED" ? "BUY" : "SKIP"}</span>
                <b>{d.symbol}</b>
                <span className="truncate text-mute">{d.reasons.map(nice).join(", ")}</span>
              </li>
            ))}
            {!feed.length && <li className="text-mute">waiting for the first market-hours cycle…</li>}
          </ul>
        </Panel>
      </div>

      <Panel title="Trade blotter · every trade and its reason" right={`${trades.length} orders`} className="mt-3">
        <div className="max-h-[420px] overflow-auto">
          <table className="w-full text-[12px]">
            <thead className="sticky top-0 bg-sheet text-left text-[10px] uppercase tracking-widest text-mute">
              <tr><th className="py-2">Time</th><th>Symbol</th><th>Status</th><th className="text-right">Qty</th><th className="text-right">Entry</th><th className="text-right">Exit</th><th className="text-right">P&amp;L</th><th className="pl-4">Reason · news</th></tr>
            </thead>
            <tbody className="font-mono">
              {blotter.map((t) => (
                <tr key={t.id} className="row-in border-t border-line align-top">
                  <td className="py-2 pr-2 text-dim">{ist(t.decided_at)}</td>
                  <td className="font-semibold text-ink">{t.symbol}</td>
                  <td><Status s={t.status} /></td>
                  <td className="text-right">{t.qty}</td>
                  <td className="text-right">{usd(t.entry_price)}</td>
                  <td className="text-right">{usd(t.exit_price)}</td>
                  <td className={`text-right ${(t.pnl ?? 0) >= 0 ? "text-up" : "text-down"}`}>{t.pnl === undefined ? "-" : `${usd(t.pnl)} ${pct(t.pnl_pct)}`}</td>
                  <td className="max-w-xl pl-4 font-public text-mute">
                    <div className="text-ink">{t.reason}</div>
                    <a href={t.news.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-lime hover:underline"><ExternalLink className="h-3 w-3" />{t.news.source}: {t.news.headline}</a>
                    {t.exit_reason && <div className="text-[11px]">exit: {nice(t.exit_reason)}</div>}
                  </td>
                </tr>
              ))}
              {!blotter.length && <tr><td colSpan={8} className="py-6 text-center font-public text-mute">No trades yet. The system buys only on a qualifying news event during US market hours (8 pm-2:30 am IST).</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Panel title="Risk rules in force" right={snap?.rules.paused ? "PAUSED" : "ACTIVE"}>
          <div className="grid grid-cols-2 gap-2 font-mono text-[12px] sm:grid-cols-4">
            {[["max / stock", `${snap?.rules.max_position_pct ?? 10}%`], ["max hold", `${snap?.rules.max_hold_days ?? 3} days`], ["min cash", `${snap?.rules.min_cash_pct ?? 5}%`], ["max drawdown", s.maxDrawdown < 0 ? pct(s.maxDrawdown) : "0.00%"]].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-edge bg-[#18181b] p-3"><div className="text-[10px] uppercase tracking-widest text-mute">{k}</div><div className="mt-1 text-lg">{v}</div></div>
            ))}
          </div>
          <div className="mt-2 text-[11px] text-mute">Blocked: {snap?.rules.blocked_symbols.join(", ") || "none"} · email changes can only tighten these limits.</div>
        </Panel>
        <Panel title="Rule changes received by email" right={`${changes.length}`}>
          <ul className="space-y-1.5 text-[12px]">
            {changes.slice(-6).reverse().map((c, i) => (
              <li key={i}><span className="font-mono text-dim">{ist(c.received_at)}</span> {c.subject} <span className="text-up">{c.applied?.join("; ")}</span></li>
            ))}
            {!changes.length && <li className="text-mute">No rule changes received yet.</li>}
          </ul>
        </Panel>
      </div>
    </Shell>
  );
}
