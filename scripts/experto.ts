// Umbrales de las medallas del reto experto (quinta versión, E3), con los
// jugadores simulados de `duracion.ts`: bronce, la mediana del novato; plata,
// la del medio; oro, el percentil 25 del experto; redondeados a 50 hacia abajo
// para que cada perfil llegue en la mitad de los días o más, como en el reto
// clásico (`diarios.ts`).
import { MECANICAS, mecanicaDe, opcionesExperto, semillaExperto, umbralesExperto, type Mecanica } from "../src/logica/experto.ts";
import type { Umbrales } from "../src/logica/diarios.ts";
import { mediana, PERFILES } from "./duracion.ts";
import { redondear50 } from "./niveles.ts";
import type { Tarea } from "./reparto.ts";

/** Lo que importa de una partida del reto experto. */
export type JugadaExperto = { dia: number; perfil: string; puntos: number; segundos: number };

/** Si las medianas de dos mecánicas difieren más de esto, cada una lleva sus umbrales. */
export const DIFERENCIA_MAXIMA = 0.25;

/** Una partida por día y perfil, del día `desde` en adelante. */
export function tareasExperto(dias: number, desde: number = 1): Array<Tarea & { dia: number }> {
  return PERFILES.flatMap(({ nombre }) => Array.from({ length: dias }, (_, i) => ({ dia: desde + i, semilla: semillaExperto(desde + i), perfil: nombre, opciones: opcionesExperto(desde + i) })));
}

const puntosDe = (jugadas: readonly JugadaExperto[], perfil: string) => jugadas.filter((j) => j.perfil === perfil).map((j) => j.puntos);

/** Percentil 25: el valor en el puesto `ceil(n / 4)` de menor a mayor. */
export function percentil25(valores: readonly number[]): number {
  return [...valores].sort((a, b) => a - b)[Math.ceil(valores.length / 4) - 1]!;
}

export function umbralesDe(jugadas: readonly JugadaExperto[]): Umbrales {
  return {
    bronce: redondear50(mediana(puntosDe(jugadas, "novato"))),
    plata: redondear50(mediana(puntosDe(jugadas, "medio"))),
    oro: redondear50(percentil25(puntosDe(jugadas, "experto"))),
  };
}

export const deMecanica = (jugadas: readonly JugadaExperto[], mecanica: Mecanica) => jugadas.filter((j) => mecanicaDe(j.dia) === mecanica);

/** Mayor diferencia entre las medianas de dos mecánicas, en cualquier perfil (0,25: un 25 % sobre la menor). */
export function diferenciaMaxima(jugadas: readonly JugadaExperto[]): number {
  return Math.max(
    ...PERFILES.map(({ nombre }) => {
      const medianas = MECANICAS.map((m) => mediana(puntosDe(deMecanica(jugadas, m), nombre)));
      return Math.max(...medianas) / Math.min(...medianas) - 1;
    }),
  );
}

/** Umbrales propuestos: iguales para las tres mecánicas, o por mecánica si sus medianas difieren demasiado. */
export function proponer(jugadas: readonly JugadaExperto[]): Record<Mecanica, Umbrales> {
  const porMecanica = diferenciaMaxima(jugadas) > DIFERENCIA_MAXIMA;
  return Object.fromEntries(MECANICAS.map((m) => [m, umbralesDe(porMecanica ? deMecanica(jugadas, m) : jugadas)])) as Record<Mecanica, Umbrales>;
}

/** Medalla que se pide a cada perfil en la mitad de los días o más. */
export const MEDALLA_DE: Readonly<Record<string, keyof Umbrales>> = { novato: "bronce", medio: "plata", experto: "oro" };

/** Parte de los días en que el perfil llega a `medalla` con los umbrales del juego. */
export function parteCon(jugadas: readonly JugadaExperto[], perfil: string, medalla: keyof Umbrales): number {
  const suyas = jugadas.filter((j) => j.perfil === perfil);
  return suyas.filter((j) => j.puntos >= umbralesExperto(j.dia)[medalla]).length / suyas.length;
}

/** Requisito de E3: cada perfil, con su medalla en la mitad de los días o más. */
export function fallosExperto(jugadas: readonly JugadaExperto[]): string[] {
  return PERFILES.filter(({ nombre }) => parteCon(jugadas, nombre, MEDALLA_DE[nombre]!) < 0.5).map(({ nombre }) => `${nombre} con ${MEDALLA_DE[nombre]} en menos de la mitad de los días`);
}
