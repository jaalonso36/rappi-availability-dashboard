// Helpers puros (sin leer el JSON) para poder usarlos también en el navegador.
export const TZ = "America/Bogota";

export const fmtDateTime = (epoch: number) =>
  new Date(epoch * 1000).toLocaleString("es-CO", { timeZone: TZ, hour12: false });

export const fmtDay = (epoch: number) =>
  new Date(epoch * 1000).toLocaleDateString("es-CO", { timeZone: TZ, day: "2-digit", month: "short" });

export const dayKey = (epoch: number) =>
  new Date(epoch * 1000).toLocaleDateString("en-CA", { timeZone: TZ }); // YYYY-MM-DD

export const hourOf = (epoch: number) =>
  Number(new Date(epoch * 1000).toLocaleString("en-GB", { timeZone: TZ, hour: "2-digit", hour12: false })) % 24;

export const num = (x: number) => x.toLocaleString("es-CO");
