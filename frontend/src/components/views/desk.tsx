"use client";
import { useMemo, useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import { Glide } from "@/components/charts";
import { ACCENT, Kpi, SectionTitle, Shell, Status, tint, type Accent } from "@/components/dash";
import { CandleChart, MiniSpark, ScoreGauge } from "@/components/trading";
import {
  arrow, compact, useNow, ist, nice, pct, PILOT_TARGET, START, stats, tone, usd, useDecisions, useEquity, useMarket, useSnapshot, useTrades, type Quote,
} from "@/lib/data";

const card = "rounded-xl border border-edge bg-card";
const num = "font-mono tabular-nums";
const INDEX_ACCENT: Record<string, Accent> = { SPY: "sky", QQQ: "lav", DIA: "amber", IWM: "pink" };
const INDEX_ORDER = ["SPY", "QQQ", "DIA", "IWM"];

const viewColour = (v: Quote["view"]) => (v === "BULLISH" ? ACCENT.up : v === "BEARISH" ? ACCENT.down : ACCENT.amber);

/** The prediction in plain words: what the model sees for the next 1-3 trading days, and why. */
function outlook(q: Quote): { up: boolean | null; text: string }[] {
  const out: { up: boolean | null; text: string }[] = [];
  const n = q.parts.news;
  out.push(q.news_count
    ? { up: n > 0.1 ? true : n < -0.1 ? false : null, text: `${q.news_count} news · ${n > 0.1 ? "positive" : n < -0.1 ? "negative" : "neutral"}` }
    : { up: null, text: "No news" });
  if (q.ret5d !== null) out.push({ up: q.ret5d >= 0, text: `5d ${pct(q.ret5d)}` });
  if (q.sma20_dist !== null) out.push({ up: q.sma20_dist >= 0, text: `${q.sma20_dist >= 0 ? "Above" : "Below"} 20d avg` });
  if (q.change_pct !== null) out.push({ up: q.change_pct >= 0, text: `Today ${pct(q.change_pct)}` });
  if (q.vol_ratio !== null) out.push({ up: q.vol_ratio >= 1.3 ? (q.change_pct ?? 0) >= 0 : null, text: `Vol ${q.vol_ratio.toFixed(1)}×` });
  return out;
}

const FACTORS = [["news", "News"], ["momentum", "5-day"], ["trend", "Trend"], ["today", "Today"], ["volume", "Volume"]] as const;

/** One signal as a centre-out bar: green right = pushes up, red left = pushes down. Grows in on change. */
function FactorBar({ label, v }: { label: string; v: number }) {
  const w = Math.min(50, Math.abs(Math.tanh(v)) * 50);
  return (
    <div>
      <div className="relative h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <span className="absolute inset-y-0 left-1/2 w-px bg-white/20" />
        <span className="bar-grow absolute inset-y-0 rounded-full" style={{ width: `${w}%`, background: v >= 0 ? ACCENT.up : ACCENT.down, ...(v >= 0 ? { left: "50%" } : { right: "50%", transformOrigin: "right" }) }} />
      </div>
      <div className="mt-1 text-center text-[9.5px] text-dim">{label}</div>
    </div>
  );
}

function Countdown({ to }: { to?: string }) {
  const now = useNow(1000);
  if (!to || now === null) return <span>--:--:--</span>;
  const s = Math.max(0, Math.floor((new Date(to).getTime() - now) / 1000));
  const p = (n: number) => String(n).padStart(2, "0");
  return <span className="font-mono tabular-nums">{p(Math.floor(s / 3600))}:{p(Math.floor((s % 3600) / 60))}:{p(s % 60)}</span>;
}

function Dot({ up }: { up: boolean | null }) {
  return (
    <span className={`grid h-4 w-4 shrink-0 place-items-center rounded-full text-[9px] ${up === null ? "bg-[#26262c] text-mute" : up ? "bg-upbg text-up" : "bg-downbg text-down"}`}>
      {up === null ? "●" : up ? "▲" : "▼"}
    </span>
  );
}

function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: [T, string, Accent][] }) {
  return (
    <div className="flex gap-1 border-b border-edge px-2">
      {items.map(([k, label, a]) => (
        <button key={k} onClick={() => onChange(k)} style={value === k ? { borderColor: ACCENT[a] } : undefined}
          className={`-mb-px border-b-2 px-3 py-2.5 text-[12px] ${value === k ? "font-medium text-ink" : "border-transparent text-mute hover:text-ink"}`}>{label}</button>
      ))}
    </div>
  );
}

/** Why the model passed on a stock that the market scan looked at. */
function scanReason(q: Quote): string {
  if (!q.news_count) return "No fresh company news, so no event to trade on";
  if (q.view === "BEARISH") return `News and price action point down (score ${q.score.toFixed(0)})`;
  if (q.view === "NEUTRAL") return `Signals mixed, no clear edge (score ${q.score.toFixed(0)})`;
  return `Bullish (score ${q.score.toFixed(0)}) but the news was not a specific buy event`;
}

const th = "px-4 py-2.5 text-left text-[10px] font-medium uppercase tracking-wider text-dim";
const thR = `${th} text-right`;
const td = "px-4 py-2.5";
const tdR = `${td} text-right ${num}`;

export function DeskView() {
  const { data: mkt } = useMarket();
  const { data: snap } = useSnapshot();
  const { data: trades = [] } = useTrades();
  const { data: eq = [] } = useEquity();
  const { data: decisions = [] } = useDecisions();
  const [sel, setSel] = useState<string | null>(null);
  const [tf, setTf] = useState<"1D" | "1M">("1D");
  const [filter, setFilter] = useState<"ALL" | "HELD" | "BULLISH" | "BEARISH">("ALL");
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"stocks" | "pos" | "trades" | "rejected">("stocks");

  const rows = useMemo(() => mkt?.symbols ?? [], [mkt]);
  const stocks = rows.filter((r) => !r.index);
  const indexes = INDEX_ORDER.map((s) => rows.find((r) => r.symbol === s)).filter((r): r is Quote => !!r);
  const current = rows.find((r) => r.symbol === sel) ?? rows.find((r) => r.held) ?? stocks[0];
  const list = rows
    .filter((r) => (filter === "HELD" ? r.held : filter === "ALL" ? true : r.view === filter))
    .filter((r) => !q || r.symbol.includes(q.toUpperCase()));
  const ranked = [...stocks].sort((a, b) => b.score - a.score);
  const s = stats(trades, eq);
  const equity = snap?.equity ?? START;
  const ret = (equity / START - 1) * 100;
  const openPl = (snap?.positions ?? []).reduce((a, p) => a + p.unrealized_pl, 0);
  const boughtSyms = new Set([...trades.map((t) => t.symbol), ...(snap?.positions ?? []).map((p) => p.symbol)]);
  const newsRejects = [...decisions].filter((d) => d.status !== "APPROVED").sort((a, b) => b.at.localeCompare(a.at)).slice(0, 150);
  const seen = new Set(newsRejects.map((d) => d.symbol));
  const scanRejects = [...stocks].filter((r) => !boughtSyms.has(r.symbol) && !seen.has(r.symbol)).sort((a, b) => b.score - a.score);
  const rejectedCount = newsRejects.length + scanRejects.length;
  const candles = current ? (tf === "1D" ? mkt?.bars_5m[current.symbol] : mkt?.bars_1d[current.symbol]) ?? [] : [];

  return (
    <Shell title="Trading Desk" sub="Live market, model picks and our trades.">
      {/* 1. account */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Portfolio value" accent="lime" sub={`${arrow(ret)} ${pct(ret)} since $100,000`}><Glide value={equity} fmt={(v) => usd(v)} /></Kpi>
        <Kpi label="Cash available" accent="teal" sub={`${(((snap?.cash ?? START) / equity) * 100).toFixed(1)}% of portfolio`}><Glide value={snap?.cash ?? START} fmt={(v) => usd(v)} /></Kpi>
        <Kpi label="Open profit / loss" accent={openPl >= 0 ? "up" : "down"} tone={openPl >= 0 ? "up" : "down"} sub={`${snap?.positions.length ?? 0} open positions`}><Glide value={openPl} fmt={(v) => usd(v)} /></Kpi>
        <Kpi label="Completed trades" accent="lav" sub={`goal ${PILOT_TARGET} · win rate ${s.winRate === undefined ? "-" : `${s.winRate.toFixed(0)}%`}`}>{s.closed} / {PILOT_TARGET}</Kpi>
      </div>

      {/* 2. indexes */}
      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {indexes.map((r) => {
          const a = INDEX_ACCENT[r.symbol];
          return (
            <button key={r.symbol} onClick={() => setSel(r.symbol)} className="flex items-center justify-between gap-3 rounded-xl border border-edge px-4 py-3 text-left transition hover:border-[#34343c]" style={{ background: tint(a) }}>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-mute"><span className="h-1.5 w-1.5 rounded-full" style={{ background: ACCENT[a] }} />{r.name}<span className="font-mono normal-case tracking-normal text-dim">· {r.symbol} today</span></div>
                <div className={`mt-1 text-[16px] ${num}`}>{r.price.toFixed(2)}</div>
                <div className={`text-[11px] ${num} ${tone(r.change_pct)}`}>{arrow(r.change_pct)} {pct(r.change_pct)}</div>
              </div>
              <MiniSpark data={r.spark} up={(r.change_pct ?? 0) >= 0} w={88} h={36} />
            </button>
          );
        })}
      </div>

      {/* 3. watchlist | chart + outlook | model picks */}
      <div className="mt-3 grid gap-3 xl:h-[668px] xl:grid-cols-[288px_minmax(0,1fr)_272px]">
        <section className={`${card} flex max-h-[520px] min-h-0 flex-col xl:max-h-none`}>
          <div className="flex items-center gap-2 border-b border-edge p-3">
            <label className="flex flex-1 items-center gap-2 rounded-lg bg-[#1b1b20] px-2.5 py-1.5">
              <Search className="h-3.5 w-3.5 text-mute" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search symbol" aria-label="Search symbol" className="w-full bg-transparent text-[11px] outline-none placeholder:text-dim" />
            </label>
          </div>
          <div className="flex gap-1 border-b border-edge px-3 py-2">
            {([["ALL", "All", "lime"], ["HELD", "Held", "lav"], ["BULLISH", "▲ Bullish", "up"], ["BEARISH", "▼ Bearish", "down"]] as const).map(([f, label, a]) => (
              <button key={f} onClick={() => setFilter(f)} style={filter === f ? { background: `${ACCENT[a]}22`, color: ACCENT[a] } : undefined}
                className={`whitespace-nowrap rounded-md px-2 py-1 text-[10.5px] ${filter === f ? "font-medium" : "text-mute hover:text-ink"}`}>{label}</button>
            ))}
          </div>
          <div className="grid grid-cols-[1fr_60px_80px] gap-2 px-3 py-2 text-[9.5px] font-medium uppercase tracking-wider text-dim"><span>Symbol</span><span>Today</span><span className="text-right">Price</span></div>
          <div className="min-h-0 flex-1 overflow-auto">
            {list.map((r) => (
              <button key={r.symbol} onClick={() => setSel(r.symbol)}
                className={`grid w-full grid-cols-[1fr_60px_80px] items-center gap-2 border-t border-[#1b1b1f] px-3 py-2 text-left transition hover:bg-[#19191d] ${current?.symbol === r.symbol ? "bg-[#1c1c22] shadow-[inset_2px_0_0_#d6ee6f]" : ""}`}>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[12px] font-medium">{r.symbol}{r.held && <span className="rounded bg-[#221d3a] px-1 text-[9px] text-lav">held</span>}</div>
                  <div className="mt-0.5 h-1 w-14 overflow-hidden rounded-full bg-white/[0.06]"><span className="bar-grow block h-1 rounded-full" style={{ width: `${r.score}%`, background: viewColour(r.view) }} /></div>
                </div>
                <MiniSpark data={r.spark} up={(r.change_pct ?? 0) >= 0} w={60} h={22} />
                <div className={`text-right ${num}`}>
                  <div className="text-[11.5px]">{r.price.toFixed(2)}</div>
                  <div className={`text-[10px] ${tone(r.change_pct)}`}>{arrow(r.change_pct)} {Math.abs(r.change_pct ?? 0).toFixed(2)}%</div>
                </div>
              </button>
            ))}
            {!list.length && <div className="p-6 text-center text-[11px] text-mute">{mkt ? "No symbols match." : "Loading market scan…"}</div>}
          </div>
        </section>

        <section className="flex min-h-0 min-w-0 flex-col gap-3">
          <div className={`${card} min-h-0 flex-1 p-4`}>
            {current ? (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-baseline gap-3">
                      <span className="text-[19px] font-semibold">{current.symbol}</span>
                      <span className="text-[11px] text-mute">{current.name || "US equity"}</span>
                    </div>
                    <div className="mt-1 flex items-baseline gap-3">
                      <span className={`text-[25px] leading-8 ${num}`}><Glide value={current.price} fmt={(v) => v.toFixed(2)} /></span>
                      <span className={`text-[13px] ${num} ${tone(current.change_pct)}`}>
                        {arrow(current.change_pct)} {current.change !== null ? `${current.change >= 0 ? "+" : ""}${current.change.toFixed(2)}` : ""} ({pct(current.change_pct)})
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1 rounded-lg bg-[#1b1b20] p-1">
                    {(["1D", "1M"] as const).map((t) => (
                      <button key={t} onClick={() => setTf(t)} className={`rounded-md px-3 py-1 text-[11px] ${tf === t ? "bg-[#2a2a31] font-medium text-ink" : "text-mute"}`}>{t === "1D" ? "1 day" : "1 month"}</button>
                    ))}
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2 text-[10px]">
                  {[["Open", current.open?.toFixed(2), ""], ["High", current.high?.toFixed(2), "text-up"], ["Low", current.low?.toFixed(2), "text-down"], ["Volume", compact(current.volume), ""]].map(([k, v, c]) => (
                    <div key={k} className="rounded-lg bg-[#19191d] px-3 py-1.5">
                      <div className="text-dim">{k}</div>
                      <div className={`text-[11.5px] ${num} ${c}`}>{v ?? "-"}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-3"><CandleChart candles={candles} intraday={tf === "1D"} h={250} /></div>
              </>
            ) : <div className="grid h-full place-items-center text-[12px] text-mute">Loading market scan…</div>}
          </div>

          {current && (
            <div key={current.symbol} className="chip-in glow shrink-0 rounded-xl border border-edge p-4" style={{ background: tint(current.view === "BULLISH" ? "up" : current.view === "BEARISH" ? "down" : "amber") }}>
              <div className="flex items-center gap-4">
                <ScoreGauge score={current.score} size={84} />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] uppercase tracking-wider text-mute">Next 1-3 days</div>
                  <div className="text-[17px] font-semibold" style={{ color: viewColour(current.view) }}>
                    {current.view === "BULLISH" ? "▲ Likely up" : current.view === "BEARISH" ? "▼ Likely down" : "● No clear direction"}
                  </div>
                  <div className="mt-2 grid grid-cols-5 gap-2">
                    {FACTORS.map(([k, label]) => <FactorBar key={`${current.symbol}${k}`} label={label} v={current.parts[k]} />)}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {outlook(current).map((o, i) => (
                  <span key={`${current.symbol}${i}`} className="chip-in flex items-center gap-1.5 rounded-full bg-white/[0.04] px-2.5 py-1 text-[10.5px] text-mute" style={{ animationDelay: `${i * 80}ms` }}><Dot up={o.up} />{o.text}</span>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className={`${card} flex min-h-0 flex-col p-4`}>
          <SectionTitle title="Model picks" accent="lime" right={`${mkt?.articles_scanned ?? 0} articles`} />
          {([["Most bullish", ranked.slice(0, 6), "up"], ["Most bearish", ranked.slice(-4).reverse(), "down"]] as const).map(([title, xs, a]) => (
            <div key={title} className="mb-4">
              <div className="mb-1.5 text-[10px] font-medium uppercase tracking-wider" style={{ color: ACCENT[a] }}>{a === "up" ? "▲" : "▼"} {title}</div>
              {xs.map((r) => (
                <button key={r.symbol} onClick={() => setSel(r.symbol)} className="grid w-full grid-cols-[48px_1fr_28px] items-center gap-2 rounded-md px-1 py-1 text-left hover:bg-white/5">
                  <span className="text-[11.5px] font-medium">{r.symbol}</span>
                  <span className="h-1.5 rounded-full bg-[#24242a]"><span className="block h-1.5 rounded-full transition-all duration-700" style={{ width: `${r.score}%`, background: ACCENT[a] }} /></span>
                  <span className={`text-right text-[11px] ${num}`} style={{ color: ACCENT[a] }}>{r.score.toFixed(0)}</span>
                </button>
              ))}
            </div>
          ))}
        </section>
      </div>

      {/* 4. next trading window */}
      {!trades.length && (
        <div className="mt-3 flex items-center gap-3 rounded-full border border-[#4a3a17] px-4 py-2 text-[11.5px]" style={{ background: tint("amber", 0.14) }}>
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amberish opacity-70" /><span className="relative h-2 w-2 rounded-full bg-amberish" /></span>
          {snap?.market_open
            ? <span><b className="font-medium text-up">Market open</b> <span className="text-mute">· watching news every 2 min</span></span>
            : <span><b className="font-medium text-amberish">No trades yet</b> <span className="text-mute">· market closed · trading starts in</span> <b className="text-ink"><Countdown to={snap?.next_open} /></b></span>}
        </div>
      )}

      {/* 5. one window: all stocks, positions, trades */}
      <section className={`${card} mt-3 overflow-hidden`}>
        <Tabs value={tab} onChange={setTab} items={[["stocks", `All stocks (${rows.length})`, "lime"], ["pos", `Positions (${snap?.positions.length ?? 0})`, "teal"], ["trades", `Trades & orders (${trades.length})`, "lav"], ["rejected", `Analysed & rejected (${rejectedCount})`, "down"]]} />
        <div className="max-h-[440px] overflow-auto">
          {tab === "stocks" && (
            <table className="w-full text-[11.5px]">
              <thead className="sticky top-0 bg-card"><tr>
                <th className={th}>Symbol</th><th className={thR}>Price</th><th className={thR}>Change</th><th className={thR}>High</th><th className={thR}>Low</th>
                <th className={thR}>Volume</th><th className={thR}>5 days</th><th className={thR}>News</th><th className={th}>Outlook</th><th className={thR}>Score</th>
              </tr></thead>
              <tbody>
                {[...rows].sort((a, b) => b.score - a.score).map((r) => (
                  <tr key={r.symbol} onClick={() => setSel(r.symbol)} className={`cursor-pointer border-t border-[#1b1b1f] hover:bg-[#19191d] ${current?.symbol === r.symbol ? "bg-[#1c1c22]" : ""}`}>
                    <td className={`${td} font-medium`}>{r.symbol}{r.held && <span className="ml-2 rounded bg-[#221d3a] px-1 text-[9px] text-lav">held</span>}</td>
                    <td className={tdR}>{r.price.toFixed(2)}</td>
                    <td className={`${tdR} ${tone(r.change_pct)}`}>{arrow(r.change_pct)} {pct(r.change_pct)}</td>
                    <td className={`${tdR} text-mute`}>{r.high?.toFixed(2) ?? "-"}</td><td className={`${tdR} text-mute`}>{r.low?.toFixed(2) ?? "-"}</td>
                    <td className={`${tdR} text-mute`}>{compact(r.volume)}</td>
                    <td className={`${tdR} ${tone(r.ret5d)}`}>{pct(r.ret5d)}</td>
                    <td className={`${tdR} text-mute`}>{r.news_count || "-"}</td>
                    <td className={td} style={{ color: viewColour(r.view) }}>{r.view === "BULLISH" ? "▲" : r.view === "BEARISH" ? "▼" : "●"} {r.view.toLowerCase()}</td>
                    <td className={tdR}>{r.score.toFixed(0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {tab === "pos" && (
            <table className="w-full text-[11.5px]">
              <thead className="sticky top-0 bg-card"><tr>
                <th className={th}>Symbol</th><th className={thR}>Quantity</th><th className={thR}>Avg cost</th><th className={thR}>Price</th><th className={thR}>Value</th>
                <th className={thR}>Weight</th><th className={thR}>Profit / loss</th><th className={th}>Outlook</th>
              </tr></thead>
              <tbody>
                {(snap?.positions ?? []).map((p) => {
                  const m = rows.find((r) => r.symbol === p.symbol);
                  return (
                    <tr key={p.symbol} onClick={() => setSel(p.symbol)} className="cursor-pointer border-t border-[#1b1b1f] hover:bg-[#19191d]">
                      <td className={`${td} font-medium`}>{p.symbol}</td><td className={tdR}>{p.qty}</td><td className={tdR}>{usd(p.avg_entry)}</td>
                      <td className={tdR}>{usd(p.price)}</td><td className={tdR}>{usd(p.market_value)}</td><td className={tdR}>{p.weight_pct.toFixed(1)}%</td>
                      <td className={`${tdR} ${tone(p.unrealized_pl)}`}>{arrow(p.unrealized_pl)} {usd(p.unrealized_pl)} ({pct(p.unrealized_pct)})</td>
                      <td className={td} style={{ color: m ? viewColour(m.view) : undefined }}>{m ? `${m.view.toLowerCase()} · ${m.score.toFixed(0)}` : "-"}</td>
                    </tr>
                  );
                })}
                {!snap?.positions.length && <tr><td colSpan={8} className="px-4 py-8 text-center text-mute">No open positions yet.</td></tr>}
              </tbody>
            </table>
          )}
          {tab === "rejected" && (
            <table className="w-full text-[11.5px]">
              <thead className="sticky top-0 bg-card"><tr>
                <th className={th}>Checked</th><th className={th}>Symbol</th><th className={th}>Stage</th><th className={thR}>Score</th><th className={th}>Why it was not bought</th><th className={th}>News</th>
              </tr></thead>
              <tbody>
                {newsRejects.map((d, i) => (
                  <tr key={`d${i}`} className="border-t border-[#1b1b1f] align-top hover:bg-[#19191d]">
                    <td className={`${td} whitespace-nowrap text-mute`}>{ist(d.at)}</td>
                    <td className={`${td} font-medium`}>{d.symbol}</td>
                    <td className={td}><span className="rounded bg-downbg px-1.5 py-0.5 text-[10px] text-down">Risk check</span></td>
                    <td className={tdR}>{d.score?.toFixed(1) ?? "-"}</td>
                    <td className={td}>{d.reasons.map(nice).join(" · ")}</td>
                    <td className={`${td} max-w-xs`}>{d.url ? <a href={d.url} target="_blank" rel="noreferrer" className="text-lime hover:underline">{d.headline ?? "source"}</a> : "-"}</td>
                  </tr>
                ))}
                {scanRejects.map((r) => (
                  <tr key={r.symbol} onClick={() => setSel(r.symbol)} className="cursor-pointer border-t border-[#1b1b1f] align-top hover:bg-[#19191d]">
                    <td className={`${td} whitespace-nowrap text-mute`}>{ist(mkt?.as_of)}</td>
                    <td className={`${td} font-medium`}>{r.symbol}</td>
                    <td className={td}><span className="rounded bg-[#26262c] px-1.5 py-0.5 text-[10px] text-mute">Market scan</span></td>
                    <td className={tdR} style={{ color: viewColour(r.view) }}>{r.score.toFixed(0)}</td>
                    <td className={`${td} text-mute`}>{scanReason(r)}</td>
                    <td className={`${td} max-w-xs`}>{r.news[0] ? <a href={r.news[0].url} target="_blank" rel="noreferrer" className="text-lime hover:underline">{r.news[0].headline}</a> : "-"}</td>
                  </tr>
                ))}
                {!rejectedCount && <tr><td colSpan={6} className="px-4 py-8 text-center text-mute">Nothing analysed yet.</td></tr>}
              </tbody>
            </table>
          )}
          {tab === "trades" && (
            <table className="w-full text-[11.5px]">
              <thead className="sticky top-0 bg-card"><tr>
                <th className={th}>Time (IST)</th><th className={th}>Symbol</th><th className={th}>Status</th><th className={thR}>Qty</th><th className={thR}>Bought</th>
                <th className={thR}>Sold</th><th className={thR}>Profit / loss</th><th className={th}>Why it was bought</th>
              </tr></thead>
              <tbody>
                {[...trades].sort((a, b) => b.decided_at.localeCompare(a.decided_at)).map((t) => (
                  <tr key={t.id} className="border-t border-[#1b1b1f] align-top hover:bg-[#19191d]">
                    <td className={`${td} whitespace-nowrap text-mute`}>{ist(t.decided_at)}</td>
                    <td className={`${td} font-medium`}>{t.symbol}</td><td className={td}><Status s={t.status} /></td>
                    <td className={tdR}>{t.qty}</td><td className={tdR}>{usd(t.entry_price)}</td><td className={tdR}>{usd(t.exit_price)}</td>
                    <td className={`${tdR} ${tone(t.pnl)}`}>{t.pnl === undefined ? "-" : `${arrow(t.pnl)} ${usd(t.pnl)} (${pct(t.pnl_pct)})`}</td>
                    <td className={`${td} max-w-md`}>
                      <div>{t.reason}{t.exit_reason ? <span className="text-mute"> · sold: {nice(t.exit_reason)}</span> : null}</div>
                      <a href={t.news.url} target="_blank" rel="noreferrer" className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-lime hover:underline"><ExternalLink className="h-3 w-3" />{t.news.headline}</a>
                    </td>
                  </tr>
                ))}
                {!trades.length && <tr><td colSpan={8} className="px-4 py-8 text-center text-mute">No trades yet. The first chance is the US open at 8 pm IST.</td></tr>}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </Shell>
  );
}
