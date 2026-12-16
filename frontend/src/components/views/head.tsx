"use client";
import { ExternalLink } from "lucide-react";
import { EquityChart, Empty, Kpi, Panel, Shell, Status } from "@/components/dash";
import { ist, pct, START, stats, usd, useNow, useDecisions, useEquity, useRuleChanges, useRuns, useSnapshot, useTrades } from "@/lib/data";

export function HeadView() {
  const { data: snap, isLoading, error } = useSnapshot();
  const { data: trades = [] } = useTrades();
  const { data: eq = [] } = useEquity();
  const { data: dec = [] } = useDecisions();
  const { data: runs = [] } = useRuns();
  const { data: changes = [] } = useRuleChanges();
  const s = stats(trades, eq);
  const equity = snap?.equity ?? START;
  const ret = (equity / START - 1) * 100;
  const now = useNow();
  const today = now ? new Date(now).toISOString().slice(0, 10) : "";
  const runsToday = runs.filter((r) => r.started_at.startsWith(today));
  const secsToday = runsToday.reduce((a, r) => a + (r.seconds ?? 0), 0);
  const rejected = dec.filter((d) => d.status === "REJECTED").slice(-200);
  const why = Object.entries(rejected.flatMap((d) => d.reasons).reduce<Record<string, number>>((m, r) => ((m[r] = (m[r] ?? 0) + 1), m), {}))
    .sort((a, b) => b[1] - a[1]).slice(0, 6);
  const sorted = [...trades].sort((a, b) => b.decided_at.localeCompare(a.decided_at));

  return (
    <Shell>
      {error && <div className="mb-4 rounded-2xl bg-[#4a1f19] p-3 text-sm text-neg">Could not load the trade journal: {String(error)}</div>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <Kpi label="Portfolio value" value={isLoading ? "…" : usd(equity)} sub={`as of ${ist(snap?.as_of)}`} />
        <Kpi label="Return since start" value={pct(ret)} tone={ret >= 0 ? "up" : "down"} sub="vs $100,000" />
        <Kpi label="Cash" value={usd(snap?.cash)} sub={snap ? `${((snap.cash / equity) * 100).toFixed(1)}% of portfolio` : ""} />
        <Kpi label="Completed trades" value={String(s.closed)} sub={`goal 20 · win rate ${s.winRate === undefined ? "-" : s.winRate.toFixed(0) + "%"}`} />
        <Kpi label="Open positions" value={String(snap?.positions.length ?? 0)} sub={`max ${snap?.rules.max_position_pct ?? 10}% each`} />
        <Kpi label="Running cost today" value="$0.00" sub={`${runsToday.length} worker runs · ${(secsToday / 60).toFixed(1)} min compute`} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2"><Panel title="Portfolio progress"><EquityChart data={eq} /></Panel></div>
        <Panel title="Risk rules in force">
          <ul className="space-y-2 text-sm">
            <li className="flex justify-between"><span className="text-mute">Max per stock</span><b>{snap?.rules.max_position_pct ?? 10}%</b></li>
            <li className="flex justify-between"><span className="text-mute">Max holding</span><b>{snap?.rules.max_hold_days ?? 3} trading days</b></li>
            <li className="flex justify-between"><span className="text-mute">Minimum cash</span><b>{snap?.rules.min_cash_pct ?? 5}%</b></li>
            <li className="flex justify-between"><span className="text-mute">Trading</span><b className={snap?.rules.paused ? "text-amberish" : "text-pos"}>{snap?.rules.paused ? "PAUSED" : "ACTIVE"}</b></li>
            <li className="flex justify-between"><span className="text-mute">Blocked symbols</span><b>{snap?.rules.blocked_symbols.join(", ") || "none"}</b></li>
            <li className="flex justify-between"><span className="text-mute">Max drawdown</span><b>{s.maxDrawdown < 0 ? pct(s.maxDrawdown) : "0.00%"}</b></li>
          </ul>
          <div className="mt-4 text-xs text-mute">Every order passes a fixed rule check in code. Rejections this week:</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {why.length ? why.map(([r, n]) => <span key={r} className="rounded bg-[#333331] px-2 py-0.5 text-[11px] text-ink">{r.toLowerCase().replaceAll("_", " ")} · {n}</span>) : <span className="text-xs text-dim">none yet</span>}
          </div>
        </Panel>
      </div>

      <div className="mt-4">
        <Panel title="Open positions">
          {snap?.positions.length ? (
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead className="text-left text-xs text-mute"><tr><th className="py-1.5">Symbol</th><th>Qty</th><th>Entry</th><th>Price</th><th>Value</th><th>% of portfolio</th><th>P&amp;L</th></tr></thead>
              <tbody>{snap.positions.map((p) => (
                <tr key={p.symbol} className="border-t border-line tabular-nums">
                  <td className="py-2 font-semibold">{p.symbol}</td><td>{p.qty}</td><td>{usd(p.avg_entry)}</td><td>{usd(p.price)}</td><td>{usd(p.market_value)}</td>
                  <td>{p.weight_pct.toFixed(1)}%</td><td className={p.unrealized_pl >= 0 ? "text-pos" : "text-neg"}>{usd(p.unrealized_pl)} ({pct(p.unrealized_pct)})</td>
                </tr>))}</tbody>
            </table></div>
          ) : <Empty text="No open positions right now." />}
        </Panel>
      </div>

      <div className="mt-4">
        <Panel title="Every trade and its reason" right={<span className="text-xs text-mute">{trades.length} decisions to buy</span>}>
          {sorted.length ? (
            <div className="space-y-2">{sorted.map((t) => (
              <div key={t.id} className="rounded-lg bg-[#1c1c1c] p-3">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <b className="text-base">{t.symbol}</b><Status s={t.status} /><span className="text-mute">x{t.qty}</span>
                  {t.entry_price && <span className="text-mute">in {usd(t.entry_price)}</span>}
                  {t.exit_price && <span className="text-mute">out {usd(t.exit_price)}</span>}
                  {t.pnl !== undefined && <span className={t.pnl >= 0 ? "text-pos" : "text-neg"}>{usd(t.pnl)} ({pct(t.pnl_pct)})</span>}
                  {t.exit_reason && <span className="rounded bg-[#333331] px-1.5 text-[11px] text-ink">exit: {t.exit_reason.toLowerCase().replaceAll("_", " ")}</span>}
                  <span className="ml-auto text-xs text-dim">{ist(t.decided_at)}</span>
                </div>
                <div className="mt-1 text-sm text-ink">{t.reason}</div>
                <a href={t.news.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-lime hover:underline">
                  <ExternalLink className="h-3 w-3" />{t.news.headline} · {t.news.source} · {ist(t.news.published_at)}
                </a>
              </div>))}</div>
          ) : <Empty text="No trades yet. The worker trades only on a qualifying news event during US market hours (8 pm-2:30 am IST); a quiet day passes without one." />}
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Rule changes received by email">
          {changes.length ? <ul className="space-y-2 text-sm">{changes.slice(-8).reverse().map((c, i) => (
            <li key={i}><span className="text-xs text-dim">{ist(c.received_at)}</span> <span className="text-ink">{c.subject}</span>
              <div className="text-xs text-pos">{c.applied?.join("; ")}</div></li>))}</ul>
            : <Empty text="No rule changes received yet." />}
        </Panel>
        <Panel title="Latest signal checks">
          <ul className="space-y-1.5 text-xs">{dec.slice(-10).reverse().map((d, i) => (
            <li key={i} className="flex gap-2"><span className={d.status === "APPROVED" ? "text-pos" : "text-dim"}>{d.status}</span>
              <b>{d.symbol}</b><span className="truncate text-mute">{d.reasons.join(", ").toLowerCase().replaceAll("_", " ")}</span></li>))}
            {!dec.length && <Empty text="No signals checked yet." />}</ul>
        </Panel>
      </div>
    </Shell>
  );
}
