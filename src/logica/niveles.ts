// Niveles tipo saga (E1, Anexo 1, 6, con el recorte I1 de impacto): 10
// niveles en un mundo, el Puerto, con semilla fija, objetivo corto y tres
// estrellas. Los umbrales de estrellas `p2` y `p3` salen de `npm run
// medir:niveles` (E2; con las reglas 3, L2, el 2026-11-10, y con las 4, C22,
// el 2026-11-10: cambian los niveles 4, 7, 8 y 9), no a ojo (S26). Todo es puro: la página aplica
// `registrarNivel` al progreso con `Guardado.cambiar`.
// La quinta versión (C) añade dos mundos de 15 niveles, cada uno con su
// mecánica: la Ciudad, con viento, y las Nubes, con plataforma móvil. Los
// propone `scripts/generar-niveles.ts` y los comprueba `medir:niveles`.
import { premioNivel } from "./economia.ts";
import type { Progreso } from "./progreso.ts";
import type { Objetivo, OpcionesPartida, OpcionPlataforma } from "./simulacion.ts";
import type { FormasSecuencia } from "./piezas.ts";
import { VIDAS_INICIALES } from "./puntuacion.ts";
import { t, type Idioma } from "./idioma.ts";
import type { OpcionViento } from "./viento.ts";

/** Los mundos, con el mismo identificador que su escenario (`catalogo.ts`). */
export type Mundo = "puerto" | "ciudad" | "nubes";

/** Cada mundo, con su primer y su último nivel. En orden. */
export const MUNDOS: ReadonlyArray<{ id: Mundo; desde: number; hasta: number }> = [
  { id: "puerto", desde: 1, hasta: 10 },
  { id: "ciudad", desde: 11, hasta: 25 },
  { id: "nubes", desde: 26, hasta: 40 },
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
  /** Puntos para 2 y 3 estrellas (además de cumplir el objetivo). */
  p2: number;
  p3: number;
  /** El último del mundo: más largo. */
  jefe: boolean;
};

/** Las filas desde el nivel 11 llevan su semilla escrita. */
type Fila = Omit<Nivel, "numero" | "mundo" | "semilla" | "jefe"> & { semilla?: string };

// Parten del Anexo 1, 6: 1) coloca 5; 2) 3 m; 3) 4 perfectos; 4) coloca 12; 5)
// combo de 4; 6) 8 m con 2 vidas; 7) coloca 12 con 1 vida; 8) 600 puntos; 9) 10
// m con como mucho 18 piezas; 10) 14 m con 2 vidas (jefe). Los tres primeros,
// lentos y solo con las formas estables. El 3 y el 5 piden 4 y no 2 o 3 (E2):
// con menos, los puntos al ganar son siempre los mismos y no hay hueco para dos
// umbrales. Del 4 en adelante la pieza empieza a 1,6-1,8 m/s y los objetivos
// son más largos que en el Anexo: más despacio, el medio simulado hace siempre
// perfecto, empata con el experto y saca 3 estrellas siempre; así las 3
// estrellas piden no fallar ningún perfecto y el medio gana cada nivel en 6 de
// 10 o más, con una mediana de 30 s o más al ganar (E2).
// En el 8 los puntos son el objetivo: ganar da 2 estrellas y 800, 3.
// Reglas 3 (L2): con `AMPLITUD` 2,6 y `HUECO_COLGADA` 1,8 todo va más deprisa
// y la mediana del medio al ganar bajó a 24 s. Los niveles 1 a 3 pasan de 0,9
// a 1,1 m/s (la primera pieza llega al centro en 2,4 s en lugar de 2,9; la
// libre, en 2,0). Para volver a 30 s o más: el 4 pide 14 piezas a 1,5 m/s (con
// 16 a 1,7 el novato solo ganaba 3 de 10), el 7 pide 16 y el 8, 750 puntos.
const FILAS: Fila[] = [
  { vidas: 3, velocidad: 1.1, formas: "faciles", objetivo: { tipo: "piezas", piezas: 5 }, p2: 150, p3: 200 },
  { vidas: 3, velocidad: 1.1, formas: "faciles", objetivo: { tipo: "altura", metros: 3 }, p2: 50, p3: 100 },
  { vidas: 3, velocidad: 1.1, formas: "faciles", objetivo: { tipo: "perfectos", perfectos: 4 }, p2: 50, p3: 100 },
  { vidas: 3, velocidad: 1.5, formas: "todas", objetivo: { tipo: "piezas", piezas: 14 }, p2: 750, p3: 800 },
  { vidas: 3, velocidad: 1.0, formas: "todas", objetivo: { tipo: "combo", combo: 4 }, p2: 50, p3: 100 },
  { vidas: 2, velocidad: 1.7, formas: "todas", objetivo: { tipo: "altura", metros: 8 }, p2: 800, p3: 850 },
  { vidas: 1, velocidad: 1.8, formas: "todas", objetivo: { tipo: "piezas", piezas: 16 }, p2: 800, p3: 1050 },
  { vidas: 3, velocidad: 1.6, formas: "todas", objetivo: { tipo: "puntos", puntos: 750 }, p2: 750, p3: 900 },
  { vidas: 3, velocidad: 1.7, formas: "todas", objetivo: { tipo: "alturaConPiezas", metros: 10, piezas: 18 }, p2: 850, p3: 950 },
  { vidas: 2, velocidad: 1.6, formas: "todas", objetivo: { tipo: "altura", metros: 14 }, p2: 1200, p3: 1250 },
];

export const NIVELES: readonly Nivel[] = FILAS.map((fila, i) => {
  const numero = i + 1;
  const mundo = mundoDe(numero);
  return { ...fila, numero, mundo: mundo.id, semilla: fila.semilla ?? `nivel-${numero}`, jefe: numero === mundo.hasta };
});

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

/** Opciones de la partida del nivel: van en `data-opciones` y bastan para repetirla con `jugar` (G3). */
export function opcionesDeNivel(nivel: Nivel): OpcionesPartida {
  const opciones: OpcionesPartida = { vidas: nivel.vidas, velocidad: nivel.velocidad, formas: nivel.formas, objetivo: nivel.objetivo, modo: "nivel" };
  if (nivel.viento) opciones.viento = nivel.viento;
  if (nivel.plataforma) opciones.plataforma = nivel.plataforma;
  if (nivel.numero >= NIVEL_GUARDAR) opciones.guardar = true;
  // Sin piezas especiales hasta el nivel 4 (H1, Anexo G).
  return nivel.numero < NIVEL_ESPECIALES ? { ...opciones, especiales: false } : opciones;
}

/** Estrellas de una partida: 0 sin cumplir el objetivo; 1 al cumplirlo; 2 con `p2` puntos; 3 con `p3`. */
export function estrellasDe(nivel: Nivel, { victoria, puntos }: { victoria: boolean; puntos: number }): number {
  if (!victoria) return 0;
  if (puntos >= nivel.p3) return 3;
  if (puntos >= nivel.p2) return 2;
  return 1;
}

/** Mejores estrellas guardadas del nivel (0 si no se ha completado). */
export function estrellasGuardadas(p: Progreso, numero: number): number {
  return p.niveles[numero] ?? 0;
}

export function totalEstrellas(p: Progreso): number {
  return NIVELES.reduce((suma, n) => suma + estrellasGuardadas(p, n.numero), 0);
}

/** El nivel 1 siempre; el n+1, al completar el n (impacto: sin condiciones de estrellas por mundo). */
export function nivelDisponible(p: Progreso, numero: number): boolean {
  if (!nivelPorNumero(numero)) return false;
  return numero === 1 || estrellasGuardadas(p, numero - 1) >= 1;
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
 * y el mundo completo (Anexo 1, 4.2). Repetir sin mejorar no da nada.
 */
export function registrarNivel(p: Progreso, numero: number, estrellas: number): NivelRegistrado {
  const antes = estrellasGuardadas(p, numero);
  const mejor = Math.max(antes, Math.min(ESTRELLAS_POR_NIVEL, Math.max(0, Math.trunc(estrellas))));
  const nivel = nivelPorNumero(numero);
  if (!nivel || mejor === antes) return { progreso: p, nuevas: 0, monedas: 0, mundoCompletado: false };
  const nuevas = mejor - antes;
  const conNivel: Progreso = { ...p, niveles: { ...p.niveles, [numero]: mejor } };
  const mundoCompletado = !mundoCompleto(p, nivel.mundo) && mundoCompleto(conNivel, nivel.mundo);
  const monedas = premioNivel(nuevas, mundoCompletado);
  return { progreso: { ...conNivel, monedas: conNivel.monedas + monedas }, nuevas, monedas, mundoCompletado };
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
  return t(idioma, "metaAlturaEn", { m: o.metros, piezas: String(o.piezas) });
}
