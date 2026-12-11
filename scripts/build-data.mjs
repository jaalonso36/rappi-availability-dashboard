// Une los CSV de data/ (formato ancho, 1 columna cada 10 s) en un solo JSON ordenado.
// Uso: node scripts/build-data.mjs
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const DATA_DIR = "data";
const OUT_FILE = "data-processed/series.json";
const STEP = 10; // segundos entre puntos
const COLOMBIA_OFFSET_H = 5; // GMT-5, Colombia no usa horario de verano

const MESES = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };

// "Sun Feb 01 2026 06:11:20 GMT-0500 (...)" -> segundos epoch (UTC)
function parseHeader(h) {
  const m = h.match(/^\w+ (\w+) (\d+) (\d+) (\d+):(\d+):(\d+)/);
  if (!m) throw new Error(`Fecha no reconocida: ${h}`);
  const [, mes, dia, anio, hh, mm, ss] = m;
  const ms = Date.UTC(+anio, MESES[mes], +dia, +hh + COLOMBIA_OFFSET_H, +mm, +ss);
  return ms / 1000;
}

const files = readdirSync(DATA_DIR).filter((f) => f.endsWith(".csv"));
const byTime = new Map(); // epoch -> valor (deduplica los solapes)
let duplicados = 0;
let conflictos = 0;

for (const f of files) {
  // latin1: solo los encabezados tienen caracteres raros y no los usamos
  const lines = readFileSync(join(DATA_DIR, f), "latin1").trim().split(/\r?\n/);
  const head = lines[0].split(",");
  const row = lines[1].split(",");
  if (head.length !== row.length) throw new Error(`Columnas distintas en ${f}`);
  for (let i = 4; i < head.length; i++) {
    const t = parseHeader(head[i]);
    const v = Number(row[i]);
    if (!Number.isFinite(v)) throw new Error(`Valor inválido en ${f}, columna ${i}`);
    if (byTime.has(t)) {
      duplicados++;
      if (byTime.get(t) !== v) conflictos++;
    }
    byTime.set(t, v);
  }
}

const points = [...byTime.entries()].sort((a, b) => a[0] - b[0]);

// Huecos: saltos mayores a un paso. NO se rellenan, quedan como "sin datos".
const gaps = [];
for (let i = 1; i < points.length; i++) {
  const [a] = points[i - 1];
  const [b] = points[i];
  if (b - a > STEP) gaps.push([a, b]);
}

const out = {
  metric: "synthetic_monitoring_visible_stores",
  timezone: "America/Bogota (GMT-5)",
  stepSeconds: STEP,
  start: points[0][0],
  end: points.at(-1)[0],
  gaps, // [[inicio, fin], ...] en epoch segundos
  points, // [[epoch, valor], ...]
};

mkdirSync("data-processed", { recursive: true });
writeFileSync(OUT_FILE, JSON.stringify(out));

console.log(`Archivos leídos:   ${files.length}`);
console.log(`Puntos únicos:     ${points.length}`);
console.log(`Duplicados:        ${duplicados} (con valor distinto: ${conflictos})`);
console.log(`Huecos (> ${STEP}s):    ${gaps.length}`);
console.log(`Rango:             ${new Date(out.start * 1000).toISOString()} -> ${new Date(out.end * 1000).toISOString()} (UTC)`);
console.log(`Salida:            ${OUT_FILE}`);
