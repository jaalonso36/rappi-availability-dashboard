import Chat from "@/components/Chat";
import Dashboard from "@/components/Dashboard";
import { getBuckets, getGaps } from "@/lib/data";

export default function Home() {
  return (
    <main style={{ padding: 24, maxWidth: 1100, margin: "0 auto", fontFamily: "system-ui" }}>
      <h1>Disponibilidad de tiendas</h1>
      <p style={{ opacity: 0.7 }}>Tiendas visibles (synthetic_monitoring_visible_stores) · hora de Colombia</p>

      <Dashboard buckets={getBuckets()} gaps={getGaps()} />

      <Chat />

      <p style={{ fontSize: 13, opacity: 0.7 }}>
        Cada día cubre aprox. 06:11 a 00:06; las líneas cortadas son horas sin datos (por ejemplo, casi 1 h el 8 de
        febrero por la tarde), no caídas a cero.
      </p>
    </main>
  );
}
