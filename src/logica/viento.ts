// Viento de los niveles y del reto experto (quinta versión, A1). Desvía la
// pieza soltada una distancia fija y conocida, `D`, mientras cae: no es una
// fuerza continua, así que se aprende, admite un perfecto y no tumba la torre.
// Depende solo de la semilla y del turno (el número de pieza soltada, no su
// índice en la secuencia): guardar una pieza no cambia el viento. Puro: sin
// reloj, sin física y sin más azar que el de la semilla.
import { crearGenerador } from "./semilla.ts";

/** `fuerza`: metros que se desvía la pieza con el viento entero (0,25, 0,40 o 0,55). */
export type OpcionViento = { fuerza: number };

/** Las primeras piezas caen sin viento. */
export const PIEZAS_SIN_VIENTO = 2;
/** El viento cambia cada tantas piezas. */
export const PIEZAS_POR_VIENTO = 3;
/** Intensidad de cada tramo: flojo o entero. */
export const INTENSIDADES = [0.6, 1] as const;

/**
 * Pasos de la caída en que se reparte el desvío. La pieza cae 1,8 m
 * (`HUECO_COLGADA`) y toca hacia el paso 36, así que llega ya sin el empuje.
 */
export const PASOS_DESVIO = 30;

/** Desvío en metros, con signo (positivo, a la derecha), de la pieza soltada en el turno `turno` (desde 0). */
export function desvioDe(semilla: string, turno: number, viento: OpcionViento | undefined): number {
  if (!viento || turno < PIEZAS_SIN_VIENTO) return 0;
  const tramo = Math.floor((turno - PIEZAS_SIN_VIENTO) / PIEZAS_POR_VIENTO);
  const azar = crearGenerador(`${semilla}|viento|${tramo}`);
  const sentido = azar() < 0.5 ? -1 : 1;
  const intensidad = INTENSIDADES[azar() < 0.5 ? 0 : 1];
  return sentido * intensidad * viento.fuerza;
}

/** Suma de los pesos 1, 2… 15, 15… 2, 1 de `parteDelDesvio`. */
const PESO_TOTAL = (PASOS_DESVIO / 2) * (PASOS_DESVIO / 2 + 1);

/** Parte del desvío que se recorre en el paso `n` de la caída (desde 0): sube, baja y es 0 desde `PASOS_DESVIO`. Entre todas suman 1. */
export function parteDelDesvio(n: number): number {
  return n < 0 || n >= PASOS_DESVIO ? 0 : Math.min(n + 1, PASOS_DESVIO - n) / PESO_TOTAL;
}
