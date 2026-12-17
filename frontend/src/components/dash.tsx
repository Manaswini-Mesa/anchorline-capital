"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Anchor, ShieldCheck } from "lucide-react";
import { useDecisions, useMarket, useNow, useSnapshot, type Tick } from "@/lib/data";

const NAV = [
  { href: "/", label: "Trading Desk" },
  { href: "/head", label: "Investment Head" },
  { href: "/family", label: "Family view" },
  { href: "/owner", label: "Owner summary" },
];

function TickerTape({ ticks }: { ticks: Tick[] }) {
  if (!ticks.length) return <div className="h-9 border-b border-line bg-[#0a0a0a]" />;
  const row = (k: string) => (
    <div key={k} className="flex shrink-0 items-center">
      {ticks.map((t) => {
        const up = (t.change_pct ?? 0) >= 0;
        return (
          <span key={`${k}${t.symbol}`} className="flex items-center gap-2 border-r border-[#1f1f24] px-4 font-mono text-[12.5px]">
            <b className="text-ink">{t.symbol}</b>
            <span key={t.price} className={`text-ink ${up ? "flash-up" : "flash-down"}`}>{t.price.toFixed(2)}</span>
            <span className={`rounded px-1.5 py-0.5 text-[11px] ${up ? "bg-upbg text-up" : "bg-downbg text-down"}`}>{up ? "▲" : "▼"} {t.change_pct === null ? "-" : `${Math.abs(t.change_pct).toFixed(2)}%`}</span>
          </span>
        );
      })}
    </div>
  );
  return (
    <div className="group relative h-9 overflow-hidden border-b border-line bg-[#0a0a0a]">
      <div className="marquee flex h-full w-max items-center group-hover:[animation-play-state:paused]">{row("a")}{row("b")}</div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#0a0a0a]" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#0a0a0a]" />
    </div>
  );
}

function NewsCrawl() {
  const { data: dec = [] } = useDecisions();
  const items = dec.filter((d) => d.headline).slice(-25).reverse();
  if (!items.length) return null;
  return (
    <div className="relative h-8 overflow-hidden border-b border-line bg-[#121212]">
      <div className="absolute inset-y-0 left-0 z-10 flex items-center bg-lime px-3 font-mono text-[11px] font-semibold text-[#161616]">NEWSWIRE</div>
      <div className="marquee-slow flex h-full w-max items-center pl-28">
        {[0, 1].map((k) => (
          <div key={k} className="flex shrink-0 items-center">
            {items.map((d, i) => (
              <a key={`${k}-${i}`} href={d.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-6 text-[12px] hover:text-lime">
                <span className={`rounded px-1.5 font-mono text-[10px] ${d.status === "APPROVED" ? "bg-lime text-[#161616]" : "bg-[#333331] text-mute"}`}>{d.symbol}</span>
                <span className="text-mute">{d.headline}</span>
              </a>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function Countdown({ target, now }: { target?: string; now: number | null }) {
  if (!target || now === null) return <span className="font-mono">--:--:--</span>;
  const s = Math.max(0, Math.floor((new Date(target).getTime() - now) / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return <span className="font-mono tabular-nums">{String(h).padStart(2, "0")}:{String(m).padStart(2, "0")}:{String(sec).padStart(2, "0")}</span>;
}

export function Shell({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  const path = usePathname();
  const { data: snap, isFetching } = useSnapshot();
  const { data: mkt } = useMarket();
  const ticks: Tick[] = mkt?.symbols.length ? mkt.symbols.map((r) => ({ symbol: r.symbol, price: r.price, change_pct: r.change_pct })) : snap?.tape ?? [];
  const now = useNow(1000);
  const syncAge = snap && now ? Math.max(0, Math.floor((now - new Date(snap.as_of).getTime()) / 1000)) : null;
  const live = syncAge !== null && syncAge < (snap?.market_open ? 600 : 3900);
  const clock = (tz: string) =>
    now ? new Date(now).toLocaleTimeString("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "--:--:--";
  const ago = syncAge === null ? "-" : syncAge < 90 ? `${syncAge}s` : syncAge < 5400 ? `${Math.floor(syncAge / 60)}m` : `${Math.floor(syncAge / 3600)}h`;

  return (
    <div className="min-h-screen bg-desk font-public text-[13px] text-ink">
      <TickerTape ticks={ticks} />
      <header className="sticky top-0 z-20 border-b border-edge bg-desk/90 backdrop-blur">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2.5 md:px-6">
          <Link href="/" className="flex items-center gap-2 font-poppins text-[15px] font-medium">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-lime text-[#161616]"><Anchor className="h-4 w-4" /></span>
            Anchorline <span className="font-mono text-[11px] text-mute">TERMINAL</span>
          </Link>
          <nav aria-label="Main" className="flex gap-1 rounded-full bg-panel p-1">
            {NAV.map(({ href, label }) => (
              <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
                className={`rounded-full px-3.5 py-1.5 text-[12.5px] transition ${path === href ? "bg-lime font-medium text-[#161616]" : "text-mute hover:text-ink"}`}>{label}</Link>
            ))}
          </nav>
          <div className="ml-auto flex flex-wrap items-center gap-2 font-mono text-[11.5px]">
            <span className="flex items-center gap-1.5 rounded-full bg-panel px-3 py-1.5"><ShieldCheck className="h-3.5 w-3.5 text-lime" /><span className="font-public">PAPER TRADING ONLY</span></span>
            <span className="rounded-full bg-panel px-3 py-1.5">IST {clock("Asia/Kolkata")}</span>
            <span className="rounded-full bg-panel px-3 py-1.5">NY {clock("America/New_York")}</span>
            <span className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 ${snap?.market_open ? "bg-upbg text-up" : "bg-panel text-mute"}`}>
              <span className={`h-2 w-2 rounded-full ${snap?.market_open ? "animate-pulse bg-up" : "bg-dim"}`} />
              {snap?.market_open ? "OPEN · closes in" : "CLOSED · opens in"} <Countdown target={snap?.market_open ? snap?.next_close : snap?.next_open} now={now} />
            </span>
            <span className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 ${live ? "bg-panel" : "bg-[#433010] text-amberish"}`}>
              <span className={`relative flex h-2 w-2`}>
                {live && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime opacity-75" />}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${live ? "bg-lime" : "bg-amberish"}`} />
              </span>
              {live ? "LIVE" : "STALE"} · synced {ago} ago{isFetching ? " ⟳" : ""}
            </span>
            {snap?.kill_switch && <span className="rounded-full bg-[#4a1f19] px-3 py-1.5 text-neg">KILL SWITCH</span>}
          </div>
        </div>
      </header>
      <NewsCrawl />
      <main id="main" className="px-4 pb-10 pt-5 md:px-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="font-poppins text-3xl font-medium tracking-tight">{title}</h1>
            <p className="mt-0.5 text-mute">{sub}</p>
          </div>
          <p className="max-w-md text-right text-[11px] text-dim">Pilot 14-18 Dec 2026 · Alpaca paper account, no real money · updates every 2 min in US market hours · not investment advice</p>
        </div>
        {children}
      </main>
    </div>
  );
}

export function Panel({ title, children, right, className = "" }: { title: string; children: React.ReactNode; right?: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-edge bg-card p-4 ${className}`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-poppins text-[14px] font-medium"><span className="h-1.5 w-1.5 rounded-full bg-lime" />{title}</h2>
        {right && <div className="font-mono text-[11px] text-mute">{right}</div>}
      </div>
      {children}
    </section>
  );
}

export function Kpi({ label, children, sub, chart, tone }: { label: string; children: React.ReactNode; sub?: React.ReactNode; chart?: React.ReactNode; tone?: "up" | "down" }) {
  return (
    <div className="flex flex-col rounded-xl border border-edge bg-card p-4">
      <div className="text-[11px] uppercase tracking-widest text-mute">{label}</div>
      <div className={`mt-1.5 font-mono text-2xl tabular-nums ${tone === "up" ? "text-up" : tone === "down" ? "text-down" : ""}`}>{children}</div>
      {sub && <div className="mt-0.5 text-[11px] text-mute">{sub}</div>}
      {chart && <div className="mt-auto pt-2">{chart}</div>}
    </div>
  );
}

export function Status({ s }: { s: string }) {
  const c: Record<string, string> = {
    open: "bg-lav text-[#161616]", closed: "bg-lime text-[#161616]", pending_entry: "bg-[#433010] text-amberish",
    pending_exit: "bg-[#433010] text-amberish", entry_failed: "bg-[#4a1f19] text-neg",
  };
  return <span className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${c[s] ?? "bg-[#333331] text-mute"}`}>{s.replace("_", " ")}</span>;
}
