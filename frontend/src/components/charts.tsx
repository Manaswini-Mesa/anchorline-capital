"use client";
import { useEffect, useRef, useState } from "react";
import {
  Area, AreaChart, Bar, BarChart, Cell, Line, LineChart, Pie, PieChart, PolarAngleAxis, RadialBar, RadialBarChart,
  ReferenceLine, ResponsiveContainer, Tooltip, Treemap, XAxis, YAxis, CartesianGrid,
} from "recharts";
import { hhmm, ist, nice, usd, type Bar as SpyBar, type Position, type Trade } from "@/lib/data";

export const C = {
  lime: "#d6ee6f", lav: "#a99fe8", pos: "#a4d94d", neg: "#f0907e", amber: "#e9c46a",
  grid: "#2a2a2a", axis: "#85857f", sheet: "#242424", panel: "#161616", ink: "#ecece8",
};
const tip = { background: "#101010", border: "1px solid #323232", borderRadius: 12, fontSize: 12 };

/** Number that glides to its new value whenever the data refreshes. */
export function useGlide(value: number, ms = 900) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const a = from.current;
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      const v = a + (value - a) * (1 - Math.pow(1 - k, 3));
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(step);
      else from.current = value;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return shown;
}

export function Glide({ value, fmt }: { value: number; fmt: (n: number) => string }) {
  const v = useGlide(value);
  return <>{fmt(v)}</>;
}

function NoData({ text, h = 200 }: { text: string; h?: number }) {
  return (
    <div style={{ height: h }} className="relative grid place-items-center overflow-hidden rounded-xl bg-[#1b1b1b]">
      <div className="absolute inset-0 terminal-grid opacity-60" />
      <div className="relative flex items-center gap-2 font-mono text-xs text-mute">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-lime" />{text}
      </div>
    </div>
  );
}

export function Spark({ data, color = C.lime, h = 36 }: { data: number[]; color?: string; h?: number }) {
  if (data.length < 2) return <div style={{ height: h }} />;
  const pts = data.map((v, i) => ({ i, v }));
  return (
    <div style={{ height: h }}>
      <ResponsiveContainer>
        <AreaChart data={pts} margin={{ top: 2, bottom: 0, left: 0, right: 0 }}>
          <defs><linearGradient id={`sp${color.slice(1)}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={0.45} /><stop offset="100%" stopColor={color} stopOpacity={0} /></linearGradient></defs>
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Area type="monotone" dataKey="v" stroke={color} strokeWidth={1.5} fill={`url(#sp${color.slice(1)})`} isAnimationActive animationDuration={900} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function EquityArea({ data, scale = 1, h = 260 }: { data: { t: string; equity: number }[]; scale?: number; h?: number }) {
  const pts = data.map((d) => ({ t: d.t, v: +(d.equity * scale).toFixed(2) }));
  if (pts.length < 2) return <NoData h={h} text="waiting for market-hours samples" />;
  const base = 100_000 * scale;
  const lo = Math.min(base, ...pts.map((p) => p.v)), hi = Math.max(base, ...pts.map((p) => p.v));
  const pad = Math.max((hi - lo) * 0.15, hi * 0.0015);
  const up = pts[pts.length - 1].v >= base;
  const col = up ? C.lime : C.neg;
  return (
    <div style={{ height: h }}>
      <ResponsiveContainer>
        <AreaChart data={pts} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs><linearGradient id="eq" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={col} stopOpacity={0.35} /><stop offset="100%" stopColor={col} stopOpacity={0} /></linearGradient></defs>
          <CartesianGrid stroke={C.grid} vertical={false} />
          <XAxis dataKey="t" tickFormatter={(t) => new Date(t).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} stroke={C.axis} fontSize={10} minTickGap={50} />
          <YAxis domain={[lo - pad, hi + pad]} tickFormatter={(v) => `$${(v / 1000).toFixed(scale < 1 ? 2 : 1)}k`} stroke={C.axis} fontSize={10} width={58} />
          <ReferenceLine y={base} stroke={C.axis} strokeDasharray="4 4" />
          <Tooltip contentStyle={tip} labelFormatter={(t) => ist(String(t))} formatter={(v) => [usd(Number(v)), "Value"]} />
          <Area type="monotone" dataKey="v" stroke={col} strokeWidth={2} fill="url(#eq)" animationDuration={1200} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SpyChart({ bars, h = 220 }: { bars: SpyBar[]; h?: number }) {
  if (bars.length < 2) return <NoData h={h} text="market data loads with the next runner pass" />;
  const open = bars[0].c;
  const pts = bars.map((b) => ({ t: b.t, c: b.c, v: b.v }));
  const up = bars[bars.length - 1].c >= open;
  const col = up ? C.pos : C.neg;
  return (
    <div style={{ height: h }}>
      <ResponsiveContainer>
        <AreaChart data={pts} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs><linearGradient id="spy" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={col} stopOpacity={0.3} /><stop offset="100%" stopColor={col} stopOpacity={0} /></linearGradient></defs>
          <CartesianGrid stroke={C.grid} vertical={false} />
          <XAxis dataKey="t" tickFormatter={(t) => hhmm(t, "America/New_York")} stroke={C.axis} fontSize={10} minTickGap={40} />
          <YAxis domain={["dataMin - 0.5", "dataMax + 0.5"]} stroke={C.axis} fontSize={10} width={48} tickFormatter={(v) => Number(v).toFixed(0)} />
          <ReferenceLine y={open} stroke={C.axis} strokeDasharray="4 4" />
          <Tooltip contentStyle={tip} labelFormatter={(t) => `${hhmm(String(t), "America/New_York")} ET`} formatter={(v) => [`$${Number(v).toFixed(2)}`, "SPY"]} />
          <Area type="monotone" dataKey="c" stroke={col} strokeWidth={1.8} fill="url(#spy)" animationDuration={1200} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Allocation({ positions, cash, scale = 1, h = 220 }: { positions: Position[]; cash: number; scale?: number; h?: number }) {
  const palette = [C.lime, C.lav, "#7fd1c7", C.amber, "#e59bd0", "#9ec5ff", "#c7e59b", "#f4b183", "#b5a8ff", "#8fe3a8"];
  const data = [
    ...positions.map((p, i) => ({ name: p.symbol, value: +(p.market_value * scale).toFixed(2), fill: palette[i % palette.length] })),
    { name: "Cash", value: +(cash * scale).toFixed(2), fill: "#3a3a3a" },
  ];
  const total = data.reduce((a, d) => a + d.value, 0);
  return (
    <div className="relative" style={{ height: h }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie data={data} dataKey="value" innerRadius="62%" outerRadius="88%" paddingAngle={positions.length ? 2 : 0} stroke="none" animationDuration={1000}>
            {data.map((d) => <Cell key={d.name} fill={d.fill} />)}
          </Pie>
          <Tooltip contentStyle={tip} formatter={(v, n) => [`${usd(Number(v))} (${((Number(v) / total) * 100).toFixed(1)}%)`, String(n)]} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="font-mono text-lg">{((1 - (cash * scale) / (total || 1)) * 100).toFixed(1)}%</div>
          <div className="text-[10px] uppercase tracking-widest text-mute">invested</div>
        </div>
      </div>
    </div>
  );
}

export function Ring({ value, max, label, color = C.lime, h = 130 }: { value: number; max: number; label: string; color?: string; h?: number }) {
  return (
    <div className="relative" style={{ height: h }}>
      <ResponsiveContainer>
        <RadialBarChart innerRadius="72%" outerRadius="100%" data={[{ v: Math.min(value, max) }]} startAngle={90} endAngle={-270}>
          <PolarAngleAxis type="number" domain={[0, max]} tick={false} />
          <RadialBar dataKey="v" cornerRadius={20} fill={color} background={{ fill: "#2e2e2e" }} animationDuration={1200} />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <div><div className="font-mono text-xl">{label}</div></div>
      </div>
    </div>
  );
}

export function Heatmap({ positions, h = 220 }: { positions: Position[]; h?: number }) {
  if (!positions.length) return <NoData h={h} text="no open positions - 100% cash" />;
  const data = positions.map((p) => ({ name: p.symbol, size: p.market_value, pnl: p.unrealized_pct }));
  return (
    <div style={{ height: h }}>
      <ResponsiveContainer>
        <Treemap data={data} dataKey="size" stroke="#161616" animationDuration={800}
          content={<HeatCell />} />
      </ResponsiveContainer>
    </div>
  );
}

function HeatCell(props: { x?: number; y?: number; width?: number; height?: number; name?: string; pnl?: number }) {
  const { x = 0, y = 0, width = 0, height = 0, name, pnl = 0 } = props;
  const k = Math.min(1, Math.abs(pnl) / 4);
  const fill = pnl >= 0 ? `rgba(164,217,77,${0.25 + 0.6 * k})` : `rgba(240,144,126,${0.25 + 0.6 * k})`;
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={10} fill={fill} stroke="#161616" strokeWidth={3} />
      {width > 50 && height > 34 && (
        <>
          <text x={x + 10} y={y + 22} fill="#0e0e0e" fontSize={14} fontWeight={600}>{name}</text>
          <text x={x + 10} y={y + 40} fill="#0e0e0e" fontSize={12}>{pnl >= 0 ? "+" : ""}{pnl.toFixed(2)}%</text>
        </>
      )}
    </g>
  );
}

export function PnlBars({ trades, scale = 1, h = 220 }: { trades: Trade[]; scale?: number; h?: number }) {
  const closed = trades.filter((t) => t.status === "closed" && t.pnl !== undefined).slice(-30);
  if (!closed.length) return <NoData h={h} text="bars appear as trades complete" />;
  const data = closed.map((t) => ({ s: t.symbol, v: +((t.pnl ?? 0) * scale).toFixed(2), why: t.exit_reason ?? "" }));
  return (
    <div style={{ height: h }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={C.grid} vertical={false} />
          <XAxis dataKey="s" stroke={C.axis} fontSize={10} interval={0} angle={-35} textAnchor="end" height={40} />
          <YAxis stroke={C.axis} fontSize={10} width={52} tickFormatter={(v) => `$${v}`} />
          <ReferenceLine y={0} stroke={C.axis} />
          <Tooltip contentStyle={tip} cursor={{ fill: "rgba(255,255,255,0.04)" }} formatter={(v, _n, p) => [`${usd(Number(v))} · ${nice(String(p.payload.why))}`, "P&L"]} />
          <Bar dataKey="v" radius={[6, 6, 6, 6]} animationDuration={900}>
            {data.map((d, i) => <Cell key={i} fill={d.v >= 0 ? C.pos : C.neg} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HBars({ data, color = C.lav, h = 220, empty, fmt = (v: number) => String(v) }: {
  data: { name: string; value: number }[]; color?: string; h?: number; empty: string; fmt?: (v: number) => string;
}) {
  if (!data.length) return <NoData h={h} text={empty} />;
  return (
    <div style={{ height: h }}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="name" stroke={C.axis} fontSize={10} width={120} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={tip} cursor={{ fill: "rgba(255,255,255,0.04)" }} formatter={(v) => [fmt(Number(v)), ""]} />
          <Bar dataKey="value" fill={color} radius={[0, 8, 8, 0]} barSize={14} animationDuration={900}
            label={{ position: "right", fill: C.ink, fontSize: 10, formatter: (v: unknown) => fmt(Number(v)) }} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ActivityLine({ runs, h = 180 }: { runs: { t: string; news: number; signals: number }[]; h?: number }) {
  if (runs.length < 2) return <NoData h={h} text="runner heartbeat builds up over the session" />;
  return (
    <div style={{ height: h }}>
      <ResponsiveContainer>
        <LineChart data={runs} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={C.grid} vertical={false} />
          <XAxis dataKey="t" tickFormatter={(t) => hhmm(t)} stroke={C.axis} fontSize={10} minTickGap={40} />
          <YAxis stroke={C.axis} fontSize={10} width={30} allowDecimals={false} />
          <Tooltip contentStyle={tip} labelFormatter={(t) => ist(String(t))} />
          <Line type="monotone" dataKey="news" name="news scanned" stroke={C.lav} strokeWidth={1.8} dot={false} animationDuration={900} />
          <Line type="monotone" dataKey="signals" name="signals" stroke={C.lime} strokeWidth={1.8} dot={false} animationDuration={900} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
