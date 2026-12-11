"use client";

import { useState } from "react";

type Msg = { role: "user" | "model"; text: string };

export default function Chat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    const next: Msg[] = [...messages, { role: "user", text }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const data = await res.json();
      setMessages([...next, { role: "model", text: data.reply ?? data.error ?? "Error inesperado" }]);
    } catch {
      setMessages([...next, { role: "model", text: "No se pudo conectar con el servidor." }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section style={{ border: "1px solid #8884", borderRadius: 8, padding: 16, marginTop: 24 }}>
      <h2 style={{ fontSize: 18, marginTop: 0 }}>Pregúntale a los datos</h2>
      <div style={{ minHeight: 80, maxHeight: 320, overflowY: "auto", display: "grid", gap: 8 }}>
        {messages.length === 0 && <p style={{ opacity: 0.6 }}>Ej.: ¿Cuál fue el pico máximo y cuándo ocurrió?</p>}
        {messages.map((m, i) => (
          <div key={i} style={{ justifySelf: m.role === "user" ? "end" : "start", maxWidth: "85%", padding: "8px 12px", borderRadius: 8, background: m.role === "user" ? "#FF441F22" : "#8882", whiteSpace: "pre-wrap" }}>
            {m.text}
          </div>
        ))}
        {loading && <div style={{ opacity: 0.6 }}>Pensando…</div>}
      </div>
      <form onSubmit={send} style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Escribe tu pregunta" style={{ flex: 1, padding: 8 }} />
        <button type="submit" disabled={loading}>Enviar</button>
      </form>
    </section>
  );
}
