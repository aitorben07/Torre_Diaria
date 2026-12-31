// Avisos vistos (C23): el tutorial de la primera partida y el aviso corto de
// cada novedad (las tres especiales, los tres objetos, las tres secciones del
// inicio y, desde la quinta versión, las mecánicas y las funciones) se recuerdan en `Progreso.vistos`, con los mismos identificadores que
// ya guardaba la v3 para las especiales. La sexta versión ya no enseña los de las
// secciones ni los de las misiones y el experto: sus identificadores se quedan,
// porque están guardados. Con «hielo» son 16, el tope de la v4 y la v5: no cabe
// ninguno más. Puro: sin DOM ni reloj.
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
  "hielo",
] as const;
/** Las novedades de la décima y la undécima versión: ya no caben en `vistos` y van en `v7.avisos`. */
export const NOVEDADES = ["grua", "paquetes", "despistada", "pica", "bandada", "jefe", "torres"] as const;
export type Novedad = (typeof NOVEDADES)[number];
export type Aviso = (typeof AVISOS)[number] | Novedad;

const esNovedad = (aviso: Aviso): aviso is Novedad => (NOVEDADES as readonly string[]).includes(aviso);

export function visto(p: Progreso, aviso: Aviso): boolean {
  return (esNovedad(aviso) ? p.v7.avisos : p.vistos).includes(aviso);
}

/** Marca el aviso como visto; si ya lo estaba, devuelve el mismo progreso. */
export function marcar(p: Progreso, aviso: Aviso): Progreso {
  if (visto(p, aviso)) return p;
  return esNovedad(aviso) ? { ...p, v7: { ...p.v7, avisos: [...p.v7.avisos, aviso] } } : { ...p, vistos: [...p.vistos, aviso] };
}

/** «Volver a ver los avisos» (C26): olvida las novedades, pero no el tutorial, que tiene su propia entrada. */
export function olvidarNovedades(p: Progreso): Progreso {
  return { ...p, vistos: visto(p, "tutorial") ? ["tutorial"] : [], v7: { ...p.v7, avisos: [] } };
}

/**
 * Migración al leer, solo añadiendo (C23, I16): quien ya jugó en la v3
 * (`tutorialVisto` o alguna partida) tiene el tutorial visto, y los objetos que
 * ya tenía desbloqueados, sus avisos. Solo se hace mientras falte «tutorial»:
 * después, «Volver a ver los avisos» no se deshace al releer. Devuelve los
 * identificadores que hay que añadir delante.
 */
export function avisosHeredados(p: Progreso): Aviso[] {
  if (visto(p, "tutorial") || (!p.ajustes.tutorialVisto && p.estadisticas.partidas <= 0)) return [];
  return ["tutorial", ...p.objetos.desbloqueados.map((objeto) => `objeto-${objeto}` as Aviso)];
}
