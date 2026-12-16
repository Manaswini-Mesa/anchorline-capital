"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, Anchor, ShieldCheck } from "lucide-react";
import { ist, useNow, useRuns, useSnapshot } from "@/lib/data";

const NAV = [
  { href: "/", label: "Investment Head" },
  { href: "/family", label: "Family view" },
  { href: "/owner", label: "Owner summary" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { data: snap } = useSnapshot();
  const { data: runs } = useRuns();
  const last = runs?.at(-1);
  const now = useNow();
  const stale = !last || (now !== null && now - new Date(last.started_at).getTime() > 30 * 60_000);
  return (
    <div className="min-h-screen bg-[#060a1c] text-slate-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(124,58,237,0.22),transparent_45%),radial-gradient(ellipse_at_bottom_right,rgba(6,182,212,0.12),transparent_45%)]" />
      <header className="relative border-b border-white/10 bg-[#0a1030]/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-5 py-3">
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-violet-500 to-cyan-400"><Anchor className="h-5 w-5" /></div>
            <div>
              <div className="font-semibold tracking-wide">ANCHORLINE CAPITAL</div>
              <div className="text-[11px] text-slate-400">Intelligence before every decision</div>
            </div>
          </div>
          <nav className="flex gap-1 rounded-lg bg-white/5 p-1 text-sm">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href}
                className={`rounded-md px-3 py-1.5 transition ${path === n.href ? "bg-violet-600 text-white" : "text-slate-300 hover:bg-white/10"}`}>
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex flex-wrap items-center gap-2 text-xs">
            <span className="flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-2.5 py-1 text-emerald-300"><ShieldCheck className="h-3.5 w-3.5" />PAPER TRADING ONLY</span>
            <span className={`rounded-full px-2.5 py-1 ${snap?.market_open ? "bg-cyan-400/15 text-cyan-300" : "bg-white/5 text-slate-400"}`}>US market {snap?.market_open ? "OPEN" : "CLOSED"}</span>
            <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 ${stale ? "bg-amber-400/15 text-amber-300" : "bg-violet-400/15 text-violet-200"}`}>
              <Activity className="h-3.5 w-3.5" />worker {last ? `ran ${ist(last.started_at)}` : "not run yet"}
            </span>
            {snap?.kill_switch && <span className="rounded-full bg-rose-500/20 px-2.5 py-1 text-rose-300">KILL SWITCH ON</span>}
          </div>
        </div>
      </header>
      <main className="relative mx-auto max-w-7xl px-5 py-6">{children}</main>
      <footer className="relative mx-auto max-w-7xl px-5 pb-8 text-xs text-slate-500">
        Data: Alpaca paper account and Alpaca news, recorded by the autonomous worker every 10 minutes in market hours. Learning exercise; not investment advice.
      </footer>
    </div>
  );
}

export function Kpi({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "up" | "down" }) {
  return (
    <div className="rounded-xl border border-white/10 bg-gradient-to-b from-[#121a45] to-[#0c1233] p-4">
      <div className="text-[11px] uppercase tracking-wider text-slate-400">{label}</div>
      <div className={`mt-1 text-2xl font-semibold tabular-nums ${tone === "up" ? "text-emerald-300" : tone === "down" ? "text-rose-300" : ""}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-slate-400">{sub}</div>}
    </div>
  );
}

export function Panel({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-white/10 bg-[#0b1131]/90 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-wide text-violet-200">{title}</h2>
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
            <linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.6} /><stop offset="100%" stopColor="#06b6d4" stopOpacity={0} /></linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis dataKey="t" tickFormatter={(t) => new Date(t).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} stroke="#64748b" fontSize={11} minTickGap={40} />
          <YAxis domain={[lo - pad, hi + pad]} tickFormatter={(v) => `$${(v / 1000).toFixed(1)}k`} stroke="#64748b" fontSize={11} width={56} />
          <Tooltip contentStyle={{ background: "#0b1131", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 8 }}
            labelFormatter={(t) => ist(String(t))} formatter={(v) => [`$${Number(v).toLocaleString("en-US", { minimumFractionDigits: 2 })}`, "Value"]} />
          <Area type="monotone" dataKey="v" stroke="#a78bfa" strokeWidth={2} fill="url(#g)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Empty({ text }: { text: string }) {
  return <div className="rounded-lg border border-dashed border-white/10 px-4 py-8 text-center text-sm text-slate-400">{text}</div>;
}

export function Status({ s }: { s: string }) {
  const c: Record<string, string> = {
    open: "bg-cyan-400/15 text-cyan-300", closed: "bg-violet-400/15 text-violet-200", pending_entry: "bg-amber-400/15 text-amber-300",
    pending_exit: "bg-amber-400/15 text-amber-300", entry_failed: "bg-rose-400/15 text-rose-300",
  };
  return <span className={`rounded px-1.5 py-0.5 text-[11px] ${c[s] ?? "bg-white/10 text-slate-300"}`}>{s.replace("_", " ")}</span>;
}
