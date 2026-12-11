# Disponibilidad de tiendas: dashboard + chatbot

Prueba técnica Rappi (AI-Powered Dashboard). App web con dos partes:

1. **Dashboard**: tiendas visibles (`synthetic_monitoring_visible_stores`) del 1 al 11 de febrero de 2026, con KPIs, gráfico en el tiempo, perfil por hora y filtro de fechas. Hora de Colombia (GMT-5).
2. **Chatbot**: responde preguntas sobre esos datos con Gemini. El modelo no calcula: llama a herramientas (`lib/tools.ts`) que operan sobre los datos reales.

## Ejecutar en local
```
npm install
```
Crea `.env.local` en la raíz con tu clave de Google AI Studio (no se sube al repo):
```
GEMINI_API_KEY=tu_clave
# opcional: GEMINI_MODEL=gemini-3.5-flash-lite
```
```
npm run dev      # http://localhost:3000
```

## Datos
- `data/` (CSV originales, 201 archivos anchos de ~1 h) **no se sube**. `data-processed/series.json` es el resultado ya unido y sí se sube.
- Para regenerarlo desde los CSV: `node scripts/build-data.mjs`.
- Los huecos (noches y algunos cortes de exportación) quedan como "sin datos"; no se rellenan ni se tratan como cero.

## Estructura
- `scripts/build-data.mjs`: une y deduplica los CSV.
- `lib/data.ts`, `lib/format.ts`: resúmenes por ventana de 5 min y helpers de fecha.
- `components/`: `Dashboard`, `SeriesChart`, `HourChart`, `Chat`.
- `app/api/chat/route.ts`: endpoint del chatbot (bucle de function calling, máx. 5 rondas).
- `lib/tools.ts`: herramientas del chatbot.
- `NOTAS_IA.md`: registro de cómo se usó la IA y de las decisiones.

## Despliegue (Vercel)
Importar el repo y definir la variable de entorno `GEMINI_API_KEY`.

## Límites conocidos
- Los datos son una sola métrica agregada (sin detalle por tienda).
- No se sabe la causa de las caídas bruscas; son un hecho de los datos, no un diagnóstico.
