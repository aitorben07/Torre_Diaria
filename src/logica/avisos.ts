// Avisos vistos (C23): el tutorial de la primera partida y el aviso corto de
// cada novedad (las tres especiales, los tres objetos, las tres secciones del
// inicio y, desde la quinta versión, las mecánicas y las funciones) se recuerdan en `Progreso.vistos`, con los mismos identificadores que
// ya guardaba la v3 para las especiales. Puro: sin DOM ni reloj.
import type { Progreso } from "./progreso.ts";

export const AVISOS = [
  "tutorial",
  "dorada",
  "pegajosa",
  "cemento",
  "objeto-reloj",
  "objeto-cemento",
  "objeto-corazon",
  "seccion-retos",
  "seccion-niveles",
  "seccion-tienda",
  "viento",
  "plataforma",
  "guardar",
  "misiones",
  "experto",
] as const;
export type Aviso = (typeof AVISOS)[number];

export function visto(p: Progreso, aviso: Aviso): boolean {
  return p.vistos.includes(aviso);
}

/** Marca el aviso como visto; si ya lo estaba, devuelve el mismo progreso. */
export function marcar(p: Progreso, aviso: Aviso): Progreso {
  return visto(p, aviso) ? p : { ...p, vistos: [...p.vistos, aviso] };
}

/** «Volver a ver los avisos» (C26): olvida las novedades, pero no el tutorial, que tiene su propia entrada. */
export function olvidarNovedades(p: Progreso): Progreso {
  return { ...p, vistos: visto(p, "tutorial") ? ["tutorial"] : [] };
}

/**
 * Migración al leer, solo añadiendo (C23, I16): quien ya jugó en la v3
 * (`tutorialVisto` o alguna partida) tiene el tutorial visto, y los objetos que
 * ya tenía desbloqueados, sus avisos. Solo se hace mientras falte «tutorial»:
 * después, «Volver a ver los avisos» no se deshace al releer. Las notas de las
 * secciones no se marcan: la de Retos explica a quien ya juega que no hay días
 * atrasados (I17). Devuelve los identificadores que hay que añadir delante.
 */
export function avisosHeredados(p: Progreso): Aviso[] {
  if (visto(p, "tutorial") || (!p.ajustes.tutorialVisto && p.estadisticas.partidas <= 0)) return [];
  return ["tutorial", ...p.objetos.desbloqueados.map((objeto) => `objeto-${objeto}` as Aviso)];
}
