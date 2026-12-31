// Reto experto del día (quinta versión, E3): se abre al completar el nivel 25.
// Una partida al día con viento, plataforma móvil o las dos cosas, la misma
// para todos, con sus propias medallas y su premio. Es otro reto: no suma racha
// ni toca `diarios`. Se guarda en `v5.experto` el primer intento de cada día.
// Puro: el día llega de fuera.
import { hitosDeAltura, monedasDePartida, sumarEstadisticas, type Medalla, type PartidaAcabada } from "./economia.ts";
import { sePuedeJugar, type Umbrales } from "./diarios.ts";
import type { DiaExperto, Progreso } from "./progreso.ts";
import { VIDAS_INICIALES } from "./puntuacion.ts";
import { fechaDeDia } from "./semilla.ts";
import { REGLAS, type OpcionesPartida } from "./simulacion.ts";

export type Mecanica = "viento" | "plataforma" | "ambas";
/** Las mecánicas rotan por día, en este orden desde el día 1. */
export const MECANICAS: readonly Mecanica[] = ["viento", "plataforma", "ambas"];

/** Metros por segundo de la primera pieza. Con plataforma no puede ser 1,3: las dos irían siempre a la par (nota de `niveles.ts`). */
export const VELOCIDAD_EXPERTO = 1.5;

const OPCIONES: Readonly<Record<Mecanica, OpcionesPartida>> = {
  viento: { viento: { fuerza: 0.4 } },
  plataforma: { plataforma: { amplitud: 0.6, velocidad: 0.3 } },
  ambas: { viento: { fuerza: 0.25 }, plataforma: { amplitud: 0.4, velocidad: 0.2 } },
};

export function mecanicaDe(dia: number): Mecanica {
  return MECANICAS[(dia - 1) % MECANICAS.length]!;
}

export function semillaExperto(dia: number): string {
  return `experto|${fechaDeDia(dia)}`;
}

/** Opciones de la partida del día: sin objetos ni «¿Seguir?», que ya impide el modo `reto`, y con guardar pieza. */
export function opcionesExperto(dia: number): OpcionesPartida {
  return { vidas: VIDAS_INICIALES, velocidad: VELOCIDAD_EXPERTO, modo: "reto", guardar: true, ...OPCIONES[mecanicaDe(dia)] };
}

/**
 * Umbrales por versión de las reglas, como `UMBRALES` del reto clásico, y por
 * mecánica: las medianas del novato difieren un 41 % entre una y otra. Medidos
 * con `npm run medir:experto` (días 1 a 30, el 2026-12-31): bronce, la mediana
 * del novato; plata, la del medio; oro, el percentil 25 del experto;
 * redondeados a 50 hacia abajo.
 */
const UMBRALES_EXPERTO: Readonly<Record<number, Readonly<Record<Mecanica, Umbrales>>>> = {
  4: {
    viento: { bronce: 250, plata: 1600, oro: 6900 },
    plataforma: { bronce: 400, plata: 1950, oro: 4150 },
    ambas: { bronce: 350, plata: 1950, oro: 5800 },
  },
  // Con inercia, pesos y viento de verdad: el oro es la mediana del experto.
  5: {
    viento: { bronce: 400, plata: 850, oro: 1400 },
    plataforma: { bronce: 400, plata: 1250, oro: 1950 },
    ambas: { bronce: 500, plata: 1000, oro: 2000 },
  },
};

/** Puntos de cada medalla del día `dia`, con las reglas con que se jugó (una versión desconocida usa las actuales). */
export function umbralesExperto(dia: number, reglas: number = REGLAS): Umbrales {
  return (UMBRALES_EXPERTO[reglas] ?? UMBRALES_EXPERTO[REGLAS]!)[mecanicaDe(dia)];
}

export function medallaExperto(dia: number, { puntos, reglas = REGLAS }: { puntos: number; reglas?: number }): Medalla | null {
  const umbrales = umbralesExperto(dia, reglas);
  if (puntos >= umbrales.oro) return "oro";
  if (puntos >= umbrales.plata) return "plata";
  if (puntos >= umbrales.bronce) return "bronce";
  return null;
}

/** Monedas por la medalla, además de las de la partida. */
export const PREMIO_EXPERTO: Readonly<Record<Medalla | "ninguna", number>> = { ninguna: 10, bronce: 20, plata: 40, oro: 60 };

export type ExpertoRegistrado = {
  progreso: Progreso;
  /** Las de la partida más el premio; 0 si ya estaba jugado. */
  monedas: number;
  medalla: Medalla | null;
  /** `false` si el día ya tenía intento: nada cambia. */
  nuevo: boolean;
};

/** Guarda el primer intento del día `dia` jugado hoy (`hoy`, el día en que empezó) y lo cobra. */
export function registrarExperto(p: Progreso, dia: number, hoy: number, partida: PartidaAcabada & { altura: number }): ExpertoRegistrado {
  if (p.v5.experto[dia] || !sePuedeJugar(dia, hoy)) return { progreso: p, monedas: 0, medalla: null, nuevo: false };
  const medalla = medallaExperto(dia, partida);
  const monedas = monedasDePartida({ ...partida, hitos: hitosDeAltura(partida.alturaMax) }) + PREMIO_EXPERTO[medalla ?? "ninguna"];
  const jugado: DiaExperto = {
    puntos: partida.puntos,
    altura: Math.round(partida.altura * 1000) / 1000,
    piezas: partida.piezas,
    perfectos: partida.perfectos,
    reglas: REGLAS,
  };
  const progreso = sumarEstadisticas({ ...p, monedas: p.monedas + monedas, v5: { ...p.v5, experto: { ...p.v5.experto, [dia]: jugado } } }, partida);
  return { progreso, monedas, medalla, nuevo: true };
}
