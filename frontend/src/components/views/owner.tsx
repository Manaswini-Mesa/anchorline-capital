"use client";
import { Allocation, C, EquityArea, Glide, PnlBars, Ring, Spark, SpyChart } from "@/components/charts";
import { Kpi, Panel, Shell } from "@/components/dash";
import { ist, pct, PILOT_TARGET, START, stats, usd, useEquity, useSnapshot, useTrades } from "@/lib/data";

export function OwnerView() {
  const { data: snap } = useSnapshot();
  const { data: eq = [] } = useEquity();
  const { data: trades = [] } = useTrades();
  const s = stats(trades, eq);
  const equity = snap?.equity ?? START;
  const cash = snap?.cash ?? START;
  const ret = (equity / START - 1) * 100;
  return (
    <Shell title="Owner summary" sub="How the pilot is doing, in one place.">
      <div className="grid gap-3 xl:grid-cols-12">
        <div className="relative overflow-hidden rounded-3xl bg-lime p-6 text-[#161616] xl:col-span-4">
          <div className="font-poppins text-[15px] font-medium">Portfolio today</div>
          <div className="mt-2 font-mono text-4xl tabular-nums xl:text-5xl"><Glide value={equity} fmt={(v) => usd(v, 0)} /></div>
          <div className="mt-1 text-lg font-medium"><Glide value={ret} fmt={(v) => pct(v)} /> <span className="text-sm opacity-70">since $100,000</span></div>
          <div className="mt-4"><Spark data={eq.slice(-200).map((e) => e.equity)} color="#161616" h={70} /></div>
          <div className="mt-2 text-xs opacity-70">Updated {ist(snap?.as_of)}</div>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:col-span-8">
          <Kpi label="Completed trades" sub="committee needs 20" chart={<Ring value={s.closed} max={PILOT_TARGET} label={`${s.closed}/${PILOT_TARGET}`} h={100} />}>{s.closed}</Kpi>
          <Kpi label="Win rate" sub={`${s.wins} winners`} chart={<Ring value={s.winRate ?? 0} max={100} label={s.winRate === undefined ? "-" : `${s.winRate.toFixed(0)}%`} color={C.lav} h={100} />}>
            {s.winRate === undefined ? "-" : `${s.winRate.toFixed(0)}%`}
          </Kpi>
          <Kpi label="Worst drop from peak" tone={s.maxDrawdown < 0 ? "down" : undefined} sub="max drawdown"
            chart={<Ring value={Math.abs(s.maxDrawdown)} max={10} label={s.maxDrawdown < 0 ? pct(s.maxDrawdown, 1) : "0%"} color={C.neg} h={100} />}>
            {s.maxDrawdown < 0 ? pct(s.maxDrawdown) : "0.00%"}
          </Kpi>
          <Kpi label="Running cost" sub="free tiers only" chart={<Ring value={0} max={1} label="$0" color={C.pos} h={100} />}>$0.00/day</Kpi>
        </div>
      </div>
      <div className="mt-3 grid gap-3 xl:grid-cols-12">
        <Panel title="Portfolio progress" right={`realised ${usd(s.realized)}`} className="xl:col-span-8"><EquityArea data={eq} h={280} /></Panel>
        <Panel title="Where the money is" className="xl:col-span-4"><Allocation positions={snap?.positions ?? []} cash={cash} h={280} /></Panel>
      </div>
      <div className="mt-3 grid gap-3 xl:grid-cols-2">
        <Panel title="Result of each completed trade"><PnlBars trades={trades} h={230} /></Panel>
        <Panel title="The market today (S&P 500)"><SpyChart bars={snap?.spy ?? []} h={230} /></Panel>
      </div>
    </Shell>
  );
}
