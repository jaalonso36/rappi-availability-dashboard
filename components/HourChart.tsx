"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { num } from "@/lib/format";

export default function HourChart({ data }: { data: { hour: number; avg: number }[] }) {
  return (
    <div style={{ width: "100%", height: 240 }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--grid)" vertical={false} />
          <XAxis dataKey="hour" tickFormatter={(h: number) => `${h}h`} tick={{ fontSize: 12 }} />
          <YAxis tickFormatter={(v: number) => `${(v / 1e6).toFixed(1)} M`} width={52} tick={{ fontSize: 12 }} />
          <Tooltip labelFormatter={(h) => `Hora ${h}:00`} formatter={(v) => [num(Number(v)), "Promedio"]} cursor={{ fill: "var(--accent-soft)" }} />
          <Bar dataKey="avg" fill="#FF441F" radius={[3, 3, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
