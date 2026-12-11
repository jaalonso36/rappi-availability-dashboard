"use client";

import { useEffect, useRef, useState } from "react";

type Msg = { role: "user" | "model"; text: string; error?: boolean };

const SUGGESTIONS = [
  "¿Cuál fue el pico máximo y cuándo ocurrió?",
  "¿A qué hora hay más tiendas visibles?",
  "¿Hubo caídas bruscas? ¿Cuándo?",
  "Compara el sábado 7 con el domingo 8",
];

export default function Chat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function ask(raw: string) {
    const text = raw.trim();
    if (!text || loading) return;
    const next: Msg[] = [...messages, { role: "user", text }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      // Los mensajes de error no se reenvían al modelo
      const history = next.filter((m) => !m.error).map(({ role, text }) => ({ role, text }));
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });
      const data = await res.json();
      setMessages([...next, data.reply ? { role: "model", text: data.reply } : { role: "model", text: data.error ?? "Error inesperado", error: true }]);
    } catch {
      setMessages([...next, { role: "model", text: "No se pudo conectar con el servidor.", error: true }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card chat">
      <h2>Pregúntale a los datos</h2>
      <div className="sub">Asistente con IA (Gemini). Las cifras salen de los datos, no del modelo.</div>

      <div className="chat-log" ref={logRef} aria-live="polite">
        {messages.length === 0 && (
          <div className="chips">
            {SUGGESTIONS.map((s) => (
              <button key={s} className="chip" onClick={() => ask(s)} disabled={loading}>{s}</button>
            ))}
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}${m.error ? " err" : ""}`}>{m.text}</div>
        ))}
        {loading && <div className="msg model">Pensando…</div>}
      </div>

      <form className="chat-form" onSubmit={(e) => { e.preventDefault(); ask(input); }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Escribe tu pregunta" aria-label="Pregunta" />
        <button type="submit" className="btn btn-primary" disabled={loading}>Enviar</button>
      </form>
    </section>
  );
}
