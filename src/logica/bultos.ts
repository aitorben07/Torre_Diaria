// Qué bulto es cada pieza y cuánto pesa (duodécima versión). Sale de sus
// medidas y su color, así que es siempre el mismo para la misma pieza: el dibujo
// (`juego/equipaje.ts`) y la física (`simulacion.ts`) miran aquí. Puro.
import type { Forma, Pieza } from "./piezas.ts";

export type Bulto = "caja" | "maleta" | "baul" | "regalo" | "tubo" | "plana" | "bolsa" | "cabina";

const BULTOS: Readonly<Record<Forma, readonly Bulto[]>> = {
  bloque: ["maleta", "caja", "baul", "maleta"],
  cuadrado: ["regalo", "caja"],
  tablon: ["tubo", "plana"],
  triangulo: ["bolsa"],
  columna: ["cabina"],
};

/** Lo que pesa cada uno para su tamaño: el cartón, poco; el baúl, mucho. */
export const DENSIDADES: Readonly<Record<Bulto, number>> = { caja: 0.7, regalo: 0.6, tubo: 0.75, bolsa: 0.85, maleta: 1.05, plana: 1.1, cabina: 1.15, baul: 1.6 };

type Medidas = Pick<Pieza, "forma" | "ancho" | "alto" | "color">;

/** Números de 0 a 1, siempre los mismos para las mismas medidas y color. */
export function azarDePieza(pieza: Medidas): () => number {
  let estado = Math.round(pieza.ancho * 100) * 1009 + Math.round(pieza.alto * 100) * 31 + pieza.color;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = Math.imul(estado ^ (estado >>> 15), estado | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function bultoDe(pieza: Medidas): Bulto {
  const tipos = BULTOS[pieza.forma];
  return tipos[Math.floor(azarDePieza(pieza)() * tipos.length)]!;
}

export const densidadDe = (pieza: Medidas): number => DENSIDADES[bultoDe(pieza)];

/** Masa en la física: la densidad por la superficie (el trapecio tiene la cima a la mitad). */
export function masaDe(pieza: Medidas): number {
  return densidadDe(pieza) * pieza.ancho * pieza.alto * (pieza.forma === "triangulo" ? 0.75 : 1);
}

/** Los kilos de su etiqueta. */
export const kilosDe = (pieza: Medidas): number => Math.max(1, Math.round(masaDe(pieza) * 20));
