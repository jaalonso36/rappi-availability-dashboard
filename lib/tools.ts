import { Type } from "@google/genai";
import type { FunctionDeclaration } from "@google/genai";
import series from "@/data-processed/series.json";
import { dayKey, fmtDateTime } from "@/lib/format";

// Herramientas que el chatbot puede llamar. Calculan sobre los datos reales:
// el modelo no inventa cifras, solo decide qué herramienta usar y explica el resultado.

type P = [number, number]; // [epoch segundos, tiendas visibles]
const points = series.points as P[];
const byTime = new Map<number, number>(points);

// Índice por día (hora de Colombia)
const byDay = new Map<string, P[]>();
for (const p of points) {
  const k = dayKey(p[0]);
  if (!byDay.has(k)) byDay.set(k, []);
  byDay.get(k)!.push(p);
}
const DAYS = [...byDay.keys()].sort();

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{1,2}:\d{2}(:\d{2})?$/;

// "2026-02-06" + "16:01" (hora Colombia, GMT-5) -> epoch segundos
function toEpoch(dia: string, hora: string): number {
  const [y, m, d] = dia.split("-").map(Number);
  const [hh, mm, ss = 0] = hora.split(":").map(Number);
  return Date.UTC(y, m - 1, d, hh + 5, mm, ss) / 1000;
}

function dayStats(dia: string) {
  const pts = byDay.get(dia);
  if (!pts) return null;
  let max = pts[0];
  let sum = 0;
  for (const p of pts) {
    if (p[1] > max[1]) max = p;
    sum += p[1];
  }
  return {
    dia,
    puntos_con_datos: pts.length,
    primer_dato: fmtDateTime(pts[0][0]),
    ultimo_dato: fmtDateTime(pts[pts.length - 1][0]),
    pico_maximo: max[1],
    momento_del_pico: fmtDateTime(max[0]),
    promedio: Math.round(sum / pts.length),
  };
}

function badDay(dia: unknown): string | null {
  if (typeof dia !== "string" || !DAY_RE.test(dia)) return "Formato de día inválido, usa YYYY-MM-DD.";
  if (!byDay.has(dia)) return `No hay datos para ${dia}. Días disponibles: ${DAYS.join(", ")}.`;
  return null;
}

// ---------- Herramientas ----------

export function resumenGeneral() {
  let max = points[0];
  let sum = 0;
  for (const p of points) {
    if (p[1] > max[1]) max = p;
    sum += p[1];
  }
  return {
    metrica: "tiendas visibles (synthetic_monitoring_visible_stores), 1 dato cada 10 s",
    zona_horaria: "Colombia (GMT-5)",
    dias_disponibles: DAYS,
    desde: fmtDateTime(series.start),
    hasta: fmtDateTime(series.end),
    puntos_con_datos: points.length,
    huecos_sin_datos: series.gaps.length,
    pico_maximo: max[1],
    momento_del_pico: fmtDateTime(max[0]),
    promedio: Math.round(sum / points.length),
  };
}

function valorEnMomento({ dia, hora }: Record<string, unknown>) {
  const err = badDay(dia);
  if (err) return { error: err };
  if (typeof hora !== "string" || !TIME_RE.test(hora)) return { error: "Formato de hora inválido, usa HH:MM." };
  const t = toEpoch(dia as string, hora);
  // Tolerancia de 10 s: un punto por cada paso. Si no hay, es un hueco, no un cero.
  for (const dt of [0, -10, 10]) {
    const v = byTime.get(t + dt);
    if (v !== undefined) return { momento: fmtDateTime(t + dt), tiendas_visibles: v };
  }
  return { momento: fmtDateTime(t), tiendas_visibles: null, nota: "Sin datos en ese momento (hueco, no un cero)." };
}

function resumenPorDia({ desde, hasta }: Record<string, unknown>) {
  const a = (desde as string) ?? DAYS[0];
  const b = (hasta as string) ?? a;
  for (const d of [a, b]) {
    if (typeof d !== "string" || !DAY_RE.test(d)) return { error: "Formato de día inválido, usa YYYY-MM-DD." };
  }
  const dias = DAYS.filter((d) => d >= a && d <= b);
  if (dias.length === 0) return { error: `Sin datos en ese rango. Días disponibles: ${DAYS.join(", ")}.` };
  return { dias: dias.map((d) => dayStats(d)) };
}

function compararDias({ dia_a, dia_b }: Record<string, unknown>) {
  const err = badDay(dia_a) ?? badDay(dia_b);
  if (err) return { error: err };
  const A = dayStats(dia_a as string)!;
  const B = dayStats(dia_b as string)!;
  const pct = (x: number, y: number) => Math.round(((y - x) / x) * 1000) / 10;
  return {
    dia_a: A,
    dia_b: B,
    diferencia_promedio_pct_b_vs_a: pct(A.promedio, B.promedio),
    diferencia_pico_pct_b_vs_a: pct(A.pico_maximo, B.pico_maximo),
    nota: "Los días pueden tener distinta cobertura de datos (revisa puntos_con_datos).",
  };
}

// Mayores bajadas en una ventana de 5 min, sin repetir eventos cercanos (30 min).
function caidasBruscas({ dia, limite }: Record<string, unknown>) {
  if (dia !== undefined) {
    const err = badDay(dia);
    if (err) return { error: err };
  }
  const top = Math.min(Math.max(Number(limite) || 3, 1), 10);
  const fuente = dia ? byDay.get(dia as string)! : points;
  const caidas: { t: number; antes: number; despues: number; caida: number }[] = [];
  for (const [t, v] of fuente) {
    const antes = byTime.get(t - 300);
    if (antes !== undefined && antes >= 100000 && antes > v) caidas.push({ t, antes, despues: v, caida: antes - v });
  }
  caidas.sort((x, y) => y.caida - x.caida);
  const elegidas: typeof caidas = [];
  for (const c of caidas) {
    if (elegidas.every((e) => Math.abs(e.t - c.t) > 1800)) elegidas.push(c);
    if (elegidas.length === top) break;
  }
  return {
    criterio: "mayor bajada absoluta de tiendas visibles en 5 minutos (solo si antes había 100.000 o más)",
    nota: "Incluye el descenso normal de la noche; no toda caída es un incidente.",
    caidas: elegidas.map((c) => ({
      momento: fmtDateTime(c.t),
      antes: c.antes,
      despues: c.despues,
      caida_pct: Math.round((c.caida / c.antes) * 100),
    })),
  };
}

// ---------- Registro para Gemini ----------

const diaProp = (d: string) => ({ type: Type.STRING, description: `${d}, formato YYYY-MM-DD (hora de Colombia)` });

export const toolDeclarations: FunctionDeclaration[] = [
  {
    name: "resumen_general",
    description:
      "Resumen de todo el periodo: días disponibles, rango, pico máximo y cuándo ocurrió, promedio y número de huecos sin datos.",
  },
  {
    name: "valor_en_momento",
    description: "Tiendas visibles en una fecha y hora exactas (hora de Colombia). Si no hay dato, lo indica.",
    parameters: {
      type: Type.OBJECT,
      properties: { dia: diaProp("Día"), hora: { type: Type.STRING, description: "Hora HH:MM, 24 h, hora de Colombia" } },
      required: ["dia", "hora"],
    },
  },
  {
    name: "resumen_por_dia",
    description:
      "Pico, momento del pico, promedio y cobertura de un día o rango de días. Sin parámetros usa el primer día; para un solo día pasa solo 'desde'.",
    parameters: {
      type: Type.OBJECT,
      properties: { desde: diaProp("Primer día"), hasta: diaProp("Último día (opcional)") },
    },
  },
  {
    name: "comparar_dias",
    description: "Compara dos días: pico, promedio y diferencia porcentual del día B respecto al A.",
    parameters: {
      type: Type.OBJECT,
      properties: { dia_a: diaProp("Día A"), dia_b: diaProp("Día B") },
      required: ["dia_a", "dia_b"],
    },
  },
  {
    name: "caidas_bruscas",
    description:
      "Los momentos con mayores bajadas de tiendas visibles en 5 minutos, en todo el periodo o en un día. Útil para detectar posibles incidentes.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        dia: diaProp("Día a analizar (opcional; sin él, todo el periodo)"),
        limite: { type: Type.NUMBER, description: "Cuántas caídas devolver (1 a 10, por defecto 3)" },
      },
    },
  },
];

export function runTool(name: string, args: Record<string, unknown>) {
  switch (name) {
    case "resumen_general": return resumenGeneral();
    case "valor_en_momento": return valorEnMomento(args);
    case "resumen_por_dia": return resumenPorDia(args);
    case "comparar_dias": return compararDias(args);
    case "caidas_bruscas": return caidasBruscas(args);
    default: return { error: `Herramienta desconocida: ${name}` };
  }
}
