// Piezas de hielo de los niveles del Glaciar (sexta versión, 4.1): resbalan
// sobre la torre y todo resbala sobre ellas. Salen de la semilla con un
// generador aparte (J10), así que no cambian la secuencia de formas ni las
// especiales, y van con el índice de la pieza: guardarla no la derrite. Puro:
// sin reloj, sin física y sin más azar que el de la semilla.
import { crearGenerador } from "./semilla.ts";

/** `cada`: una de cada tantas piezas es de hielo; `friccion`: la suya, en lugar de `FRICCION`. */
export type OpcionHielo = { cada: number; friccion: number };

/** Las primeras piezas nunca son de hielo. */
export const PIEZAS_SIN_HIELO = 2;
/** Rozamiento del hielo: planck lo mezcla con el de una pieza normal y queda en 0,2. */
export const FRICCION_HIELO = 0.05;

/** ¿Es de hielo la pieza `indice` de la secuencia (desde 0)? Una en cada tramo de `cada`. */
export function esDeHielo(semilla: string, indice: number, hielo: OpcionHielo | undefined): boolean {
  if (!hielo || indice < PIEZAS_SIN_HIELO) return false;
  const lugar = indice - PIEZAS_SIN_HIELO;
  const azar = crearGenerador(`${semilla}|hielo|${Math.floor(lugar / hielo.cada)}`);
  return lugar % hielo.cada === Math.floor(azar() * hielo.cada);
}
