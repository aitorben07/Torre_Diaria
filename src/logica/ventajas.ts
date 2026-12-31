// Ventajas de los temas y de los lugares (sexta versión, D3): cada tema de pago
// o de racha y cada lugar da una pequeña, solo en la partida libre y en los
// niveles. El reto diario, el experto y la semana no las llevan nunca. Se suman
// la del tema y la del lugar equipados, que tocan cosas distintas. Las del
// juego van en `OpcionesPartida.ventajas`, para poder repetir la partida; las
// de monedas no pasan por la simulación y solo se cobran en la libre. Puro.
import { t, type Clave, type Idioma } from "./idioma.ts";

/** Lo que cambia de las reglas; un campo que falta vale lo de siempre. Todo son números. */
export type Ventajas = {
  /** Rozamiento de las piezas, en lugar de `FRICCION` (Madera). */
  rozamiento?: number;
  /** Puntos de un «bueno», en lugar de `PUNTOS_BUENO` (Caramelo). */
  puntosBueno?: number;
  /** Lo que multiplica la velocidad ir en racha, en lugar de `RACHA_MULT` (Neón). */
  racha?: number;
  /** Puntos de ritmo que quita una caída, en lugar de `RESPIRO_CAIDA` (Mármol). */
  respiro?: number;
  /** Metros de un perfecto, en lugar de `TOLERANCIA_PERFECTO`; desde la pieza 100 no cambia nada (Medianoche y Cometa, J11). */
  perfecto?: number;
  /** Metros de un «bueno», en lugar de `TOLERANCIA_BUENO` (Tiza). */
  bueno?: number;
  /** Perfectos seguidos por vida extra, en lugar de `PERFECTOS_POR_VIDA` (Coral). */
  perfectosPorVida?: number;
  /** Piezas que frena el reloj de arena, en lugar de `RELOJ_PIEZAS` (Aurora). */
  relojPiezas?: number;
  /** Puntos de cada hito de altura, en lugar de `PUNTOS_HITO` (Volcán). */
  puntosHito?: number;
  /** Lo que multiplica la fuerza del viento (Ciudad). */
  viento?: number;
  /** Rozamiento de las piezas de hielo, en lugar del suyo (Glaciar). */
  hielo?: number;
  /** Velocidad máxima, en lugar de `VEL_TOPE` (Nubes). */
  tope?: number;
};

/** Monedas de más al cobrar una partida libre. */
export type VentajaMonedas = {
  /** Por cada dorada colocada, además de `MONEDAS_DORADA` (Oro). */
  porDorada?: number;
  /** 1 moneda por cada tantos perfectos (Vidriera). */
  cadaPerfectos?: number;
  /** Por partida, si coloca `PIEZAS_PREMIO` piezas o más (Puerto). */
  porPartida?: number;
};

/** Piezas que hay que colocar para cobrar las monedas del Puerto: perder enseguida y repetir no puede salir a cuenta (J12, medido). */
export const PIEZAS_PREMIO = 30;

/** Dibujo de cada ventaja en la Tienda (`VENTAJAS_DIBUJO` en `iconos.ts`). */
export type IconoVentaja = "agarre" | "puntos" | "velocidad" | "calma" | "moneda" | "diana" | "vida" | "reloj" | "altura" | "viento" | "hielo";

type Ventaja = { icono: IconoVentaja; texto: Clave; juego?: Ventajas; monedas?: VentajaMonedas };

/**
 * La ventaja de cada artículo, por su id. Riso no tiene: el juego inicial sigue
 * igual. Medidas con `npm run medir:ventajas`: con la física de la duodécima versión,
 * que el combo no acelerase nada subía un 29 % los puntos del medio.
 */
export const VENTAJAS: Readonly<Record<string, Ventaja>> = {
  madera: { icono: "agarre", texto: "ventajaMadera", juego: { rozamiento: 0.8 } },
  caramelo: { icono: "puntos", texto: "ventajaCaramelo", juego: { puntosBueno: 10 } },
  neon: { icono: "velocidad", texto: "ventajaNeon", juego: { racha: 1.05 } },
  marmol: { icono: "calma", texto: "ventajaMarmol", juego: { respiro: 7 } },
  oro: { icono: "moneda", texto: "ventajaOro", monedas: { porDorada: 5 } },
  medianoche: { icono: "diana", texto: "ventajaMedianoche", juego: { perfecto: 0.19 } },
  tiza: { icono: "diana", texto: "ventajaTiza", juego: { bueno: 0.4 } },
  vidriera: { icono: "moneda", texto: "ventajaVidriera", monedas: { cadaPerfectos: 5 } },
  volcan: { icono: "altura", texto: "ventajaVolcan", juego: { puntosHito: 70 } },
  coral: { icono: "vida", texto: "ventajaCoral", juego: { perfectosPorVida: 4 } },
  aurora: { icono: "reloj", texto: "ventajaAurora", juego: { relojPiezas: 7 } },
  cometa: { icono: "diana", texto: "ventajaCometa", juego: { perfecto: 0.2 } },
  puerto: { icono: "moneda", texto: "ventajaPuerto", monedas: { porPartida: 3 } },
  ciudad: { icono: "viento", texto: "ventajaCiudad", juego: { viento: 0.85 } },
  nubes: { icono: "velocidad", texto: "ventajaNubes", juego: { tope: 3.2 } },
  // Mezclado con el de una pieza normal, 0,4 en lugar de 0,2: resbala la mitad.
  glaciar: { icono: "hielo", texto: "ventajaGlaciar", juego: { hielo: 0.2 } },
};

/** Lo que cambian de las reglas el tema y el lugar equipados, o `null` si nada: así las opciones de la partida quedan como siempre. */
export function ventajasDe(tema: string, escenario: string): Ventajas | null {
  const suma = { ...VENTAJAS[tema]?.juego, ...VENTAJAS[escenario]?.juego };
  return Object.keys(suma).length > 0 ? suma : null;
}

/** Las monedas de más que dan el tema y el lugar equipados. */
export function ventajaMonedasDe(tema: string, escenario: string): VentajaMonedas {
  return { ...VENTAJAS[tema]?.monedas, ...VENTAJAS[escenario]?.monedas };
}

/** Monedas de más de una partida libre acabada. */
export function monedasDeVentaja({ porDorada = 0, cadaPerfectos = 0, porPartida = 0 }: VentajaMonedas, { piezas, perfectos, doradas = 0 }: { piezas: number; perfectos: number; doradas?: number }): number {
  return doradas * porDorada + (cadaPerfectos > 0 ? Math.floor(perfectos / cadaPerfectos) : 0) + (piezas >= PIEZAS_PREMIO ? porPartida : 0);
}

/** Lo que se enseña de la ventaja de un artículo: su dibujo y pocas palabras. `null` si no tiene. */
export function ventajaVisible(id: string, idioma: Idioma = "es"): { icono: IconoVentaja; texto: string } | null {
  const ventaja = VENTAJAS[id];
  return ventaja ? { icono: ventaja.icono, texto: t(idioma, ventaja.texto) } : null;
}
