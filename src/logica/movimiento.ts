// Cómo se mueve lo que cuelga y lo que va y viene (duodécima versión): la
// carga es un péndulo, que frena en los extremos y corre por el centro; el cable
// de la grúa puede llevar otro balanceo más corto, y la base móvil, el vaivén de
// un barco. De cada uno se sabe dónde está, a qué velocidad va y cuánto se
// inclina, para que al soltar la pieza no cambie nada. La onda es un polinomio
// con la velocidad y la aceleración continuas, sin trigonometría, para que dé lo
// mismo en todos los navegadores. Puro.
import type { OpcionPlataforma } from "./simulacion.ts";

/** La grúa que se balancea. `amplitud`: metros que aparta la carga a cada lado; `periodo`: pasos de una ida y vuelta. */
export type OpcionGrua = { amplitud: number; periodo: number };

/** Pasos por segundo. */
const PASOS_S = 60;

export type Onda = { x: number; v: number };

/** Onda de -1 a 1 que en la fase 0 sale del centro hacia arriba. `v`, por unidad de fase. */
export function onda(fase: number): Onda {
  const f = fase - Math.floor(fase);
  const [p, s] = f < 0.25 ? [4 * f, 1] : f < 0.75 ? [2 - 4 * f, -1] : [4 * f - 4, 1];
  return { x: (p * (3 - p * p)) / 2, v: s * 6 * (1 - p * p) };
}

/** Largo del cable, en metros: cuanto más largo, menos se inclina la pieza. El del balanceo es el tramo del gancho. */
export const CABLE = 15;
export const CABLE_CORTO = 4;

/** Dónde está la base móvil en el paso `paso` y a qué velocidad va, en m/s. */
export function plataformaEn(paso: number, plataforma: OpcionPlataforma | undefined): Onda {
  if (!plataforma) return { x: 0, v: 0 };
  const { amplitud, velocidad } = plataforma;
  const porSegundo = velocidad / (4 * amplitud);
  const { x, v } = onda((paso / PASOS_S) * porSegundo);
  return { x: amplitud * x, v: amplitud * v * porSegundo };
}

/** Lo que el balanceo de la grúa aparta la carga en el paso `paso` y a qué velocidad, en m/s. */
export function balanceoEn(paso: number, grua: OpcionGrua | undefined): Onda {
  if (!grua) return { x: 0, v: 0 };
  const { x, v } = onda(paso / grua.periodo);
  return { x: grua.amplitud * x, v: (grua.amplitud * v * PASOS_S) / grua.periodo };
}

/** El vaivén de la carga tras `recorrida` metros a `velocidad` m/s de media: sale parada de un extremo. */
export function vaivenEn(recorrida: number, desdeDerecha: boolean, amplitud: number, velocidad: number): Onda {
  const { x, v } = onda(recorrida / (4 * amplitud) - 0.25);
  const lado = desdeDerecha ? -1 : 1;
  return { x: lado * amplitud * x, v: (lado * v * velocidad) / 4 };
}
