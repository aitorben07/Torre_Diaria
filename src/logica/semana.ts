// Regla de la semana (sexta versión, 5.1): una partida propia con una regla que
// cambia cada lunes a las 0:00 UTC, la misma para todos, siempre abierta y con
// intentos sin límite. Paga monedas como la libre y, una vez por semana, un
// premio al llegar a la meta de puntos de su regla. No toca los récords de la
// libre, los retos ni la racha. Se guarda en `v6.semana`. Puro: el día llega de
// fuera.
import { hitosDeAltura, monedasDePartida, sumarEstadisticas, type PartidaAcabada } from "./economia.ts";
import { FRICCION_HIELO } from "./hielo.ts";
import type { Clave } from "./idioma.ts";
import { MAX_COBRADOS, type Progreso } from "./progreso.ts";
import { VIDAS_INICIALES } from "./puntuacion.ts";
import { fechaDeDia } from "./semilla.ts";
import type { OpcionesPartida } from "./simulacion.ts";

export type ReglaSemana = "viento" | "hielo" | "plataforma" | "deprisa" | "vientoHielo" | "vida";
/** Las reglas rotan por semana, en este orden: la de resto 0, la primera. */
export const REGLAS_SEMANA: readonly ReglaSemana[] = ["viento", "hielo", "plataforma", "deprisa", "vientoHielo", "vida"];

const OPCIONES: Readonly<Record<ReglaSemana, OpcionesPartida>> = {
  viento: { viento: { fuerza: 0.4 } },
  hielo: { hielo: { cada: 2, friccion: FRICCION_HIELO } },
  plataforma: { plataforma: { amplitud: 0.6, velocidad: 0.3 }, velocidad: 1.5 },
  deprisa: { velocidad: 2 },
  vientoHielo: { viento: { fuerza: 0.25 }, hielo: { cada: 3, friccion: FRICCION_HIELO } },
  vida: { vidas: 1 },
};

/**
 * Puntos con los que se gana el premio de cada regla: la mediana del novato,
 * a 50, medida con `npm run medir:semana` (30 semanas por regla).
 */
export const METAS_SEMANA: Readonly<Record<ReglaSemana, number>> = { viento: 300, hielo: 800, plataforma: 550, deprisa: 450, vientoHielo: 500, vida: 500 };
export const PREMIO_SEMANA = 300;

/** Nombre de cada regla. */
export const NOMBRE_REGLA: Readonly<Record<ReglaSemana, Clave>> = {
  viento: "reglaViento",
  hielo: "reglaHielo",
  plataforma: "reglaPlataforma",
  deprisa: "reglaDeprisa",
  vientoHielo: "reglaVientoHielo",
  vida: "reglaVida",
};

/** Número de la semana del día `dia`: la 1 empieza el lunes 2026-11-09. Nunca negativo, aunque el reloj del equipo esté muy atrasado. */
export function numeroSemana(dia: number): number {
  return Math.max(0, Math.floor((dia + 2) / 7));
}

/** Día en que empieza la semana `semana`, siempre lunes. */
export function lunesDe(semana: number): number {
  return semana * 7 - 2;
}

export function reglaDe(semana: number): ReglaSemana {
  return REGLAS_SEMANA[semana % REGLAS_SEMANA.length]!;
}

export function semillaSemana(semana: number): string {
  return `semana|${fechaDeDia(lunesDe(semana))}`;
}

/** Opciones de la partida: modo `reto`, sin objetos ni «¿Seguir?», y con guardar pieza, como el reto experto. */
export function opcionesSemana(semana: number): OpcionesPartida {
  return { vidas: VIDAS_INICIALES, modo: "reto", guardar: true, ...OPCIONES[reglaDe(semana)] };
}

export type EstadoSemana = { semana: number; regla: ReglaSemana; meta: number; marca: number; premiada: boolean };

/** La semana del día `hoy`: su regla, la mejor marca y si ya se ha cobrado su premio. */
export function estadoSemana(p: Progreso, hoy: number): EstadoSemana {
  const semana = numeroSemana(hoy);
  const regla = reglaDe(semana);
  const { numero, marca, premiadas } = p.v6.semana;
  return { semana, regla, meta: METAS_SEMANA[regla], marca: numero === semana ? marca : 0, premiada: premiadas.includes(semana) };
}

export type SemanaCobrada = {
  progreso: Progreso;
  /** Las de la partida, sin el premio; 0 si ya se había cobrado. */
  monedas: number;
  /** Monedas del premio de la semana, si se gana con esta partida. */
  premio: number;
  /** ¿Es la mejor marca de su semana? */
  nuevaMarca: boolean;
  /** `false` si la partida ya se había cobrado. */
  nuevo: boolean;
};

/**
 * Cobra una partida empezada el día `empezada`. Las monedas se pagan siempre;
 * la marca y el premio, no si la semana de la partida aún no ha llegado (el
 * reloj estaba adelantado y se ha corregido a media partida, J16) ni si ya hay
 * guardada una marca de una posterior que sí ha llegado (otra pestaña).
 */
export function cobrarSemana(p: Progreso, empezada: number, hoy: number, partida: PartidaAcabada): SemanaCobrada {
  const guardada = p.v6.semana;
  if (guardada.ultima === partida.id) return { progreso: p, monedas: 0, premio: 0, nuevaMarca: false, nuevo: false };
  const semana = numeroSemana(empezada);
  const actual = numeroSemana(hoy);
  const cuenta = semana <= actual && !(guardada.numero > semana && guardada.numero <= actual);
  const antes = estadoSemana(p, empezada);
  const nuevaMarca = cuenta && partida.puntos > antes.marca;
  const premio = cuenta && !antes.premiada && partida.puntos >= antes.meta ? PREMIO_SEMANA : 0;
  const monedas = monedasDePartida({ ...partida, hitos: hitosDeAltura(partida.alturaMax) });
  const v6 = {
    ...p.v6,
    semana: {
      ...(cuenta ? { numero: semana, marca: Math.max(antes.marca, partida.puntos) } : { numero: guardada.numero, marca: guardada.marca }),
      ultima: partida.id,
      premiadas: premio > 0 ? [...guardada.premiadas, semana].slice(-MAX_COBRADOS) : guardada.premiadas,
    },
  };
  return { progreso: sumarEstadisticas({ ...p, monedas: p.monedas + monedas + premio, v6 }, partida), monedas, premio, nuevaMarca, nuevo: true };
}
