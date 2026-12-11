"use client";

import { useState } from "react";
import type { Bucket } from "@/lib/data";

const DOW = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const DOW_LONG = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MONTH = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const POINTS_PER_HOUR = 360; // un dato cada 10 s

// El día ya viene en hora de Colombia: usamos UTC al mediodía para que la zona del navegador no lo mueva.
function parts(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  return { dow: new Date(Date.UTC(y, m - 1, day, 12)).getUTCDay(), m, day };
}
const dayLabel = (d: string) => {
  const p = parts(d);
  return `${DOW[p.dow]} ${String(p.day).padStart(2, "0")} ${MONTH[p.m - 1]}`;
};
const MONTH_LONG = ["", "enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const dayLong = (d: string) => {
  const p = parts(d);
  return `${DOW_LONG[p.dow]} ${p.day} de ${MONTH_LONG[p.m]}`;
};
const hh = (h: number) => String(h).padStart(2, "0");
const fmt = (x: number) => Math.round(x).toLocaleString("es-CO");

type Cell = { sum: number; n: number; max: number };
type Tip = { d: string; h: number; cell?: Cell; x: number; y: number };

export default function Heatmap({ buckets }: { buckets: Bucket[] }) {
  const [tip, setTip] = useState<Tip | null>(null);

  const cells = new Map<string, Cell>();
  for (const b of buckets) {
    if (b.n === 0) continue;
    const k = `${b.d}|${b.h}`;
    const c = cells.get(k) ?? { sum: 0, n: 0, max: 0 };
    c.sum += b.sum;
    c.n += b.n;
    c.max = Math.max(c.max, b.max);
    cells.set(k, c);
  }
  const days = [...new Set(buckets.map((b) => b.d))].sort();
  let maxAvg = 1;
  for (const c of cells.values()) maxAvg = Math.max(maxAvg, c.sum / c.n);

  const show = (d: string, h: number, e: React.MouseEvent) =>
    setTip({ d, h, cell: cells.get(`${d}|${h}`), x: e.clientX, y: e.clientY });

  return (
    <div>
      <div className="heat" role="img" aria-label="Mapa de calor del promedio de tiendas visibles por día y hora" onMouseLeave={() => setTip(null)}>
        <div />
        {Array.from({ length: 24 }, (_, h) => (
          <div key={h} className="colhead">{h % 3 === 0 ? h : ""}</div>
        ))}
        {days.map((d) => (
          <Row key={d} d={d} cells={cells} maxAvg={maxAvg} onHover={show} />
        ))}
      </div>

      <div className="legend">
        <span>0</span>
        <span className="bar" />
        <span>{(maxAvg / 1e6).toFixed(1)} M</span>
        <span style={{ marginLeft: 12 }}>Rayado = sin datos</span>
      </div>

      {tip && <Tooltip tip={tip} maxAvg={maxAvg} />}
    </div>
  );
}

function Row({ d, cells, maxAvg, onHover }: { d: string; cells: Map<string, Cell>; maxAvg: number; onHover: (d: string, h: number, e: React.MouseEvent) => void }) {
  return (
    <>
      <div className="rowlabel">{dayLabel(d)}</div>
      {Array.from({ length: 24 }, (_, h) => {
        const c = cells.get(`${d}|${h}`);
        const style = c ? { background: `rgba(255, 68, 31, ${(0.08 + 0.92 * (c.sum / c.n / maxAvg)).toFixed(2)})` } : undefined;
        return (
          <div key={h} className={c ? "cell" : "cell empty"} style={style}
            onMouseEnter={(e) => onHover(d, h, e)} onMouseMove={(e) => onHover(d, h, e)} />
        );
      })}
    </>
  );
}

function Tooltip({ tip, maxAvg }: { tip: Tip; maxAvg: number }) {
  const { d, h, cell } = tip;
  // Si el mouse está cerca del borde derecho, el recuadro se abre hacia la izquierda
  const flip = typeof window !== "undefined" && tip.x > window.innerWidth - 260;
  const style = { left: flip ? tip.x - 244 : tip.x + 14, top: tip.y + 14 };
  return (
    <div className="tip" style={style} role="tooltip">
      <div className="tip-title">{dayLong(d)}</div>
      <div className="tip-sub">{hh(h)}:00 a {hh(h)}:59 (hora de Colombia)</div>
      {cell ? (
        <dl>
          <dt>Promedio</dt><dd>{fmt(cell.sum / cell.n)}</dd>
          <dt>Máximo</dt><dd>{fmt(cell.max)}</dd>
          <dt>% del mayor promedio</dt><dd>{Math.round((cell.sum / cell.n / maxAvg) * 100)} %</dd>
          <dt>Datos disponibles</dt><dd>{cell.n} de {POINTS_PER_HOUR}</dd>
        </dl>
      ) : (
        <div className="tip-empty">Sin datos en esta hora (no es una caída a cero).</div>
      )}
    </div>
  );
}
