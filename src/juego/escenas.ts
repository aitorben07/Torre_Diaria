// Los dibujos de la historia: cinco escenas sin texto, hechas
// de planos. Cada plano es una función del segundo de la escena, sin memoria:
// el mismo segundo sale siempre igual. Se pintan en metros (y hacia arriba)
// sobre el cielo, la costa y el mar del juego, que pone `Lienzo`; el reloj, los
// lienzos y los botones están en `historia.ts`.
//
// Lo que se cuenta, y cómo siguen los mundos nuevos, en `docs/diseno/historia.md`:
// una gaviota se lleva la etiqueta de la caja turquesa, la de su casa, y ella y
// sus amigas van detrás. Cada escena acaba donde empieza la siguiente.
//
// Los segundos de los golpes son los de `scripts/musica/escenas.py`: si se
// cambia uno, se cambia el otro. Lo que dice cada caja, en `voces.json`.
import VOCES from "../musica/voces.json";
import { COLORES, mezclar, oscurecer } from "./temas.ts";

type C = CanvasRenderingContext2D;
/** Lo que se ve: medio ancho y los dos bordes, en metros. */
export type Vista = { medio: number; abajo: number; arriba: number };

export type Plano = {
  desde: number;
  /** Escenario del juego que hace de fondo, y si se ve lo que sostiene la torre. */
  fondo: "puerto" | "ciudad" | "nubes" | "glaciar";
  suelo: boolean;
  /** Metros a lo ancho y altura del centro de la vista. */
  ancho: number;
  centro: number;
  /** El segundo que se enseña, quieto, con movimiento reducido. */
  quieta: number;
  pintar(c: C, t: number, v: Vista): void;
};
export type Escena = { dura: number; planos: readonly Plano[] };

// Tiempo: todo sale de `t`.
const entre = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const suave = (u: number) => u * u * (3 - 2 * u);
const paso = (t: number, a: number, b: number) => suave(entre(t, a, b));
/** Sitio en `t` de quien va de punto en punto: `[segundo, x, y, alto del salto con que llega]`. */
type Parada = readonly [number, number, number, number?];
function viaje(t: number, paradas: readonly Parada[]): [number, number] {
  let i = 0;
  while (i < paradas.length - 1 && t > paradas[i + 1]![0]) i++;
  const [a, ax, ay] = paradas[i]!;
  const siguiente = paradas[i + 1];
  if (!siguiente) return [ax, ay];
  const [b, bx, by, alto = 0] = siguiente;
  const u = entre(t, a, b);
  return [ax + (bx - ax) * u, ay + (by - ay) * u + alto * 4 * u * (1 - u)];
}
/** Aplastamiento al caer en cada uno de los segundos `golpes`: baja y rebota. */
function golpe(t: number, ...golpes: number[]): number {
  let total = 0;
  for (const g of golpes) if (t >= g && t < g + 0.5) total += 0.24 * Math.cos((t - g) * 14) * Math.exp(-(t - g) * 7);
  return total;
}
/** Bote al compás: sube y baja una vez por pulso de la música (96 por minuto). */
const bote = (t: number, alto = 0.07, desfase = 0) => Math.abs(Math.sin(((t + desfase) / 0.625) * Math.PI)) * alto;
/** Número fijo entre 0 y 1 para cada `n`. */
const suerte = (n: number) => Math.abs(Math.sin(n * 127.1 + 3.7) * 4375.85) % 1;
const giraEn = (n: number, total: number) => ((n % total) + total) % total;

// Trazos.
const TINTA = COLORES.tinta;
const PAPEL = COLORES.papel;
const NOCHE = "#3E3A7A";
function linea(c: C, grosor = 0.035, color: string = TINTA): void {
  c.strokeStyle = color;
  c.lineWidth = grosor;
  c.lineJoin = c.lineCap = "round";
  c.stroke();
}
function poligono(c: C, relleno: string, puntos: readonly number[], borde = 0.035): void {
  c.beginPath();
  for (let i = 0; i < puntos.length; i += 2) c.lineTo(puntos[i]!, puntos[i + 1]!);
  c.closePath();
  c.fillStyle = relleno;
  c.fill();
  if (borde) linea(c, borde);
}
function bola(c: C, x: number, y: number, rx: number, relleno: string, borde = 0, ry = rx): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = relleno;
  c.fill();
  if (borde) linea(c, borde);
}
function franja(c: C, color: string, x: number, y: number, ancho: number, alto: number, alfa = 1): void {
  c.globalAlpha = alfa;
  c.fillStyle = color;
  c.fillRect(x, y, ancho, alto);
  c.globalAlpha = 1;
}
/** Todo lo pintado hasta ahora, teñido: la noche o la tarde. */
const velo = (c: C, v: Vista, color: string, alfa: number) => franja(c, color, -v.medio - 1, v.abajo - 1, v.medio * 2 + 2, v.arriba - v.abajo + 2, alfa);
function corazon(c: C, x: number, y: number, s: number, color: string = COLORES.rosa): void {
  if (s <= 0) return;
  c.beginPath();
  c.moveTo(x, y - s);
  c.bezierCurveTo(x - s * 1.7, y + s * 0.2, x - s * 0.8, y + s * 1.2, x, y + s * 0.45);
  c.bezierCurveTo(x + s * 0.8, y + s * 1.2, x + s * 1.7, y + s * 0.2, x, y - s);
  c.fillStyle = color;
  c.fill();
  linea(c, 0.025);
}
/** Corazones que suben desde (x, y) a partir de `desde`. */
function corazones(c: C, t: number, desde: number, x: number, y: number, cuantos = 5): void {
  for (let i = 0; i < cuantos; i++) {
    const u = entre(t, desde + i * 0.16, desde + i * 0.16 + 1.7);
    if (u > 0 && u < 1) corazon(c, x + (i - (cuantos - 1) / 2) * 0.55 + Math.sin(u * 7 + i) * 0.1, y + u * 1.3, 0.15 * Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.75), i % 2 ? COLORES.amarillo : COLORES.rosa);
  }
}
function destello(c: C, x: number, y: number, s: number, color: string = COLORES.estrella, borde = 0.02): void {
  if (s <= 0) return;
  c.beginPath();
  for (let i = 0; i < 8; i++) c.lineTo(x + Math.cos((i * Math.PI) / 4) * (i % 2 ? s * 0.3 : s), y + Math.sin((i * Math.PI) / 4) * (i % 2 ? s * 0.3 : s));
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (borde) linea(c, borde);
}
function nube(c: C, x: number, y: number, s: number, color = "#FBF6EC"): void {
  for (const [relleno, d] of [[COLORES.papelOscuro, 0.07], [color, 0]] as const) {
    c.fillStyle = relleno;
    c.beginPath();
    for (const [dx, dy, r] of [[-1, 0, 0.42], [-0.45, 0.22, 0.52], [0.25, 0.3, 0.6], [0.95, 0.03, 0.45], [0.3, -0.12, 0.5], [-0.4, -0.12, 0.45]] as const) {
      c.moveTo(x + (dx + r) * s + d, y + dy * s - d);
      c.arc(x + dx * s + d, y + dy * s - d, r * s, 0, Math.PI * 2);
    }
    c.fill();
  }
}
/** Nieve o gotas que caen por toda la vista. */
function nieve(c: C, t: number, v: Vista, cuantos: number, alfa = 1): void {
  c.globalAlpha = alfa;
  c.fillStyle = "#FBF6EC";
  c.beginPath();
  const alto = v.arriba - v.abajo + 1;
  for (let i = 0; i < cuantos; i++) {
    const x = (suerte(i) * 2 - 1) * v.medio + Math.sin(t * 1.1 + i) * 0.25;
    const y = v.abajo + giraEn(suerte(i + 50) * alto - t * (0.5 + suerte(i + 9) * 0.5), alto);
    const r = 0.03 + suerte(i + 30) * 0.035;
    c.moveTo(x + r, y);
    c.arc(x, y, r, 0, Math.PI * 2);
  }
  c.fill();
  c.globalAlpha = 1;
}
/** El agua por delante de lo que flota, con su onda. */
function agua(c: C, t: number, v: Vista, y: number, alfa: number, color: string, desde = -v.medio - 1, hasta = v.medio + 1): void {
  c.beginPath();
  c.moveTo(desde, v.abajo - 1);
  for (let x = desde; x < hasta; x += 0.2) c.lineTo(x, y + Math.sin(x * 3 + t * 2.4) * 0.045);
  c.lineTo(hasta, y + Math.sin(hasta * 3 + t * 2.4) * 0.045);
  c.lineTo(hasta, v.abajo - 1);
  c.globalAlpha = alfa;
  c.fillStyle = color;
  c.fill();
  c.globalAlpha = 1;
}

// Las pegatinas: un papel de lado 1 con un dibujo.
type Dibujo = "casa" | "estrella" | "flor" | "pez" | "arbol" | "cactus" | "volcan" | "concha";
function casita(c: C, humo = 0): void {
  franja(c, COLORES.tarde, -0.4, -0.12, 0.8, 0.52);
  franja(c, COLORES.verde, -0.4, -0.4, 0.8, 0.28);
  poligono(c, PAPEL, [-0.07, -0.4, 0.07, -0.4, 0.05, -0.14, -0.05, -0.14], 0);
  franja(c, TINTA, 0.12, 0.12, 0.1, 0.26);
  poligono(c, COLORES.amarillo, [-0.24, -0.14, 0.24, -0.14, 0.24, 0.1, -0.24, 0.1]);
  poligono(c, COLORES.rosa, [-0.32, 0.08, 0, 0.34, 0.32, 0.08]);
  franja(c, TINTA, -0.055, -0.14, 0.11, 0.17);
  if (humo) for (let i = 0; i < 3; i++) bola(c, 0.17 + i * 0.07, 0.44 + i * 0.13 * humo, 0.05 + i * 0.025, PAPEL, 0.015);
}
function pegatina(c: C, dibujo: Dibujo, x: number, y: number, s: number, giro = 0, humo = 0): void {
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
const CAJAS: Readonly<Record<Quien, { w: number; h: number; color: string; lleva: Dibujo | null }>> = {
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
type Cara = "bien" | "feliz" | "susto" | "triste" | "dormida" | "miedo";
type Pose = { giro?: number; aplasta?: number; cara?: Cara; mira?: number; escala?: number; lleva?: Dibujo | null; humo?: number };

/** Una caja con el pie en (x, y), con su cara y su pegatina: la misma tinta corrida del juego. */
function caja(c: C, t: number, quien: Quien, x: number, y: number, { giro = 0, aplasta = 0, cara = "bien", mira = 0, escala = 1, lleva = CAJAS[quien].lleva, humo = 0 }: Pose = {}): void {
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
    for (const lado of [-1, 1]) poligono(c, COLORES.rosa, [0, h / 2 + 0.03, lado * 0.25, h / 2 + 0.2, lado * 0.25, h / 2 - 0.01]);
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
  const cy = h * 0.17;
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
      bola(c, ox + mira * 0.03, cy, radio, TINTA);
      if (cara !== "susto") bola(c, ox + mira * 0.03 + 0.027, cy + 0.027, 0.025, PAPEL);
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
  const abre = boca(quien, t);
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

/** Trozos que saltan desde (x, y) en el segundo `en`. */
function trozos(c: C, t: number, en: number, x: number, y: number, color: string, cuantos = 9): void {
  const s = t - en;
  if (s < 0 || s > 0.9) return;
  for (let i = 0; i < cuantos; i++) {
    const a = Math.PI * (0.1 + (0.8 * i) / (cuantos - 1));
    const v = 2 + suerte(i) * 1.6;
    const px = x + Math.cos(a) * v * s;
    const py = y + Math.sin(a) * v * s - 4.4 * s * s;
    const r = 0.1 * (1 - s) + 0.03;
    poligono(c, color, [px - r, py, px, py + r * 1.3, px + r, py, px, py - r], 0.025);
  }
}

const NIEVE = "#FBF6EC";
/** La aurora: tres cintas que ondean de lado a lado. */
function aurora(c: C, t: number, v: Vista, y: number, fuerza: number): void {
  for (const [i, color] of [COLORES.verde, COLORES.turquesa, COLORES.violeta].entries()) {
    for (const [grosor, alfa] of [[0.75, 0.22], [0.32, 0.5]] as const) {
      c.beginPath();
      for (let x = -v.medio - 1; x < v.medio + 1; x += 0.25) c.lineTo(x, y + i * 0.55 + Math.sin(x * 0.9 + t * 0.7 + i * 0.6) * 0.4 + Math.sin(x * 2.1 - t * 0.5) * 0.12);
      c.globalAlpha = alfa * fuerza;
      c.strokeStyle = color;
      c.lineWidth = grosor;
      c.lineCap = "butt";
      c.stroke();
    }
  }
  c.globalAlpha = 1;
}
const estrellas = (c: C, t: number, v: Vista, desde: number) => {
  for (let i = 0; i < 26; i++) destello(c, (suerte(i) * 2 - 1) * v.medio, desde + suerte(i + 60) * (v.arriba - desde), 0.07 + 0.045 * Math.sin(t * 1.7 + i * 2), COLORES.estrella, 0);
};

type Vuelo = { escala?: number; giro?: number; mira?: 1 | -1; lleva?: Dibujo | null; posada?: boolean; canta?: boolean; venda?: boolean };
/** La gaviota, con las patas en (x, y): volando o posada, y lo que lleva en el pico. */
function gaviota(c: C, t: number, x: number, y: number, { escala = 1, giro = 0, mira = 1, lleva = null, posada = false, canta = false, venda = false }: Vuelo = {}): void {
  const bate = posada ? 0 : Math.sin(t * 13);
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

/** Lo que piensa una caja: su globo de papel y, dentro, un dibujo. */
function piensa(c: C, x: number, y: number, r: number, lado: number, dentro: () => void): void {
  if (r <= 0.1) return;
  for (const [d, q] of [[1.75, 0.1], [1.4, 0.16]] as const) bola(c, x - lado * r * 0.55 * d * 0.7, y - r * d, r * q, NIEVE, 0.03);
  bola(c, x, y, r * 1.15, NIEVE, 0.035, r);
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  dentro();
  c.restore();
}

const TRANVIA: readonly Quien[] = ["morada", "rosa", "turquesa", "amarilla"];
/** El tranvía con el centro en (x, y): `hecho`, metros andados; `dentro`, quién va ya sentado. */
function tranvia(c: C, t: number, v: Vista, x: number, y: number, hecho: number, dentro: (i: number) => boolean, mira = 1): void {
  c.save();
  c.translate(x, y + Math.abs(Math.sin(hecho * 1.6)) * 0.035);
  c.beginPath();
  c.moveTo(0.6, 2.95);
  c.lineTo(0, 3.5);
  c.lineTo(0.5, 4.05);
  linea(c, 0.05);
  franja(c, TINTA, -v.medio * 2 - 12, 4.05, v.medio * 4 + 24, 0.03);
  for (const px of [-2.2, -0.75, 0.75, 2.2]) franja(c, TINTA, px - 0.04, 0.9, 0.08, 1.75);
  for (const [i, quien] of TRANVIA.entries()) if (dentro(i)) caja(c, t, quien, -1.62 + i * 1.08, 0.72 + bote(t, 0.08, i * 0.16), { cara: "bien", mira });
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
const CESTA: Readonly<Record<Quien, readonly [number, number]>> = { morada: [-0.74, 0.86], rosa: [0.92, 0.62], amarilla: [0.3, 0.52], turquesa: [-0.52, 0.5] };
const EN_CESTA: readonly Quien[] = ["morada", "rosa", "amarilla", "turquesa"];
/** El globo con la cesta en (x, y). `inflado`: 1, arriba; 0, la tela por el suelo. */
function globo(c: C, x: number, y: number, escala: number, giro: number, dentro: () => void, inflado = 1): void {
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
  c.translate(-1.7 * (1 - inflado), -1.9 * (1 - inflado));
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
const pasajera = (c: C, t: number, quien: Quien, pose: Pose = {}, [x, y] = CESTA[quien]): void => caja(c, t, quien, x, y + bote(t, 0.04, x), { escala: 0.82, ...pose });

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
function nido(c: C, t: number, x: number, y: number, frio: number, manta: boolean, canta: (i: number) => boolean): void {
  const hojas: readonly Dibujo[] = ["cactus", "concha", "arbol", "volcan", "pez", "flor"];
  for (const i of [0, 1, 2, 3]) pegatina(c, hojas[i]!, x - 0.75 + i * 0.5, y + 0.38, 0.5, (i - 1.5) * -0.35);
  for (const i of [0, 1, 2]) polluelo(c, t, x - 0.42 + i * 0.4, y + 0.58 + (frio ? 0 : bote(t, 0.08, i * 0.2)), frio, canta(i));
  if (manta) pegatina(c, "casa", x + 0.02, y + 0.36, 0.72, 0.06 + Math.sin(t * 30) * 0.01 * frio);
  for (const i of [0, 1, 2, 3, 4]) pegatina(c, hojas[(i + 3) % 6]!, x - 0.84 + i * 0.42, y - 0.02 + Math.abs(i - 2) * 0.08, 0.42, (i - 2) * -0.28);
}

/** Rachas de viento: rayas que cruzan hacia `lado`. */
function viento(c: C, t: number, v: Vista, cuantas: number, alfa: number, lado = -1): void {
  if (alfa <= 0) return;
  const largo = v.medio * 2 + 4;
  c.beginPath();
  for (let i = 0; i < cuantas; i++) {
    const x = lado * (giraEn(suerte(i) * largo + t * (7 + suerte(i + 3) * 4), largo) - largo / 2);
    const y = v.abajo + suerte(i + 40) * (v.arriba - v.abajo);
    c.moveTo(x, y);
    c.quadraticCurveTo(x + lado * 0.5, y + 0.1, x + lado * (0.9 + suerte(i + 7)), y);
  }
  c.globalAlpha = alfa;
  linea(c, 0.045, NIEVE);
  c.globalAlpha = 1;
}

/** Las tres amigas; y todas, de izquierda a derecha. */
const AMIGAS: readonly Quien[] = ["morada", "amarilla", "rosa"];
const TODAS: readonly Quien[] = ["morada", "amarilla", "rosa", "turquesa"];
const PISOS = [0, CAJAS.morada.h, CAJAS.morada.h + CAJAS.amarilla.h, CAJAS.morada.h + CAJAS.amarilla.h + CAJAS.rosa.h] as const;
const AZUL = mezclar(PAPEL, COLORES.azul, 0.35);

const puerto: Escena = {
  dura: 22.5,
  planos: [
    {
      // La turquesa mira su etiqueta y piensa en su casa; llega la gaviota y se la quita.
      desde: 0, fondo: "puerto", suelo: true, ancho: 6.6, centro: 1.9, quieta: 5.6,
      pintar(c, t, v) {
        const robada = t > 5;
        for (const [i, quien] of AMIGAS.entries()) caja(c, t, quien, [-1.5, -0.6, 0.18][i]!, bote(t, 0.07, i * 0.3), { cara: t > 4.4 ? "susto" : "feliz", mira: 1 });
        const [x, y] = viaje(t, [[5.75, 1.2, 0], [6.4, 2.85, -1.7, 1.5]]);
        if (t < 6.5) caja(c, t, "turquesa", x, y, { cara: robada ? "susto" : "feliz", mira: robada ? 1 : 0, aplasta: golpe(t, 5), giro: -entre(t, 5.75, 6.4) * 0.8, lleva: robada ? null : "casa" });
        piensa(c, 1.45, 2.75, 0.95 * (paso(t, 1, 1.5) - paso(t, 4, 4.3)), 1, () => {
          c.scale(1.35, 1.35);
          casita(c, 0.8 + 0.2 * Math.sin(t * 4));
        });
        if (t < 4) corazones(c, t, 1.8, 2.5, 3.1, 3);
        agua(c, t, v, -0.8, 0.8, AZUL, 2.12);
        trozos(c, t, 6.4, 2.85, -0.7, COLORES.tarde, 13);
        const [gx, gy] = viaje(t, [[3.9, 4.4, 4.8], [5, 0.75, 0.05], [5.7, 2.2, 2.2], [7.5, 2.1, 3.2]]);
        if (t > 3.9) gaviota(c, t, gx, gy, { mira: t < 5 ? -1 : 1, giro: t < 5 ? 0.5 : 0, lleva: robada ? "casa" : null, canta: t > 5.3 && t < 6.6 });
      },
    },
    {
      // Al agua. La gaviota se ríe y se va; las amigas hacen una torre y la sacan con el lazo.
      desde: 7.5, fondo: "puerto", suelo: true, ancho: 6.4, centro: 1.9, quieta: 13.2,
      pintar(c, t, v) {
        const x = 0.9;
        const baile = Math.sin(t * 3.1) * 0.05 * entre(t, 11.9, 12.5) * (1 - entre(t, 14, 14.6));
        const sitio = (llega: number, desde: number, piso: number): [number, number] => viaje(t, [[llega - 0.45, desde, 0], [llega, x + baile * piso, PISOS[piso]!, 0.9]]);
        const contenta: Cara = t > 12.5 && t < 14 ? "feliz" : "bien";
        const mira = t < 9.2 || t > 14 ? 1 : 0.8;
        const [mx, my] = sitio(10, -0.4, 0);
        const [ax, ay] = sitio(10.625, -1.35, 1);
        const [rx, ry] = sitio(11.25, -2, 2);
        const flota = -1.15 + Math.sin(t * 1.9) * 0.06;
        const [tx, ty] = t < 11.97 ? [2.75, flota] : viaje(t, [[11.97, 2.75, flota], [12.5, x + baile * 3, PISOS[3], 1.1]]);
        caja(c, t, "morada", mx, my, { aplasta: golpe(t, 10, 10.625), cara: contenta, mira });
        if (t > 11.45 && t < 12.5) {
          // El lazo de la amarilla hace de cuerda.
          const u = paso(t, 11.45, 11.9);
          c.beginPath();
          c.moveTo(ax + 0.3, ay + 0.5);
          c.quadraticCurveTo(ax + 0.9 * u, ay + 1.1 * u, ax + 0.3 + (tx - ax - 0.3) * u, ay + 0.5 + (ty + 0.6 - ay - 0.5) * u);
          linea(c, 0.13);
          linea(c, 0.08, COLORES.rosa);
        }
        caja(c, t, "amarilla", ax, ay, { giro: baile * 0.5, aplasta: golpe(t, 10.625, 11.25), cara: contenta, mira });
        caja(c, t, "rosa", rx, ry, { giro: baile * 0.8, aplasta: golpe(t, 11.25, 12.5), cara: contenta, mira });
        caja(c, t, "turquesa", tx, ty, { giro: baile + (t < 12.5 ? Math.sin(t * 1.4) * 0.12 : 0), aplasta: golpe(t, 12.5), cara: t < 11.9 ? "triste" : t < 12.5 ? "susto" : contenta, mira });
        if (t < 12.2) agua(c, t, v, -0.8, 0.8, AZUL, 2.12);
        trozos(c, t, 11.97, 2.75, -0.7, COLORES.tarde);
        trozos(c, t, 12.7, x, PISOS[3] + 0.4, COLORES.tarde, 10);
        const [gx, gy] = viaje(t, [[7.5, 1.9, 2.6], [9, 1.7, 2.3], [10.4, v.medio + 1.5, 4.2]]);
        gaviota(c, t, gx, gy, { lleva: "casa", canta: t > 8.5 && t < 9.4 });
      },
    },
    {
      // La gaviota vuela hacia la ciudad, al otro lado de la bahía. Suben al tranvía, y detrás.
      desde: 15, fondo: "puerto", suelo: false, ancho: 7.2, centro: 2.1, quieta: 17.2,
      pintar(c, t, v) {
        velo(c, v, COLORES.naranja, 0.14);
        for (let i = 0; i < 9; i++) {
          const px = 0.35 + i * 0.42;
          const alto = 0.7 + suerte(i + 2) * 1.35;
          franja(c, mezclar(COLORES.violeta, PAPEL, 0.25 + (i % 3) * 0.12), px, 1, 0.4, alto);
          for (let j = 0; j < alto * 3 - 1; j++) if (suerte(i * 7 + j) > 0.35) franja(c, COLORES.estrella, px + 0.08 + (j % 2) * 0.14, 1.12 + j * 0.3, 0.09, 0.12);
        }
        franja(c, AZUL, -v.medio - 1, -0.1, v.medio * 2 + 2, 1.15);
        for (let i = 0; i < 9; i++) franja(c, PAPEL, (suerte(i) * 2 - 1) * v.medio + Math.sin(t + i) * 0.1, 0.35 + suerte(i + 5) * 0.55, 0.5, 0.04, 0.7);
        franja(c, COLORES.piedra, -v.medio - 1, v.abajo - 1, v.medio * 2 + 2, 0.15 - v.abajo + 1);
        franja(c, TINTA, -v.medio - 1, 0.13, v.medio * 2 + 2, 0.04);
        for (const y of [-0.42, -0.62]) franja(c, TINTA, -v.medio - 1, y, v.medio * 2 + 2, 0.05);
        const lejos = entre(t, 15, 19.5);
        gaviota(c, t, 0.2 + lejos * 2, 3.5 - lejos * 0.45, { escala: 0.75 - lejos * 0.45, lleva: "casa", canta: t > 15.2 && t < 16 });
        const llega = 1 - paso(t, 17.4, 18.9);
        const sale = Math.max(0, t - 20.6);
        const x = -0.2 - llega * 11 + sale * sale * 3.2;
        const hecho = x + 12;
        const suben = [19.375, 19.7, 20, 20.3];
        for (const [i, quien] of TRANVIA.entries()) {
          if (t >= suben[i]!) continue;
          const de = -1.9 + i * 1.05;
          const [px, py] = viaje(t, [[suben[i]! - 0.42, de, 0], [suben[i]!, x - 1.62 + i * 1.08, 0.4, 0.8]]);
          caja(c, t, quien, px, py + (quien === "turquesa" && t > 16.6 && t < 17.4 ? Math.abs(Math.sin((t - 16.6) * 7.8)) * 0.35 : 0), { cara: quien === "turquesa" && t < 16.5 ? "triste" : t > 17.4 ? "feliz" : "bien", mira: t > 17.6 && t < 19 ? -1 : 1 });
        }
        tranvia(c, t, v, x, -0.35, hecho, (i) => t >= suben[i]!);
      },
    },
  ],
};

/** La avenida que pasa, `hecho` metros después. */
function avenida(c: C, v: Vista, hecho: number): void {
  franja(c, mezclar(COLORES.piedra, NOCHE, 0.2), -v.medio - 1, v.abajo - 1, v.medio * 2 + 2, 1 - v.abajo);
  franja(c, COLORES.piedra, -v.medio - 1, -0.02, v.medio * 2 + 2, 0.2);
  for (let i = 0; i < 9; i++) {
    const x = giraEn(i * 2.6 - hecho, 23.4) - 11.7;
    if (Math.abs(x) > v.medio + 1) continue;
    if (i % 2) {
      franja(c, TINTA, x - 0.05, 0.1, 0.1, 2.5);
      bola(c, x, 2.7, 0.2, COLORES.amarillo, 0.035);
    } else {
      franja(c, oscurecer(COLORES.naranja, 0.45), x - 0.07, 0.1, 0.14, 1.1);
      bola(c, x, 1.65, 0.62, COLORES.verde, 0.035, 0.72);
    }
  }
  for (const y of [-0.42, -0.62]) franja(c, TINTA, -v.medio - 1, y, v.medio * 2 + 2, 0.05);
  for (let i = 0; i < 14; i++) franja(c, PAPEL, giraEn(i * 1.7 - hecho * 1.25, 23.8) - 11.9, -1.5, 0.8, 0.12, 0.7);
}
/** La azotea: la puerta por la que salen, la antena de la gaviota y un globo atado. */
function azotea(c: C, v: Vista): void {
  franja(c, "#D9694A", -v.medio - 6, v.abajo - 1, v.medio * 2 + 12, 1 - v.abajo);
  c.beginPath();
  for (let y = -0.55; y > v.abajo - 0.3; y -= 0.3) {
    c.moveTo(-v.medio - 6, y);
    c.lineTo(v.medio + 6, y);
  }
  linea(c, 0.02, oscurecer("#D9694A", 0.16));
  poligono(c, COLORES.piedra, [-v.medio - 6, 0, v.medio + 6, 0, v.medio + 6, -0.28, -v.medio - 6, -0.28]);
  poligono(c, mezclar(COLORES.violeta, PAPEL, 0.3), [-4.1, 0, -2.35, 0, -2.35, 1.75, -4.1, 1.75]);
  poligono(c, COLORES.piedra, [-4.25, 1.75, -2.2, 1.75, -2.2, 1.95, -4.25, 1.95]);
  poligono(c, COLORES.amarillo, [-3.7, 0, -2.6, 0, -2.6, 1.35, -3.7, 1.35]);
  c.beginPath();
  c.moveTo(1.15, 0);
  c.lineTo(1.15, 3.1);
  for (const [y, a] of [[2.75, 0.3], [2.4, 0.42]] as const) {
    c.moveTo(1.15 - a, y);
    c.lineTo(1.15 + a, y);
  }
  linea(c, 0.07);
}

const ciudad: Escena = {
  dura: 20,
  planos: [
    {
      // El mismo tranvía, ya en la avenida: la gaviota va delante.
      desde: 0, fondo: "ciudad", suelo: false, ancho: 6.6, centro: 1.7, quieta: 2,
      pintar(c, t, v) {
        const hecho = t < 3.9 ? t * 3.4 : 13.26 + 3.4 * (t - 3.9 - (Math.min(t, 5) - 3.9) ** 2 / 2.2);
        avenida(c, v, hecho);
        const [gx, gy] = viaje(t, [[0, 1.2, 3.5], [2.6, 1.7, 3.9], [3.8, 1.9, 3.6], [5, 2.4, 5.6]]);
        tranvia(c, t, v, -0.35, -0.35, hecho, () => true);
        gaviota(c, t, gx, gy, { lleva: "casa", escala: 0.85, canta: t > 3.1 && t < 3.9 });
      },
    },
    {
      // En la azotea: hacen una torre, la tocan con la punta de los dedos… y echa a volar.
      desde: 5, fondo: "ciudad", suelo: false, ancho: 7.8, centro: 2.4, quieta: 9.4,
      pintar(c, t, v) {
        azotea(c, v);
        globo(c, 2.95, 0.4, 0.72, Math.sin(t * 1.1) * 0.03, () => undefined);
        const cae = Math.max(0, t - 10.15);
        const baile = Math.sin(t * 3.3) * 0.06 * entre(t, 8.1, 8.6) + cae * 0.1;
        const x = 0.05;
        const llegan = [6.25, 6.875, 7.5, 8.125];
        const suelos = [-0.9, 0.6, -1.9, -0.1];
        for (const [i, quien] of TODAS.entries()) {
          const llega = llegan[i]!;
          const cola = -2.75 + 0.55 * (3 - i);
          let [px, py] = viaje(t, [[4.9 + i * 0.16, -3.1, 0], [5.3 + i * 0.16, cola + 0.35, 0, 0.3], [llega - 0.45, cola + 0.35, 0], [llega, x, PISOS[i]!, 0.9]]);
          if (t > llega) px += baile * i;
          const alarga = quien === "turquesa" ? Math.max(golpe(t, 8.125), -0.22 * Math.max(0, Math.sin(entre(t, 8.7, 9.2) * Math.PI), Math.sin(entre(t, 9.3, 10.1) * Math.PI))) : golpe(t, llega, llega + 0.625);
          if (cae) {
            const suelo = 11 + [0.5, 0, 0.32, 0.15][i]!;
            [px, py] = viaje(t, [[10.15 + i * 0.05, x + baile * i, PISOS[i]!], [suelo, suelos[i]!, 0, 0.6]]);
            caja(c, t, quien, px, py, { giro: Math.sin(entre(t, 10.15, suelo) * Math.PI) * (i % 2 ? -0.7 : 0.7), aplasta: golpe(t, suelo), cara: t < 11.6 ? "susto" : "triste", mira: 1 });
          } else caja(c, t, quien, px, py, { giro: -baile * 0.5, aplasta: alarga, cara: t > 9.5 && quien === "rosa" ? "miedo" : "bien", mira: 1 });
        }
        const [gx, gy] = viaje(t, [[10, 1.15, 3.1], [11, 1.9, 4.6], [12.5, 0.6, 7.6]]);
        gaviota(c, t, gx, gy, { posada: t < 10, mira: -1, lleva: "casa", canta: t > 10 && t < 11.4, giro: t > 10 ? 0.25 : golpe(t, 9.7) });
      },
    },
    {
      // Se ha metido entre las nubes. ¿Cómo se sube allí? Con el globo.
      desde: 12.5, fondo: "ciudad", suelo: false, ancho: 6.6, centro: 2.5, quieta: 16.4,
      pintar(c, t, v) {
        const lejos = entre(t, 12.5, 14.4);
        const techo = Math.min(v.arriba - 0.9, 5.3);
        nube(c, -1.9, techo + 0.1, 0.75);
        if (lejos < 1) gaviota(c, t, -2.4 + lejos * 0.7, techo - 1.5 + lejos * 1.3, { escala: 0.5 - lejos * 0.32, lleva: "casa", canta: t < 13.6 });
        nube(c, -1.2, techo - 0.25, 0.6);
        c.save();
        c.translate(-1.7, 0);
        azotea(c, v);
        const sube = Math.max(0, t - 17.5);
        const gx = 2.75 + sube * 0.1;
        const gy = 0.42 + sube * sube * 1.25;
        const llegan: Readonly<Record<Quien, number>> = { morada: 15, amarilla: 15.375, rosa: 15.75, turquesa: 16.125 };
        const suelos: Readonly<Record<Quien, number>> = { morada: 0.75, amarilla: 0, rosa: -0.7, turquesa: 1.65 };
        const mira = (quien: Quien) => (t < (quien === "morada" ? 13.8 : 14.4) ? -0.8 : 1);
        const cara = (quien: Quien): Cara => (t < 14.4 ? (quien === "morada" && t > 13.8 ? "susto" : "triste") : "feliz");
        if (t < 17) {
          c.beginPath();
          c.moveTo(1.55, 0);
          c.quadraticCurveTo(1.7, 0.1, gx - 0.8, gy);
          linea(c, 0.05, "#B8733F");
        }
        globo(c, gx, gy, 0.85, Math.sin(t * 1.1) * 0.03, () => {
          for (const quien of EN_CESTA) if (t >= llegan[quien]) pasajera(c, t, quien, { cara: "feliz", aplasta: golpe(t, llegan[quien]) });
        });
        for (const quien of TODAS) {
          const llega = llegan[quien];
          if (t >= llega) continue;
          const [px, py] = viaje(t, [[llega - 0.45, suelos[quien], 0], [llega, gx + CESTA[quien][0] * 0.85, gy + 0.45, 1.3]]);
          caja(c, t, quien, px, py, { cara: cara(quien), mira: mira(quien), aplasta: t > 14.4 ? golpe(t, 14.6) : 0 });
        }
        c.restore();
      },
    },
  ],
};

const nubes: Escena = {
  dura: 20,
  planos: [
    {
      // El globo sale por encima de las nubes; la gaviota no está lejos.
      desde: 0, fondo: "nubes", suelo: false, ancho: 6.8, centro: 2.3, quieta: 3,
      pintar(c, t, v) {
        for (let i = 0; i < 4; i++) nube(c, (i % 2 ? 1 : -1) * (1.9 + suerte(i) * v.medio * 0.5), v.arriba + 1.5 - giraEn(i * 2.7 + t * 0.9, v.arriba - v.abajo + 3), 0.55);
        const y = -5 + 5.1 * paso(t, -0.6, 1.8) + Math.sin(t * 1.4) * 0.08;
        globo(c, -0.95, y, 0.86, Math.sin(t * 0.9) * 0.03, () => {
          for (const quien of EN_CESTA) pasajera(c, t, quien, { cara: "feliz", mira: 1 });
        });
        const [gx, gy] = viaje(t, [[0, 0.7, 4.2], [2.4, 1.6, 2.9], [5, 1.9, 2.5]]);
        gaviota(c, t, gx, gy, { lleva: "casa", canta: t > 2.5 && t < 3.3 });
      },
    },
    {
      // La tormenta: a la gaviota se le escapa la etiqueta, y ella también se cae. ¿A quién coger?
      desde: 5, fondo: "nubes", suelo: false, ancho: 6.8, centro: 2.1, quieta: 11.3,
      pintar(c, t, v) {
        const fuerza = paso(t, 5, 6.2) * (1 - paso(t, 12.4, 13.75));
        velo(c, v, NOCHE, 0.62 * fuerza);
        for (let i = 0; i < 5; i++) nube(c, giraEn(i * 2.9 - t * 1.6, v.medio * 2 + 4) - v.medio - 2, v.arriba - 0.3 - suerte(i) * 0.7, 0.8, mezclar(NIEVE, NOCHE, 0.25 + 0.4 * fuerza));
        for (const en of [6.25, 8.95]) {
          const u = t - en;
          if (u < 0 || u > 0.35) continue;
          velo(c, v, NIEVE, 0.6 * (1 - u / 0.35));
          const x = en < 7 ? 2.3 : -2.7;
          poligono(c, COLORES.amarillo, [x, v.arriba, x - 0.5, 3.6, x - 0.1, 3.6, x - 0.55, 2.2, x + 0.35, 3.95, x, 3.95, x + 0.45, v.arriba]);
        }
        viento(c, t, v, 16, 0.75 * fuerza);
        const gx = -0.75 + Math.sin(t * 2.3) * 0.12 * fuerza;
        const gy = 0.1 + Math.sin(t * 3.1) * 0.16 * fuerza;
        const e = 0.86;
        const [tx, ty] = CESTA.turquesa;
        // La etiqueta pasa a un lado; la gaviota cae al otro.
        const [ex, ey] = viaje(t, [[8.125, 1.75, 2.6], [9.2, 0.7, 4.3], [10.3, -2.35, 2.1], [11, -2.5, 2.5], [12.6, -v.medio - 1.5, 4.2]]);
        const fuera = t > 10.8 && t < 12.5;
        const [px, py] = viaje(t, [[10.8, tx, ty], [11.25, 2.05, 0.75, 0.6], [12, 2.05, 0.7], [12.5, tx, ty, 0.7]]);
        const mira = t < 8.2 ? 0.6 : t < 10 ? 0.4 : t < 10.35 ? -1 : t < 12.4 ? 1 : -1;
        globo(c, gx, gy, e, Math.sin(t * 2.3) * 0.11 * fuerza, () => {
          for (const quien of EN_CESTA) if (quien !== "turquesa" || !fuera) pasajera(c, t, quien, { cara: t > 11.4 ? "feliz" : quien === "turquesa" ? (t < 9.4 ? "bien" : "susto") : t > 6.2 ? "miedo" : "bien", mira });
        });
        if (fuera) {
          c.save();
          c.translate(gx, gy);
          c.scale(e, e);
          c.beginPath();
          c.moveTo(0.5, 1);
          c.quadraticCurveTo((px + 0.5) / 2, 0.5, px - 0.35, py + 0.35);
          linea(c, 0.13);
          linea(c, 0.08, COLORES.rosa);
          caja(c, t, "turquesa", px, py, { escala: 0.82, cara: t < 11.25 ? "susto" : "feliz", mira: 1, aplasta: golpe(t, 11.25), giro: -0.12 });
          c.restore();
        }
        // Va sobre la turquesa y acaba posada en el borde de la cesta.
        const borde = paso(t, 12.5, 12.9);
        const cabeza: [number, number] = [gx + ((fuera ? px : tx) + borde * 1.95) * e, gy + ((fuera ? py : ty) + 0.64 - borde * 0.66) * e];
        const [vx, vy] = t < 11.25 ? viaje(t, [[5, 1.9, 2.5], [6.4, 1.5, 2.2], [8.125, 1.1, 2.4], [9.375, 1.7, 3.3], [11.25, gx + 2.05 * e, gy + 1.4 * e]]) : cabeza;
        const cayendo = t > 9.375 && t < 11.25;
        gaviota(c, t, vx, vy, { lleva: t < 8.125 ? "casa" : null, posada: t > 9.375, giro: cayendo ? -(t - 9.375) * 3.35 : t < 9.375 ? Math.sin(t * 5) * 0.3 * fuerza : 0, canta: (t > 7.4 && t < 8.3) || cayendo, escala: 0.9 });
        if (t > 8.125) pegatina(c, "casa", ex, ey, 0.6, t * 3);
        nieve(c, t, v, 40, entre(t, 12, 13.7));
      },
    },
    {
      // Pasa la tormenta. La etiqueta se ha ido hacia las montañas heladas, y la gaviota sabe el camino.
      desde: 13.75, fondo: "nubes", suelo: false, ancho: 6, centro: 1.9, quieta: 16.4,
      pintar(c, t, v) {
        velo(c, v, COLORES.tarde, 0.3);
        for (const [x, y, h] of [[1.3, -0.4, 1.7], [3, -0.4, 2.5], [4.7, -0.4, 1.9]] as const) {
          poligono(c, mezclar(COLORES.azul, COLORES.tarde, 0.72), [x - h * 0.8, y, x, y + h, x + h * 0.8, y], 0);
          poligono(c, NIEVE, [x - h * 0.28, y + h * 0.65, x, y + h, x + h * 0.28, y + h * 0.65, x + h * 0.1, y + h * 0.72, x, y + h * 0.6, x - h * 0.1, y + h * 0.72], 0);
        }
        for (let i = 0; i < 5; i++) nube(c, -v.medio + i * v.medio * 0.55, -0.6 + (i % 2) * 0.2, 0.9);
        const lejos = entre(t, 13.75, 17.4);
        if (lejos < 1) pegatina(c, "casa", 0.9 + lejos * 2, 3.7 - lejos * 1.4, 0.5 - lejos * 0.42, t * 2.4);
        const baja = paso(t, 17.4, 21);
        globo(c, -1 + baja * 2.4, 0.15 - baja * 2.4 + Math.sin(t * 1.4) * 0.06, 0.86, -0.12 * paso(t, 17.4, 18.4), () => {
          for (const quien of EN_CESTA) pasajera(c, t, quien, { cara: quien === "turquesa" && t < 15.4 ? "triste" : "bien", mira: 1 });
          const [x, y] = CESTA.turquesa;
          gaviota(c, t, x + 1.95, y - 0.02, { posada: true, venda: t > 15, canta: t > 15.9 && t < 16.7, escala: 1.05, giro: t > 15.9 ? 0.12 : -0.1 });
        });
        nieve(c, t, v, 50, 0.95);
      },
    },
  ],
};

const suelo = (c: C, v: Vista, color: string = NIEVE): void => poligono(c, color, [-v.medio - 1, 0.02, v.medio + 1, 0.02, v.medio + 1, v.abajo - 1, -v.medio - 1, v.abajo - 1]);

const glaciar: Escena = {
  dura: 20,
  planos: [
    {
      // Aterrizan como pueden. La gaviota les pide que la sigan.
      desde: 0, fondo: "glaciar", suelo: false, ancho: 7.2, centro: 2, quieta: 2.4,
      pintar(c, t, v) {
        velo(c, v, COLORES.tarde, 0.25);
        suelo(c, v);
        const [gx, gy] = viaje(t, [[0, -3.2, 2.4], [0.625, -1.6, 0.42]]);
        const dentro = t < 0.7;
        globo(c, gx, gy, 0.86, 0.12 * (1 - entre(t, 0.6, 0.8)), () => {
          if (dentro) for (const quien of EN_CESTA) pasajera(c, t, quien, { cara: "susto" });
        }, 1 - paso(t, 0.7, 2));
        trozos(c, t, 0.625, -1.2, 0.1, NIEVE, 13);
        const anda = Math.max(0, t - 2.9);
        for (const [i, quien] of TODAS.entries()) {
          if (dentro) break;
          const llega = 1 + i * 0.13;
          const [x, y] = viaje(t, [[0.7, -1.2, 0.8], [llega, -1.3 + i * 0.95, 0, 0.7]]);
          caja(c, t, quien, x + anda * 1.9, y + (anda ? bote(t, 0.16, i * 0.13) : 0), { cara: t < 1.6 ? "susto" : "bien", mira: 1, aplasta: golpe(t, llega) });
        }
        const [px, py] = viaje(t, [[0.7, 0, 1.2], [1.4, 2.6, 0, 1], [2.7, 2.6, 0], [3.4, 2.9, 1.3], [5, 7.5, 1.6]]);
        gaviota(c, t, px, py, { posada: t > 1.4 && t < 2.7, mira: t > 2 && t < 2.7 ? -1 : 1, canta: t > 2.1 && t < 2.8, venda: true, escala: 0.9 });
        viento(c, t, v, 12, 0.8, 1);
        nieve(c, t * 1.6, v, 60);
      },
    },
    {
      // El nido: su etiqueta es la manta de los polluelos. En vez de llevársela, les hacen un muro contra el viento.
      desde: 5, fondo: "glaciar", suelo: false, ancho: 6.2, centro: 1.7, quieta: 12.8,
      pintar(c, t, v) {
        const abrigo = paso(t, 11.7, 12.4);
        velo(c, v, COLORES.tarde, 0.3 * (1 - abrigo));
        suelo(c, v);
        const frio = 1 - abrigo;
        const racha = entre(t, 7.5, 7.9) * frio;
        nido(c, t, 1.05, 0, frio, true, (i) => (t > 5.2 && t < 6 && i === 1) || (t > 7.2 && t < 9 && i !== 1) || t > 12.3);
        gaviota(c, t, 2.5, 0, { posada: true, mira: -1, venda: true, escala: 0.9 });
        // Dos columnas: la morada con la amarilla encima, y la rosa con la turquesa.
        const muro: Readonly<Record<Quien, readonly [number, number, number]>> = { morada: [-1.7, 0, 10], amarilla: [-1.6, CAJAS.morada.h, 10.625], rosa: [-0.7, 0, 11.25], turquesa: [-0.72, CAJAS.rosa.h, 11.875] };
        const cola: Readonly<Record<Quien, number>> = { morada: -2.75, amarilla: -2, rosa: -1.25, turquesa: -0.42 };
        for (const [i, quien] of TODAS.entries()) {
          const [mx, my, llega] = muro[quien];
          const espera = cola[quien];
          const [x, y] = viaje(t, [[5, espera - 3.6, 0], [6.3 + i * 0.06, espera, 0], [llega - 0.45, espera, 0], [llega, mx, my, 0.9]]);
          const andando = t < 6.3 ? bote(t, 0.16, i * 0.13) : quien === "turquesa" && t > 6.5 && t < 7.4 ? bote(t, 0.3) : 0;
          const cara: Cara = t > 12.4 ? "feliz" : quien === "turquesa" ? (t > 6.4 && t < 7.5 ? "feliz" : t > 7.7 && t < 8.7 ? "triste" : "bien") : "bien";
          caja(c, t, quien, x, y + andando, { cara, mira: t > 11.9 && t < 12.4 ? -1 : 1, aplasta: golpe(t, llega, llega + 0.625) });
        }
        // El viento viene de la izquierda y, con el muro, pasa por encima.
        viento(c, t, abrigo > 0.5 ? { ...v, abajo: 2.6 } : v, 14, 0.5 + 0.4 * racha, 1);
        nieve(c, t * (1 + frio), v, 46);
        corazones(c, t, 12.6, 1.05, 1, 4);
      },
    },
    {
      // Sin viento, la gaviota le devuelve su etiqueta. Y luego le enseña otra.
      desde: 13.75, fondo: "glaciar", suelo: false, ancho: 6.2, centro: 1.7, quieta: 16.6,
      pintar(c, t, v) {
        velo(c, v, COLORES.amarillo, 0.12);
        suelo(c, v);
        const dada = t > 15.625;
        nido(c, t, 2.05, 0, 0, t < 14.9, (i) => (t > 17.5 && t < 18.2) || (t < 14.4 && i === 1));
        for (const [i, quien] of (["morada", "amarilla", "rosa"] as const).entries()) caja(c, t, quien, [-2.4, -1.45, -0.75][i]!, t > 15.7 ? bote(t, 0.12, i * 0.2) : 0, { cara: dada ? "feliz" : "bien", mira: 1 });
        const [gx, gy] = viaje(t, [[14.2, 1.15, 0], [14.9, 1.6, 0, 0.15], [15.5, 0.95, 0, 0.15], [17.6, 0.95, 0], [18.1, 1.6, 0, 0.15], [18.8, 0.95, 0, 0.15]]);
        const alNido = (t > 14.2 && t < 14.9) || (t > 17.6 && t < 18.1);
        caja(c, t, "turquesa", 0, dada && t < 17.6 ? bote(t, 0.25) : 0, { cara: dada && t < 18.3 ? "feliz" : "bien", mira: 1, lleva: dada ? "casa" : null, aplasta: golpe(t, 15.625) });
        gaviota(c, t, gx, gy, { posada: true, mira: alNido ? 1 : -1, venda: true, escala: 0.9, lleva: t > 14.9 && !dada ? "casa" : t > 18.1 ? "arbol" : null, canta: t < 14.6 && t > 14.1 });
        corazones(c, t, 15.8, -0.1, 1.1, 6);
        nieve(c, t, v, 26, 0.8);
      },
    },
  ],
};

/** El revés de las etiquetas, juntas: por dónde pasa el camino. Los cuatro primeros sitios ya están hechos. */
const CAMINO = [[-2.1, -0.45], [-1.55, 0.3], [-0.95, -0.3], [-0.35, 0.42], [0.2, -0.35], [0.75, 0.32], [1.25, -0.42], [1.65, 0.12], [2.05, 0.5]] as const;
function sitioDelMapa(c: C, i: number, x: number, y: number): void {
  if (i === 0) {
    franja(c, COLORES.naranja, x - 0.2, y - 0.04, 0.4, 0.09);
    for (const px of [-0.15, 0.1]) franja(c, TINTA, x + px, y - 0.18, 0.04, 0.15);
    franja(c, COLORES.azul, x - 0.24, y - 0.22, 0.48, 0.06);
  } else if (i === 1) for (const [px, h, color] of [[-0.18, 0.28, COLORES.violeta], [-0.05, 0.42, COLORES.naranja], [0.09, 0.32, COLORES.turquesa]] as const) franja(c, color, x + px, y - 0.18, 0.12, h);
  else if (i === 2) for (const [px, r] of [[-0.14, 0.12], [0.02, 0.17], [0.17, 0.11]] as const) bola(c, x + px, y, r, COLORES.tarde);
  else if (i === 3) poligono(c, COLORES.tarde, [x - 0.24, y - 0.16, x - 0.04, y + 0.22, x + 0.06, y + 0.04, x + 0.12, y + 0.12, x + 0.26, y - 0.16], 0.02);
}

const final: Escena = {
  dura: 22.5,
  planos: [
    {
      // El nido está hecho de etiquetas: cada una es de una caja que también se perdió.
      desde: 0, fondo: "glaciar", suelo: false, ancho: 6.6, centro: 1.8, quieta: 5,
      pintar(c, t, v) {
        velo(c, v, "#1A1840", 0.7);
        estrellas(c, t, v, 2.8);
        aurora(c, t, v, 3.4, 0.8);
        suelo(c, v, mezclar(NIEVE, NOCHE, 0.18));
        const dibujos = ["arbol", "cactus", "volcan", "concha"] as const;
        for (const [i, quien] of TODAS.entries()) caja(c, t, quien, -2.35 + i * 1.02, 0, { escala: 0.85, mira: t < 1 ? 1 : Math.sin(t * 0.9 + i) * 0.7, cara: t > 5 ? "triste" : "bien", lleva: quien === "turquesa" ? "casa" : undefined });
        gaviota(c, t, 2.1, 0, { posada: true, mira: -1, venda: true, canta: t > 4.3 && t < 5.1 });
        for (const [i, dibujo] of dibujos.entries()) {
          const en = 1.25 + i * 0.625;
          if (t < en - 0.4) continue;
          const [x, y] = viaje(t, [[en - 0.4, 1.6, 0.4], [en, -2.35 + i * 1.02, -0.62, 0.8]]);
          pegatina(c, dibujo, x, y, 0.72, (i - 1.5) * 0.06 + (1 - entre(t, en - 0.4, en)) * 2);
          // Su dueña, sola en algún sitio.
          const px = -2.35 + i * 1.5;
          piensa(c, px, 2.35 + (i % 2) * 0.35, 0.62 * paso(t, 3.6 + i * 0.45, 4 + i * 0.45), 0, () => {
            const color = [COLORES.verde, COLORES.naranja, COLORES.violeta, COLORES.rosa][i]!;
            c.beginPath();
            c.roundRect(-0.5, -0.45, 1, 0.85, 0.08);
            c.fillStyle = mezclar(color, PAPEL, 0.35);
            c.fill();
            linea(c, 0.05);
            for (const lado of [-1, 1]) bola(c, lado * 0.17, 0.1, 0.07, TINTA);
            c.beginPath();
            c.moveTo(-0.08, -0.14);
            c.quadraticCurveTo(0, -0.03, 0.08, -0.14);
            linea(c, 0.045);
            const cae = giraEn(t * 0.8 + i * 0.3, 1);
            bola(c, 0.26, 0.02 - cae * 0.3, 0.05, COLORES.azul, 0, 0.07);
          });
        }
        nieve(c, t, v, 24, 0.9);
      },
    },
    {
      // Al darles la vuelta y juntarlas, son un mapa: pasa por todas y acaba en la casa.
      desde: 7.5, fondo: "glaciar", suelo: false, ancho: 5.4, centro: 0.5, quieta: 14,
      pintar(c, t, v) {
        velo(c, v, "#1A1840", 0.72);
        estrellas(c, t, v, 1.6);
        const lado = v.medio + 1;
        poligono(c, mezclar(NIEVE, NOCHE, 0.18), [-lado, -0.9, lado, -0.9, lado, v.abajo - 1, -lado, v.abajo - 1]);
        for (const [i, quien] of TODAS.entries()) caja(c, t, quien, -1.65 + i * 1.1, -1.75, { cara: t > 13.1 ? "feliz" : "bien", mira: entre(t, 10, 13) * 1.6 - 0.8, lleva: quien === "turquesa" ? "casa" : undefined });
        const dibujos = ["arbol", "cactus", "volcan", "concha"] as const;
        const juntas = paso(t, 9.1, 9.5);
        for (let i = 0; i < 4; i++) {
          const gira = paso(t, 7.5 + i * 0.47, 7.95 + i * 0.47);
          const x = (i - 1.5) * (1.3 - 0.12 * juntas);
          c.save();
          c.translate(x, 0.55 + Math.sin(gira * Math.PI) * 0.2);
          c.rotate((i % 2 ? -0.06 : 0.06) * (1 - juntas));
          c.scale(Math.max(0.03, Math.abs(Math.cos(gira * Math.PI))), 1);
          if (gira < 0.5) pegatina(c, dibujos[i]!, 0, 0, 1.1);
          else {
            franja(c, TINTA, -0.55, -1.02, 1.18, 1.9);
            franja(c, COLORES.estrella, -0.59, -0.95, 1.18, 1.9);
            c.beginPath();
            c.rect(-0.59, -0.95, 1.18, 1.9);
            linea(c, 0.035);
          }
          c.restore();
        }
        c.save();
        c.translate(0, 0.55);
        const hasta = entre(t, 10, 13.1) * (CAMINO.length - 1);
        if (t > 10) {
          c.beginPath();
          c.moveTo(...CAMINO[0]);
          for (let i = 1; i < CAMINO.length; i++) {
            const u = Math.min(1, hasta - i + 1);
            if (u <= 0) break;
            const [ax, ay] = CAMINO[i - 1]!;
            const [bx, by] = CAMINO[i]!;
            c.lineTo(ax + (bx - ax) * u, ay + (by - ay) * u);
          }
          c.setLineDash([0.09, 0.1]);
          linea(c, 0.05, COLORES.rosa);
          c.setLineDash([]);
        }
        for (const [i, [x, y]] of CAMINO.entries()) {
          if (hasta < i - 0.05 || t < 10) continue;
          const s = 1 + 0.4 * Math.sin(entre(hasta, i - 0.05, i + 0.7) * Math.PI);
          if (i < 4) {
            sitioDelMapa(c, i, x, y);
            destello(c, x + 0.2, y + 0.26, 0.11 * s, COLORES.amarillo);
          } else if (i < 8) pegatina(c, dibujos[i - 4]!, x, y, 0.42 * s);
          else {
            bola(c, x, y, 0.42 + 0.06 * Math.sin(t * 5), COLORES.amarillo);
            c.save();
            c.translate(x, y);
            c.scale(0.72 * s, 0.72 * s);
            casita(c, 1);
            c.restore();
          }
        }
        c.restore();
        corazones(c, t, 13.2, 1.9, 1.5, 4);
        nieve(c, t, v, 18, 0.8);
      },
    },
    {
      // Amanece y se van todas, con la gaviota delante: primero, el bosque.
      desde: 15, fondo: "glaciar", suelo: false, ancho: 7.2, centro: 2, quieta: 18.5,
      pintar(c, t, v) {
        velo(c, v, COLORES.amanecer, 0.55);
        const anda = (t - 15) * 0.27;
        for (let i = 0; i < 16; i++) {
          const x = v.medio + 1.6 - i * 0.5 - anda * 0.8;
          if (x < 0.4 - anda) continue;
          const h = 0.9 + suerte(i) * 0.6;
          franja(c, oscurecer(COLORES.verde, 0.5), x - 0.05, 0, 0.1, 0.5);
          for (const [dx, dy] of [[-0.2, 0.5], [0.2, 0.55], [0, 0.8]] as const) bola(c, x + dx * h, dy * h + 0.15, 0.28 * h, mezclar(COLORES.verde, COLORES.amanecer, 0.35));
        }
        suelo(c, v);
        for (let i = 0; i < 12; i++) franja(c, HUELLA, giraEn(i * 1.3 - (t - 15) * 0.9, 15.6) - 7.8, -0.35 - (i % 3) * 0.3, 0.3, 0.07);
        nido(c, t, -4.4 - (t - 15) * 0.9, 0, 0, false, () => t > 18.4 && t < 19.4);
        for (const [i, quien] of TODAS.entries()) {
          const x = -2.65 + i * 1.02 + anda;
          const adios = quien === "turquesa" && t > 18.6 && t < 19.5;
          caja(c, t, quien, x, bote(t, 0.16, i * 0.13), { cara: "feliz", mira: adios ? -1 : 1, lleva: quien === "turquesa" ? "casa" : undefined });
        }
        gaviota(c, t, 1.6 + anda * 0.6, 2.2 + Math.sin(t * 1.3) * 0.2, { canta: (t > 16.1 && t < 17) || t > 20.3 });
        nieve(c, t, v, 14, 0.7);
      },
    },
  ],
};
const HUELLA = mezclar(COLORES.tarde, PAPEL, 0.35);

export const ESCENAS = { puerto, ciudad, nubes, glaciar, final } as const satisfies Record<string, Escena>;
export type NombreEscena = keyof typeof ESCENAS;
