"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, Anchor, Briefcase, Home, ShieldCheck, Users } from "lucide-react";
import { ist, useNow, useRuns, useSnapshot } from "@/lib/data";

const NAV = [
  { href: "/", label: "Investment Head", icon: Home },
  { href: "/family", label: "Family view", icon: Users },
  { href: "/owner", label: "Owner summary", icon: Briefcase },
];

const TITLES: Record<string, [string, string]> = {
  "/": ["Investment Head", "Every trade, its reason, and what the system costs to run."],
  "/family": ["Family view", "One family's share of the pilot portfolio."],
  "/owner": ["Owner summary", "How the pilot is doing, in one place."],
};

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { data: snap } = useSnapshot();
  const { data: runs } = useRuns();
  const last = runs?.at(-1);
  const now = useNow();
  const stale = !last || (now !== null && now - new Date(last.started_at).getTime() > 30 * 60_000);
  const [title, sub] = TITLES[path] ?? TITLES["/"];
  return (
    <div className="flex min-h-screen bg-app font-public text-[14px] text-ink">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col px-3 py-4 md:flex">
        <div className="mb-5 flex items-center justify-between px-2">
          <Link href="/" className="flex items-center gap-2 font-poppins text-[15px] font-medium">
            <span className="grid h-6 w-6 place-items-center rounded-md bg-lime text-[#161616]"><Anchor className="h-4 w-4" /></span>
            Anchorline
          </Link>
          <span className="text-xs text-mute">Paper</span>
        </div>
        <nav aria-label="Main" className="space-y-1">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
              className={`flex items-center gap-3 rounded-full px-4 py-2.5 transition ${path === href ? "bg-lime font-medium text-[#161616]" : "text-ink hover:bg-sheet"}`}>
              <Icon className="h-4 w-4" />{label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto space-y-2 px-2 text-xs leading-relaxed text-mute">
          <p>Autonomous news-driven pilot, 14-18 Dec 2026. Alpaca paper account only: no real money.</p>
          <p>Learning exercise, not investment advice.</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col p-2 md:pl-0">
        <div className="flex-1 rounded-3xl bg-panel">
          <div className="flex flex-wrap items-center gap-2 px-5 pt-4 md:px-8">
            <nav className="flex gap-1 md:hidden">
              {NAV.map(({ href, label }) => (
                <Link key={href} href={href} className={`rounded-full px-3 py-1.5 text-xs ${path === href ? "bg-lime text-[#161616]" : "bg-sheet"}`}>{label}</Link>
              ))}
            </nav>
            <div className="ml-auto flex flex-wrap items-center gap-2 text-xs">
              <span className="flex items-center gap-1.5 rounded-full bg-sheet px-3 py-1.5"><ShieldCheck className="h-3.5 w-3.5 text-lime" />PAPER TRADING ONLY</span>
              <span className="flex items-center gap-1.5 rounded-full bg-sheet px-3 py-1.5">
                <span className={`h-2 w-2 rounded-full ${snap?.market_open ? "bg-pos" : "bg-dim"}`} />US market {snap?.market_open ? "OPEN" : "CLOSED"}
              </span>
              <span className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 ${stale ? "bg-[#433010] text-amberish" : "bg-sheet"}`}>
                <Activity className="h-3.5 w-3.5" />worker {last ? `ran ${ist(last.started_at)}` : "not run yet"}
              </span>
              {snap?.kill_switch && <span className="rounded-full bg-[#4a1f19] px-3 py-1.5 text-neg">KILL SWITCH ON</span>}
            </div>
          </div>
          <main id="main" className="px-5 pb-10 pt-4 md:px-8">
            <h1 className="font-poppins text-4xl font-medium tracking-tight">{title}</h1>
            <p className="mt-1 text-mute">{sub}</p>
            <div className="mt-6">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}

export function Kpi({ label, value, sub, tone, badge }: { label: string; value: string; sub?: string; tone?: "up" | "down"; badge?: string }) {
  return (
    <div className="rounded-3xl bg-sheet p-5">
      <div className="font-poppins text-[15px] font-medium">{label}</div>
      <div className="mt-3 flex items-end gap-2">
        <div className={`font-poppins text-3xl font-medium tabular-nums ${tone === "up" ? "text-pos" : tone === "down" ? "text-neg" : ""}`}>{value}</div>
        {badge && <span className="mb-1 rounded-full bg-lime px-2 py-0.5 text-[11px] font-medium text-[#161616]">{badge}</span>}
      </div>
      {sub && <div className="mt-1 text-xs text-mute">{sub}</div>}
    </div>
  );
}

export function Panel({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-sheet p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-poppins text-[17px] font-medium">{title}</h2>
        {right}
      </div>
      {children}
    </section>
  );
}

export function EquityChart({ data, scale = 1 }: { data: { t: string; equity: number }[]; scale?: number }) {
  const pts = data.map((d) => ({ t: d.t, v: +(d.equity * scale).toFixed(2) }));
  if (pts.length < 2) return <Empty text="The chart fills in as the worker records the portfolio during market hours." />;
  const lo = Math.min(...pts.map((p) => p.v)), hi = Math.max(...pts.map((p) => p.v)), pad = Math.max((hi - lo) * 0.15, hi * 0.002);
  return (
    <div className="h-64">
      <ResponsiveContainer>
        <AreaChart data={pts}>
          <defs>
            <linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#d6ee6f" stopOpacity={0.35} /><stop offset="100%" stopColor="#d6ee6f" stopOpacity={0} /></linearGradient>
          </defs>
          <CartesianGrid stroke="#323232" vertical={false} />
          <XAxis dataKey="t" tickFormatter={(t) => new Date(t).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} stroke="#85857f" fontSize={11} minTickGap={40} />
          <YAxis domain={[lo - pad, hi + pad]} tickFormatter={(v) => `$${(v / 1000).toFixed(1)}k`} stroke="#85857f" fontSize={11} width={56} />
          <Tooltip contentStyle={{ background: "#161616", border: "1px solid #323232", borderRadius: 16 }}
            labelFormatter={(t) => ist(String(t))} formatter={(v) => [`$${Number(v).toLocaleString("en-US", { minimumFractionDigits: 2 })}`, "Value"]} />
          <Area type="monotone" dataKey="v" stroke="#d6ee6f" strokeWidth={2} fill="url(#g)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Empty({ text }: { text: string }) {
  return <div className="rounded-2xl bg-[#1c1c1c] px-4 py-8 text-center text-sm text-mute">{text}</div>;
}

export function Status({ s }: { s: string }) {
  const c: Record<string, string> = {
    open: "bg-lav text-[#161616]", closed: "bg-lime text-[#161616]", pending_entry: "bg-[#433010] text-amberish",
    pending_exit: "bg-[#433010] text-amberish", entry_failed: "bg-[#4a1f19] text-neg",
  };
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${c[s] ?? "bg-[#333331] text-mute"}`}>{s.replace("_", " ")}</span>;
}
