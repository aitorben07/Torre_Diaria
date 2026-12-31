// Escena de la pantalla de inicio (E2, Anexo B): el escenario equipado con una
// pieza que se mece en el gancho a la velocidad inicial. Es solo dibujo: no
// hay física ni partida, así que no cuenta pasos ni cambia nada guardado.
import { generarSecuencia, type Pieza } from "../logica/piezas.ts";
import { CABLE, vaivenEn } from "../logica/movimiento.ts";
import { VEL_INICIAL } from "../logica/ritmo.ts";
import { AMPLITUD, MARCHA, RELOJ_PIEZAS, type EstadoPartida } from "../logica/simulacion.ts";

/** Semilla de la pieza del inicio: siempre la misma, un cuadrado con ojos. */
export const SEMILLA_INICIO = "inicio";
/**
 * Lo que sube el gancho por encima de la pieza, en metros: 0,22 hasta su base
 * y 0,16 más de gancho (`dibujarColgada` en dibujo.ts).
 */
export const GANCHO_SOBRE_PIEZA = 0.38;

const pieza: Pieza = generarSecuencia(SEMILLA_INICIO, 1)[0]!;

/** Hueco libre del inicio en metros sobre la plataforma: del borde inferior del logo (`arriba`) a lo más alto de «Jugar» o del aviso (`abajo`). */
export type HuecoInicio = { abajo: number; arriba: number };

/**
 * Estado que dibuja el lienzo en el inicio: sin torre y con la pieza colgando a
 * `segundos` de vaivén (a `VEL_INICIAL`, como la primera pieza de la partida).
 * La pieza, con su gancho, se centra en el hueco entre el logo y «Jugar» (C6),
 * y nunca baja de `pieza.alto`.
 */
export function estadoDeInicio(segundos: number, hueco: HuecoInicio): EstadoPartida {
  const { x } = vaivenEn(Math.max(0, segundos) * VEL_INICIAL * MARCHA, false, AMPLITUD, VEL_INICIAL * MARCHA);
  // La caja va de y − alto/2 a y + alto/2 + GANCHO_SOBRE_PIEZA: su centro, en el del hueco.
  const y = Math.max(pieza.alto, (hueco.abajo + hueco.arriba) / 2 - GANCHO_SOBRE_PIEZA / 2);
  return {
    fase: "apuntando",
    pasos: 0,
    puntos: 0,
    altura: 0,
    vidas: 0,
    combo: 0,
    objetivo: 0,
    viento: 0,
    punteria: 0,
    plataforma: 0,
    colgada: { pieza, x, y, angulo: x / CABLE, velocidad: VEL_INICIAL, kilos: 0 },
    cuerpos: [],
    guardada: null,
    reloj: { quedan: 0, total: RELOJ_PIEZAS, acabando: false },
  };
}
