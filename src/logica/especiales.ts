// Piezas especiales (H1 de la tercera versión, Anexo G con los cambios de
// impacto): dorada, pegajosa y cemento. Salen de la semilla con un generador
// aparte, así que son iguales para todos, no cambian la secuencia de formas y
// dan lo mismo se pidan en el orden que se pidan. Puro y determinista: sin
// reloj ni azar propio.
// - Reglas 3: una por tramo de 8 piezas (`<semilla>|especiales|<tramo>`).
// - Reglas 4 (C18): cada pieza puede serlo con probabilidad `PROB_ESPECIAL`
//   (`<semilla>|especiales4|<índice>`), con huecos de `HUECO_MIN` a `HUECO_MAX`.
import { t, type Clave, type Idioma } from "./idioma.ts";
import { crearGenerador } from "./semilla.ts";

export const ESPECIALES = ["dorada", "pegajosa", "cemento"] as const;
export type Especial = (typeof ESPECIALES)[number];

/** Ninguna especial antes de esta pieza (índice desde 0). */
export const PRIMERA_ESPECIAL = 8;
/** Exactamente una especial en cada tramo de tantas piezas desde `PRIMERA_ESPECIAL`. */
export const TRAMO_ESPECIAL = 8;
/** Pieza desde la que puede salir cada tipo: la dorada en el primer tramo, la pegajosa en el segundo y el cemento en el tercero. */
export const DESDE_ESPECIAL: Record<Especial, number> = { dorada: 8, pegajosa: 16, cemento: 24 };
/** Pesos de cada tipo entre los posibles de su tramo (Anexo G, propuesta a medir en L1). */
export const PESO_ESPECIAL: Record<Especial, number> = { dorada: 0.4, pegajosa: 0.3, cemento: 0.3 };
/** Monedas de más de una dorada colocada (H2). */
export const MONEDAS_DORADA = 10;
/** Primera versión de las reglas con especiales: la imagen de un día de antes no las pinta (H3). */
export const REGLAS_CON_ESPECIALES = 3;
const CLAVE_AVISO: Readonly<Record<Especial, Clave>> = { dorada: "especialDorada", pegajosa: "especialPegajosa", cemento: "especialCemento" };

/** Aviso de la primera vez que cuelga cada tipo (H3, Anexo G), en `idioma` (C27). */
export function avisoEspecial(especial: Especial, idioma: Idioma = "es"): string {
  return t(idioma, CLAVE_AVISO[especial]);
}

/** Los avisos en español (como en la v3). */
export const AVISO_ESPECIAL: Record<Especial, string> = {
  dorada: avisoEspecial("dorada"),
  pegajosa: avisoEspecial("pegajosa"),
  cemento: avisoEspecial("cemento"),
};

/** Primera versión de las reglas con el reparto por pieza (C18). */
export const REGLAS_REPARTO_POR_PIEZA = 4;
/** Reglas 4: probabilidad de que una pieza sea especial, si el hueco lo permite. */
export const PROB_ESPECIAL = 0.14;
/** Reglas 4: piezas como mínimo entre dos especiales (diferencia de índices). */
export const HUECO_MIN = 3;
/** Reglas 4: a tantas piezas de la anterior, la pieza es especial seguro. La primera cuenta desde `PRIMERA_ESPECIAL - HUECO_MIN`. */
export const HUECO_MAX = 16;

export type OpcionesEspeciales = {
  /** Con `false` no sale ninguna (niveles 1 a 3). Por defecto, `true`. */
  especiales?: boolean;
  /**
   * Reglas con que se juega (o se jugó) la partida: hasta las 3, una por
   * tramo; desde las 4, el reparto por pieza. Por defecto, el de las 4.
   */
  reglas?: number;
};

/** Tramo de la pieza `indice` (0 el de la pieza 8 a la 15), o -1 si va antes de la primera especial. */
export function tramoDe(indice: number): number {
  return indice < PRIMERA_ESPECIAL ? -1 : Math.floor((indice - PRIMERA_ESPECIAL) / TRAMO_ESPECIAL);
}

/** Tipo con los pesos de `PESO_ESPECIAL` entre los ya desbloqueados en la pieza `desde`. */
function tipoDe(valorAzar: number, desde: number): Especial {
  const posibles = ESPECIALES.filter((e) => DESDE_ESPECIAL[e] <= desde);
  const total = posibles.reduce((suma, e) => suma + PESO_ESPECIAL[e], 0);
  let valor = valorAzar * total;
  for (const e of posibles) {
    if (valor < PESO_ESPECIAL[e]) return e;
    valor -= PESO_ESPECIAL[e];
  }
  return posibles[posibles.length - 1]!;
}

/** Especial del tramo (reglas 3): su posición dentro del tramo y su tipo, del generador de ese tramo. */
export function especialDelTramo(semilla: string, tramo: number): { posicion: number; especial: Especial } {
  const azar = crearGenerador(`${semilla}|especiales|${tramo}`);
  const posicion = Math.floor(azar() * TRAMO_ESPECIAL);
  return { posicion, especial: tipoDe(azar(), PRIMERA_ESPECIAL + tramo * TRAMO_ESPECIAL) };
}

/**
 * Decisiones del reparto por pieza ya calculadas de cada semilla (I5): cada
 * especial depende de dónde salió la anterior, así que sin caché cada índice
 * costaría O(n), y `estado()` lo pide en cada fotograma. Como mucho
 * `MAX_CACHE` semillas; al pasar, se olvida la más antigua.
 */
type Reparto = { decisiones: (Especial | null)[]; ultima: number };
const MAX_CACHE = 8;
const cache = new Map<string, Reparto>();

function repartoDe(semilla: string): Reparto {
  let reparto = cache.get(semilla);
  if (!reparto) {
    reparto = { decisiones: [], ultima: PRIMERA_ESPECIAL - HUECO_MIN };
    cache.set(semilla, reparto);
    if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value!);
  }
  return reparto;
}

/** Especial de la pieza `indice` con el reparto por pieza (reglas 4, C18). */
function especialPorPieza(semilla: string, indice: number): Especial | null {
  const reparto = repartoDe(semilla);
  for (let i = reparto.decisiones.length; i <= indice; i++) {
    let especial: Especial | null = null;
    const hueco = i - reparto.ultima;
    if (i >= PRIMERA_ESPECIAL && hueco >= HUECO_MIN) {
      const azar = crearGenerador(`${semilla}|especiales4|${i}`);
      const sale = azar() < PROB_ESPECIAL;
      const tipo = azar();
      if (sale || hueco >= HUECO_MAX) especial = tipoDe(tipo, i);
    }
    if (especial) reparto.ultima = i;
    reparto.decisiones.push(especial);
  }
  return reparto.decisiones[indice]!;
}

/** ¿Qué especial es la pieza `indice` de `semilla`? `null` si es normal. */
export function especialDe(
  semilla: string,
  indice: number,
  { especiales = true, reglas = REGLAS_REPARTO_POR_PIEZA }: OpcionesEspeciales = {},
): Especial | null {
  if (!especiales || indice < PRIMERA_ESPECIAL || !Number.isInteger(indice)) return null;
  if (reglas >= REGLAS_REPARTO_POR_PIEZA) return especialPorPieza(semilla, indice);
  const tramo = tramoDe(indice);
  const { posicion, especial } = especialDelTramo(semilla, tramo);
  return indice - PRIMERA_ESPECIAL - tramo * TRAMO_ESPECIAL === posicion ? especial : null;
}
