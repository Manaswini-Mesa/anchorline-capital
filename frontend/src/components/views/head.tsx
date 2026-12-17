"use client";
import { ExternalLink } from "lucide-react";
import { EquityArea, Glide } from "@/components/charts";
import { Kpi, Panel, Shell, Status } from "@/components/dash";
import {
  arrow, ist, nice, pct, PILOT_TARGET, START, stats, tone, usd, useEquity, useNow, useRuleChanges, useRuns, useSnapshot, useTrades, useTrust,
} from "@/lib/data";

export function HeadView() {
  const { data: snap, error } = useSnapshot();
  const { data: trades = [] } = useTrades();
  const { data: eq = [] } = useEquity();
  const { data: runs = [] } = useRuns();
  const { data: changes = [] } = useRuleChanges();
  const { data: trust = {} } = useTrust();
  const now = useNow(60_000);
  const s = stats(trades, eq);
  const equity = snap?.equity ?? START;
  const ret = (equity / START - 1) * 100;
  const today = now ? new Date(now).toISOString().slice(0, 10) : "";
  const runsToday = runs.filter((r) => (r.kind ?? "cycle") === "cycle" && r.started_at.startsWith(today));
  const blotter = [...trades].sort((a, b) => b.decided_at.localeCompare(a.decided_at));
  const trustRows = Object.entries(trust).sort((a, b) => a[1] - b[1]);

  return (
    <Shell title="Investment Head" sub="Every trade and why it was made, the rules in force, and what it costs to run.">
      {error && <div className="mb-3 rounded-xl bg-downbg p-3 text-sm text-down">Could not load the trade journal: {String(error)}</div>}
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Kpi label="Portfolio value" accent="lime" sub={`as of ${ist(snap?.as_of)}`}><Glide value={equity} fmt={(v) => usd(v)} /></Kpi>
        <Kpi label="Return" accent={ret >= 0 ? "up" : "down"} tone={ret >= 0 ? "up" : "down"} sub={`${arrow(ret)} ${usd(equity - START)} since $100,000`}><Glide value={ret} fmt={(v) => pct(v)} /></Kpi>
        <Kpi label="Completed trades" accent="lav" sub={`${s.open} open · win rate ${s.winRate === undefined ? "-" : `${s.winRate.toFixed(0)}%`}`}>{s.closed} / {PILOT_TARGET}</Kpi>
        <Kpi label="Running cost today" accent="teal" sub={`${runsToday.length} runs today · free tiers only`}>$0.00</Kpi>
      </div>

      <Panel title="Portfolio value over time" accent="lime" className="mt-2" right="dashed line = $100,000 start"><EquityArea data={eq} h={240} /></Panel>

      <Panel title="Every trade and its reason" accent="lav" className="mt-2" right={`${trades.length} trades`}>
        <div className="max-h-[440px] overflow-auto">
          <table className="w-full text-[12px]">
            <thead className="sticky top-0 bg-card text-left text-[10px] uppercase tracking-widest text-dim">
              <tr><th className="py-2 font-normal">Time (IST)</th><th className="font-normal">Symbol</th><th className="font-normal">Status</th><th className="text-right font-normal">Qty</th><th className="text-right font-normal">Entry</th><th className="text-right font-normal">Exit</th><th className="text-right font-normal">P&amp;L</th><th className="pl-4 font-normal">Reason · news link</th></tr>
            </thead>
            <tbody className="font-mono">
              {blotter.map((t) => (
                <tr key={t.id} className="border-t border-[#1b1b1f] align-top">
                  <td className="py-2 pr-2 text-dim">{ist(t.decided_at)}</td>
                  <td className="font-semibold">{t.symbol}</td>
                  <td><Status s={t.status} /></td>
                  <td className="text-right">{t.qty}</td>
                  <td className="text-right">{usd(t.entry_price)}</td>
                  <td className="text-right">{usd(t.exit_price)}</td>
                  <td className={`text-right ${tone(t.pnl)}`}>{t.pnl === undefined ? "-" : `${arrow(t.pnl)} ${usd(t.pnl)} (${pct(t.pnl_pct)})`}</td>
                  <td className="max-w-xl pl-4 font-public">
                    <div>{t.reason}{t.exit_reason ? <span className="text-mute"> · sold: {nice(t.exit_reason)}</span> : null}</div>
                    <a href={t.news.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-lime hover:underline"><ExternalLink className="h-3 w-3" />{t.news.source}: {t.news.headline}</a>
                  </td>
                </tr>
              ))}
              {!blotter.length && <tr><td colSpan={8} className="py-6 text-center font-public text-mute">No trades yet. The bot buys only on a qualifying news event while the US market is open (8 pm-2:30 am IST).</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="mt-2 grid gap-2 lg:grid-cols-3">
        <Panel title="Rules in force" accent="amber" right={snap?.rules.paused ? "PAUSED" : "ACTIVE"}>
          <ul className="space-y-1.5 font-mono text-[12px]">
            <li className="flex justify-between"><span className="text-mute">Max per stock</span>{snap?.rules.max_position_pct ?? 10}%</li>
            <li className="flex justify-between"><span className="text-mute">Max holding</span>{snap?.rules.max_hold_days ?? 3} trading days</li>
            <li className="flex justify-between"><span className="text-mute">Cash always kept</span>{snap?.rules.min_cash_pct ?? 5}%</li>
            <li className="flex justify-between"><span className="text-mute">Blocked</span>{snap?.rules.blocked_symbols.join(", ") || "none"}</li>
          </ul>
        </Panel>
        <Panel title="Rule changes from email" accent="pink" right={`${changes.length}`}>
          <ul className="space-y-1.5 text-[12px]">
            {changes.slice(-5).reverse().map((c, i) => (
              <li key={i}><span className="font-mono text-dim">{ist(c.received_at)}</span> <span className="text-up">{c.applied?.join("; ")}</span></li>
            ))}
            {!changes.length && <li className="text-mute">None received yet. Changes can only make the rules stricter.</li>}
          </ul>
        </Panel>
        <Panel title="Learning: trust in news sources" accent="teal" right="1.0 = neutral">
          <ul className="space-y-1.5 font-mono text-[12px]">
            {trustRows.map(([src, v]) => (
              <li key={src} className="flex justify-between"><span>{src}</span><span className={v < 1 ? "text-down" : v > 1 ? "text-up" : ""}>{v < 1 ? "▼ " : v > 1 ? "▲ " : ""}{v.toFixed(2)}</span></li>
            ))}
            {!trustRows.length && <li className="font-public text-mute">Moves as trades close: a source that keeps being wrong counts for less.</li>}
          </ul>
        </Panel>
      </div>
    </Shell>
  );
}
