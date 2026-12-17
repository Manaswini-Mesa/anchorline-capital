"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Anchor } from "lucide-react";
import { useMarket, useNow, useSnapshot, type Tick } from "@/lib/data";

/**
 * Design rules (keep the screen calm):
 *  - one text font (Public Sans) and one number font (IBM Plex Mono, tabular)
 *  - type scale: 24 page title · 14 section title · 13 body · 11 labels
 *  - cards: radius 12, padding 16, gap 12, one hairline border
 *  - colour carries meaning: green up, red down, one accent dot per section
 */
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

export const tint = (a: Accent, strength = 0.1) => {
  const h = ACCENT[a];
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  return `linear-gradient(160deg, rgba(${r},${g},${b},${strength}) 0%, rgba(20,20,22,1) 55%)`;
};

const NAV: { href: string; label: string; accent: Accent }[] = [
  { href: "/", label: "Trading Desk", accent: "lime" },
  { href: "/head", label: "Investment Head", accent: "lav" },
  { href: "/family", label: "Family view", accent: "teal" },
  { href: "/owner", label: "Owner summary", accent: "amber" },
];

function TickerTape({ ticks }: { ticks: Tick[] }) {
  if (!ticks.length) return <div className="h-8 bg-[#0a0a0b]" />;
  const row = (k: string) => (
    <div key={k} className="flex shrink-0 items-center">
      {ticks.map((t) => {
        const up = (t.change_pct ?? 0) >= 0;
        return (
          <span key={`${k}${t.symbol}`} className="flex items-center gap-2 px-4 font-mono text-[12px] tabular-nums">
            <span className="font-medium text-ink">{t.symbol}</span>
            <span className="text-mute">{t.price.toFixed(2)}</span>
            <span className={up ? "text-up" : "text-down"}>{up ? "▲" : "▼"} {t.change_pct === null ? "-" : `${Math.abs(t.change_pct).toFixed(2)}%`}</span>
          </span>
        );
      })}
    </div>
  );
  return (
    <div className="group relative h-8 overflow-hidden border-b border-edge bg-[#0a0a0b]">
      <div className="marquee flex h-full w-max items-center group-hover:[animation-play-state:paused]">{row("a")}{row("b")}</div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-[#0a0a0b]" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-[#0a0a0b]" />
    </div>
  );
}

function countdown(target: string | undefined, now: number | null) {
  if (!target || now === null) return "--:--:--";
  const s = Math.max(0, Math.floor((new Date(target).getTime() - now) / 1000));
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}

export function Shell({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  const path = usePathname();
  const { data: snap } = useSnapshot();
  const { data: mkt } = useMarket();
  const ticks: Tick[] = mkt?.symbols.length ? mkt.symbols.map((r) => ({ symbol: r.symbol, price: r.price, change_pct: r.change_pct })) : snap?.tape ?? [];
  const now = useNow(1000);
  const syncAge = snap && now ? Math.max(0, Math.floor((now - new Date(snap.as_of).getTime()) / 1000)) : null;
  const live = syncAge !== null && syncAge < (snap?.market_open ? 600 : 3900);
  const ist = now ? new Date(now).toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" }) : "--:--";
  const open = !!snap?.market_open;

  return (
    <div className="min-h-screen bg-desk font-public text-[13px] leading-5 text-ink antialiased">
      <TickerTape ticks={ticks} />
      <header className="sticky top-0 z-20 border-b border-edge bg-desk/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-6 px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2 text-[15px] font-semibold tracking-tight">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-lime text-[#161616]"><Anchor className="h-4 w-4" /></span>
            Anchorline
          </Link>
          <nav aria-label="Main" className="flex h-full items-stretch gap-1 overflow-x-auto">
            {NAV.map(({ href, label, accent }) => {
              const on = path === href;
              return (
                <Link key={href} href={href} aria-current={on ? "page" : undefined}
                  className={`flex items-center whitespace-nowrap border-b-2 px-3 text-[13px] transition ${on ? "font-medium text-ink" : "border-transparent text-mute hover:text-ink"}`}
                  style={on ? { borderColor: ACCENT[accent] } : undefined}>{label}</Link>
              );
            })}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-4 text-[12px]">
            <span className="hidden items-center gap-1.5 text-lime lg:flex"><span className="h-1.5 w-1.5 rounded-full bg-lime" />PAPER TRADING ONLY</span>
            <span className="hidden font-mono tabular-nums text-mute md:inline">{ist} IST</span>
            <span className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono tabular-nums ${open ? "bg-upbg text-up" : "bg-[#1b1b1f] text-mute"}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${open ? "animate-pulse bg-up" : "bg-down"}`} />
              {open ? "Open · closes" : "Closed · opens"} {countdown(open ? snap?.next_close : snap?.next_open, now)}
            </span>
            <span className={`flex items-center gap-1.5 ${live ? "text-lav" : "text-amberish"}`} title={snap ? `Last update ${snap.as_of}` : ""}>
              <span className="relative flex h-1.5 w-1.5">
                {live && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lav opacity-75" />}
                <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${live ? "bg-lav" : "bg-amberish"}`} />
              </span>
              {live ? "Live" : "Stale"}
            </span>
            {snap?.kill_switch && <span className="rounded-md bg-downbg px-2 py-1 text-down">Kill switch on</span>}
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-[1400px] px-6 pb-10 pt-6">
        <div className="mb-5">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-mute">{sub}</p>
        </div>
        {children}
        <p className="mt-6 text-[11px] text-dim">Pilot 14-18 Dec 2026 · Alpaca paper account, no real money · updates every 2 minutes in US market hours · not investment advice</p>
      </main>
    </div>
  );
}

export function SectionTitle({ title, accent = "lime", right }: { title: string; accent?: Accent; right?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-[14px] font-semibold"><span className="h-2 w-2 rounded-full" style={{ background: ACCENT[accent] }} />{title}</h2>
      {right && <div className="text-[11px] text-mute">{right}</div>}
    </div>
  );
}

export function Panel({ title, children, right, className = "", accent = "lime" }: { title: string; children: React.ReactNode; right?: React.ReactNode; className?: string; accent?: Accent }) {
  return (
    <section className={`rounded-xl border border-edge bg-card p-4 ${className}`}>
      <SectionTitle title={title} accent={accent} right={right} />
      {children}
    </section>
  );
}

export function Kpi({ label, children, sub, accent = "lime", tone }: { label: string; children: React.ReactNode; sub?: React.ReactNode; accent?: Accent; tone?: "up" | "down" }) {
  return (
    <div className="min-w-0 rounded-xl border border-edge p-4" style={{ background: tint(accent) }}>
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-mute">
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: ACCENT[accent] }} />{label}
      </div>
      <div className={`mt-2 truncate font-mono text-[22px] leading-7 tabular-nums ${tone === "up" ? "text-up" : tone === "down" ? "text-down" : ""}`}>{children}</div>
      {sub && <div className="mt-1 truncate text-[11px] text-mute">{sub}</div>}
    </div>
  );
}

export function Status({ s }: { s: string }) {
  const c: Record<string, string> = {
    open: "bg-[#0f2a28] text-[#5ad1c4]", closed: "bg-[#221d3a] text-lav", pending_entry: "bg-[#433010] text-amberish",
    pending_exit: "bg-[#433010] text-amberish", entry_failed: "bg-downbg text-down",
  };
  return <span className={`inline-block rounded px-1.5 py-0.5 text-[10.5px] font-medium capitalize ${c[s] ?? "bg-[#333331] text-mute"}`}>{s.replace("_", " ")}</span>;
}
