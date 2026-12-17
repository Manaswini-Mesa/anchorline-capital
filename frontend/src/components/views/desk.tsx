"use client";
import { useMemo, useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import { Glide } from "@/components/charts";
import { ACCENT, Kpi, Shell, Status, tint, type Accent } from "@/components/dash";
import { CandleChart, MiniSpark, ScoreGauge } from "@/components/trading";
import { arrow, compact, ist, nice, pct, START, tone, usd, useMarket, useSnapshot, useTrades, type Quote } from "@/lib/data";

const card = "rounded-xl border border-edge bg-card";
const INDEX_ACCENT: Record<string, Accent> = { SPY: "sky", QQQ: "lav", DIA: "amber", IWM: "pink" };

function viewColour(v: Quote["view"]) {
  return v === "BULLISH" ? ACCENT.up : v === "BEARISH" ? ACCENT.down : ACCENT.amber;
}

/** The prediction in plain words: what the model sees for the next 1-3 trading days, and why. */
function outlook(q: Quote): { up: boolean | null; text: string }[] {
  const out: { up: boolean | null; text: string }[] = [];
  const n = q.parts.news;
  out.push(q.news_count
    ? { up: n > 0.1 ? true : n < -0.1 ? false : null, text: `${q.news_count} news item${q.news_count > 1 ? "s" : ""} in 24h, overall ${n > 0.1 ? "positive" : n < -0.1 ? "negative" : "neutral"}` }
    : { up: null, text: "No company news in the last 24 hours" });
  if (q.ret5d !== null) out.push({ up: q.ret5d >= 0, text: `${q.ret5d >= 0 ? "Up" : "Down"} ${Math.abs(q.ret5d).toFixed(1)}% over the last 5 days` });
  if (q.sma20_dist !== null) out.push({ up: q.sma20_dist >= 0, text: `Trading ${Math.abs(q.sma20_dist).toFixed(1)}% ${q.sma20_dist >= 0 ? "above" : "below"} its 20-day average` });
  if (q.change_pct !== null) out.push({ up: q.change_pct >= 0, text: `${q.change_pct >= 0 ? "Up" : "Down"} ${Math.abs(q.change_pct).toFixed(2)}% today` });
  if (q.vol_ratio !== null) out.push({ up: q.vol_ratio >= 1.3 ? (q.change_pct ?? 0) >= 0 : null, text: `Trading volume ${q.vol_ratio.toFixed(1)}× its normal level` });
  return out;
}

export function DeskView() {
  const { data: mkt } = useMarket();
  const { data: snap } = useSnapshot();
  const { data: trades = [] } = useTrades();
  const [sel, setSel] = useState<string | null>(null);
  const [tf, setTf] = useState<"1D" | "1M">("1D");
  const [filter, setFilter] = useState<"ALL" | "HELD" | "BULLISH" | "BEARISH">("ALL");
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"stocks" | "pos" | "trades">("stocks");

  const rows = useMemo(() => mkt?.symbols ?? [], [mkt]);
  const stocks = rows.filter((r) => !r.index);
  const indexes = rows.filter((r) => r.index);
  const current = rows.find((r) => r.symbol === sel) ?? rows.find((r) => r.held) ?? stocks[0];
  const list = rows
    .filter((r) => (filter === "HELD" ? r.held : filter === "ALL" ? true : r.view === filter))
    .filter((r) => !q || r.symbol.includes(q.toUpperCase()));
  const ranked = [...stocks].sort((a, b) => b.score - a.score);
  const equity = snap?.equity ?? START;
  const openPl = (snap?.positions ?? []).reduce((a, p) => a + p.unrealized_pl, 0);
  const candles = current ? (tf === "1D" ? mkt?.bars_5m[current.symbol] : mkt?.bars_1d[current.symbol]) ?? [] : [];

  return (
    <Shell title="Trading Desk" sub="The market, our positions and orders, and what the model expects next.">
      {/* indexes + account */}
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-7">
        {indexes.map((r) => {
          const a = INDEX_ACCENT[r.symbol] ?? "sky";
          return (
            <button key={r.symbol} onClick={() => setSel(r.symbol)} className="rounded-xl border border-edge p-3 text-left transition hover:brightness-125" style={{ background: tint(a) }}>
              <div className="flex items-center justify-between text-[11px]"><span style={{ color: ACCENT[a] }}>{r.name}</span><b className="text-mute">{r.symbol}</b></div>
              <div className="mt-1 flex items-end justify-between gap-2">
                <div>
                  <div className="font-mono text-lg"><Glide value={r.price} fmt={(v) => v.toFixed(2)} /></div>
                  <div className={`font-mono text-[11px] ${tone(r.change_pct)}`}>{arrow(r.change_pct)} {pct(r.change_pct)}</div>
                </div>
                <MiniSpark data={r.spark} up={(r.change_pct ?? 0) >= 0} w={64} h={28} />
              </div>
            </button>
          );
        })}
        <Kpi label="Portfolio" accent="lime" sub={`${pct((equity / START - 1) * 100)} since $100k`}><Glide value={equity} fmt={(v) => usd(v)} /></Kpi>
        <Kpi label="Cash" accent="teal" sub="buying power"><Glide value={snap?.cash ?? START} fmt={(v) => usd(v)} /></Kpi>
        <Kpi label="Open P&L" accent={openPl >= 0 ? "up" : "down"} tone={openPl >= 0 ? "up" : "down"} sub={`${snap?.positions.length ?? 0} positions`}><Glide value={openPl} fmt={(v) => usd(v)} /></Kpi>
      </div>

      <div className="mt-2 grid gap-2 xl:grid-cols-[300px_minmax(0,1fr)_290px]">
        {/* watchlist */}
        <section className={`${card} flex max-h-[720px] flex-col`}>
          <div className="flex items-center gap-1 border-b border-edge p-2">
            {([["ALL", "lime"], ["HELD", "lav"], ["BULLISH", "up"], ["BEARISH", "down"]] as const).map(([f, a]) => (
              <button key={f} onClick={() => setFilter(f)} style={filter === f ? { background: ACCENT[a], color: "#161616" } : { color: ACCENT[a] }}
                className="whitespace-nowrap rounded-md px-2 py-1 font-mono text-[10px]">{f === "BULLISH" ? "▲ BULL" : f === "BEARISH" ? "▼ BEAR" : f}</button>
            ))}
            <label className="ml-auto flex items-center gap-1 rounded-md bg-[#1d1d22] px-2 py-1">
              <Search className="h-3 w-3 text-mute" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Symbol" aria-label="Search symbol" className="w-14 bg-transparent font-mono text-[11px] outline-none" />
            </label>
          </div>
          <div className="flex-1 overflow-auto">
            {list.map((r) => (
              <button key={r.symbol} onClick={() => setSel(r.symbol)}
                className={`grid w-full grid-cols-[1fr_auto_auto] items-center gap-2 border-t border-[#1b1b1f] px-3 py-1.5 text-left transition hover:bg-[#1a1a1f] ${current?.symbol === r.symbol ? "bg-[#1d1d24] shadow-[inset_3px_0_0_#d6ee6f]" : ""}`}>
                <div className="flex items-center gap-1.5 font-mono text-[12px]">
                  <b>{r.symbol}</b>
                  {r.held && <span className="rounded bg-lav px-1 text-[9px] text-[#161616]">HELD</span>}
                  <span className="rounded px-1 text-[9.5px]" style={{ color: viewColour(r.view), background: `${viewColour(r.view)}22` }}>{r.score.toFixed(0)}</span>
                </div>
                <MiniSpark data={r.spark} up={(r.change_pct ?? 0) >= 0} w={56} h={20} />
                <div className="w-[78px] text-right font-mono">
                  <div key={r.price} className={`text-[12px] ${(r.change_pct ?? 0) >= 0 ? "flash-up" : "flash-down"}`}>{r.price.toFixed(2)}</div>
                  <div className={`text-[10.5px] ${tone(r.change_pct)}`}>{arrow(r.change_pct)} {Math.abs(r.change_pct ?? 0).toFixed(2)}%</div>
                </div>
              </button>
            ))}
            {!list.length && <div className="p-4 text-center text-xs text-mute">{mkt ? "No symbols match." : "Loading market scan…"}</div>}
          </div>
        </section>

        {/* chart + outlook */}
        <section className="flex min-w-0 flex-col gap-2">
          <div className={`${card} p-3`}>
            {current ? (
              <>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="font-poppins text-2xl font-medium">{current.symbol}</span>
                  <span className="font-mono text-3xl"><Glide value={current.price} fmt={(v) => v.toFixed(2)} /></span>
                  <span className={`rounded-md px-2 py-0.5 font-mono text-sm ${(current.change_pct ?? 0) >= 0 ? "bg-upbg text-up" : "bg-downbg text-down"}`}>
                    {arrow(current.change_pct)} {current.change !== null ? `${current.change >= 0 ? "+" : ""}${current.change.toFixed(2)}` : ""} ({pct(current.change_pct)})
                  </span>
                  <span className="font-mono text-[11px] text-mute">H <span className="text-up">{current.high ?? "-"}</span> · L <span className="text-down">{current.low ?? "-"}</span> · Vol {compact(current.volume)}</span>
                  <div className="ml-auto flex gap-1 rounded-lg bg-[#1d1d22] p-0.5">
                    {(["1D", "1M"] as const).map((t) => (
                      <button key={t} onClick={() => setTf(t)} className={`rounded-md px-3 py-1 font-mono text-[11px] ${tf === t ? "bg-lime text-[#161616]" : "text-mute"}`}>{t}</button>
                    ))}
                  </div>
                </div>
                <div className="mt-2"><CandleChart candles={candles} intraday={tf === "1D"} h={300} /></div>
              </>
            ) : <div className="grid h-[400px] place-items-center text-sm text-mute">Loading market scan…</div>}
          </div>

          {current && (
            <div className="rounded-xl border border-edge p-4" style={{ background: tint(current.view === "BULLISH" ? "up" : current.view === "BEARISH" ? "down" : "amber", 0.14) }}>
              <div className="flex flex-wrap items-center gap-4">
                <ScoreGauge score={current.score} />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] uppercase tracking-widest text-mute">Model outlook · next 1-3 trading days</div>
                  <div className="font-poppins text-xl font-medium" style={{ color: viewColour(current.view) }}>
                    {current.symbol} is {current.view.toLowerCase()} · {current.score.toFixed(0)}/100
                  </div>
                  <div className="text-[11.5px] text-mute">
                    {current.view === "BULLISH" ? "The evidence points to the price more likely rising than falling." : current.view === "BEARISH" ? "The evidence points to the price more likely falling than rising." : "No clear direction: the signals roughly cancel out."}
                  </div>
                </div>
              </div>
              <ul className="mt-3 grid gap-1.5 text-[12px] sm:grid-cols-2">
                {outlook(current).map((o, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] ${o.up === null ? "bg-[#2a2a30] text-mute" : o.up ? "bg-upbg text-up" : "bg-downbg text-down"}`}>{o.up === null ? "•" : o.up ? "▲" : "▼"}</span>
                    {o.text}
                  </li>
                ))}
              </ul>
              {current.news[0] && (
                <a href={current.news[0].url} target="_blank" rel="noreferrer" className="mt-3 flex items-center gap-1.5 text-[11.5px] text-lime hover:underline">
                  <ExternalLink className="h-3 w-3 shrink-0" /><span className="truncate">Latest: {current.news[0].headline}</span>
                </a>
              )}
            </div>
          )}
        </section>

        {/* top picks */}
        <section className="flex flex-col gap-2">
          {([["Most bullish", ranked.slice(0, 6), "up"], ["Most bearish", ranked.slice(-4).reverse(), "down"]] as const).map(([title, xs, a]) => (
            <div key={title} className="rounded-xl border border-edge p-3" style={{ background: tint(a, 0.12) }}>
              <h2 className="mb-2 font-poppins text-[13px] font-medium" style={{ color: ACCENT[a] }}>{a === "up" ? "▲" : "▼"} {title}</h2>
              <ol className="space-y-1">
                {xs.map((r) => (
                  <li key={r.symbol}>
                    <button onClick={() => setSel(r.symbol)} className="grid w-full grid-cols-[52px_1fr_34px] items-center gap-2 rounded px-1 py-1 text-left font-mono text-[11.5px] hover:bg-white/5">
                      <b>{r.symbol}</b>
                      <span className="h-2 rounded-full bg-[#24242a]"><span className="block h-2 rounded-full transition-all duration-700" style={{ width: `${r.score}%`, background: ACCENT[a] }} /></span>
                      <span className="text-right" style={{ color: ACCENT[a] }}>{r.score.toFixed(0)}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          ))}
          <div className="rounded-xl border border-edge p-3 text-[11px] leading-relaxed text-mute" style={{ background: tint("lav", 0.12) }}>
            <b className="text-lav">How the score works.</b> 0-100 from fresh news (40%), 5-day momentum (20%), trend (15%), today&apos;s move (15%) and unusual volume (10%), across {mkt?.articles_scanned ?? 0} articles. Above 60 = bullish, below 40 = bearish. The bot still buys only on a specific news event that passes its risk rules.
          </div>
        </section>
      </div>

      {!trades.length && (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-[#5a4316] px-4 py-2.5 text-[12px]" style={{ background: tint("amber", 0.14) }}>
          <b className="text-amberish">Why no trades yet?</b>
          <span className="text-mute">The bot only buys while the US market is open (8 pm-2:30 am IST). Every cycle so far has run with the market closed.
            {snap?.market_open ? " The market is open now; it checks fresh news every 2 minutes and buys only when a news event passes the risk rules." : ` Next open: ${ist(snap?.next_open)}.`}</span>
        </div>
      )}

      {/* line items */}
      <section className={`${card} mt-2`}>
        <div className="flex items-center gap-1 border-b border-edge p-2">
          {([["stocks", `All stocks (${rows.length})`, "lime"], ["pos", `Positions (${snap?.positions.length ?? 0})`, "teal"], ["trades", `Trades & orders (${trades.length})`, "lav"]] as const).map(([k, label, a]) => (
            <button key={k} onClick={() => setTab(k)} style={tab === k ? { background: ACCENT[a], color: "#161616" } : { color: ACCENT[a] }} className="rounded-md px-3 py-1.5 text-[12px]">{label}</button>
          ))}
        </div>
        <div className="max-h-[400px] overflow-auto">
          {tab === "stocks" && (
            <table className="w-full font-mono text-[11.5px]">
              <thead className="sticky top-0 bg-card text-left text-[10px] uppercase tracking-wider text-dim">
                <tr>{["Symbol", "Last", "Change", "Change %", "Open", "High", "Low", "Volume", "5-day", "News 24h", "Outlook", "Score"].map((h) => <th key={h} className="px-3 py-2 font-normal">{h}</th>)}</tr>
              </thead>
              <tbody>
                {[...rows].sort((a, b) => b.score - a.score).map((r) => (
                  <tr key={r.symbol} onClick={() => setSel(r.symbol)} className={`cursor-pointer border-t border-[#1b1b1f] hover:bg-[#1a1a1f] ${current?.symbol === r.symbol ? "bg-[#1d1d24]" : ""}`}>
                    <td className="px-3 py-1.5 font-semibold">{r.symbol}{r.held && <span className="ml-1.5 rounded bg-lav px-1 text-[9px] text-[#161616]">HELD</span>}</td>
                    <td className="px-3">{r.price.toFixed(2)}</td>
                    <td className={`px-3 ${tone(r.change)}`}>{r.change === null ? "-" : `${arrow(r.change)} ${Math.abs(r.change).toFixed(2)}`}</td>
                    <td className="px-3"><span className={`rounded px-1.5 ${(r.change_pct ?? 0) >= 0 ? "bg-upbg text-up" : "bg-downbg text-down"}`}>{pct(r.change_pct)}</span></td>
                    <td className="px-3 text-mute">{r.open?.toFixed(2) ?? "-"}</td><td className="px-3 text-up">{r.high?.toFixed(2) ?? "-"}</td><td className="px-3 text-down">{r.low?.toFixed(2) ?? "-"}</td>
                    <td className="px-3 text-mute">{compact(r.volume)}</td><td className={`px-3 ${tone(r.ret5d)}`}>{pct(r.ret5d)}</td><td className="px-3 text-mute">{r.news_count || "-"}</td>
                    <td className="px-3" style={{ color: viewColour(r.view) }}>{r.view === "BULLISH" ? "▲ " : r.view === "BEARISH" ? "▼ " : "• "}{r.view.toLowerCase()}</td>
                    <td className="px-3"><span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-12 rounded-full bg-[#24242a]"><span className="block h-1.5 rounded-full" style={{ width: `${r.score}%`, background: viewColour(r.view) }} /></span>{r.score.toFixed(0)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {tab === "pos" && (
            <table className="w-full font-mono text-[11.5px]">
              <thead className="sticky top-0 bg-card text-left text-[10px] uppercase tracking-wider text-dim">
                <tr>{["Symbol", "Qty", "Avg cost", "Last", "Value", "Weight", "P&L", "P&L %", "Outlook"].map((h) => <th key={h} className="px-3 py-2 font-normal">{h}</th>)}</tr>
              </thead>
              <tbody>
                {(snap?.positions ?? []).map((p) => {
                  const m = rows.find((r) => r.symbol === p.symbol);
                  return (
                    <tr key={p.symbol} onClick={() => setSel(p.symbol)} className="cursor-pointer border-t border-[#1b1b1f] hover:bg-[#1a1a1f]">
                      <td className="px-3 py-2 font-semibold">{p.symbol}</td><td className="px-3">{p.qty}</td><td className="px-3">{usd(p.avg_entry)}</td>
                      <td className="px-3">{usd(p.price)}</td><td className="px-3">{usd(p.market_value)}</td><td className="px-3">{p.weight_pct.toFixed(1)}%</td>
                      <td className={`px-3 ${tone(p.unrealized_pl)}`}>{arrow(p.unrealized_pl)} {usd(p.unrealized_pl)}</td>
                      <td className={`px-3 ${tone(p.unrealized_pct)}`}>{pct(p.unrealized_pct)}</td>
                      <td className="px-3" style={{ color: m ? viewColour(m.view) : undefined }}>{m ? `${m.view.toLowerCase()} ${m.score.toFixed(0)}` : "-"}</td>
                    </tr>
                  );
                })}
                {!snap?.positions.length && <tr><td colSpan={9} className="px-3 py-6 text-center font-public text-mute">No open positions. The bot buys only on a qualifying news event in US market hours (8 pm-2:30 am IST).</td></tr>}
              </tbody>
            </table>
          )}
          {tab === "trades" && (
            <table className="w-full font-mono text-[11.5px]">
              <thead className="sticky top-0 bg-card text-left text-[10px] uppercase tracking-wider text-dim">
                <tr>{["Time (IST)", "Side", "Symbol", "Status", "Qty", "Entry", "Exit", "P&L", "Why · news"].map((h) => <th key={h} className="px-3 py-2 font-normal">{h}</th>)}</tr>
              </thead>
              <tbody>
                {[...trades].sort((a, b) => b.decided_at.localeCompare(a.decided_at)).map((t) => (
                  <tr key={t.id} className="border-t border-[#1b1b1f] align-top hover:bg-[#1a1a1f]">
                    <td className="px-3 py-2 text-dim">{ist(t.decided_at)}</td>
                    <td className="px-3"><span className={`rounded px-1.5 text-[10px] ${t.status === "closed" ? "bg-downbg text-down" : "bg-upbg text-up"}`}>{t.status === "closed" ? "SOLD" : "BUY"}</span></td>
                    <td className="px-3 font-semibold">{t.symbol}</td><td className="px-3"><Status s={t.status} /></td><td className="px-3">{t.qty}</td>
                    <td className="px-3">{usd(t.entry_price)}</td><td className="px-3">{usd(t.exit_price)}</td>
                    <td className={`px-3 ${tone(t.pnl)}`}>{t.pnl === undefined ? "-" : `${arrow(t.pnl)} ${usd(t.pnl)} (${pct(t.pnl_pct)})`}</td>
                    <td className="max-w-md px-3 font-public text-[11.5px]"><div>{t.reason}{t.exit_reason ? ` · sold: ${nice(t.exit_reason)}` : ""}</div>
                      <a href={t.news.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-lime hover:underline"><ExternalLink className="h-3 w-3" />{t.news.headline}</a></td>
                  </tr>
                ))}
                {!trades.length && <tr><td colSpan={9} className="px-3 py-6 text-center font-public text-mute">No trades yet. First trades come after the US open at 8 pm IST.</td></tr>}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </Shell>
  );
}
