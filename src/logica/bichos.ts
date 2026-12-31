// Los bichos que visitan la torre (novena y décima versión). Se posan en la
// pieza de arriba, a un lado, y se los aplasta soltando la siguiente encima, con
// el mismo toque de siempre. La despistada solo da puntos; el carpintero picotea
// y, si se le deja, tira la última pieza; el jefe hace lo mismo y aguanta varios
// golpes: con cada uno se retira un turno, manda a su bandada y vuelve. La
// bandada no se posa: pasa y empuja lo de arriba, salvo que un perfecto la
// espante. Aquí se decide cuándo viene cada uno: solo depende de la
// semilla y del turno, con generadores aparte, así que no cambia las piezas, el
// viento ni las especiales. Puro: sin física ni reloj.
import { crearGenerador } from "./semilla.ts";

export type TipoBicho = "despistada" | "carpintero" | "jefe";

/** Cada bicho, desde qué altura (m) y, si vuelve, cada cuántos turnos más o menos. */
export type OpcionBichos = {
  despistada?: { desde: number; cada: number };
  carpintero?: { desde: number; cada: number };
  bandada?: { desde: number; cada: number };
  /** `vidas`: golpes que aguanta; `cada`: metros hasta el siguiente (sin él, viene una vez). */
  jefe?: { desde: number; vidas: number; cada?: number };
};

/** Los de la partida libre: la despistada desde los 5 m, y una batalla cada 25. El reto diario, el experto y la semana no llevan. */
export const BICHOS_LIBRE: OpcionBichos = { despistada: { desde: 5, cada: 5 }, carpintero: { desde: 12, cada: 9 }, bandada: { desde: 18, cada: 8 }, jefe: { desde: 25, vidas: 3, cada: 25 } };

export const PUNTOS_BICHO: Readonly<Record<TipoBicho, number>> = { despistada: 50, carpintero: 40, jefe: 40 };
/** Por vencer al jefe, además de cada golpe. */
export const PUNTOS_JEFE_VENCIDO = 200;
/** Por espantar a la bandada con un perfecto. */
export const PUNTOS_BANDADA = 20;
/** Piezas que se colocan sin aplastarlo hasta que el que pica tira la última. */
export const PACIENCIA = 2;
/** Lo que empuja la bandada a la última pieza, en m/s: resbala unos 7 cm. */
export const EMPUJE_BANDADA = 1;
/** Margen, en metros a cada lado de la pieza que cae, con que se aplasta: el jefe es más grande. */
export const MARGEN_APLASTAR: Readonly<Record<TipoBicho, number>> = { despistada: 0.06, carpintero: 0.06, jefe: 0.16 };

/** ¿Viene en este turno? Una vez en cada tramo de `cada` turnos, en uno al azar. */
function toca(semilla: string, nombre: string, turno: number, cada: number): boolean {
  return turno % cada === Math.floor(crearGenerador(`${semilla}|${nombre}|${Math.floor(turno / cada)}`)() * cada);
}

/** Quién llega a la torre en este turno, o `null`. El carpintero manda sobre la despistada. */
export function visitaDe(semilla: string, turno: number, altura: number, bichos: OpcionBichos): "despistada" | "carpintero" | null {
  for (const tipo of ["carpintero", "despistada"] as const) {
    const opcion = bichos[tipo];
    if (opcion && altura >= opcion.desde && toca(semilla, tipo, turno, opcion.cada)) return tipo;
  }
  return null;
}

/** Hacia dónde empuja la bandada de este turno (-1 o 1), o 0 si no pasa. */
export function bandadaDe(semilla: string, turno: number, altura: number, bandada: OpcionBichos["bandada"]): number {
  if (!bandada || altura < bandada.desde || !toca(semilla, "bandada", turno, bandada.cada)) return 0;
  return ladoBandada(semilla, turno);
}

export function ladoBandada(semilla: string, turno: number): number {
  return crearGenerador(`${semilla}|bandada-lado|${turno}`)() < 0.5 ? -1 : 1;
}

/** Dónde se posa: a qué parte del medio ancho de la pieza, con su lado (-1 a 1). Hacia el borde, para que haya que elegir. */
export function sitioDe(semilla: string, turno: number, tipo: TipoBicho): number {
  const azar = crearGenerador(`${semilla}|sitio-${tipo}|${turno}`);
  const lado = azar() < 0.5 ? -1 : 1;
  return lado * (tipo === "despistada" ? 0.35 + azar() * 0.5 : 0.5 + azar() * 0.35);
}
