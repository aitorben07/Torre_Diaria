// Lo que gana una partida además de sus monedas (quinta versión, E): misiones,
// cofre, logros y, en invierno, adornos (sexta versión). La página lo aplica en el mismo `Guardado.cambiar` que cobra
// la partida, así que se paga una sola vez, también con dos pestañas.
import { cobrarLogros, type Logro } from "./logros.ts";
import { contarPartida, type Cofre, type PartidaContada } from "./misiones.ts";
import type { Progreso } from "./progreso.ts";
import { contarTemporada, type Adorno } from "./temporada.ts";

export type PremiosDePartida = { progreso: Progreso; cofre: Cofre | null; logros: Logro[]; monedasLogros: number; adornos: Adorno[] };

/**
 * Día de la primera partida (`v5.primerDia`), decidido una sola vez, con la
 * primera que se cuenta en esta versión: si no se había jugado nunca, `dia`; si
 * no, el primer reto guardado. Quien ya jugaba y no tiene ninguno se queda en 0
 * («no se sabe») para siempre, y no se confunde con alguien nuevo.
 */
export function primerDiaDe(antes: Progreso, dia: number): number {
  const { primerDia, misiones } = antes.v5;
  if (primerDia > 0 || misiones.dia > 0) return primerDia;
  const retos = Object.keys(antes.diarios).map(Number);
  if (retos.length > 0) return Math.min(...retos);
  return antes.estadisticas.partidas === 0 ? dia : 0;
}

/** Aplica a `cobrada` (la partida ya cobrada sobre `antes`) lo que gana de más: `dia` es el día en que empezó. */
export function premiarPartida(antes: Progreso, cobrada: Progreso, dia: number, partida: PartidaContada): PremiosDePartida {
  const conDia: Progreso = { ...cobrada, v5: { ...cobrada.v5, primerDia: primerDiaDe(antes, dia) } };
  const { progreso, cofre } = contarPartida(conDia, dia, partida);
  const retos = Object.keys(cobrada.diarios).length - Object.keys(antes.diarios).length;
  const temporada = contarTemporada(progreso, dia, partida, retos, cofre ? 1 : 0);
  const logros = cobrarLogros(temporada.progreso);
  return { progreso: logros.progreso, cofre, logros: logros.nuevos, monedasLogros: logros.monedas, adornos: temporada.nuevos };
}
