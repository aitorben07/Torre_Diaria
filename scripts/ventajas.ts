// Medida de las ventajas de temas y lugares (D3, sexta versión) con el jugador
// medio simulado: ninguna combinación puede subir los puntos medianos de la
// libre ni las monedas al día más de `SUBIDA_MAX`, ni quitar más de
// `BAJADA_MAX` victorias a un nivel. Sin ventajas es Riso con un lugar que no
// da nada: el Puerto ya paga monedas.
import { ESCENARIOS, TEMAS } from "../src/logica/catalogo.ts";
import { NIVELES } from "../src/logica/niveles.ts";
import { ventajasDe } from "../src/logica/ventajas.ts";
import type { Equipo } from "./economia.ts";

export const SIN_VENTAJAS: Equipo = { tema: "riso", escenario: "" };
/** Todas las combinaciones de tema y lugar. */
export const COMBINACIONES: readonly Equipo[] = TEMAS.flatMap((tema) => ESCENARIOS.map((lugar) => ({ tema: tema.id, escenario: lugar.id })));
/** Partidas libres de cada una. */
export const PARTIDAS = 30;
/** Intentos por nivel, y victorias de cada 20 que puede perder un nivel. */
export const INTENTOS = 20;
/** Con 20 intentos, un nivel cambia 3 o 4 victorias por puro azar: los que bajan se repasan con estos antes de darlos por malos. */
export const INTENTOS_REPASO = 300;
/** Partidas con que se repasan los puntos que se pasan de `SUBIDA_MAX`. */
export const PARTIDAS_REPASO = 300;
export const SUBIDA_MAX = 0.15;
export const BAJADA_MAX = 2;

export const nombreEquipo = ({ tema, escenario }: Equipo): string => `${tema}+${escenario}`;

/** Las que cambian la partida, una por cada juego de ventajas distinto: las de monedas no tocan los niveles. */
export function combinacionesDeJuego(): Equipo[] {
  const vistas = new Set<string>();
  return COMBINACIONES.filter(({ tema, escenario }) => {
    const ventajas = ventajasDe(tema, escenario);
    const clave = JSON.stringify(ventajas);
    if (!ventajas || vistas.has(clave)) return false;
    vistas.add(clave);
    return true;
  });
}

/** Cuánto sube `valor` sobre `base`: 0,15 es un 15 % más. */
export const subida = (valor: number, base: number): number => valor / base - 1;

/** ¿Baja más de lo permitido, a escala de `INTENTOS`? */
export const bajaDemasiado = (base: number, con: number, intentos: number = INTENTOS): boolean => ((base - con) * INTENTOS) / intentos > BAJADA_MAX;

/** Victorias por nivel, en el orden de `NIVELES`: los que bajan más de lo permitido. */
export function nivelesQueBajan(base: readonly number[], con: readonly number[]): Array<{ nivel: number; de: number; a: number }> {
  return NIVELES.flatMap(({ numero }, i) => (bajaDemasiado(base[i]!, con[i]!) ? [{ nivel: numero, de: base[i]!, a: con[i]! }] : []));
}
