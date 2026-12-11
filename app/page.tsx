import Chat from "@/components/Chat";
import Dashboard from "@/components/Dashboard";
import { getBuckets, getGaps } from "@/lib/data";

export default function Home() {
  return (
    <>
      <header className="header">
        <h1>Disponibilidad de tiendas</h1>
        <p>Tiendas visibles (synthetic_monitoring_visible_stores) · 1 a 11 de febrero de 2026 · hora de Colombia</p>
      </header>

      <div className="layout">
        <div>
          <Dashboard buckets={getBuckets()} gaps={getGaps()} />
          <p className="footnote" style={{ marginTop: 16 }}>
            Cada día cubre aprox. 06:11 a 00:06. Las horas sin datos (noches y algunos cortes, como casi 1 h el 8 de
            febrero por la tarde) no son caídas a cero.
          </p>
        </div>
        <aside className="side">
          <Chat />
        </aside>
      </div>
    </>
  );
}
