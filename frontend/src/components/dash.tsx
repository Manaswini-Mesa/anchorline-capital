"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Anchor, ShieldCheck } from "lucide-react";
import { useMarket, useNow, useSnapshot, type Tick } from "@/lib/data";

/** Accent palette: each card gets one colour so the screen reads at a glance. */
export const ACCENT = {
  lime: "#d6ee6f",
  lav: "#a99fe8",
  teal: "#5ad1c4",
  amber: "#f2b84b",
  pink: "#f28fb0",
  sky: "#6cb8ff",
  up: "#0ecb81",
  down: "#f6465d",
} as const;
export type Accent = keyof typeof ACCENT;

export const tint = (a: Accent, strength = 0.16) => {
  const h = ACCENT[a];
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  return `linear-gradient(135deg, rgba(${r},${g},${b},${strength}) 0%, rgba(20,20,22,1) 62%)`;
};

const NAV: { href: string; label: string; accent: Accent }[] = [
  { href: "/", label: "Trading Desk", accent: "lime" },
  { href: "/head", label: "Investment Head", accent: "lav" },
  { href: "/family", label: "Family view", accent: "teal" },
  { href: "/owner", label: "Owner summary", accent: "amber" },
];

function TickerTape({ ticks }: { ticks: Tick[] }) {
  if (!ticks.length) return <div className="h-9 bg-[#0a0a0a]" />;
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
    <div className="group relative h-9 overflow-hidden bg-[#0a0a0a]">
      <div className="marquee flex h-full w-max items-center group-hover:[animation-play-state:paused]">{row("a")}{row("b")}</div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#0a0a0a]" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#0a0a0a]" />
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
  const { data: snap } = useSnapshot();
  const { data: mkt } = useMarket();
  const ticks: Tick[] = mkt?.symbols.length ? mkt.symbols.map((r) => ({ symbol: r.symbol, price: r.price, change_pct: r.change_pct })) : snap?.tape ?? [];
  const now = useNow(1000);
  const syncAge = snap && now ? Math.max(0, Math.floor((now - new Date(snap.as_of).getTime()) / 1000)) : null;
  const live = syncAge !== null && syncAge < (snap?.market_open ? 600 : 3900);
  const clock = (tz: string) =>
    now ? new Date(now).toLocaleTimeString("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit" }) : "--:--";
  const ago = syncAge === null ? "-" : syncAge < 90 ? `${syncAge}s` : syncAge < 5400 ? `${Math.floor(syncAge / 60)}m` : `${Math.floor(syncAge / 3600)}h`;
  const accent = NAV.find((n) => n.href === path)?.accent ?? "lime";

  return (
    <div className="min-h-screen bg-desk font-public text-[13px] text-ink">
      <TickerTape ticks={ticks} />
      <div className="h-[3px] bg-gradient-to-r from-[#d6ee6f] via-[#5ad1c4] via-50% to-[#a99fe8]" />
      <header className="sticky top-0 z-20 border-b border-edge bg-desk/90 backdrop-blur">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2.5 md:px-6">
          <Link href="/" className="flex items-center gap-2 font-poppins text-[15px] font-medium">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-[#d6ee6f] to-[#5ad1c4] text-[#161616]"><Anchor className="h-4 w-4" /></span>
            Anchorline
          </Link>
          <nav aria-label="Main" className="flex gap-1 rounded-full bg-[#141416] p-1">
            {NAV.map(({ href, label, accent: a }) => (
              <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
                style={path === href ? { background: ACCENT[a] } : undefined}
                className={`rounded-full px-3.5 py-1.5 text-[12.5px] transition ${path === href ? "font-medium text-[#161616]" : "text-mute hover:text-ink"}`}>{label}</Link>
            ))}
          </nav>
          <div className="ml-auto flex flex-wrap items-center gap-2 font-mono text-[11.5px]">
            <span className="flex items-center gap-1.5 rounded-full bg-[#1f2a12] px-3 py-1.5 text-lime"><ShieldCheck className="h-3.5 w-3.5" /><span className="font-public">PAPER TRADING ONLY</span></span>
            <span className="rounded-full bg-[#141416] px-3 py-1.5"><span className="text-[#f2b84b]">IST</span> {clock("Asia/Kolkata")} · <span className="text-[#6cb8ff]">NY</span> {clock("America/New_York")}</span>
            <span className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 ${snap?.market_open ? "bg-upbg text-up" : "bg-downbg text-down"}`}>
              <span className={`h-2 w-2 rounded-full ${snap?.market_open ? "animate-pulse bg-up" : "bg-down"}`} />
              {snap?.market_open ? "MARKET OPEN · closes in" : "MARKET CLOSED · opens in"} <Countdown target={snap?.market_open ? snap?.next_close : snap?.next_open} now={now} />
            </span>
            <span className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 ${live ? "bg-[#221d3a] text-lav" : "bg-[#433010] text-amberish"}`}>
              <span className="relative flex h-2 w-2">
                {live && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lav opacity-75" />}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${live ? "bg-lav" : "bg-amberish"}`} />
              </span>
              {live ? "LIVE" : "STALE"} · {ago} ago
            </span>
            {snap?.kill_switch && <span className="rounded-full bg-[#4a1f19] px-3 py-1.5 text-down">KILL SWITCH</span>}
          </div>
        </div>
      </header>
      <main id="main" className="px-4 pb-10 pt-5 md:px-6">
        <div className="mb-4">
          <h1 className="w-fit bg-clip-text font-poppins text-3xl font-medium tracking-tight text-transparent"
            style={{ backgroundImage: `linear-gradient(90deg, #ecece8 0%, ${ACCENT[accent]} 100%)` }}>{title}</h1>
          <p className="mt-0.5 text-mute">{sub}</p>
        </div>
        {children}
        <p className="mt-4 text-[10.5px] text-dim">Pilot 14-18 Dec 2026 · Alpaca paper account, no real money · updates every 2 min in US market hours · not investment advice</p>
      </main>
    </div>
  );
}

export function Panel({ title, children, right, className = "", accent = "lime" }: { title: string; children: React.ReactNode; right?: React.ReactNode; className?: string; accent?: Accent }) {
  return (
    <section className={`rounded-xl border border-edge bg-card p-4 ${className}`} style={{ borderTop: `2px solid ${ACCENT[accent]}` }}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-poppins text-[14px] font-medium" style={{ color: ACCENT[accent] }}>{title}</h2>
        {right && <div className="font-mono text-[11px] text-mute">{right}</div>}
      </div>
      {children}
    </section>
  );
}

export function Kpi({ label, children, sub, accent = "lime", tone }: { label: string; children: React.ReactNode; sub?: React.ReactNode; accent?: Accent; tone?: "up" | "down" }) {
  return (
    <div className="rounded-xl border border-edge p-4" style={{ background: tint(accent) }}>
      <div className="text-[11px] font-medium uppercase tracking-widest" style={{ color: ACCENT[accent] }}>{label}</div>
      <div className={`mt-1.5 font-mono text-2xl tabular-nums ${tone === "up" ? "text-up" : tone === "down" ? "text-down" : ""}`}>{children}</div>
      {sub && <div className="mt-0.5 text-[11px] text-mute">{sub}</div>}
    </div>
  );
}

export function Status({ s }: { s: string }) {
  const c: Record<string, string> = {
    open: "bg-[#0f2a28] text-[#5ad1c4]", closed: "bg-[#221d3a] text-lav", pending_entry: "bg-[#433010] text-amberish",
    pending_exit: "bg-[#433010] text-amberish", entry_failed: "bg-downbg text-down",
  };
  return <span className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${c[s] ?? "bg-[#333331] text-mute"}`}>{s.replace("_", " ")}</span>;
}
