"use client";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

// Static placeholder points - only proves Recharts renders. Not market data.
const data = [1, 3, 2, 5, 4, 6, 5].map((y, i) => ({ x: `t${i + 1}`, y }));

export function SampleChart() {
  return (
    <div className="h-40 w-full">
      <ResponsiveContainer>
        <LineChart data={data}>
          <XAxis dataKey="x" fontSize={12} />
          <YAxis fontSize={12} width={24} />
          <Tooltip />
          <Line type="monotone" dataKey="y" stroke="currentColor" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
