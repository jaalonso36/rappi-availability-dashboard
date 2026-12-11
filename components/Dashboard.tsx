"use client";

import { useMemo, useState } from "react";
import SeriesChart, { type Marker } from "@/components/SeriesChart";
import HourChart from "@/components/HourChart";
import Heatmap from "@/components/Heatmap";
import { fmtDateTime, num } from "@/lib/format";
import type { Bucket } from "@/lib/data";

type View = "all" | "series" | "heat" | "hours";
const VIEWS: { id: View; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "series", label: "Tiempo" },
  { id: "heat", label: "Mapa de calor" },
  { id: "hours", label: "Por hora" },
];

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="kpi">
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}

export default function Dashboard({ buckets, gaps }: { buckets: Bucket[]; gaps: [number, number][] }) {
  const minDay = buckets[0].d;
  const maxDay = buckets[buckets.length - 1].d;
  const [from, setFrom] = useState(minDay);
  const [to, setTo] = useState(maxDay);
  const [chartView, setChartView] = useState<View>("all");
  const allDays = useMemo(() => [...new Set(buckets.map((b) => b.d))], [buckets]); // YYYY-MM-DD, ordenados
  const dayNum = (d: string) => String(Number(d.slice(8))); // "2026-02-06" -> "6"
  const show = (id: Exclude<View, "all">) => chartView === "all" || chartView === id;

  const view = useMemo(() => {
    const inRange = buckets.filter((b) => b.d >= from && b.d <= to);
    const withData = inRange.filter((b) => b.n > 0);
    const points = withData.reduce((s, b) => s + b.n, 0);
    if (points === 0) return null;

    const peak = withData.reduce((m, b) => (b.max > m.max ? b : m));
    const days = new Set(withData.map((b) => b.d)).size;
    const gapCount = gaps.filter(([start]) => inRange.some((x) => start >= x.t && start < x.t + 300)).length;

    // Perfil por hora: promedio exacto = suma / puntos de esa hora en el rango
    const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, sum: 0, n: 0 }));
    for (const b of withData) { hours[b.h].sum += b.sum; hours[b.h].n += b.n; }
    const profile = hours.filter((x) => x.n > 0).map((x) => ({ hour: x.hour, avg: Math.round(x.sum / x.n) }));

    // Marca en el gráfico: mayor caída entre dos ventanas de 5 min consecutivas con datos.
    // Se ignoran las horas 0 a 5: ahí está el apagado normal del día (la curva baja a ~0 hacia las 00:06).
    let dropMarker: Marker | null = null;
    let worst = 0.25; // solo marcamos caídas de al menos 25 %
    for (let i = 1; i < inRange.length; i++) {
      const p = inRange[i - 1];
      const c = inRange[i];
      if (p.n === 0 || c.n === 0) continue;
      const pa = p.sum / p.n;
      const ca = c.sum / c.n;
      const drop = (pa - ca) / pa;
      if (pa >= 100_000 && c.h >= 6 && drop > worst) {
        worst = drop;
        dropMarker = { kind: "drop", t: c.t, v: Math.round(ca), label: `Mayor caída: −${Math.round(drop * 100)} % en 5 min` };
      }
    }

    return {
      chart: inRange.map((b) => ({ t: b.t, v: b.n ? Math.round(b.sum / b.n) : null })),
      markers: [
        { kind: "peak", t: peak.maxT, v: peak.max, label: `Pico máximo: ${num(peak.max)}` } as Marker,
        ...(dropMarker ? [dropMarker] : []),
      ],
      inRange,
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
    <div className="main">
      <div className="toolbar">
        <div className="seg" role="group" aria-label="Gráficas a mostrar">
          {VIEWS.map((v) => (
            <button key={v.id} className={chartView === v.id ? "active" : ""} aria-pressed={chartView === v.id} onClick={() => setChartView(v.id)}>
              {v.label}
            </button>
          ))}
        </div>

        <div className="filters" role="group" aria-label="Filtro de días (febrero 2026)">
          <label>Desde el día
            <select value={from} onChange={(e) => setFrom(e.target.value)}>
              {allDays.filter((d) => d <= to).map((d) => <option key={d} value={d}>{dayNum(d)}</option>)}
            </select>
          </label>
          <label>Hasta el día
            <select value={to} onChange={(e) => setTo(e.target.value)}>
              {allDays.filter((d) => d >= from).map((d) => <option key={d} value={d}>{dayNum(d)}</option>)}
            </select>
          </label>
          <button className="btn" onClick={() => { setFrom(minDay); setTo(maxDay); }}>Ver todo</button>
        </div>
      </div>

      {!view ? (
        <div className="card">No hay datos en ese rango.</div>
      ) : (
        <>
          <div className="kpis">
            <Kpi label="Pico máximo" value={num(view.peak)} hint={view.peakTime} />
            <Kpi label="Promedio" value={num(view.average)} hint="sobre los puntos con datos del rango" />
            <Kpi label="Días con datos" value={String(view.days)} hint="el 11 de feb. está incompleto" />
            <Kpi label="Cobertura" value={`${num(view.points)} puntos`} hint={`${view.gapCount} huecos sin datos`} />
          </div>

          {show("series") && (
          <div className="card">
            <h2>Tiendas visibles en el tiempo</h2>
            <div className="sub">Promedio cada 5 min. Los cortes en la línea son horas sin datos, no caídas a cero.</div>
            <SeriesChart data={view.chart} markers={view.markers} />
          </div>
          )}

          {show("heat") && (
          <div className="card">
            <h2>Mapa de calor: promedio por día y hora</h2>
            <div className="sub">Hora de Colombia. Más oscuro = más tiendas visibles.</div>
            <Heatmap buckets={view.inRange} />
          </div>
          )}

          {show("hours") && (
          <div className="card">
            <h2>Perfil por hora del día</h2>
            <div className="sub">Promedio de todos los días del rango, hora de Colombia.</div>
            <HourChart data={view.profile} />
          </div>
          )}
        </>
      )}
    </div>
  );
}
