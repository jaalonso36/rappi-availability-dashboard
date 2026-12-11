"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { num } from "@/lib/format";

export default function HourChart({ data }: { data: { hour: number; avg: number }[] }) {
  return (
    <div style={{ width: "100%", height: 260 }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#8884" />
          <XAxis dataKey="hour" tickFormatter={(h: number) => `${h}h`} />
          <YAxis tickFormatter={(v: number) => `${(v / 1e6).toFixed(1)} M`} width={56} />
          <Tooltip labelFormatter={(h) => `Hora ${h}:00`} formatter={(v) => [num(Number(v)), "Promedio"]} />
          <Bar dataKey="avg" fill="#FF441F" isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
