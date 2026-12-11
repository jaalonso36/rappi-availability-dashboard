"use client";

import { Area, AreaChart, CartesianGrid, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmtDateTime, fmtDay, num } from "@/lib/format";

type Point = { t: number; v: number | null };
export type Marker = { t: number; v: number; label: string; kind: "peak" | "drop" };
const COLOR = { peak: "#16a34a", drop: "#18181b" };

export default function SeriesChart({ data, markers }: { data: Point[]; markers: Marker[] }) {
  return (
    <div style={{ width: "100%", height: 400 }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 36, right: 28, bottom: 4, left: 4 }}>
          <defs>
            <linearGradient id="fillArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FF441F" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#FF441F" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--grid)" vertical={false} />
          <XAxis dataKey="t" type="number" scale="time" domain={["dataMin", "dataMax"]} tickFormatter={fmtDay} minTickGap={40} tick={{ fontSize: 12 }} />
          <YAxis domain={[0, (dataMax: number) => Math.max(dataMax, ...markers.map((m) => m.v)) * 1.12]} tickFormatter={(v: number) => `${(v / 1e6).toFixed(1)} M`} width={52} tick={{ fontSize: 12 }} />
          <Tooltip labelFormatter={(t) => fmtDateTime(Number(t))} formatter={(v) => [num(Number(v)), "Tiendas visibles"]} />
          {/* connectNulls=false (por defecto): los huecos se ven cortados */}
          <Area type="monotone" dataKey="v" stroke="#FF441F" strokeWidth={1.5} fill="url(#fillArea)" dot={false} isAnimationActive={false} />
          {markers.map((m) => (
            <ReferenceDot key={m.kind} x={m.t} y={m.v} r={6} fill={COLOR[m.kind]} stroke="#fff" strokeWidth={2}
              label={{ value: m.label, position: "top", fontSize: 11, fill: "currentColor" }} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
