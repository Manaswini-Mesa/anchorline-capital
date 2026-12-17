"use client";
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, BarChart, Cell } from "recharts";
import { compact, DOWN, UP, type Candle, type Quote } from "@/lib/data";

/** Cheap SVG sparkline for dense watchlist rows. */
export function MiniSpark({ data, up, w = 84, h = 26 }: { data: number[]; up: boolean; w?: number; h?: number }) {
  if (data.length < 2) return <svg width={w} height={h} />;
  const lo = Math.min(...data), hi = Math.max(...data), r = hi - lo || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - 2 - ((v - lo) / r) * (h - 4)}`).join(" ");
  const col = up ? UP : DOWN;
  return (
    <svg width={w} height={h} className="overflow-visible">
      <polyline points={`0,${h} ${pts} ${w},${h}`} fill={up ? "rgba(14,203,129,.12)" : "rgba(246,70,93,.12)"} stroke="none" />
      <polyline points={pts} fill="none" stroke={col} strokeWidth={1.4} />
    </svg>
  );
}

type Row = { t: number; o: number; h: number; l: number; c: number; v: number; range: [number, number]; ma?: number };

function toRows(c: Candle[], maN: number): Row[] {
  const rows = c.map(([t, o, h, l, cl, v]) => ({ t, o, h, l, c: cl, v, range: [l, h] as [number, number] }));
  return rows.map((r, i) => {
    if (i + 1 < maN) return r;
    const win = rows.slice(i + 1 - maN, i + 1);
    return { ...r, ma: +(win.reduce((a, x) => a + x.c, 0) / maN).toFixed(2) };
  });
}

function CandleShape(props: { x?: number; y?: number; width?: number; height?: number; payload?: Row }) {
  const { x = 0, y = 0, width = 0, height = 0, payload } = props;
  if (!payload) return null;
  const { o, h, l, c } = payload;
  const up = c >= o;
  const col = up ? UP : DOWN;
  const span = h - l || 1;
  const px = (v: number) => y + ((h - v) / span) * height;
  const top = px(Math.max(o, c)), bot = px(Math.min(o, c));
  const cx = x + width / 2;
  const bw = Math.max(1.5, width * 0.7);
  return (
    <g>
      <line x1={cx} x2={cx} y1={y} y2={y + height} stroke={col} strokeWidth={1} />
      <rect x={cx - bw / 2} y={top} width={bw} height={Math.max(1, bot - top)} fill={up ? col : col} fillOpacity={up ? 0.9 : 1} rx={0.5} />
    </g>
  );
}

const tip = { background: "#0f0f11", border: "1px solid #2a2a30", borderRadius: 8, fontSize: 11, fontFamily: "var(--font-mono)" };

export function CandleChart({ candles, intraday, h = 360 }: { candles: Candle[]; intraday: boolean; h?: number }) {
  if (candles.length < 2) return <div style={{ height: h }} className="grid place-items-center text-xs text-mute">No candles for this stock yet.</div>;
  const rows = toRows(candles, intraday ? 12 : 10);
  const lo = Math.min(...rows.map((r) => r.l)), hi = Math.max(...rows.map((r) => r.h));
  const pad = (hi - lo) * 0.06 || hi * 0.01;
  const fmtT = (t: number) =>
    intraday
      ? new Date(t * 1000).toLocaleTimeString("en-US", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit", hour12: false })
      : new Date(t * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const last = rows[rows.length - 1];
  return (
    <div>
      <div style={{ height: h }}>
        <ResponsiveContainer>
          <ComposedChart data={rows} margin={{ top: 6, right: 4, left: 0, bottom: 0 }} syncId="desk">
            <CartesianGrid stroke="#1d1d22" />
            <XAxis dataKey="t" tickFormatter={fmtT} stroke="#5c5c66" fontSize={10} minTickGap={36} />
            <YAxis orientation="right" domain={[lo - pad, hi + pad]} stroke="#5c5c66" fontSize={10} width={56} tickFormatter={(v) => Number(v).toFixed(2)} />
            <Tooltip contentStyle={tip} labelFormatter={(t) => fmtT(Number(t))}
              formatter={(_v, n, p) => {
                const r = p.payload as Row;
                return n === "ma" ? [r.ma, `MA${intraday ? 12 : 10}`] : [`O ${r.o}  H ${r.h}  L ${r.l}  C ${r.c}`, "OHLC"];
              }} />
            <Bar dataKey="range" shape={<CandleShape />} isAnimationActive={false} />
            <Line dataKey="ma" stroke="#d6ee6f" strokeWidth={1.2} dot={false} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div style={{ height: 70 }}>
        <ResponsiveContainer>
          <BarChart data={rows} margin={{ top: 0, right: 60, left: 0, bottom: 0 }} syncId="desk">
            <XAxis dataKey="t" hide />
            <YAxis hide />
            <Tooltip contentStyle={tip} labelFormatter={(t) => fmtT(Number(t))} formatter={(v) => [compact(Number(v)), "Volume"]} />
            <Bar dataKey="v" isAnimationActive={false}>
              {rows.map((r, i) => <Cell key={i} fill={r.c >= r.o ? "rgba(14,203,129,.55)" : "rgba(246,70,93,.55)"} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-1 flex gap-4 font-mono text-[10.5px] text-mute">
        <span>O <b className="text-ink">{last.o}</b></span><span>H <b className="text-up">{last.h}</b></span>
        <span>L <b className="text-down">{last.l}</b></span><span>C <b className="text-ink">{last.c}</b></span>
        <span>V <b className="text-ink">{compact(last.v)}</b></span><span className="text-lime">— MA{intraday ? 12 : 10}</span>
      </div>
    </div>
  );
}

const PART_LABEL: Record<string, string> = {
  news: "News sentiment", momentum: "5-day momentum", trend: "Trend vs 20-day avg", today: "Today's move", volume: "Unusual volume",
};

/** Diverging bars: each part of the score from -1 (bearish) to +1 (bullish), with its weight. */
export function ScoreBreakdown({ q, weights }: { q: Quote; weights: Record<string, number> }) {
  return (
    <div className="space-y-2">
      {Object.entries(q.parts).map(([k, v]) => (
        <div key={k} className="grid grid-cols-[130px_1fr_52px] items-center gap-2 text-[11px]">
          <span className="text-mute">{PART_LABEL[k]} <span className="text-dim">{Math.round((weights[k] ?? 0) * 100)}%</span></span>
          <div className="relative h-2.5 rounded-sm bg-[#1d1d22]">
            <div className="absolute left-1/2 top-0 h-full w-px bg-[#3a3a44]" />
            <div className="absolute top-0 h-full rounded-sm transition-all duration-700"
              style={{ left: v >= 0 ? "50%" : `${50 + v * 50}%`, width: `${Math.abs(v) * 50}%`, background: v >= 0 ? UP : DOWN }} />
          </div>
          <span className={`text-right font-mono ${v >= 0 ? "text-up" : "text-down"}`}>{v >= 0 ? "+" : ""}{v.toFixed(2)}</span>
        </div>
      ))}
    </div>
  );
}

export function ScoreGauge({ score, size = 92 }: { score: number; size?: number }) {
  const r = size / 2 - 7, c = Math.PI * r;
  const col = score >= 60 ? UP : score <= 40 ? DOWN : "#e9c46a";
  return (
    <svg width={size} height={size / 2 + 12} viewBox={`0 0 ${size} ${size / 2 + 12}`}>
      <path d={`M7 ${size / 2} A ${r} ${r} 0 0 1 ${size - 7} ${size / 2}`} stroke="#24242a" strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d={`M7 ${size / 2} A ${r} ${r} 0 0 1 ${size - 7} ${size / 2}`} stroke={col} strokeWidth={8} fill="none" strokeLinecap="round"
        strokeDasharray={`${(score / 100) * c} ${c}`} style={{ transition: "stroke-dasharray .8s ease" }} />
      <text x={size / 2} y={size / 2 + 2} textAnchor="middle" fill="#ecece8" fontSize={18} fontFamily="var(--font-mono)">{score.toFixed(0)}</text>
    </svg>
  );
}
