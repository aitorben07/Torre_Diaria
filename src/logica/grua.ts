// La grúa que se balancea (décima versión): el cable va de lado a lado mientras
// la pieza cruza, así que a ratos corre más y a ratos menos. Una onda suave sin
// trigonometría, para que dé lo mismo en todos los navegadores. Puro.

/** `amplitud`: metros que se aparta la pieza de su sitio a cada lado; `periodo`: pasos de una ida y vuelta. */
export type OpcionGrua = { amplitud: number; periodo: number };

/** Metros que el balanceo aparta la pieza en el paso `paso`; 0 sin él. */
export function balanceoDe(paso: number, grua: OpcionGrua | undefined): number {
  if (!grua) return 0;
  const fase = (paso % grua.periodo) / grua.periodo;
  // De 0 sube a 1, baja a -1 y vuelve a 0, con las puntas redondeadas.
  const punta = fase < 0.25 ? 4 * fase : fase < 0.75 ? 2 - 4 * fase : 4 * fase - 4;
  return grua.amplitud * ((punta * (3 - punta * punta)) / 2);
}
