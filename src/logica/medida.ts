// Medición anónima (quinta versión, H): qué se envía, una vez al día y solo con
// permiso (`v5.ajustes.medicion`). Funciones puras; la petición la hace
// `src/juego/medicion.ts` y la recibe `medicion/functions/api/medida.ts`, con
// los mismos topes.
import { estrellasGuardadas, ultimoDisponible } from "./niveles.ts";
import { primerDiaDe } from "./premios.ts";
import type { Progreso } from "./progreso.ts";

export const VIDA_MAX = 400;
export const FALLOS_MAX = 50;

/**
 * Lo único que sale del navegador. `vida`: días desde la primera partida;
 * `nivel`: el pendiente (41, todos completados); `fallos`: derrotas en él desde
 * el último envío.
 */
export type Medida = { v: 1; vida: number; nivel: number; fallos: number };

/** El nivel que toca superar: el último disponible o, si ya está completado, el siguiente (el 41 no existe). */
export function nivelPendiente(p: Progreso): number {
  const ultimo = ultimoDisponible(p);
  return estrellasGuardadas(p, ultimo) > 0 ? ultimo + 1 : ultimo;
}

/**
 * Al empezar una partida: lo que toca enviar hoy y el progreso con el día ya
 * marcado, o `null` si no hay permiso, ya se envió o no se sabe cuándo empezó a
 * jugar. En alguien nuevo fija `primerDia` ahora, para que cuente como nuevo un
 * solo día aunque no acabe la partida.
 */
export function prepararMedida(p: Progreso, hoy: number): { medida: Medida; progreso: Progreso } | null {
  if (!p.v5.ajustes.medicion || p.v5.medida.ultimoDia === hoy) return null;
  const primerDia = primerDiaDe(p, hoy);
  if (primerDia === 0) return null;
  const medida: Medida = {
    v: 1,
    vida: Math.min(VIDA_MAX, Math.max(0, hoy - primerDia)),
    nivel: nivelPendiente(p),
    fallos: Math.min(FALLOS_MAX, p.v5.medida.fallos),
  };
  return { medida, progreso: { ...p, v5: { ...p.v5, primerDia, medida: { ultimoDia: hoy, fallos: 0 } } } };
}

/**
 * Tras un nivel, con `antes` del resultado y `cobrado` después: suma la derrota
 * si era el pendiente y vuelve a 0 si se ha superado. Sin permiso no cuenta nada.
 */
export function contarFallo(antes: Progreso, cobrado: Progreso, nivel: number, victoria: boolean): Progreso {
  if (!antes.v5.ajustes.medicion || nivel !== nivelPendiente(antes)) return cobrado;
  return { ...cobrado, v5: { ...cobrado.v5, medida: { ...cobrado.v5.medida, fallos: victoria ? 0 : cobrado.v5.medida.fallos + 1 } } };
}

/** El interruptor de Ajustes. Al apagarlo se olvidan las derrotas contadas. */
export function cambiarPermiso(p: Progreso, medicion: boolean): Progreso {
  return { ...p, v5: { ...p.v5, ajustes: { ...p.v5.ajustes, medicion }, medida: { ...p.v5.medida, fallos: 0 } } };
}
