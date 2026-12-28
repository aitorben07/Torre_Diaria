// Metas de la regla de la semana (sexta versión, 5.1), con los jugadores
// simulados de `duracion.ts`: la mediana del novato en 30 semanas de cada
// regla, redondeada a 50 hacia abajo, para que la alcance en la mitad o más.
import { METAS_SEMANA, opcionesSemana, REGLAS_SEMANA, reglaDe, semillaSemana, type ReglaSemana } from "../src/logica/semana.ts";
import { mediana, PERFILES } from "./duracion.ts";
import { redondear50 } from "./niveles.ts";
import type { Tarea } from "./reparto.ts";

/** Lo que importa de una partida de la semana. */
export type JugadaSemana = { semana: number; perfil: string; puntos: number };

export const deRegla = <T extends JugadaSemana>(jugadas: readonly T[], regla: ReglaSemana, perfil: string) => jugadas.filter((j) => j.perfil === perfil && reglaDe(j.semana) === regla);

/** Una partida por semana y perfil, `porRegla` semanas de cada regla. */
export function tareasSemana(porRegla: number): Array<Tarea & { semana: number }> {
  return PERFILES.flatMap(({ nombre }) => Array.from({ length: porRegla * REGLAS_SEMANA.length }, (_, semana) => ({ semana, semilla: semillaSemana(semana), perfil: nombre, opciones: opcionesSemana(semana) })));
}

export function proponerMetas(jugadas: readonly JugadaSemana[]): Record<ReglaSemana, number> {
  return Object.fromEntries(REGLAS_SEMANA.map((r) => [r, redondear50(mediana(deRegla(jugadas, r, "novato").map((j) => j.puntos)))])) as Record<ReglaSemana, number>;
}

/** Parte de las semanas de una regla en que el perfil llega a la meta del juego con un solo intento. */
export function parteConMeta(jugadas: readonly JugadaSemana[], regla: ReglaSemana, perfil: string): number {
  const suyas = deRegla(jugadas, regla, perfil);
  return suyas.filter((j) => j.puntos >= METAS_SEMANA[regla]).length / suyas.length;
}
