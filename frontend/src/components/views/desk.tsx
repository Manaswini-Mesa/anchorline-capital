"use client";
import { useMemo, useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import { Glide } from "@/components/charts";
import { Shell, Status } from "@/components/dash";
import { CandleChart, MiniSpark, ScoreBreakdown, ScoreGauge } from "@/components/trading";
import {
  arrow, compact, ist, nice, pct, START, tone, usd, useDecisions, useMarket, useSnapshot, useTrades, type Quote,
} from "@/lib/data";

const card = "rounded-xl border border-edge bg-card";

function Chg({ v, pctV, big = false }: { v?: number | null; pctV: number | null; big?: boolean }) {
  const up = (pctV ?? 0) >= 0;
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono ${big ? "text-sm" : "text-[11px]"} ${up ? "bg-upbg text-up" : "bg-downbg text-down"}`}>
      {arrow(pctV)} {v !== undefined && v !== null ? `${v >= 0 ? "+" : ""}${v.toFixed(2)} ` : ""}{pctV === null ? "-" : `${Math.abs(pctV).toFixed(2)}%`}
    </span>
  );
}

function ViewTag({ view }: { view: Quote["view"] }) {
  const c = view === "BULLISH" ? "bg-upbg text-up" : view === "BEARISH" ? "bg-downbg text-down" : "bg-[#2a2614] text-[#e9c46a]";
  return <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${c}`}>{view}</span>;
}

export function DeskView() {
  const { data: mkt } = useMarket();
  const { data: snap } = useSnapshot();
  const { data: trades = [] } = useTrades();
  const { data: dec = [] } = useDecisions();
  const [sel, setSel] = useState<string | null>(null);
  const [tf, setTf] = useState<"1D" | "1M">("1D");
  const [filter, setFilter] = useState<"ALL" | "HELD" | "BULL" | "BEAR">("ALL");
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"pos" | "trades" | "signals">("pos");

  const rows = useMemo(() => mkt?.symbols ?? [], [mkt]);
  const stocks = rows.filter((r) => !r.index);
  const indexes = rows.filter((r) => r.index);
  const current = rows.find((r) => r.symbol === sel) ?? rows.find((r) => r.held) ?? stocks[0];
  const list = rows
    .filter((r) => (filter === "HELD" ? r.held : filter === "BULL" ? r.view === "BULLISH" : filter === "BEAR" ? r.view === "BEARISH" : true))
    .filter((r) => !q || r.symbol.includes(q.toUpperCase()));
  const ranked = [...stocks].sort((a, b) => b.score - a.score);
  const movers = [...stocks].filter((r) => r.change_pct !== null).sort((a, b) => (b.change_pct ?? 0) - (a.change_pct ?? 0));
  const adv = stocks.filter((r) => (r.change_pct ?? 0) > 0).length;
  const decl = stocks.filter((r) => (r.change_pct ?? 0) < 0).length;
  const equity = snap?.equity ?? START;
  const dayPl = (snap?.positions ?? []).reduce((a, p) => a + p.unrealized_pl, 0);
  const candles = current ? (tf === "1D" ? mkt?.bars_5m[current.symbol] : mkt?.bars_1d[current.symbol]) ?? [] : [];

  return (
    <Shell title="Trading Desk" sub="Live market, every stock in play, predictive scores, positions and orders.">
      {/* indexes + account */}
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-8">
        {indexes.map((r) => (
          <button key={r.symbol} onClick={() => setSel(r.symbol)} className={`${card} p-3 text-left transition hover:border-[#3a3a44]`}>
            <div className="flex items-center justify-between text-[11px] text-mute"><span>{r.name}</span><b className="text-ink">{r.symbol}</b></div>
            <div className="mt-1 flex items-end justify-between gap-2">
              <div>
                <div className="font-mono text-lg"><Glide value={r.price} fmt={(v) => v.toFixed(2)} /></div>
                <div className={`font-mono text-[11px] ${tone(r.change_pct)}`}>{arrow(r.change_pct)} {pct(r.change_pct)}</div>
              </div>
              <MiniSpark data={r.spark} up={(r.change_pct ?? 0) >= 0} w={70} h={30} />
            </div>
          </button>
        ))}
        {[
          ["Equity", usd(equity), (equity / START - 1) * 100],
          ["Buying power", usd(snap?.cash), null],
          ["Open P&L", usd(dayPl), dayPl],
          ["Positions", String(snap?.positions.length ?? 0), null],
        ].map(([k, v, t]) => (
          <div key={String(k)} className={`${card} p-3`}>
            <div className="text-[11px] text-mute">{k}</div>
            <div className={`mt-1 font-mono text-lg ${t === null ? "" : tone(Number(t))}`}>{v}</div>
            <div className="font-mono text-[11px] text-dim">{k === "Equity" ? `${pct(Number(t))} since start` : k === "Positions" ? `max 10% each` : "paper account"}</div>
          </div>
        ))}
      </div>

      <div className="mt-2 grid gap-2 xl:grid-cols-[330px_minmax(0,1fr)_320px]">
        {/* watchlist */}
        <section className={`${card} flex max-h-[760px] flex-col`}>
          <div className="flex items-center gap-1 border-b border-edge p-2">
            {(["ALL", "HELD", "BULL", "BEAR"] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={`rounded-md px-2 py-1 font-mono text-[10.5px] ${filter === f ? "bg-lime text-[#161616]" : "text-mute hover:bg-[#1d1d22]"}`}>{f}</button>
            ))}
            <label className="ml-auto flex items-center gap-1 rounded-md bg-[#1d1d22] px-2 py-1">
              <Search className="h-3 w-3 text-mute" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Symbol" aria-label="Search symbol" className="w-16 bg-transparent font-mono text-[11px] outline-none" />
            </label>
          </div>
          <div className="grid grid-cols-[1fr_auto_auto] gap-2 px-3 py-1.5 text-[10px] uppercase tracking-wider text-dim"><span>Symbol · score</span><span>Chart</span><span className="w-[92px] text-right">Last · chg</span></div>
          <div className="flex-1 overflow-auto">
            {list.map((r) => (
              <button key={r.symbol} onClick={() => setSel(r.symbol)}
                className={`grid w-full grid-cols-[1fr_auto_auto] items-center gap-2 border-t border-[#1b1b1f] px-3 py-1.5 text-left transition hover:bg-[#1a1a1f] ${current?.symbol === r.symbol ? "bg-[#1d1d24] shadow-[inset_2px_0_0_#d6ee6f]" : ""}`}>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-mono text-[12px]"><b>{r.symbol}</b>{r.held && <span className="rounded bg-lav px-1 text-[9px] text-[#161616]">HELD</span>}{r.news_count > 0 && <span className="text-[9px] text-dim">{r.news_count}📰</span>}</div>
                  <div className="mt-0.5 h-1 w-20 rounded bg-[#24242a]"><div className="h-1 rounded" style={{ width: `${r.score}%`, background: r.score >= 60 ? "#0ecb81" : r.score <= 40 ? "#f6465d" : "#e9c46a" }} /></div>
                </div>
                <MiniSpark data={r.spark} up={(r.change_pct ?? 0) >= 0} w={64} h={22} />
                <div className="w-[92px] text-right font-mono">
                  <div key={r.price} className={`text-[12px] ${(r.change_pct ?? 0) >= 0 ? "flash-up" : "flash-down"}`}>{r.price.toFixed(2)}</div>
                  <div className={`text-[10.5px] ${tone(r.change_pct)}`}>{arrow(r.change_pct)} {pct(r.change_pct)}</div>
                </div>
              </button>
            ))}
            {!list.length && <div className="p-4 text-center text-xs text-mute">{mkt ? "No symbols match." : "Loading market scan…"}</div>}
          </div>
        </section>

        {/* chart + analysis */}
        <section className="flex min-w-0 flex-col gap-2">
          <div className={`${card} p-3`}>
            {current ? (
              <>
                <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
                  <div>
                    <div className="flex items-center gap-2"><span className="font-poppins text-2xl font-medium">{current.symbol}</span><ViewTag view={current.view} />{current.held && <span className="rounded bg-lav px-1.5 text-[10px] text-[#161616]">IN PORTFOLIO</span>}</div>
                    <div className="text-[11px] text-mute">{current.name || "US equity"} · IEX feed</div>
                  </div>
                  <div className="font-mono text-3xl"><Glide value={current.price} fmt={(v) => v.toFixed(2)} /></div>
                  <Chg v={current.change} pctV={current.change_pct} big />
                  <div className="ml-auto flex gap-1 rounded-lg bg-[#1d1d22] p-0.5">
                    {(["1D", "1M"] as const).map((t) => (
                      <button key={t} onClick={() => setTf(t)} className={`rounded-md px-3 py-1 font-mono text-[11px] ${tf === t ? "bg-lime text-[#161616]" : "text-mute"}`}>{t === "1D" ? "1D · 5m" : "1M · daily"}</button>
                    ))}
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 font-mono text-[11px] sm:grid-cols-6">
                  {[["Open", current.open], ["High", current.high], ["Low", current.low], ["Prev close", current.prev_close], ["Volume", current.volume], ["5-day", current.ret5d]].map(([k, v]) => (
                    <div key={String(k)} className="rounded-md bg-[#1a1a1f] px-2 py-1">
                      <div className="text-[9.5px] uppercase text-dim">{k}</div>
                      <div className={k === "High" ? "text-up" : k === "Low" ? "text-down" : k === "5-day" ? tone(Number(v)) : ""}>
                        {v === null || v === undefined ? "-" : k === "Volume" ? compact(Number(v)) : k === "5-day" ? pct(Number(v)) : Number(v).toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-2"><CandleChart candles={candles} intraday={tf === "1D"} h={330} /></div>
              </>
            ) : <div className="grid h-[460px] place-items-center text-sm text-mute">Loading market scan…</div>}
          </div>

          {current && (
            <div className="grid gap-2 lg:grid-cols-2">
              <div className={`${card} p-3`}>
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="font-poppins text-[13px] font-medium">Predictive score · {current.symbol}</h2>
                  <span className="text-[10px] text-dim">experimental · not advice</span>
                </div>
                <div className="flex items-center gap-4">
                  <ScoreGauge score={current.score} />
                  <div className="min-w-0 flex-1"><ScoreBreakdown q={current} weights={mkt?.weights ?? {}} /></div>
                </div>
              </div>
              <div className={`${card} p-3`}>
                <h2 className="mb-2 font-poppins text-[13px] font-medium">News on {current.symbol} (24h)</h2>
                <ul className="max-h-[170px] space-y-2 overflow-auto text-[11.5px]">
                  {current.news.map((n, i) => (
                    <li key={i} className="flex gap-2">
                      <span className={`mt-0.5 h-fit rounded px-1 font-mono text-[10px] ${n.raw > 0 ? "bg-upbg text-up" : n.raw < 0 ? "bg-downbg text-down" : "bg-[#24242a] text-mute"}`}>{n.raw > 0 ? "▲" : n.raw < 0 ? "▼" : "•"}{n.raw ? Math.abs(n.raw).toFixed(1) : ""}</span>
                      <a href={n.url} target="_blank" rel="noreferrer" className="hover:text-lime">{n.headline} <span className="text-dim">· {n.source} · {ist(n.at)}</span></a>
                    </li>
                  ))}
                  {!current.news.length && <li className="text-mute">No company-specific news in the last 24 hours.</li>}
                </ul>
              </div>
            </div>
          )}
        </section>

        {/* ranking + movers */}
        <section className="flex flex-col gap-2">
          <div className={`${card} p-3`}>
            <div className="mb-2 flex items-center justify-between"><h2 className="font-poppins text-[13px] font-medium">Predictive ranking</h2><span className="font-mono text-[10px] text-dim">{mkt?.articles_scanned ?? 0} articles</span></div>
            <ol className="space-y-1">
              {ranked.slice(0, 10).map((r, i) => (
                <li key={r.symbol}>
                  <button onClick={() => setSel(r.symbol)} className="grid w-full grid-cols-[18px_52px_1fr_36px] items-center gap-2 rounded px-1 py-0.5 text-left font-mono text-[11px] hover:bg-[#1a1a1f]">
                    <span className="text-dim">{i + 1}</span><b>{r.symbol}</b>
                    <span className="h-1.5 rounded bg-[#24242a]"><span className="block h-1.5 rounded bg-up transition-all duration-700" style={{ width: `${r.score}%` }} /></span>
                    <span className="text-right text-up">{r.score.toFixed(0)}</span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="mb-1 mt-3 text-[10px] uppercase tracking-wider text-down">Weakest</div>
            <ol className="space-y-1">
              {ranked.slice(-5).reverse().map((r) => (
                <li key={r.symbol}>
                  <button onClick={() => setSel(r.symbol)} className="grid w-full grid-cols-[52px_1fr_36px] items-center gap-2 rounded px-1 py-0.5 text-left font-mono text-[11px] hover:bg-[#1a1a1f]">
                    <b>{r.symbol}</b>
                    <span className="h-1.5 rounded bg-[#24242a]"><span className="block h-1.5 rounded bg-down" style={{ width: `${r.score}%` }} /></span>
                    <span className="text-right text-down">{r.score.toFixed(0)}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <div className={`${card} p-3`}>
            <h2 className="mb-2 font-poppins text-[13px] font-medium">Market breadth</h2>
            <div className="flex h-3 overflow-hidden rounded">
              <div className="bg-up transition-all duration-700" style={{ width: `${(adv / (adv + decl || 1)) * 100}%` }} />
              <div className="bg-down transition-all duration-700" style={{ width: `${(decl / (adv + decl || 1)) * 100}%` }} />
            </div>
            <div className="mt-1 flex justify-between font-mono text-[11px]"><span className="text-up">▲ {adv} advancing</span><span className="text-down">{decl} declining ▼</span></div>
          </div>
          <div className={`${card} grid grid-cols-2 gap-3 p-3`}>
            {[["Top gainers", movers.slice(0, 5)], ["Top losers", movers.slice(-5).reverse()]].map(([title, xs]) => (
              <div key={String(title)}>
                <div className={`mb-1 text-[10px] uppercase tracking-wider ${title === "Top gainers" ? "text-up" : "text-down"}`}>{String(title)}</div>
                {(xs as Quote[]).map((r) => (
                  <button key={r.symbol} onClick={() => setSel(r.symbol)} className="flex w-full justify-between rounded px-1 py-0.5 font-mono text-[11px] hover:bg-[#1a1a1f]">
                    <b>{r.symbol}</b><span className={tone(r.change_pct)}>{arrow(r.change_pct)}{Math.abs(r.change_pct ?? 0).toFixed(2)}%</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* line items */}
      <section className={`${card} mt-2`}>
        <div className="flex items-center gap-1 border-b border-edge p-2">
          {([["pos", `Positions (${snap?.positions.length ?? 0})`], ["trades", `Trades & orders (${trades.length})`], ["signals", `Signal log (${dec.length})`]] as const).map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)} className={`rounded-md px-3 py-1.5 text-[12px] ${tab === k ? "bg-lime text-[#161616]" : "text-mute hover:bg-[#1d1d22]"}`}>{label}</button>
          ))}
          <span className="ml-auto pr-2 font-mono text-[10.5px] text-dim">paper account · updates every 2 min in market hours</span>
        </div>
        <div className="max-h-[420px] overflow-auto">
          {tab === "pos" && (
            <table className="w-full font-mono text-[11.5px]">
              <thead className="sticky top-0 bg-card text-left text-[10px] uppercase tracking-wider text-dim">
                <tr>{["Symbol", "Qty", "Avg cost", "Last", "Market value", "Weight", "Unrealised P&L", "P&L %", "Score"].map((h) => <th key={h} className="px-3 py-2 font-normal">{h}</th>)}</tr>
              </thead>
              <tbody>
                {(snap?.positions ?? []).map((p) => {
                  const m = rows.find((r) => r.symbol === p.symbol);
                  return (
                    <tr key={p.symbol} onClick={() => setSel(p.symbol)} className="cursor-pointer border-t border-[#1b1b1f] hover:bg-[#1a1a1f]">
                      <td className="px-3 py-2 font-semibold">{p.symbol}</td><td className="px-3">{p.qty}</td><td className="px-3">{usd(p.avg_entry)}</td>
                      <td className="px-3">{usd(p.price)}</td><td className="px-3">{usd(p.market_value)}</td><td className="px-3">{p.weight_pct.toFixed(1)}%</td>
                      <td className={`px-3 ${tone(p.unrealized_pl)}`}>{arrow(p.unrealized_pl)} {usd(p.unrealized_pl)}</td>
                      <td className={`px-3 ${tone(p.unrealized_pct)}`}>{pct(p.unrealized_pct)}</td><td className="px-3">{m ? m.score.toFixed(0) : "-"}</td>
                    </tr>
                  );
                })}
                {!snap?.positions.length && <tr><td colSpan={9} className="px-3 py-6 text-center font-public text-mute">No open positions. The system buys only on a qualifying news event in US market hours (8 pm-2:30 am IST).</td></tr>}
              </tbody>
            </table>
          )}
          {tab === "trades" && (
            <table className="w-full font-mono text-[11.5px]">
              <thead className="sticky top-0 bg-card text-left text-[10px] uppercase tracking-wider text-dim">
                <tr>{["Time (IST)", "Side", "Symbol", "Status", "Qty", "Entry", "Exit", "P&L", "Exit reason", "Why bought · news"].map((h) => <th key={h} className="px-3 py-2 font-normal">{h}</th>)}</tr>
              </thead>
              <tbody>
                {[...trades].sort((a, b) => b.decided_at.localeCompare(a.decided_at)).map((t) => (
                  <tr key={t.id} className="border-t border-[#1b1b1f] align-top hover:bg-[#1a1a1f]">
                    <td className="px-3 py-2 text-dim">{ist(t.decided_at)}</td>
                    <td className="px-3"><span className={`rounded px-1.5 text-[10px] ${t.status === "closed" ? "bg-downbg text-down" : "bg-upbg text-up"}`}>{t.status === "closed" ? "SOLD" : "BUY"}</span></td>
                    <td className="px-3 font-semibold">{t.symbol}</td><td className="px-3"><Status s={t.status} /></td><td className="px-3">{t.qty}</td>
                    <td className="px-3">{usd(t.entry_price)}</td><td className="px-3">{usd(t.exit_price)}</td>
                    <td className={`px-3 ${tone(t.pnl)}`}>{t.pnl === undefined ? "-" : `${arrow(t.pnl)} ${usd(t.pnl)} (${pct(t.pnl_pct)})`}</td>
                    <td className="px-3 text-mute">{t.exit_reason ? nice(t.exit_reason) : "-"}</td>
                    <td className="max-w-md px-3 font-public text-[11.5px]"><div>{t.reason}</div>
                      <a href={t.news.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-lime hover:underline"><ExternalLink className="h-3 w-3" />{t.news.headline}</a></td>
                  </tr>
                ))}
                {!trades.length && <tr><td colSpan={10} className="px-3 py-6 text-center font-public text-mute">No trades yet. First trades come after the US open at 8 pm IST.</td></tr>}
              </tbody>
            </table>
          )}
          {tab === "signals" && (
            <table className="w-full font-mono text-[11.5px]">
              <thead className="sticky top-0 bg-card text-left text-[10px] uppercase tracking-wider text-dim">
                <tr>{["Time (IST)", "Type", "Symbol", "Decision", "Score", "Reasons", "Headline"].map((h) => <th key={h} className="px-3 py-2 font-normal">{h}</th>)}</tr>
              </thead>
              <tbody>
                {dec.slice(-200).reverse().map((d, i) => (
                  <tr key={i} className="border-t border-[#1b1b1f] hover:bg-[#1a1a1f]">
                    <td className="px-3 py-1.5 text-dim">{ist(d.at)}</td><td className="px-3">{d.type}</td><td className="px-3 font-semibold">{d.symbol}</td>
                    <td className="px-3"><span className={`rounded px-1.5 text-[10px] ${d.status === "APPROVED" ? "bg-upbg text-up" : "bg-downbg text-down"}`}>{d.status}</span></td>
                    <td className="px-3">{d.score?.toFixed(2) ?? "-"}</td><td className="px-3 text-mute">{d.reasons.map(nice).join(", ")}</td>
                    <td className="max-w-md truncate px-3 font-public">{d.url ? <a href={d.url} target="_blank" rel="noreferrer" className="hover:text-lime">{d.headline}</a> : "-"}</td>
                  </tr>
                ))}
                {!dec.length && <tr><td colSpan={7} className="px-3 py-6 text-center font-public text-mute">The signal log fills during market hours.</td></tr>}
              </tbody>
            </table>
          )}
        </div>
      </section>
      <p className="mt-2 text-[10.5px] text-dim">Score = news 40% · momentum 20% · trend 15% · today 15% · volume 10%, from {mkt?.sources.join(", ") ?? "the market scan"}. Scan {ist(mkt?.as_of)}. It ranks stocks for review; the trader still buys only on a specific qualifying news event that passes the risk checks. Research signal on a paper account, not investment advice.</p>
    </Shell>
  );
}
