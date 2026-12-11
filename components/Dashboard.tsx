"use client";

import { useMemo, useState } from "react";
import SeriesChart from "@/components/SeriesChart";
import HourChart from "@/components/HourChart";
import { fmtDateTime, num } from "@/lib/format";
import type { Bucket } from "@/lib/data";

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div style={{ border: "1px solid #8884", borderRadius: 8, padding: 16, flex: "1 1 200px" }}>
      <div style={{ fontSize: 13, opacity: 0.7 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 600 }}>{value}</div>
      {hint && <div style={{ fontSize: 12, opacity: 0.7 }}>{hint}</div>}
    </div>
  );
}

export default function Dashboard({ buckets, gaps }: { buckets: Bucket[]; gaps: [number, number][] }) {
  const minDay = buckets[0].d;
  const maxDay = buckets[buckets.length - 1].d;
  const [from, setFrom] = useState(minDay);
  const [to, setTo] = useState(maxDay);

  const view = useMemo(() => {
    const inRange = buckets.filter((b) => b.d >= from && b.d <= to);
    const withData = inRange.filter((b) => b.n > 0);
    const points = withData.reduce((s, b) => s + b.n, 0);
    if (points === 0) return null;

    const peak = withData.reduce((m, b) => (b.max > m.max ? b : m));
    const days = new Set(withData.map((b) => b.d)).size;
    const gapCount = gaps.filter(([start]) => {
      const b = inRange.find((x) => start >= x.t && start < x.t + 300);
      return Boolean(b);
    }).length;

    // Perfil por hora: promedio exacto = suma / puntos de esa hora en el rango
    const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, sum: 0, n: 0 }));
    for (const b of withData) { hours[b.h].sum += b.sum; hours[b.h].n += b.n; }
    const profile = hours.filter((x) => x.n > 0).map((x) => ({ hour: x.hour, avg: Math.round(x.sum / x.n) }));

    return {
      chart: inRange.map((b) => ({ t: b.t, v: b.n ? Math.round(b.sum / b.n) : null })),
      peak: peak.max,
      peakTime: fmtDateTime(peak.maxT),
      average: Math.round(withData.reduce((s, b) => s + b.sum, 0) / points),
      days,
      points,
      gapCount,
      profile,
    };
  }, [buckets, gaps, from, to]);

  return (
    <>
      <div style={{ display: "flex", gap: 12, alignItems: "end", flexWrap: "wrap", margin: "16px 0" }}>
        <label style={{ fontSize: 13 }}>Desde<br />
          <input type="date" value={from} min={minDay} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} />
        </label>
        <label style={{ fontSize: 13 }}>Hasta<br />
          <input type="date" value={to} min={from} max={maxDay} onChange={(e) => e.target.value && setTo(e.target.value)} />
        </label>
        <button onClick={() => { setFrom(minDay); setTo(maxDay); }}>Ver todo</button>
      </div>

      {!view ? (
        <p>No hay datos en ese rango.</p>
      ) : (
        <>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", margin: "16px 0" }}>
            <Kpi label="Pico máximo" value={num(view.peak)} hint={view.peakTime} />
            <Kpi label="Promedio" value={num(view.average)} hint="sobre los puntos con datos del rango" />
            <Kpi label="Días con datos" value={String(view.days)} hint="el 11 de feb. está incompleto" />
            <Kpi label="Cobertura" value={`${num(view.points)} puntos`} hint={`${view.gapCount} huecos sin datos`} />
          </div>

          <h2 style={{ fontSize: 18 }}>Tiendas visibles en el tiempo (promedio cada 5 min)</h2>
          <SeriesChart data={view.chart} />

          <h2 style={{ fontSize: 18 }}>Perfil por hora del día (promedio, hora de Colombia)</h2>
          <HourChart data={view.profile} />
        </>
      )}
    </>
  );
}
