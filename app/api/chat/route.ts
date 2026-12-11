import { GoogleGenAI } from "@google/genai";
import type { Content } from "@google/genai";
import { runTool, toolDeclarations } from "@/lib/tools";

const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";
const MAX_STEPS = 5; // tope de rondas de herramientas, para no entrar en bucles

const SYSTEM = `Eres el asistente del dashboard de disponibilidad de tiendas de Rappi.
Los datos son una sola métrica: número de tiendas visibles cada 10 segundos, del 1 al 11 de febrero de 2026, en hora de Colombia.
Responde en español, breve y claro. Para cualquier cifra, fecha u hora usa SIEMPRE las herramientas; nunca inventes números.
Si el usuario da un día sin año, es 2026 (usa formato YYYY-MM-DD en las herramientas).
Para preguntas sobre días con huecos, menciona los huecos de la herramienta (no digas que hay cobertura continua).
Si las herramientas no pueden responder, dilo. Hay horas sin datos (madrugadas y algunos huecos): no son caídas a cero.`;

type Msg = { role: "user" | "model"; text: string };

export async function POST(req: Request) {
  if (!process.env.GEMINI_API_KEY) {
    return Response.json({ error: "Falta GEMINI_API_KEY en .env.local" }, { status: 500 });
  }
  const { messages } = (await req.json()) as { messages: Msg[] };
  if (!Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: "Sin mensajes" }, { status: 400 });
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const contents: Content[] = messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] }));

  try {
    for (let step = 0; step < MAX_STEPS; step++) {
      const res = await ai.models.generateContent({
        model: MODEL,
        contents,
        config: { systemInstruction: SYSTEM, tools: [{ functionDeclarations: toolDeclarations }] },
      });

      const calls = res.functionCalls;
      if (!calls || calls.length === 0) {
        return Response.json({ reply: res.text ?? "No pude generar una respuesta." });
      }

      // El modelo pidió herramientas: las ejecutamos y le devolvemos los resultados.
      contents.push(res.candidates![0].content as Content);
      contents.push({
        role: "user",
        parts: calls.map((c) => ({
          functionResponse: { name: c.name!, response: { output: runTool(c.name!, c.args ?? {}) } },
        })),
      });
    }
    return Response.json({ reply: "No logré responder en el número de pasos permitido. Reformula la pregunta." });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("Error Gemini:", msg);
    // 429 = cuota de la API agotada (capa gratuita): se lo decimos claro al usuario
    if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("quota")) {
      return Response.json(
        { error: "Se alcanzó el límite de uso del modelo. Espera un minuto y vuelve a intentarlo." },
        { status: 429 },
      );
    }
    return Response.json({ error: "El modelo no respondió. Intenta de nuevo en un momento." }, { status: 502 });
  }
}
