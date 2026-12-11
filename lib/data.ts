import series from "@/data-processed/series.json";
import { dayKey, hourOf } from "@/lib/format";

const BUCKET = 300; // segundos: ventanas de 5 min

// Resumen de cada ventana de 5 min. Guardamos suma, cantidad y máximo (no solo el
// promedio) para que los KPIs filtrados salgan exactos: promedio = sum/n, pico = max.
export type Bucket = {
  t: number; // inicio de la ventana (epoch s)
  d: string; // día en Colombia, YYYY-MM-DD
  h: number; // hora del día en Colombia (0-23)
  sum: number;
  n: number; // puntos con datos (0 = hueco)
  max: number;
  maxT: number; // instante exacto del máximo
};

export function getBuckets(): Bucket[] {
  const map = new Map<number, Bucket>();
  for (const [t, v] of series.points) {
    const key = Math.floor(t / BUCKET) * BUCKET;
    const b = map.get(key);
    if (!b) map.set(key, { t: key, d: dayKey(key), h: hourOf(key), sum: v, n: 1, max: v, maxT: t });
    else {
      b.sum += v;
      b.n += 1;
      if (v > b.max) { b.max = v; b.maxT = t; }
    }
  }
  // Rellenamos las ventanas vacías con n=0 para que el gráfico corte la línea.
  const out: Bucket[] = [];
  for (let t = Math.floor(series.start / BUCKET) * BUCKET; t <= series.end; t += BUCKET) {
    out.push(map.get(t) ?? { t, d: dayKey(t), h: hourOf(t), sum: 0, n: 0, max: 0, maxT: t });
  }
  return out;
}

export const getGaps = (): [number, number][] => series.gaps as [number, number][];
