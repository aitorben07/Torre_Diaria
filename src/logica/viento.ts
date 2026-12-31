// Viento de los niveles y del reto experto (quinta versión, A1). Desde la
// duodécima versión es una fuerza: empuja la pieza todo el rato que vuela, más
// cuanto más ligera. A la torre la protege su propio peso: no la mueve.
// Depende solo de la semilla y del turno (el número de pieza soltada, no su
// índice en la secuencia): guardar una pieza no cambia el viento. Puro: sin
// reloj, sin física y sin más azar que el de la semilla.
import { masaDe } from "./bultos.ts";
import type { Pieza } from "./piezas.ts";
import { crearGenerador } from "./semilla.ts";

/** `fuerza`: metros que se desvía una maleta normal con el viento entero (0,25, 0,40 o 0,55). */
export type OpcionViento = { fuerza: number };

/** Las primeras piezas caen sin viento. */
export const PIEZAS_SIN_VIENTO = 2;
/** El viento cambia cada tantas piezas. */
export const PIEZAS_POR_VIENTO = 3;
/** Intensidad de cada tramo: flojo o entero. */
export const INTENSIDADES = [0.6, 1] as const;

/** Desvío en metros, con signo (positivo, a la derecha), de la pieza soltada en el turno `turno` (desde 0). */
export function desvioDe(semilla: string, turno: number, viento: OpcionViento | undefined): number {
  if (!viento || turno < PIEZAS_SIN_VIENTO) return 0;
  const tramo = Math.floor((turno - PIEZAS_SIN_VIENTO) / PIEZAS_POR_VIENTO);
  const azar = crearGenerador(`${semilla}|viento|${tramo}`);
  const sentido = azar() < 0.5 ? -1 : 1;
  const intensidad = INTENSIDADES[azar() < 0.5 ? 0 : 1];
  return sentido * intensidad * viento.fuerza;
}

/** Segundos de una caída normal, para los que vale la `fuerza`. */
const CAIDA_S = 0.63;

/**
 * Aceleración en m/s² con que empuja a la pieza (duodécima versión). Va con la
 * superficie que da al viento y contra el peso: a una caja de cartón se la lleva
 * más que a un baúl. A una maleta normal la desvía `desvio` metros.
 */
export function aceleracionDe(desvio: number, pieza: Pieza): number {
  if (desvio === 0) return 0;
  const vela = pieza.alto / masaDe(pieza);
  return ((2 * desvio) / (CAIDA_S * CAIDA_S)) * Math.min(1.7, Math.max(0.5, vela));
}
