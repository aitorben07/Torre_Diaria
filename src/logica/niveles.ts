// Niveles tipo saga (E1, Anexo 1, 6, con el recorte I1 de impacto): los 10
// primeros, en el Puerto, con semilla fija, objetivo corto y tres
// estrellas. Los umbrales de estrellas salen de `npm run medir:niveles` (E2;
// `p1` y los que van por piezas, de la sexta versión), no a ojo (S26). Todo es puro: la página aplica
// `registrarNivel` al progreso con `Guardado.cambiar`.
// La quinta versión (C) añade dos mundos de 15 niveles, cada uno con su
// mecánica: la Ciudad, con viento, y las Nubes, con plataforma móvil; la
// sexta, el Glaciar, con piezas de hielo. La décima los rehace con grúa,
// paquetes, bichos y jefes. Los propone `scripts/generar-niveles.ts` y los comprueba `medir:niveles`.
import { premioNivel } from "./economia.ts";
import type { Progreso } from "./progreso.ts";
import type { OpcionBichos } from "./bichos.ts";
import type { OpcionGrua } from "./grua.ts";
import type { Base, Objetivo, OpcionesPartida, OpcionPlataforma } from "./simulacion.ts";
import type { FormasSecuencia } from "./piezas.ts";
import { FRICCION_HIELO, type OpcionHielo } from "./hielo.ts";
import { VIDAS_INICIALES, VIDAS_MAX } from "./puntuacion.ts";
import { t, type Idioma } from "./idioma.ts";
import type { OpcionViento } from "./viento.ts";

/** Los mundos, con el mismo identificador que su escenario (`catalogo.ts`). */
export type Mundo = "puerto" | "ciudad" | "nubes" | "glaciar";

/**
 * Cada mundo, con su primer y su último nivel y las estrellas que pide su
 * puerta, sumando las de todos los anteriores (sexta versión). En orden. Las
 * puertas se comprueban con `medir:niveles`.
 */
export const MUNDOS: ReadonlyArray<{ id: Mundo; desde: number; hasta: number; estrellas: number }> = [
  { id: "puerto", desde: 1, hasta: 10, estrellas: 0 },
  { id: "ciudad", desde: 11, hasta: 25, estrellas: 15 },
  { id: "nubes", desde: 26, hasta: 40, estrellas: 30 },
  { id: "glaciar", desde: 41, hasta: 55, estrellas: 45 },
];

export type Nivel = {
  numero: number;
  mundo: Mundo;
  /** Semilla fija, `nivel-<n>` en el Puerto y la de su fila en los demás: el mismo nivel tiene siempre las mismas piezas. */
  semilla: string;
  vidas: number;
  /** Velocidad de la primera pieza, en m/s. */
  velocidad: number;
  formas: FormasSecuencia;
  objetivo: Objetivo;
  /** Viento de la partida (C1); sin el campo, no hay. */
  viento?: OpcionViento;
  /** Plataforma móvil de la partida (C1); sin el campo, está quieta. */
  plataforma?: OpcionPlataforma;
  /** Piezas de hielo de la partida (sexta versión); sin el campo, no hay. */
  hielo?: OpcionHielo;
  /** Grúa que se balancea (décima versión); sin el campo, va recta. */
  grua?: OpcionGrua;
  /** Bichos que vienen a la torre (décima versión). */
  bichos?: OpcionBichos;
  /** Paquetes que alcanzar (décima versión). */
  objetos?: OpcionesPartida["objetos"];
  /** Dos bases en vez de una (undécima versión). */
  torres?: OpcionesPartida["torres"];
  /**
   * Con qué se ganan las estrellas, además de cumplir el objetivo. Por piezas,
   * menos es mejor: donde los puntos ya vienen dados al ganar o premian jugar
   * peor (objetivos de puntos, combo y perfectos).
   */
  estrellasPor: "puntos" | "piezas";
  /** Puntos o piezas colocadas para 1, 2 y 3 estrellas; sin llegar a `p1` se gana con 0. */
  p1: number;
  p2: number;
  p3: number;
  /** El último del mundo: más largo. */
  jefe: boolean;
};

/** Las filas desde el nivel 11 llevan su semilla escrita. */
type Fila = Omit<Nivel, "numero" | "mundo" | "semilla" | "jefe" | "estrellasPor"> & { semilla?: string };

// Las tres plataformas móviles (C3). Van y vienen en 8 s, igual que la pieza a
// 1,3 m/s: ahí las dos se cruzan siempre en el mismo sitio, así que los niveles
// de las Nubes empiezan más deprisa.
const P04: OpcionPlataforma = { amplitud: 0.4, velocidad: 0.2 };
const P06: OpcionPlataforma = { amplitud: 0.6, velocidad: 0.3 };
const P08: OpcionPlataforma = { amplitud: 0.8, velocidad: 0.4 };
/** Hielo del Glaciar: una de cada `cada` piezas. */
const hielo = (cada: number): OpcionHielo => ({ cada, friccion: FRICCION_HIELO });

// La grúa que se balancea (décima versión), cada vez más lejos y más deprisa.
const G1: OpcionGrua = { amplitud: 0.35, periodo: 160 };
const G2: OpcionGrua = { amplitud: 0.5, periodo: 140 };
const G3: OpcionGrua = { amplitud: 0.65, periodo: 130 };
// Los bichos: el despistado, a menudo cuando hay que aplastar unos cuantos.
const DESPISTADO: OpcionBichos = { despistada: { desde: 1, cada: 3 } };
const PICA: OpcionBichos = { carpintero: { desde: 1.5, cada: 4 } };
const BANDADA: OpcionBichos = { bandada: { desde: 1.5, cada: 3 } };
/** Las dos bases de los niveles con dos torres (undécima versión): la pieza las cruza a las dos en cada pasada. */
export const DOS_TORRES: readonly Base[] = [{ x: -1.9, medio: 1.1 }, { x: 1.9, medio: 1.1 }];
/** Los paquetes que alcanzar, `[x, altura]`: los que comparten x van en la misma columna. */
const paquetes = (...o: Array<[number, number]>): Pick<Nivel, "objetivo" | "objetos"> => ({ objetivo: { tipo: "objetos", objetos: o.length }, objetos: o.map(([x, y]) => ({ x, y })) });

// Décima versión: la tabla se rehace para que cada 3 a 5 niveles haya algo
// nuevo, que primero se enseña solo y luego se mezcla, y cada mundo acaba en
// batalla con un jefe. Del 1 al 3 y el 5 son los de siempre (E2, L2): enseñan a
// soltar, a subir, a acertar y a encadenar. Las estrellas ya ganadas se
// conservan: van por número de nivel. Los demás salen de los planos de
// `scripts/generar-niveles.ts`, con sus umbrales medidos, no a ojo.
const FILAS: Fila[] = [
  { vidas: 3, velocidad: 1.1, formas: "faciles", objetivo: { tipo: "piezas", piezas: 5 }, p1: 100, p2: 150, p3: 200 },
  { vidas: 3, velocidad: 1.1, formas: "faciles", objetivo: { tipo: "altura", metros: 3 }, p1: 50, p2: 70, p3: 100 },
  { vidas: 3, velocidad: 1.1, formas: "faciles", objetivo: { tipo: "perfectos", perfectos: 4 }, p1: 8, p2: 6, p3: 5 },
  // Puerto: paquetes (4), grúa (6), el despistado (7), base móvil (8), paquetes con grúa (9) y el primer jefe (10).
  { semilla: "nivel-4-1", vidas: 3, velocidad: 1.1, formas: "faciles", ...paquetes([-1.1, 1.5], [1.1, 2.4], [-1.1, 3.3]), p1: 12, p2: 10, p3: 9 },
  { vidas: 3, velocidad: 1.0, formas: "todas", objetivo: { tipo: "combo", combo: 4 }, p1: 8, p2: 6, p3: 5 },
  { semilla: "nivel-6-1", vidas: 3, velocidad: 1.2, formas: "todas", objetivo: { tipo: "altura", metros: 7 }, grua: G1, p1: 500, p2: 650, p3: 700 },
  { semilla: "nivel-7-1", vidas: 3, velocidad: 1.2, formas: "faciles", objetivo: { tipo: "bichos", bichos: 3 }, bichos: DESPISTADO, p1: 12, p2: 10, p3: 9 },
  { semilla: "nivel-8-1", vidas: 3, velocidad: 1.4, formas: "todas", objetivo: { tipo: "piezas", piezas: 12 }, plataforma: P04, p1: 450, p2: 600, p3: 650 },
  { semilla: "nivel-9-25", vidas: 3, velocidad: 1.7, formas: "todas", ...paquetes([-1.1, 1.8], [1.1, 2.8], [-1.1, 3.8], [1.1, 4.8]), grua: G1, p1: 16, p2: 14, p3: 13 },
  { semilla: "nivel-10-1", vidas: 3, velocidad: 1.4, formas: "todas", objetivo: { tipo: "jefe" }, bichos: { jefe: { desde: 5, vidas: 3 } }, p1: 16, p2: 14, p3: 13 },
  // Ciudad, con viento: 11 a 13 lo enseñan; después, el que pica (14) y la bandada (18), y se mezclan con lo del Puerto.
  { semilla: "nivel-11-1", vidas: 3, velocidad: 1.3, formas: "faciles", objetivo: { tipo: "piezas", piezas: 10 }, viento: { fuerza: 0.25 }, p1: 400, p2: 500, p3: 550 },
  { semilla: "nivel-12-1", vidas: 3, velocidad: 1.3, formas: "todas", objetivo: { tipo: "altura", metros: 6 }, viento: { fuerza: 0.25 }, p1: 400, p2: 500, p3: 550 },
  { semilla: "nivel-13-1", vidas: 3, velocidad: 1.3, formas: "todas", objetivo: { tipo: "perfectos", perfectos: 8 }, viento: { fuerza: 0.25 }, p1: 12, p2: 10, p3: 9 },
  { semilla: "nivel-14-1", vidas: 3, velocidad: 1.1, formas: "faciles", objetivo: { tipo: "bichos", bichos: 2 }, viento: { fuerza: 0.25 }, bichos: PICA, p1: 16, p2: 14, p3: 13 },
  { semilla: "nivel-15-170", vidas: 3, velocidad: 1.5, formas: "todas", ...paquetes([1.1, 1.6], [-1.1, 2.8], [1.1, 3.6]), viento: { fuerza: 0.4 }, p1: 15, p2: 13, p3: 12 },
  { semilla: "nivel-16-51", vidas: 3, velocidad: 1.3, formas: "todas", objetivo: { tipo: "puntos", puntos: 700 }, viento: { fuerza: 0.4 }, bichos: { despistada: { desde: 2, cada: 4 } }, p1: 18, p2: 16, p3: 15 },
  { semilla: "nivel-17-6", vidas: 2, velocidad: 1.6, formas: "todas", objetivo: { tipo: "piezas", piezas: 18 }, viento: { fuerza: 0.4 }, grua: G2, p1: 500, p2: 650, p3: 1200 },
  { semilla: "nivel-18-26", vidas: 2, velocidad: 1.7, formas: "todas", objetivo: { tipo: "perfectos", perfectos: 12 }, viento: { fuerza: 0.25 }, bichos: BANDADA, p1: 17, p2: 15, p3: 13 },
  { semilla: "nivel-19-9", vidas: 2, velocidad: 1.7, formas: "todas", objetivo: { tipo: "alturaConPiezas", metros: 8, piezas: 16 }, viento: { fuerza: 0.4 }, grua: G1, p1: 500, p2: 650, p3: 850 },
  { semilla: "nivel-20-1", vidas: 3, velocidad: 1.3, formas: "faciles", objetivo: { tipo: "torres", metros: 3 }, torres: DOS_TORRES, viento: { fuerza: 0.25 }, p1: 14, p2: 12, p3: 11 },
  { semilla: "nivel-21-9", vidas: 2, velocidad: 1.5, formas: "todas", objetivo: { tipo: "combo", combo: 7 }, viento: { fuerza: 0.4 }, plataforma: P04, p1: 11, p2: 9, p3: 8 },
  { semilla: "nivel-22-4", vidas: 3, velocidad: 1.7, formas: "todas", objetivo: { tipo: "bichos", bichos: 5 }, viento: { fuerza: 0.55 }, bichos: { ...DESPISTADO, ...PICA }, p1: 18, p2: 16, p3: 15 },
  { semilla: "nivel-23-31", vidas: 2, velocidad: 1.6, formas: "todas", ...paquetes([-1.1, 2], [1.1, 3], [-1.1, 4], [1.1, 4.8]), viento: { fuerza: 0.4 }, grua: G2, p1: 16, p2: 14, p3: 13 },
  { semilla: "nivel-24-5", vidas: 3, velocidad: 1.8, formas: "todas", objetivo: { tipo: "torres", metros: 5 }, torres: DOS_TORRES, viento: { fuerza: 0.4 }, p1: 19, p2: 17, p3: 16 },
  { semilla: "nivel-25-6", vidas: 3, velocidad: 2, formas: "todas", objetivo: { tipo: "jefe" }, viento: { fuerza: 0.55 }, bichos: { ...BANDADA, jefe: { desde: 6, vidas: 4 } }, p1: 24, p2: 19, p3: 18 },
  // Nubes: la base móvil, cada vez más larga, con todo lo anterior.
  { semilla: "nivel-26-1", vidas: 3, velocidad: 1.4, formas: "faciles", objetivo: { tipo: "altura", metros: 7 }, plataforma: P04, p1: 550, p2: 700, p3: 750 },
  { semilla: "nivel-27-1", vidas: 3, velocidad: 1.4, formas: "faciles", ...paquetes([-1.1, 1.6], [1.1, 2.4]), plataforma: P04, p1: 11, p2: 9, p3: 8 },
  { semilla: "nivel-28-3", vidas: 3, velocidad: 1.4, formas: "todas", objetivo: { tipo: "perfectos", perfectos: 8 }, plataforma: P04, p1: 12, p2: 10, p3: 9 },
  { semilla: "nivel-29-2", vidas: 2, velocidad: 1.7, formas: "todas", objetivo: { tipo: "piezas", piezas: 16 }, plataforma: P06, grua: G1, p1: 500, p2: 650, p3: 950 },
  { semilla: "nivel-30-54", vidas: 3, velocidad: 1.6, formas: "todas", objetivo: { tipo: "bichos", bichos: 5 }, plataforma: P06, bichos: { ...DESPISTADO, ...PICA }, p1: 17, p2: 15, p3: 14 },
  { semilla: "nivel-31-7", vidas: 2, velocidad: 1.8, formas: "todas", objetivo: { tipo: "alturaConPiezas", metros: 10, piezas: 30 }, plataforma: P06, p1: 700, p2: 950, p3: 1100 },
  { semilla: "nivel-32-1", vidas: 3, velocidad: 1.4, formas: "todas", objetivo: { tipo: "combo", combo: 8 }, plataforma: P06, p1: 12, p2: 10, p3: 9 },
  { semilla: "nivel-33-3", vidas: 2, velocidad: 1.6, formas: "todas", objetivo: { tipo: "altura", metros: 10 }, plataforma: P06, bichos: BANDADA, p1: 750, p2: 950, p3: 1000 },
  { semilla: "nivel-34-7", vidas: 2, velocidad: 1.8, formas: "todas", objetivo: { tipo: "torres", metros: 6 }, torres: DOS_TORRES, plataforma: P04, p1: 23, p2: 21, p3: 20 },
  { semilla: "nivel-35-3", vidas: 2, velocidad: 1.8, formas: "todas", objetivo: { tipo: "puntos", puntos: 1000 }, plataforma: P08, bichos: { despistada: { desde: 2, cada: 4 } }, p1: 22, p2: 20, p3: 14 },
  { semilla: "nivel-36-9", vidas: 1, velocidad: 1.6, formas: "todas", objetivo: { tipo: "piezas", piezas: 18 }, plataforma: P06, bichos: { ...PICA, ...BANDADA }, p1: 650, p2: 850, p3: 900 },
  { semilla: "nivel-37-17", vidas: 2, velocidad: 1.5, formas: "todas", objetivo: { tipo: "bichos", bichos: 6 }, plataforma: P08, bichos: { ...DESPISTADO, ...PICA }, p1: 20, p2: 18, p3: 17 },
  { semilla: "nivel-38-12", vidas: 2, velocidad: 1.8, formas: "todas", objetivo: { tipo: "altura", metros: 9 }, viento: { fuerza: 0.25 }, plataforma: P06, grua: G1, p1: 600, p2: 750, p3: 850 },
  { semilla: "nivel-39-14", vidas: 3, velocidad: 1.8, formas: "todas", objetivo: { tipo: "torres", metros: 4 }, torres: DOS_TORRES, plataforma: P06, bichos: DESPISTADO, p1: 16, p2: 14, p3: 13 },
  { semilla: "nivel-40-21", vidas: 2, velocidad: 1.8, formas: "todas", objetivo: { tipo: "jefe" }, viento: { fuerza: 0.4 }, plataforma: P06, bichos: { ...BANDADA, jefe: { desde: 6, vidas: 4 } }, p1: 21, p2: 19, p3: 18 },
  // Glaciar: el hielo, una de cada 4 piezas, de cada 3 y de cada 2; el jefe lo junta todo.
  { semilla: "nivel-41-1", vidas: 3, velocidad: 1.2, formas: "faciles", objetivo: { tipo: "altura", metros: 7 }, hielo: hielo(4), p1: 300, p2: 400, p3: 450 },
  { semilla: "nivel-42-1", vidas: 3, velocidad: 1.3, formas: "todas", objetivo: { tipo: "piezas", piezas: 12 }, hielo: hielo(4), p1: 500, p2: 650, p3: 700 },
  { semilla: "nivel-43-1", vidas: 3, velocidad: 1.2, formas: "faciles", ...paquetes([1.1, 1.8], [-1.1, 2.6]), hielo: hielo(4), p1: 11, p2: 9, p3: 8 },
  { semilla: "nivel-44-32", vidas: 2, velocidad: 1.6, formas: "todas", objetivo: { tipo: "bichos", bichos: 5 }, hielo: hielo(3), bichos: { ...DESPISTADO, ...PICA }, p1: 17, p2: 15, p3: 14 },
  { semilla: "nivel-45-17", vidas: 2, velocidad: 1.7, formas: "todas", objetivo: { tipo: "puntos", puntos: 1000 }, hielo: hielo(3), grua: G1, p1: 25, p2: 23, p3: 17 },
  { semilla: "nivel-46-6", vidas: 3, velocidad: 1.3, formas: "todas", objetivo: { tipo: "combo", combo: 8 }, hielo: hielo(3), p1: 12, p2: 10, p3: 9 },
  { semilla: "nivel-47-7", vidas: 1, velocidad: 1.5, formas: "todas", objetivo: { tipo: "piezas", piezas: 16 }, viento: { fuerza: 0.4 }, hielo: hielo(3), bichos: PICA, p1: 700, p2: 900, p3: 1050 },
  { semilla: "nivel-48-16", vidas: 2, velocidad: 1.5, formas: "todas", objetivo: { tipo: "perfectos", perfectos: 14 }, hielo: hielo(3), bichos: BANDADA, p1: 19, p2: 17, p3: 16 },
  { semilla: "nivel-49-5", vidas: 2, velocidad: 1.7, formas: "todas", ...paquetes([-1.1, 2], [1.1, 3], [-1.1, 4], [1.1, 5]), viento: { fuerza: 0.4 }, plataforma: P06, hielo: hielo(3), grua: G2, p1: 16, p2: 14, p3: 13 },
  { semilla: "nivel-50-2", vidas: 3, velocidad: 2, formas: "todas", objetivo: { tipo: "torres", metros: 6 }, torres: DOS_TORRES, hielo: hielo(2), p1: 27, p2: 21, p3: 20 },
  { semilla: "nivel-51-2", vidas: 3, velocidad: 1.5, formas: "todas", objetivo: { tipo: "bichos", bichos: 5 }, viento: { fuerza: 0.25 }, hielo: hielo(2), bichos: { ...DESPISTADO, ...PICA }, p1: 17, p2: 15, p3: 14 },
  { semilla: "nivel-52-164", vidas: 3, velocidad: 1.6, formas: "todas", objetivo: { tipo: "puntos", puntos: 1100 }, hielo: hielo(2), bichos: BANDADA, p1: 21, p2: 19, p3: 17 },
  { semilla: "nivel-53-1", vidas: 3, velocidad: 1.6, formas: "todas", objetivo: { tipo: "alturaConPiezas", metros: 11, piezas: 34 }, plataforma: P06, hielo: hielo(2), p1: 800, p2: 1000, p3: 1050 },
  { semilla: "nivel-54-6", vidas: 2, velocidad: 1.6, formas: "todas", objetivo: { tipo: "torres", metros: 5 }, torres: DOS_TORRES, hielo: hielo(3), bichos: PICA, p1: 22, p2: 20, p3: 19 },
  { semilla: "nivel-55-26", vidas: 3, velocidad: 1.6, formas: "todas", objetivo: { tipo: "jefe" }, viento: { fuerza: 0.25 }, plataforma: P06, hielo: hielo(2), bichos: { jefe: { desde: 6, vidas: 5 } }, p1: 21, p2: 19, p3: 18 },
];

export const NIVELES: readonly Nivel[] = FILAS.map((fila, i) => {
  const numero = i + 1;
  const mundo = mundoDe(numero);
  return { ...fila, numero, estrellasPor: estrellasPorDe(fila.objetivo), mundo: mundo.id, semilla: fila.semilla ?? `nivel-${numero}`, jefe: numero === mundo.hasta };
});

export function estrellasPorDe({ tipo }: Objetivo): Nivel["estrellasPor"] {
  return tipo === "piezas" || tipo === "altura" || tipo === "alturaConPiezas" ? "puntos" : "piezas";
}

export const ESTRELLAS_POR_NIVEL = 3;
/** Primer nivel con piezas especiales (H1). */
export const NIVEL_ESPECIALES = 4;
/** Primer nivel en que se puede guardar una pieza (C1): los del Puerto siguen como estaban. */
export const NIVEL_GUARDAR = 11;

/** El mundo del nivel `numero` (el último, si se pasa). */
export function mundoDe(numero: number): (typeof MUNDOS)[number] {
  return MUNDOS.find((m) => numero <= m.hasta) ?? MUNDOS.at(-1)!;
}

export function nivelesDe(mundo: Mundo): Nivel[] {
  return NIVELES.filter((n) => n.mundo === mundo);
}

export function nivelPorNumero(numero: number): Nivel | null {
  return NIVELES[numero - 1] ?? null;
}

/** Primer nivel con ayuda para quien pierde varias veces seguidas (sexta versión). */
export const NIVEL_AYUDA = 4;
/** Derrotas seguidas en el mismo nivel que dan una vida más, y las que además frenan la pieza y el viento. */
export const DERROTAS_VIDA = 3;
export const DERROTAS_FRENO = 6;
/**
 * Con el freno, la primera pieza va como mucho a esta velocidad y el viento,
 * a la mitad. Medido con `medir:niveles`: multiplicar la velocidad por 0,85,
 * sin tocar el viento, solo abría 12 de los 33 niveles del 8 al 40 al novato.
 */
export const VELOCIDAD_AYUDA = 0.7;
export const VIENTO_AYUDA = 0.5;

/** Lo que cambia en el nivel tras `derrotas` seguidas en él. */
function conAyuda(nivel: Nivel, derrotas: number): Nivel {
  if (nivel.numero < NIVEL_AYUDA || derrotas < DERROTAS_VIDA) return nivel;
  const conVida = { ...nivel, vidas: Math.min(VIDAS_MAX, nivel.vidas + 1) };
  if (derrotas < DERROTAS_FRENO) return conVida;
  return {
    ...conVida,
    velocidad: Math.min(VELOCIDAD_AYUDA, nivel.velocidad),
    ...(nivel.viento ? { viento: { fuerza: nivel.viento.fuerza * VIENTO_AYUDA } } : {}),
    ...(nivel.grua ? { grua: { ...nivel.grua, amplitud: nivel.grua.amplitud * VIENTO_AYUDA } } : {}),
  };
}

/** Opciones de la partida del nivel, con la ayuda de quien lleva `derrotas` seguidas en él: van en `data-opciones` y bastan para repetirla con `jugar` (G3). */
export function opcionesDeNivel(deLaTabla: Nivel, derrotas: number = 0): OpcionesPartida {
  const nivel = conAyuda(deLaTabla, derrotas);
  const opciones: OpcionesPartida = { vidas: nivel.vidas, velocidad: nivel.velocidad, formas: nivel.formas, objetivo: nivel.objetivo, modo: "nivel" };
  if (nivel.viento) opciones.viento = nivel.viento;
  if (nivel.plataforma) opciones.plataforma = nivel.plataforma;
  if (nivel.hielo) opciones.hielo = nivel.hielo;
  if (nivel.grua) opciones.grua = nivel.grua;
  if (nivel.bichos) opciones.bichos = nivel.bichos;
  if (nivel.objetos) opciones.objetos = nivel.objetos;
  if (nivel.torres) opciones.torres = nivel.torres;
  if (nivel.numero >= NIVEL_GUARDAR) opciones.guardar = true;
  // Sin piezas especiales hasta el nivel 4 (H1, Anexo G).
  return nivel.numero < NIVEL_ESPECIALES ? { ...opciones, especiales: false } : opciones;
}

/** Estrellas de una partida: 0 sin cumplir el objetivo; al cumplirlo, 1, 2 o 3 si llega a `p1`, `p2` o `p3`, y si no, también 0. */
export function estrellasDe({ estrellasPor, p1, p2, p3 }: Pick<Nivel, "estrellasPor" | "p1" | "p2" | "p3">, { victoria, puntos, piezas }: { victoria: boolean; puntos: number; piezas: number }): number {
  if (!victoria) return 0;
  const llega = (umbral: number) => (estrellasPor === "piezas" ? piezas <= umbral : puntos >= umbral);
  return llega(p3) ? 3 : llega(p2) ? 2 : llega(p1) ? 1 : 0;
}

/** ¿Se ha superado alguna vez? También con 0 estrellas: basta con que el nivel esté guardado (D4 de la sexta versión). */
export function nivelPasado(p: Progreso, numero: number): boolean {
  return p.niveles[numero] !== undefined;
}

/** Mejores estrellas guardadas del nivel (0 si no se ha pasado, o si se pasó sin ninguna: `nivelPasado`). */
export function estrellasGuardadas(p: Progreso, numero: number): number {
  return p.niveles[numero] ?? 0;
}

export function totalEstrellas(p: Progreso): number {
  return NIVELES.reduce((suma, n) => suma + estrellasGuardadas(p, n.numero), 0);
}

/**
 * ¿Está abierta la puerta del mundo? Con sus estrellas, si ya se podía jugar
 * antes de que hubiera puertas (`v6.mundos`) o si se ha pasado alguno de sus
 * niveles o de los siguientes: quien ha entrado no se queda fuera, y el mapa
 * nunca se corta antes del último nivel que se puede jugar.
 */
export function mundoAbierto(p: Progreso, mundo: Mundo): boolean {
  const { estrellas } = MUNDOS.find((m) => m.id === mundo)!;
  return totalEstrellas(p) >= estrellas || p.v6.mundos.includes(mundo) || NIVELES.some((n) => n.numero >= nivelesDe(mundo)[0]!.numero && nivelPasado(p, n.numero));
}

/** El nivel 1 siempre; el n+1, al pasar el n; el primero de un mundo, además, con su puerta abierta. */
export function nivelDisponible(p: Progreso, numero: number): boolean {
  const nivel = nivelPorNumero(numero);
  if (!nivel) return false;
  return numero === 1 || (nivelPasado(p, numero - 1) && (nivelesDe(nivel.mundo)[0] !== nivel || mundoAbierto(p, nivel.mundo)));
}

/** El último nivel que se puede jugar: el que se centra al abrir el mapa (E3). */
export function ultimoDisponible(p: Progreso): number {
  let ultimo = 1;
  for (const n of NIVELES) if (nivelDisponible(p, n.numero)) ultimo = n.numero;
  return ultimo;
}

/** ¿Están todos los niveles del mundo con 3 estrellas? */
export function mundoCompleto(p: Progreso, mundo: Mundo): boolean {
  return nivelesDe(mundo).every((n) => estrellasGuardadas(p, n.numero) >= ESTRELLAS_POR_NIVEL);
}

export type NivelRegistrado = {
  progreso: Progreso;
  /** Estrellas que mejoran la mejor marca: dan monedas. */
  nuevas: number;
  monedas: number;
  /** Esta partida completa el mundo del nivel con 3 estrellas en todo (+200 una vez por mundo). */
  mundoCompletado: boolean;
};

/**
 * Guarda la mejor marca de estrellas del nivel y cobra las nuevas (20 cada una)
 * y el mundo completo (Anexo 1, 4.2). Repetir sin mejorar no da nada. Una
 * victoria sin estrellas guarda un 0, que abre el siguiente; una derrota, nada.
 */
export function registrarNivel(p: Progreso, numero: number, estrellas: number, victoria: boolean): NivelRegistrado {
  const antes = estrellasGuardadas(p, numero);
  const mejor = Math.max(antes, Math.min(ESTRELLAS_POR_NIVEL, Math.max(0, Math.trunc(estrellas))));
  const nivel = nivelPorNumero(numero);
  if (!nivel || !victoria || (mejor === antes && nivelPasado(p, numero))) return { progreso: p, nuevas: 0, monedas: 0, mundoCompletado: false };
  const nuevas = mejor - antes;
  const conNivel: Progreso = { ...p, niveles: { ...p.niveles, [numero]: mejor } };
  const mundoCompletado = !mundoCompleto(p, nivel.mundo) && mundoCompleto(conNivel, nivel.mundo);
  const monedas = premioNivel(nuevas, mundoCompletado);
  return { progreso: { ...conNivel, monedas: conNivel.monedas + monedas }, nuevas, monedas, mundoCompletado };
}

/** Derrotas seguidas en el nivel `numero`, para su ayuda. */
export function derrotasSeguidas({ v6 }: Progreso, numero: number): number {
  return v6.derrotas.nivel === numero ? v6.derrotas.seguidas : 0;
}

/** Tras un nivel: una derrota suma en ese nivel (y olvida las de otro); una victoria las pone a 0. */
export function contarDerrota(p: Progreso, numero: number, victoria: boolean): Progreso {
  if (victoria && p.v6.derrotas.seguidas === 0) return p;
  const derrotas = victoria ? { nivel: 0, seguidas: 0 } : { nivel: numero, seguidas: derrotasSeguidas(p, numero) + 1 };
  return { ...p, v6: { ...p.v6, derrotas } };
}

/** El objetivo en una frase corta, como mucho 40 caracteres (E3): «Llega a 6 m con 2 vidas». En `idioma` (C27). */
export function textoObjetivo(nivel: Pick<Nivel, "objetivo" | "vidas">, idioma: Idioma = "es"): string {
  const o = nivel.objetivo;
  let frase: string;
  if (o.tipo === "piezas") frase = t(idioma, "objetivoPiezas", { n: o.piezas });
  else if (o.tipo === "altura") frase = t(idioma, "objetivoAltura", { m: o.metros });
  else if (o.tipo === "perfectos") frase = t(idioma, "objetivoPerfectos", { n: o.perfectos });
  else if (o.tipo === "combo") frase = t(idioma, "objetivoCombo", { n: o.combo });
  else if (o.tipo === "puntos") frase = t(idioma, "objetivoPuntos", { n: o.puntos });
  else if (o.tipo === "objetos") frase = t(idioma, "objetivoObjetos", { n: o.objetos });
  else if (o.tipo === "bichos") frase = t(idioma, "objetivoBichos", { n: o.bichos });
  else if (o.tipo === "jefe") frase = t(idioma, "objetivoJefe");
  else if (o.tipo === "torres") frase = t(idioma, "objetivoTorres", { m: o.metros });
  else frase = t(idioma, "objetivoAlturaEn", { m: o.metros, n: o.piezas });
  if (nivel.vidas < VIDAS_INICIALES) frase = t(idioma, "objetivoConVidas", { objetivo: frase, n: nivel.vidas });
  return frase;
}

/** El objetivo en corto para el HUD (E3): «Meta: 5 piezas», «Meta: 8 m en 12». En `idioma` (C27). */
export function textoMeta(nivel: Pick<Nivel, "objetivo">, idioma: Idioma = "es"): string {
  const o = nivel.objetivo;
  if (o.tipo === "piezas") return t(idioma, "metaPiezas", { n: o.piezas });
  if (o.tipo === "altura") return t(idioma, "metaAltura", { m: o.metros });
  if (o.tipo === "perfectos") return t(idioma, "metaPerfectos", { n: o.perfectos });
  if (o.tipo === "combo") return t(idioma, "metaCombo", { n: o.combo });
  if (o.tipo === "puntos") return t(idioma, "metaPuntos", { n: o.puntos });
  if (o.tipo === "objetos") return t(idioma, "metaObjetos", { n: o.objetos });
  if (o.tipo === "bichos") return t(idioma, "metaBichos", { n: o.bichos });
  if (o.tipo === "jefe") return t(idioma, "metaJefe");
  if (o.tipo === "torres") return t(idioma, "metaTorres", { m: o.metros });
  return t(idioma, "metaAlturaEn", { m: o.metros, piezas: String(o.piezas) });
}
