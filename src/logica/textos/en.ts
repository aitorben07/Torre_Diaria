// Diccionario en inglés (C1): las mismas claves que el español. Si falta una,
// `npm run check` falla.
import type { Clave, Texto } from "./es.ts";

export const EN: Record<Clave, Texto> = {
  puntos: { uno: "{n} point", otros: "{n} points" },
  piezas: { uno: "{n} piece", otros: "{n} pieces" },
  // Próximos desbloqueos (C9)
  desbloqueoProximo: "Next unlock",
  desbloqueoListo: "You can buy",
  condicionMonedas: "{n} more coins",
  condicionAltura: "reach {n} m",
  condicionRacha: "{n}-day streak",
  condicionTemaListo: "piece theme",
  // Ajustes (C4)
  version: "Version {n}",
  // Retos (C21)
  cuentaAtrasHoras: "{horas} h {minutos} min",
  cuentaAtrasMinutos: "{minutos} min",
  nuevoRetoEn: "New challenge in {tiempo}",
  diaNoJugado: "not played",
};
