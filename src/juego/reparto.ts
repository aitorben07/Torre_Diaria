// El reparto de la historia: las cuatro cajas, la gaviota y sus polluelos, el
// tranvía y el globo. Cada uno se dibuja en metros a partir del segundo que le
// toca; cómo se mueven entre sus paradas (andan, cogen impulso, saltan y se
// aplastan al caer) lo pone `actor`.
import VOCES from "../musica/voces.json";
import { bola, cabo, destello, entre, franja, giraEn, golpe, linea, NIEVE, PAPEL, poligono, TINTA, type C } from "./cine.ts";
import { COLORES, mezclar, oscurecer } from "./temas.ts";

// Las pegatinas: un papel de lado 1 con un dibujo.
export type Dibujo = "casa" | "estrella" | "flor" | "pez" | "arbol" | "cactus" | "volcan" | "concha";
export function casita(c: C, humo = 0): void {
  franja(c, COLORES.tarde, -0.4, -0.12, 0.8, 0.52);
  franja(c, COLORES.verde, -0.4, -0.4, 0.8, 0.28);
  poligono(c, PAPEL, [-0.07, -0.4, 0.07, -0.4, 0.05, -0.14, -0.05, -0.14], 0);
  franja(c, TINTA, 0.12, 0.12, 0.1, 0.26);
  poligono(c, COLORES.amarillo, [-0.24, -0.14, 0.24, -0.14, 0.24, 0.1, -0.24, 0.1]);
  poligono(c, COLORES.rosa, [-0.32, 0.08, 0, 0.34, 0.32, 0.08]);
  franja(c, TINTA, -0.055, -0.14, 0.11, 0.17);
  if (humo) for (let i = 0; i < 3; i++) bola(c, 0.17 + i * 0.07, 0.44 + i * 0.13 * humo, 0.05 + i * 0.025, PAPEL, 0.015);
}
export function pegatina(c: C, dibujo: Dibujo, x: number, y: number, s: number, giro = 0, humo = 0): void {
  c.save();
  c.translate(x, y);
  c.rotate(giro);
  c.scale(s, s);
  franja(c, TINTA, -0.45, -0.56, 1, 1);
  franja(c, "#FBF6EC", -0.5, -0.5, 1, 1);
  if (dibujo === "casa") casita(c, humo);
  else if (dibujo === "estrella") destello(c, 0, 0, 0.4, COLORES.azul);
  else if (dibujo === "flor") {
    for (let i = 0; i < 5; i++) bola(c, Math.cos(i * 1.257) * 0.2, Math.sin(i * 1.257) * 0.2, 0.15, COLORES.verde);
    bola(c, 0, 0, 0.12, COLORES.amarillo);
  } else if (dibujo === "pez") {
    bola(c, -0.06, 0, 0.27, COLORES.naranja, 0, 0.17);
    poligono(c, COLORES.naranja, [0.14, 0, 0.38, 0.18, 0.38, -0.18], 0);
  } else if (dibujo === "arbol") {
    franja(c, oscurecer(COLORES.naranja, 0.45), -0.06, -0.36, 0.12, 0.3);
    for (const [bx, by] of [[-0.15, 0], [0.15, 0], [0, 0.18]] as const) bola(c, bx, by, 0.2, COLORES.verde);
  } else if (dibujo === "cactus") {
    c.beginPath();
    c.moveTo(0, -0.34);
    c.lineTo(0, 0.28);
    c.moveTo(-0.24, 0.14);
    c.lineTo(-0.24, -0.04);
    c.lineTo(0.24, -0.04);
    c.lineTo(0.24, 0.2);
    linea(c, 0.15, COLORES.verde);
  } else if (dibujo === "volcan") {
    bola(c, 0, 0.18, 0.13, COLORES.rosa);
    poligono(c, COLORES.violeta, [-0.36, -0.32, -0.12, 0.14, 0.12, 0.14, 0.36, -0.32], 0);
  } else {
    poligono(c, COLORES.rosa, [0, -0.32, -0.36, 0.06, -0.2, 0.28, 0, 0.34, 0.2, 0.28, 0.36, 0.06], 0);
    for (const px of [-0.2, 0, 0.2]) poligono(c, PAPEL, [0, -0.28, px - 0.02, 0.24, px + 0.02, 0.24], 0);
  }
  c.beginPath();
  c.rect(-0.5, -0.5, 1, 1);
  linea(c, 0.06);
  c.restore();
}

// Las cajas.
export type Quien = "turquesa" | "amarilla" | "rosa" | "morada";
export const CAJAS: Readonly<Record<Quien, { w: number; h: number; color: string; lleva: Dibujo | null }>> = {
  turquesa: { w: 0.95, h: 0.78, color: COLORES.turquesa, lleva: null },
  amarilla: { w: 0.82, h: 0.82, color: COLORES.amarillo, lleva: "estrella" },
  rosa: { w: 0.7, h: 1.02, color: COLORES.rosa, lleva: "flor" },
  morada: { w: 1.15, h: 0.72, color: COLORES.violeta, lleva: "pez" },
};
/** Lo que dura una sílaba de cada una, como en `scripts/musica/sonidos.py`. */
const SILABA: Readonly<Record<Quien, number>> = { turquesa: 0.13, amarilla: 0.1, rosa: 0.15, morada: 0.17 };
let voces: ReadonlyArray<ReadonlyArray<string | number>> = [];
/** Quién habla en la escena que se va a pintar. */
export function ponerVoces(escena: keyof typeof VOCES): void {
  voces = VOCES[escena];
}
/** Cuánto abre la boca `quien` en `t`, de 0 a 1. */
function boca(quien: Quien, t: number): number {
  for (const [desde, habla, frase, modo] of voces) {
    const silaba = SILABA[quien] * (modo === "pena" || modo === "tierna" ? 1.35 : 1);
    const s = (t - Number(desde)) / silaba;
    if (habla === quien && s > 0 && s < String(frase).length) return Math.sin((s % 1) * Math.PI) ** 0.5;
  }
  return 0;
}
export type Cara = "bien" | "feliz" | "susto" | "triste" | "dormida" | "miedo";
export type Pose = { giro?: number; aplasta?: number; cara?: Cara; mira?: number; alza?: number; escala?: number; lleva?: Dibujo | null; humo?: number; lazo?: number; /** Cuánto abre la boca, si no lo manda la escena. */ abre?: number };

/** Una caja con el pie en (x, y), con su cara y su pegatina: la misma tinta corrida del juego. */
export function caja(c: C, t: number, quien: Quien, x: number, y: number, { giro = 0, aplasta = 0, cara = "bien", mira = 0, alza = 0, escala = 1, lleva = CAJAS[quien].lleva, humo = 0, lazo = 1, abre: abierta }: Pose = {}): void {
  const { w, h, color } = CAJAS[quien];
  c.save();
  c.translate(x, y);
  c.scale(escala * (1 + aplasta * 0.6), escala * (1 - aplasta));
  c.translate(0, h / 2);
  c.rotate(giro);
  c.lineJoin = c.lineCap = "round";
  const caja = (dx: number, dy: number) => {
    c.beginPath();
    c.roundRect(-w / 2 + dx, -h / 2 + dy, w, h, 0.08);
  };
  caja(0.06, -0.06);
  c.fillStyle = oscurecer(color, 0.35);
  c.fill();
  caja(-0.022, 0.016);
  c.fillStyle = color;
  c.fill();
  // La trama de papel de la mitad de arriba.
  c.globalAlpha = 0.35;
  c.fillStyle = PAPEL;
  c.beginPath();
  for (let fila = 0, py = h / 2 - 0.07; py > 0; fila++, py -= 0.09) {
    for (let px = -w / 2 + 0.08 + (fila % 2) * 0.06; px < w / 2 - 0.05; px += 0.12) c.rect(px, py, 0.035, 0.035);
  }
  c.fill();
  c.globalAlpha = 1;
  if (quien === "amarilla") {
    franja(c, COLORES.rosa, -0.06, -h / 2, 0.12, h * 0.36);
    franja(c, COLORES.rosa, -0.06, h / 2 - 0.13, 0.12, 0.13);
  }
  caja(0, 0);
  linea(c);
  if (quien === "amarilla") {
    // El lazo se afloja de fuera adentro.
    if (lazo > 0.05) for (const lado of [-1, 1]) poligono(c, COLORES.rosa, [0, h / 2 + 0.03, lado * 0.25 * lazo, h / 2 + 0.03 + 0.17 * lazo, lado * 0.25 * lazo, h / 2 - 0.01]);
    bola(c, 0, h / 2 + 0.05, 0.06, COLORES.rosa, 0.03);
  } else if (quien === "morada") {
    // Cantoneras de caja antigua.
    for (const a of [-1, 1]) for (const b of [-1, 1]) poligono(c, COLORES.plata, [a * (w / 2), b * (h / 2), a * (w / 2 - 0.17), b * (h / 2), a * (w / 2), b * (h / 2 - 0.17)], 0.025);
  }
  if (lleva) {
    pegatina(c, lleva, w / 2 - 0.2, -h / 2 + 0.19, lleva === "casa" ? 0.36 : 0.29, -0.08, humo);
  } else if (quien === "turquesa") {
    // Donde estaba la etiqueta queda el hueco, a rayas.
    c.beginPath();
    c.rect(w / 2 - 0.35, -h / 2 + 0.05, 0.29, 0.29);
    c.setLineDash([0.05, 0.06]);
    linea(c, 0.025, oscurecer(color, 0.45));
    c.setLineDash([]);
  }
  // La cara, algo a la izquierda si la pegatina ocupa el otro lado.
  const cx = mira * 0.07 - 0.05;
  const cy = h * 0.17 + alza * 0.05;
  const parpadea = cara === "bien" && giraEn(t + w * 7 + h * 3, 3.1) < 0.12;
  for (const lado of [-1, 1]) {
    const ox = cx + lado * 0.17;
    if (cara === "feliz" || cara === "dormida" || cara === "miedo") {
      c.beginPath();
      if (cara === "miedo") {
        c.moveTo(ox + lado * 0.06, cy + 0.06);
        c.lineTo(ox - lado * 0.05, cy);
        c.lineTo(ox + lado * 0.06, cy - 0.06);
      } else if (cara === "feliz") c.arc(ox, cy - 0.04, 0.075, 0.45, Math.PI - 0.45);
      else c.arc(ox, cy + 0.04, 0.075, Math.PI + 0.45, -0.45);
      linea(c, 0.042);
    } else if (parpadea) {
      c.beginPath();
      c.moveTo(ox - 0.07, cy);
      c.lineTo(ox + 0.07, cy);
      linea(c, 0.04);
    } else {
      if (cara === "susto") bola(c, ox, cy, 0.125, PAPEL, 0.025);
      const radio = cara === "susto" ? 0.05 : 0.078;
      bola(c, ox + mira * 0.03, cy + alza * 0.03, radio, TINTA);
      if (cara !== "susto") bola(c, ox + mira * 0.03 + 0.027, cy + alza * 0.03 + 0.027, 0.025, PAPEL);
      if (cara === "triste") {
        c.beginPath();
        c.moveTo(ox + lado * 0.1, cy + 0.12);
        c.lineTo(ox - lado * 0.04, cy + 0.17);
        linea(c, 0.03);
      }
    }
    if (cara === "feliz") bola(c, ox + lado * 0.1, cy - 0.11, 0.045, mezclar(color, COLORES.rosa, 0.6), 0, 0.03);
    if (quien === "morada") {
      c.beginPath();
      c.arc(ox, cy, 0.145, 0, Math.PI * 2);
      linea(c, 0.026);
    }
  }
  c.beginPath();
  if (quien === "morada") {
    c.moveTo(cx - 0.025, cy);
    c.lineTo(cx + 0.025, cy);
  }
  const by = cy - 0.15;
  const abre = abierta ?? boca(quien, t);
  if (abre > 0.15) {
    bola(c, cx, by - 0.01, 0.05 + 0.025 * abre, TINTA, 0, 0.02 + 0.07 * abre);
    c.beginPath();
  } else if (cara === "susto") {
    c.moveTo(cx + 0.045, by);
    c.ellipse(cx, by, 0.045, 0.055, 0, 0, Math.PI * 2);
  } else if (cara === "triste") {
    c.moveTo(cx - 0.055, by - 0.03);
    c.quadraticCurveTo(cx, by + 0.035, cx + 0.055, by - 0.03);
  } else if (cara === "miedo") {
    c.moveTo(cx - 0.08, by);
    for (let i = 1; i < 5; i++) c.lineTo(cx - 0.08 + i * 0.04, by + (i % 2 ? 0.03 : 0));
  } else {
    const ancho = cara === "feliz" ? 0.085 : 0.05;
    c.moveTo(cx - ancho, by + 0.02);
    c.quadraticCurveTo(cx, by - ancho, cx + ancho, by + 0.02);
  }
  linea(c, 0.034);
  c.restore();
}

/** Las cuatro, de izquierda a derecha y de abajo arriba en las torres. */
export const TODAS: readonly Quien[] = ["morada", "amarilla", "rosa", "turquesa"];
export const PISOS = [0, CAJAS.morada.h, CAJAS.morada.h + CAJAS.amarilla.h, CAJAS.morada.h + CAJAS.amarilla.h + CAJAS.rosa.h] as const;

/** `[segundo, x, y, alto del salto con que llega]`: sin salto, llega andando; con él, por el aire. */
export type Parada = readonly [number, number, number, number?];
/** Impulso que se coge antes de saltar. */
const IMPULSO_S = 0.18;

/** Dónde está en `t` quien va de parada en parada y cómo se le nota en el cuerpo. */
export function andar(t: number, paradas: readonly Parada[], desfase = 0): { x: number; y: number; giro: number; aplasta: number; mira: number; aire: boolean } {
  const i = Math.max(0, paradas.findLastIndex((p) => p[0] <= t));
  const [a, ax, ay] = paradas[i]!;
  const sigue = paradas[i + 1];
  let aplasta = golpe(t, ...paradas.filter((p, j) => j > 0 && p[3]).map((p) => p[0]));
  if (!sigue) return { x: ax, y: ay, giro: 0, aplasta, mira: 0, aire: false };
  const [b, bx, by, alto] = sigue;
  const lado = Math.sign(bx - ax);
  const u = entre(t, a, b);
  if (alto) {
    // Estirada al subir y al bajar, y algo girada hacia donde va.
    aplasta -= 0.16 * Math.abs(1 - 2 * u);
    return { x: ax + (bx - ax) * u, y: ay + (by - ay) * u + alto * 4 * u * (1 - u), giro: -lado * 0.16 * Math.sin(u * Math.PI), aplasta, mira: lado, aire: true };
  }
  const v = Math.abs(bx - ax) / (b - a);
  if (v < 0.05) {
    // Quieta; si lo siguiente es un salto, se encoge.
    if (paradas[i + 2]?.[3] && t > b - IMPULSO_S) aplasta += 0.2 * Math.sin(entre(t, b - IMPULSO_S, b) * Math.PI * 0.75);
    return { x: ax, y: ay, giro: 0, aplasta, mira: 0, aire: false };
  }
  // A saltitos: más altos cuanto más corre.
  const fase = (t + desfase) * (7 + v);
  const viva = Math.min(1, entre(t, a, a + 0.15), entre(t, b + 0.001, b - 0.15) || 0);
  return { x: ax + (bx - ax) * (0.6 * u + 0.4 * u * u * (3 - 2 * u)), y: ay + (by - ay) * u + Math.abs(Math.sin(fase)) * Math.min(0.24, 0.07 + v * 0.05) * viva, giro: -lado * 0.06 * viva + Math.sin(fase) * 0.05 * viva, aplasta: aplasta + 0.09 * viva * Math.max(0, Math.cos(fase * 2)), mira: lado, aire: false };
}

/** Una caja que va de parada en parada; `pose` manda sobre lo que saldría solo. `suelo`: dónde da su sombra. */
export function actor(c: C, t: number, quien: Quien, paradas: readonly Parada[], pose: Pose = {}, suelo?: number): { x: number; y: number } {
  const m = andar(t, paradas, CAJAS[quien].w);
  const { x, y } = m;
  if (suelo !== undefined && y >= suelo - 0.05) sombra(c, x, suelo, CAJAS[quien].w * 0.6 * (pose.escala ?? 1), y - suelo);
  caja(c, t, quien, x, y, { mira: m.mira, ...pose, giro: m.giro + (pose.giro ?? 0), aplasta: m.aplasta + (pose.aplasta ?? 0) });
  return { x, y };
}
/** La sombra en el suelo: más pequeña y tenue cuanto más arriba. */
export function sombra(c: C, x: number, y: number, r: number, altura = 0): void {
  const f = 1 / (1 + altura * 0.8);
  c.globalAlpha = 0.22 * f;
  bola(c, x + 0.05, y - 0.02, r * (0.6 + 0.4 * f), TINTA, 0, 0.07);
  c.globalAlpha = 1;
}
export type Vuelo = { escala?: number; giro?: number; mira?: 1 | -1; lleva?: Dibujo | null; posada?: boolean; canta?: boolean; venda?: boolean; planea?: number };
/** La gaviota, con las patas en (x, y): volando o posada, y lo que lleva en el pico. */
export function gaviota(c: C, t: number, x: number, y: number, { escala = 1, giro = 0, mira = 1, lleva = null, posada = false, canta = false, venda = false, planea = 0 }: Vuelo = {}): void {
  const bate = posada ? 0 : Math.sin(t * 13) * (1 - planea) + planea * 0.45;
  c.save();
  c.translate(x, y + (posada ? 0 : bate * -0.05 * escala));
  c.scale(escala * mira, escala);
  c.rotate(giro);
  if (posada) for (const px of [-0.08, 0.08]) franja(c, COLORES.naranja, px - 0.02, 0, 0.04, 0.2);
  poligono(c, COLORES.plata, [-0.42, 0.42, -0.78, 0.5, -0.75, 0.34, -0.4, 0.28]);
  const ala = (color: string, dx: number) => {
    c.beginPath();
    if (posada) {
      c.moveTo(0.18, 0.46);
      c.quadraticCurveTo(-0.2, 0.62, -0.68, 0.38);
      c.quadraticCurveTo(-0.2, 0.2, 0.18, 0.46);
    } else {
      c.moveTo(0.2 + dx, 0.44);
      c.quadraticCurveTo(0.05 + dx, 0.5 + bate * 0.75, -0.45 + dx, 0.55 + bate * 0.95);
      c.quadraticCurveTo(-0.3 + dx, 0.42 + bate * 0.3, -0.25 + dx, 0.4);
    }
    c.closePath();
    c.fillStyle = color;
    c.fill();
    linea(c);
  };
  if (!posada) ala(oscurecer(COLORES.plata, 0.2), 0.16);
  bola(c, -0.08, 0.38, 0.44, NIEVE, 0.035, 0.24);
  ala(COLORES.plata, 0);
  if (venda) for (const px of [-0.3, -0.18]) franja(c, COLORES.rosa, px, 0.3, 0.07, 0.24);
  bola(c, 0.36, 0.6, 0.2, NIEVE, 0.035);
  poligono(c, COLORES.naranja, [0.52, 0.66, 0.86, 0.58, 0.52, 0.55], 0.03);
  if (canta) poligono(c, COLORES.naranja, [0.5, 0.54, 0.74, 0.4, 0.5, 0.47], 0.03);
  bola(c, 0.42, 0.66, 0.04, TINTA);
  if (lleva) {
    c.save();
    c.scale(mira, 1);
    pegatina(c, lleva, 0.76 * mira, 0.26, 0.56, Math.sin(t * 5) * 0.12 - giro);
    c.restore();
  }
  c.restore();
}

/** Bote al compás: sube y baja una vez por pulso de la música (96 por minuto). */
export const bote = (t: number, alto = 0.07, desfase = 0) => Math.abs(Math.sin(((t + desfase) / 0.625) * Math.PI)) * alto;

/** Lo que piensa una caja: su globo de papel y, dentro, un dibujo. */
export function piensa(c: C, x: number, y: number, r: number, lado: number, dentro: () => void): void {
  if (r <= 0.1) return;
  for (const [d, q] of [[1.75, 0.1], [1.4, 0.16]] as const) bola(c, x - lado * r * 0.55 * d * 0.7, y - r * d, r * q, NIEVE, 0.03);
  bola(c, x, y, r * 1.15, NIEVE, 0.035, r);
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  dentro();
  c.restore();
}

export const TRANVIA: readonly Quien[] = ["morada", "rosa", "turquesa", "amarilla"];
/** El tranvía con el centro en (x, y): `hecho`, metros andados; `dentro`, quién va ya sentado. */
export function tranvia(c: C, t: number, x: number, y: number, hecho: number, dentro: (i: number) => boolean, mira = 1, cara: Cara = "bien"): void {
  c.save();
  c.translate(x, y + Math.abs(Math.sin(hecho * 1.6)) * 0.035);
  c.beginPath();
  c.moveTo(0.6, 2.95);
  c.lineTo(0, 3.5);
  c.lineTo(0.5, 4.05);
  linea(c, 0.05);
  for (const px of [-2.2, -0.75, 0.75, 2.2]) franja(c, TINTA, px - 0.04, 0.9, 0.08, 1.75);
  for (const [i, quien] of TRANVIA.entries()) if (dentro(i)) caja(c, t, quien, -1.62 + i * 1.08, 0.72 + bote(t, 0.06, i * 0.16), { cara, mira });
  poligono(c, COLORES.rosa, [-2.5, 0.2, 2.5, 0.2, 2.6, 0.95, -2.6, 0.95], 0.045);
  franja(c, PAPEL, -2.55, 0.72, 5.1, 0.1);
  poligono(c, COLORES.amarillo, [-2.7, 2.62, 2.7, 2.62, 2.45, 2.95, -2.45, 2.95], 0.045);
  bola(c, 2.42, 0.5, 0.1, COLORES.estrella, 0.03);
  for (const px of [-1.5, 1.5]) {
    bola(c, px, 0.08, 0.3, COLORES.plata, 0.05);
    c.beginPath();
    for (const a of [0, Math.PI / 2]) {
      const dx = Math.cos(a - hecho * 3) * 0.24;
      const dy = Math.sin(a - hecho * 3) * 0.24;
      c.moveTo(px + dx, 0.08 + dy);
      c.lineTo(px - dx, 0.08 - dy);
    }
    linea(c, 0.04);
  }
  c.restore();
}

/** Dónde va cada una en la cesta del globo. */
export const CESTA: Readonly<Record<Quien, readonly [number, number]>> = { morada: [-0.74, 0.86], rosa: [0.92, 0.62], amarilla: [0.3, 0.52], turquesa: [-0.52, 0.5] };
export const EN_CESTA: readonly Quien[] = ["morada", "rosa", "amarilla", "turquesa"];
/** El globo con la cesta en (x, y). `inflado`: 1, arriba; 0, la tela por el suelo. */
export function globo(c: C, x: number, y: number, escala: number, giro: number, dentro: () => void, inflado = 1): void {
  c.save();
  c.translate(x, y);
  c.scale(escala, escala);
  c.rotate(giro);
  if (inflado > 0.5) {
    c.beginPath();
    for (const lado of [-1, 1]) {
      c.moveTo(lado * 1.2, 0.8);
      c.lineTo(lado * 0.75, 2.4);
    }
    linea(c, 0.04);
  }
  c.save();
  // Desinflado, la tela cae detrás de la cesta.
  c.translate(-1.7 * (1 - inflado), -1.1 * (1 - inflado));
  c.scale(1 + 0.25 * (1 - inflado), 0.22 + 0.78 * inflado);
  bola(c, 0.07, 3.35, 1.5, oscurecer(COLORES.naranja, 0.35), 0, 1.65);
  for (const [i, rx] of [1.5, 1.05, 0.55].entries()) bola(c, 0, 3.42, rx, [COLORES.naranja, PAPEL, COLORES.rosa][i]!, 0.035, 1.65);
  poligono(c, COLORES.amarillo, [-0.6, 1.98, 0.6, 1.98, 0.42, 1.72, -0.42, 1.72]);
  c.restore();
  dentro();
  poligono(c, "#B8733F", [-1.3, 0.5, 1.3, 0.5, 1.12, -0.42, -1.12, -0.42], 0.045);
  c.beginPath();
  for (const fila of [0.2, -0.1]) {
    c.moveTo(-1.22, fila);
    c.lineTo(1.22, fila);
  }
  for (let i = -3; i <= 3; i++) {
    c.moveTo(i * 0.36, 0.5);
    c.lineTo(i * 0.32, -0.42);
  }
  linea(c, 0.025);
  c.restore();
}
export const pasajera = (c: C, t: number, quien: Quien, pose: Pose = {}, [x, y] = CESTA[quien]): void => caja(c, t, quien, x, y + bote(t, 0.04, x), { escala: 0.82, ...pose });

/** Un polluelo con el pie en (x, y); `frio`, de 0 a 1. */
function polluelo(c: C, t: number, x: number, y: number, frio: number, canta: boolean): void {
  const px = x + Math.sin(t * 38 + x * 9) * 0.02 * frio;
  bola(c, px, y + 0.16, 0.17, mezclar(COLORES.plata, NIEVE, 0.4), 0.03, 0.19);
  poligono(c, COLORES.naranja, [px + 0.06, y + 0.24, px + 0.24, y + 0.2, px + 0.06, y + 0.15], 0.02);
  if (canta) poligono(c, COLORES.naranja, [px + 0.06, y + 0.15, px + 0.2, y + 0.08, px + 0.05, y + 0.1], 0.02);
  if (frio > 0.5) {
    c.beginPath();
    c.moveTo(px - 0.02, y + 0.23);
    c.lineTo(px + 0.05, y + 0.25);
    linea(c, 0.025);
  } else bola(c, px + 0.02, y + 0.24, 0.025, TINTA);
}
/** El nido, hecho de etiquetas de otras cajas; `manta`, la de la turquesa encima de los polluelos. */
export function nido(c: C, t: number, x: number, y: number, frio: number, manta: boolean, canta: (i: number) => boolean): void {
  const hojas: readonly Dibujo[] = ["cactus", "concha", "arbol", "volcan", "pez", "flor"];
  for (const i of [0, 1, 2, 3]) pegatina(c, hojas[i]!, x - 0.75 + i * 0.5, y + 0.38, 0.5, (i - 1.5) * -0.35);
  for (const i of [0, 1, 2]) polluelo(c, t, x - 0.42 + i * 0.4, y + 0.58 + (frio ? 0 : bote(t, 0.08, i * 0.2)), frio, canta(i));
  if (manta) pegatina(c, "casa", x + 0.02, y + 0.36, 0.72, 0.06 + Math.sin(t * 30) * 0.01 * frio);
  for (const i of [0, 1, 2, 3, 4]) pegatina(c, hojas[(i + 3) % 6]!, x - 0.84 + i * 0.42, y - 0.02 + Math.abs(i - 2) * 0.08, 0.42, (i - 2) * -0.28);
}

/** La cuerda del globo en su noray, con el pie en (x, y): `vueltas` que le quedan dadas y hacia dónde tira. */
export function noray(c: C, x: number, y: number, vueltas: number, tira: readonly [number, number] | null, cola: readonly (readonly [number, number])[] | null): void {
  const CUERDA = "#D9A05B";
  const soga = (puntos: readonly (readonly [number, number])[]) => {
    cabo(c, puntos, 0.085);
    cabo(c, puntos, 0.055, CUERDA);
  };
  poligono(c, "#4A4770", [x - 0.26, y, x + 0.26, y, x + 0.22, y + 0.07, x - 0.22, y + 0.07], 0.025);
  poligono(c, "#5C5890", [x - 0.11, y + 0.06, x + 0.11, y + 0.06, x + 0.11, y + 0.44, x - 0.11, y + 0.44], 0.025);
  // Cada vuelta que se suelta se abre, sube por encima de la cabeza y cae.
  const enteras = Math.floor(vueltas);
  for (let i = 0; i < enteras; i++) soga([[x - 0.12, y + 0.16 + i * 0.075], [x, y + 0.1 + i * 0.075], [x + 0.12, y + 0.15 + i * 0.075]]);
  if (tira && vueltas > 0) soga([[x + 0.1, y + 0.15 + Math.max(0, enteras - 1) * 0.075], [x + 0.3, y + 0.24], tira]);
  if (cola && vueltas > 0) soga([[x - 0.1, y + 0.16], ...cola]);
  poligono(c, "#6E69A8", [x - 0.19, y + 0.42, x + 0.19, y + 0.42, x + 0.15, y + 0.54, x - 0.15, y + 0.54], 0.025);
  franja(c, NIEVE, x - 0.1, y + 0.49, 0.1, 0.025, 0.6);
  const suelta = vueltas - enteras;
  if (suelta > 0 && suelta < 1) {
    const u = 1 - suelta;
    const r = 0.13 + u * 0.16;
    const cy = y + 0.15 + enteras * 0.075 + u * 0.5;
    c.beginPath();
    c.ellipse(x - u * 0.12, cy, r, 0.05 + 0.1 * u, -0.5 * u, Math.PI * (1 - u), Math.PI * 2 + 0.3);
    linea(c, 0.085);
    linea(c, 0.055, CUERDA);
  }
}
