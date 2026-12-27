// Misiones diarias y su cofre (quinta versión, E2): tres al día por la semilla
// de la fecha, una de cada grupo, iguales para todos. Se abren al completar el
// nivel 5 (`funciones.ts`), pero lo hecho en el día cuenta desde la primera
// partida. Se cuentan las partidas que se guardan (libres, de nivel y el primer
// intento de los dos retos), en el día en que empezaron. El cofre se entrega
// solo al completar las tres (Decisión 4). Puro: el día llega de fuera.
import type { PartidaAcabada } from "./economia.ts";
import { funcionAbierta } from "./funciones.ts";
import { t, type Clave, type Idioma } from "./idioma.ts";
import { estaDesbloqueado, MAX_OBJETO, nombreObjeto, OBJETOS, type Objeto } from "./objetos.ts";
import { MAX_COBRADOS, v5Vacio, type Progreso, type ProgresoV5 } from "./progreso.ts";
import { crearGenerador, fechaDeDia } from "./semilla.ts";

/** Lo que cuenta cada misión; dos del mismo tipo no salen el mismo día. */
export type TipoMision = "piezas" | "perfectos" | "partidas" | "combo" | "altura" | "nivel" | "reto";
export type Mision = { tipo: TipoMision; meta: number };

/** Los tres grupos, en el orden en que se ven. */
export const CORTAS: readonly Mision[] = [
  { tipo: "piezas", meta: 40 },
  { tipo: "perfectos", meta: 8 },
  { tipo: "partidas", meta: 2 },
];
export const DE_HABILIDAD: readonly Mision[] = [
  { tipo: "combo", meta: 4 },
  { tipo: "altura", meta: 12 },
  { tipo: "nivel", meta: 1 },
];
export const LARGAS: readonly Mision[] = [
  { tipo: "reto", meta: 1 },
  { tipo: "perfectos", meta: 20 },
  { tipo: "piezas", meta: 100 },
];

export const MONEDAS_COFRE = 100;
/** Lo que se da en lugar del objeto si aún no está desbloqueado o ya no cabe. */
export const MONEDAS_SIN_OBJETO = 60;

/** Las tres misiones del día: corta, de habilidad y larga. Si la larga repite el tipo de la corta, pasa a la siguiente de su lista. */
export function misionesDe(dia: number): [Mision, Mision, Mision] {
  const azar = crearGenerador(`misiones|${fechaDeDia(dia)}`);
  const cual = () => Math.floor(azar() * 3);
  const corta = CORTAS[cual()]!;
  const habilidad = DE_HABILIDAD[cual()]!;
  const i = cual();
  const larga = LARGAS[i]!.tipo === corta.tipo ? LARGAS[(i + 1) % LARGAS.length]! : LARGAS[i]!;
  return [corta, habilidad, larga];
}

type Contadores = ProgresoV5["misiones"];

/** Lo hecho el día `dia`: lo guardado si es de ese día; si no, todo a cero. */
export function contadoresDe(p: Progreso, dia: number): Contadores {
  return p.v5.misiones.dia === dia ? p.v5.misiones : { ...v5Vacio().misiones, dia };
}

export type EstadoMision = Mision & { hecho: number; completa: boolean };

/** Las tres misiones del día con lo que se lleva de cada una, sin pasar de la meta. */
export function estadoMisiones(p: Progreso, dia: number): EstadoMision[] {
  const c = contadoresDe(p, dia);
  const valor: Record<TipoMision, number> = {
    piezas: c.piezas,
    perfectos: c.perfectos,
    partidas: c.partidas,
    combo: c.combo,
    altura: Math.floor(c.altura),
    nivel: c.niveles,
    // Sin contador: el oficial del día ya está guardado.
    reto: p.diarios[dia] ? 1 : 0,
  };
  return misionesDe(dia).map((m) => ({ ...m, hecho: Math.min(m.meta, valor[m.tipo]), completa: valor[m.tipo] >= m.meta }));
}

const TEXTOS: Readonly<Record<TipoMision, Clave>> = {
  piezas: "objetivoPiezas",
  perfectos: "objetivoPerfectos",
  partidas: "misionPartidas",
  combo: "objetivoCombo",
  altura: "misionAltura",
  nivel: "misionNivel",
  reto: "misionReto",
};

/** «Coloca 40 piezas», «Juega el reto de hoy». */
export function textoMision({ tipo, meta }: Mision, idioma: Idioma = "es"): string {
  return t(idioma, TEXTOS[tipo], { n: meta });
}

/** Contenido de un cofre: monedas y, si cabe, un objeto. */
export type Cofre = { monedas: number; objeto: Objeto | null };

/** El cofre del día, con el objeto que toca por rotación o monedas en su lugar. */
export function cofreDe(p: Progreso, dia: number): Cofre {
  const objeto = OBJETOS[dia % OBJETOS.length]!;
  if (estaDesbloqueado(p, objeto) && p.objetos[objeto] < MAX_OBJETO) return { monedas: MONEDAS_COFRE, objeto };
  return { monedas: MONEDAS_COFRE + MONEDAS_SIN_OBJETO, objeto: null };
}

/** «100 monedas y Reloj de arena», o «160 monedas». */
export function textoCofre({ monedas, objeto }: Cofre, idioma: Idioma = "es"): string {
  const deMonedas = t(idioma, "monedas", { n: monedas });
  return objeto ? t(idioma, "cofreConObjeto", { monedas: deMonedas, objeto: nombreObjeto(objeto, idioma) }) : deMonedas;
}

/**
 * ¿Está cobrado el cofre del día? La marca del día en curso o la lista
 * `v6.cofres`, que lo recuerda aunque se mueva el reloj (sexta versión).
 */
export function cofreCobrado(p: Progreso, dia: number): boolean {
  return contadoresDe(p, dia).cofre || p.v6.cofres.includes(dia);
}

/** ¿Queda alguna misión del día? Con las misiones aún cerradas, no. */
export function quedanMisiones(p: Progreso, dia: number): boolean {
  return funcionAbierta(p, "misiones") && !cofreCobrado(p, dia);
}

/** Lo que cuenta de una partida para las misiones. `nivelGanado`: ha superado un nivel, también repetido. */
export type PartidaContada = Pick<PartidaAcabada, "piezas" | "perfectos" | "comboMax" | "alturaMax"> & { nivelGanado?: boolean };

/**
 * Suma una partida empezada el día `dia` y, si completa las tres misiones,
 * entrega el cofre, una sola vez. Va en el mismo `Guardado.cambiar` que cobra
 * la partida. Una partida de ayer que acaba con lo de hoy ya empezado (otra
 * pestaña) no cuenta: lo de hoy no se borra.
 */
export function contarPartida(p: Progreso, dia: number, partida: PartidaContada): { progreso: Progreso; cofre: Cofre | null } {
  if (p.v5.misiones.dia > dia) return { progreso: p, cofre: null };
  const c = contadoresDe(p, dia);
  const contado: Progreso = {
    ...p,
    v5: {
      ...p.v5,
      misiones: {
        ...c,
        partidas: c.partidas + 1,
        piezas: c.piezas + partida.piezas,
        perfectos: c.perfectos + partida.perfectos,
        combo: Math.max(c.combo, partida.comboMax),
        altura: Math.max(c.altura, Math.round(partida.alturaMax * 1000) / 1000),
        niveles: c.niveles + (partida.nivelGanado ? 1 : 0),
      },
    },
  };
  if (!quedanMisiones(contado, dia) || !estadoMisiones(contado, dia).every((m) => m.completa)) return { progreso: contado, cofre: null };
  const cofre = cofreDe(contado, dia);
  const progreso: Progreso = {
    ...contado,
    monedas: contado.monedas + cofre.monedas,
    objetos: cofre.objeto ? { ...contado.objetos, [cofre.objeto]: contado.objetos[cofre.objeto] + 1 } : contado.objetos,
    v5: { ...contado.v5, cofres: contado.v5.cofres + 1, misiones: { ...contado.v5.misiones, cofre: true } },
    v6: { ...contado.v6, cofres: [...contado.v6.cofres, dia].slice(-MAX_COBRADOS) },
  };
  return { progreso, cofre };
}

/**
 * Con el reloj del equipo adelantado, las misiones se quedarían en un día
 * futuro y no contarían hasta que llegase: pasan a hoy, con lo hecho y el cofre
 * entregado, y `primerDia` tampoco queda en el futuro. Como `corregirReloj` con
 * los vídeos.
 */
export function corregirDiaMisiones(p: Progreso, hoy: number): Progreso {
  const { primerDia, misiones } = p.v5;
  if (misiones.dia <= hoy && primerDia <= hoy) return p;
  return { ...p, v5: { ...p.v5, primerDia: Math.min(primerDia, hoy), misiones: { ...misiones, dia: Math.min(misiones.dia, hoy) } } };
}
