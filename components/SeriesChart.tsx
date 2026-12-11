"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmtDateTime, fmtDay, num } from "@/lib/format";

type Point = { t: number; v: number | null };

export default function SeriesChart({ data }: { data: Point[] }) {
  return (
    <div style={{ width: "100%", height: 340 }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#8884" />
          <XAxis dataKey="t" type="number" scale="time" domain={["dataMin", "dataMax"]} tickFormatter={fmtDay} minTickGap={40} />
          <YAxis tickFormatter={(v: number) => `${(v / 1e6).toFixed(1)} M`} width={56} />
          <Tooltip labelFormatter={(t) => fmtDateTime(Number(t))} formatter={(v) => [num(Number(v)), "Tiendas visibles"]} />
          {/* connectNulls=false (por defecto): los huecos se ven cortados */}
          <Line type="monotone" dataKey="v" stroke="#FF441F" dot={false} strokeWidth={1.5} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
