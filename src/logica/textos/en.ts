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
  tutorialTitulo: "How to play",
  tutorial1: "Tap to drop the piece.",
  tutorial2: "Drop it right on top: perfect, and do it again for a combo.",
  tutorial3: "If something falls into the water, you lose a life. You have 3.",
  tutorialCuenta: "{n} of {total}",
  tutorialSiguiente: "Next",
  tutorialJugar: "Play",
  tutorialSaltar: "Skip",
  avisoObjetoReloj: "Hourglass: the next 5 pieces move slower",
  avisoObjetoCemento: "Cement: the hanging piece turns to stone when it lands",
  avisoCorazon: "New: with a heart you go on with 1 life",
  notaRetos: "Each challenge can only be played on its day. Past days can be viewed.",
  notaNiveles: "Beat each level to unlock the next. Tap a circle to see its goal.",
  notaTienda: "Spend your coins on items, pieces and scenery. You earn coins by playing.",
  entendido: "Got it",
  comoSeJuega: "How to play",
  volverAvisos: "Show tips again",
  avisosOlvidados: "Tips will show again",
};
