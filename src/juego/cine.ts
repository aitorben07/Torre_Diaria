// La cámara de la historia y con qué se dibuja. Cada escena es un solo plano
// secuencia: un mundo en metros (y hacia arriba) por el que viaja la cámara,
// con capas que se mueven más o menos según lo lejos que están. No hay cortes
// ni memoria: el mismo segundo sale siempre igual. Las escenas, en
// `escenas.ts`; quién sale en ellas, en `reparto.ts`.
import { COLORES } from "./temas.ts";

export type C = CanvasRenderingContext2D;
/** Lo que se ve de una capa, en sus metros. */
export type Vista = { izq: number; der: number; abajo: number; arriba: number };

// Tiempo.
export const entre = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const suave = (u: number) => u * u * (3 - 2 * u);
export const paso = (t: number, a: number, b: number) => suave(entre(t, a, b));
/** Sube de `a` a `b` y vuelve a bajar de `d` a `e`. */
export const rato = (t: number, a: number, b: number, d: number, e: number) => paso(t, a, b) * (1 - paso(t, d, e));
export const mezcla = (a: number, b: number, u: number) => a + (b - a) * u;
/** Número fijo entre 0 y 1 para cada `n`. */
export const suerte = (n: number) => Math.abs(Math.sin(n * 127.1 + 3.7) * 4375.85) % 1;
export const giraEn = (n: number, total: number) => ((n % total) + total) % total;
/** Aplastamiento al caer en cada uno de los segundos `golpes`: baja y rebota. */
export function golpe(t: number, ...golpes: number[]): number {
  let total = 0;
  for (const g of golpes) if (t >= g && t < g + 0.6) total += 0.26 * Math.cos((t - g) * 14) * Math.exp(-(t - g) * 6.5);
  return total;
}

/**
 * Pasa por cada punto `[segundo, …valores]` a su hora, sin parones ni pasarse:
 * así vuelan la gaviota y el globo, y así se mueve la cámara.
 */
export function curva(t: number, puntos: readonly (readonly number[])[]): number[] {
  const n = puntos.length;
  const i = Math.max(0, Math.min(n - 2, puntos.findLastIndex((p) => p[0]! <= t)));
  const [a, b] = [puntos[i]!, puntos[i + 1] ?? puntos[i]!];
  const h = b[0]! - a[0]! || 1;
  const u = entre(t, a[0]!, b[0]!);
  const ritmo = (j: number, k: number) => (puntos[j + 1]![k]! - puntos[j]![k]!) / (puntos[j + 1]![0]! - puntos[j]![0]!);
  const pendiente = (j: number, k: number) => {
    if (j <= 0 || j >= n - 1) return 0;
    const [r, s] = [ritmo(j - 1, k), ritmo(j, k)];
    return r * s <= 0 ? 0 : (2 * r * s) / (r + s);
  };
  return a.slice(1).map((desde, m) => {
    const [p, q] = [pendiente(i, m + 1) * h, pendiente(i + 1, m + 1) * h];
    const v = b[m + 1]! - desde;
    return desde + u * (p + u * (3 * v - 2 * p - q + u * (p + q - 2 * v)));
  });
}

// La cámara.
/** `[segundo, x, y, metros a lo ancho, inclinación]`. */
export type Toma = readonly [number, number, number, number, number?];
export type Camara = { x: number; y: number; ancho: number; giro: number };
/** Metros a lo ancho y altura con los que las capas del fondo están a su tamaño. */
const ANCHO_BASE = 8;
const ALTURA_BASE = 2;
/** Alto que se ve siempre, como poco, por cada metro de ancho. */
const ALTO_MINIMO = 0.6;

export function camaraEn(t: number, tomas: readonly Toma[], golpes: readonly (readonly [number, number])[]): Camara {
  const [x, y, ancho, giro] = curva(t, tomas.map(([s, cx, cy, metros, g = 0]) => [s, cx, cy, Math.log(metros), g])) as [number, number, number, number];
  const metros = Math.exp(ancho);
  // Un pulso apenas visible, como de cámara al hombro, y las sacudidas.
  let tiembla = 0;
  for (const [en, fuerza] of golpes) if (t > en && t < en + 0.7) tiembla += fuerza * Math.exp(-(t - en) * 6);
  return {
    x: x + metros * (0.004 * Math.sin(t * 0.9) + tiembla * 0.02 * Math.sin(t * 61)),
    y: y + metros * (0.004 * Math.sin(t * 0.7 + 1) + tiembla * 0.025 * Math.sin(t * 47)),
    ancho: metros,
    giro: giro + 0.004 * Math.sin(t * 0.6),
  };
}

/** Un fotograma: el lienzo, su marco (lo que queda entre las dos bandas) y la cámara. */
export class Cuadro {
  constructor(
    readonly c: C,
    readonly w: number,
    readonly h: number,
    readonly alto: number,
    readonly cam: Camara,
  ) {}

  private escala(p: number): number {
    const k = Math.min(this.w / this.cam.ancho, this.alto / (this.cam.ancho * ALTO_MINIMO));
    return k * (this.cam.ancho / ANCHO_BASE) ** (1 - p);
  }

  /** Pinta en la capa `p`: 0, en el infinito; 1, donde pasa todo; más de 1, por delante. */
  capa(p: number, dibuja: (c: C, v: Vista) => void): void {
    const { c, w, h, cam } = this;
    const k = this.escala(p);
    const x = cam.x * p;
    const y = cam.y * p + ALTURA_BASE * (1 - p);
    c.save();
    c.setTransform(k, 0, 0, -k, w / 2, h / 2);
    c.rotate(cam.giro);
    c.translate(-x, -y);
    // Con la cámara inclinada se ve algo más por las esquinas.
    const dx = w / 2 / k + Math.abs(cam.giro) * (this.alto / k) + 0.1;
    const dy = this.alto / 2 / k + Math.abs(cam.giro) * (w / k) + 0.1;
    dibuja(c, { izq: x - dx, der: x + dx, abajo: y - dy, arriba: y + dy });
    c.restore();
  }

  /** Dónde cae en la pantalla un punto de la capa 1. */
  punto(x: number, y: number): [number, number] {
    const k = this.escala(1);
    const [dx, dy] = [(x - this.cam.x) * k, (y - this.cam.y) * k];
    const [s, n] = [Math.sin(this.cam.giro), Math.cos(this.cam.giro)];
    return [this.w / 2 + dx * n - dy * s, this.h / 2 - dx * s - dy * n];
  }

  /** Cielo: colores de abajo arriba. */
  cielo(...colores: string[]): void {
    const { c, w, h, alto } = this;
    // Al subir la cámara, el horizonte se queda abajo.
    const baja = Math.max(-0.2, Math.min(0.5, (this.cam.y - ALTURA_BASE) * 0.03)) * alto;
    const g = c.createLinearGradient(0, (h + alto) / 2 + baja, 0, (h - alto) / 2 + baja);
    for (const [i, color] of colores.entries()) g.addColorStop(i / (colores.length - 1), color);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }

  /** Tiñe todo lo pintado hasta ahora. */
  velo(color: string, alfa: number, modo: GlobalCompositeOperation = "source-over"): void {
    if (alfa <= 0) return;
    const { c, w, h } = this;
    c.globalCompositeOperation = modo;
    c.globalAlpha = alfa;
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
  }

  /** Una luz redonda en (x, y) de la capa 1, de `radio` metros. */
  luz(x: number, y: number, radio: number, color: string, alfa: number): void {
    if (alfa <= 0) return;
    const { c, w, h } = this;
    const [px, py] = this.punto(x, y);
    const g = c.createRadialGradient(px, py, 0, px, py, radio * this.escala(1));
    g.addColorStop(0, color);
    g.addColorStop(1, `${color}00`);
    c.globalAlpha = alfa;
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 1;
  }
}

// Trazos.
export const TINTA = COLORES.tinta;
export const PAPEL = COLORES.papel;
export const NIEVE = "#FBF6EC";
export function linea(c: C, grosor = 0.035, color: string = TINTA): void {
  c.strokeStyle = color;
  c.lineWidth = grosor;
  c.lineJoin = c.lineCap = "round";
  c.stroke();
}
export function poligono(c: C, relleno: string, puntos: readonly number[], borde = 0.035): void {
  c.beginPath();
  for (let i = 0; i < puntos.length; i += 2) c.lineTo(puntos[i]!, puntos[i + 1]!);
  c.closePath();
  c.fillStyle = relleno;
  c.fill();
  if (borde) linea(c, borde);
}
export function bola(c: C, x: number, y: number, rx: number, relleno: string, borde = 0, ry = rx): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = relleno;
  c.fill();
  if (borde) linea(c, borde);
}
export function franja(c: C, color: string, x: number, y: number, ancho: number, alto: number, alfa = 1): void {
  c.globalAlpha = alfa;
  c.fillStyle = color;
  c.fillRect(x, y, ancho, alto);
  c.globalAlpha = 1;
}
/** Una línea suelta por los puntos dados, curva entre medias. */
export function cabo(c: C, puntos: readonly (readonly [number, number])[], grosor: number, color: string = TINTA): void {
  c.beginPath();
  c.moveTo(...puntos[0]!);
  for (let i = 1; i < puntos.length - 1; i++) {
    const [x, y] = puntos[i]!;
    const [sx, sy] = puntos[i + 1]!;
    const ultimo = i === puntos.length - 2;
    c.quadraticCurveTo(x, y, ultimo ? sx : (x + sx) / 2, ultimo ? sy : (y + sy) / 2);
  }
  if (puntos.length === 2) c.lineTo(...puntos[1]!);
  linea(c, grosor, color);
}
/** Lo que hay bajo una línea que ondula: olas, lomas o nieve. */
export function ladera(c: C, v: Vista, color: string, y: (x: number) => number, cada = 0.25, desde = v.izq, hasta = v.der): void {
  if (hasta <= desde) return;
  c.beginPath();
  c.moveTo(desde, v.abajo);
  for (let x = desde; x < hasta; x += cada) c.lineTo(x, y(x));
  c.lineTo(hasta, y(hasta));
  c.lineTo(hasta, v.abajo);
  c.fillStyle = color;
  c.fill();
}
/** Recorre las `i` de lo que se repite cada `cada` metros y se ve. */
export function repite(v: Vista, cada: number, margen: number, pinta: (x: number, i: number) => void): void {
  for (let i = Math.floor((v.izq - margen) / cada); i * cada < v.der + margen; i++) pinta(i * cada, i);
}
export function nube(c: C, x: number, y: number, s: number, color = NIEVE, sombra: string = COLORES.papelOscuro): void {
  for (const [relleno, d] of [[sombra, 0.07 * s], [color, 0]] as const) {
    c.fillStyle = relleno;
    c.beginPath();
    for (const [dx, dy, r] of [[-1, 0, 0.42], [-0.45, 0.22, 0.52], [0.25, 0.3, 0.6], [0.95, 0.03, 0.45], [0.3, -0.12, 0.5], [-0.4, -0.12, 0.45]] as const) {
      c.moveTo(x + (dx + r) * s + d, y + dy * s - d);
      c.arc(x + dx * s + d, y + dy * s - d, r * s, 0, Math.PI * 2);
    }
    c.fill();
  }
}
export function destello(c: C, x: number, y: number, s: number, color: string = COLORES.estrella, borde = 0.02): void {
  if (s <= 0) return;
  c.beginPath();
  for (let i = 0; i < 8; i++) c.lineTo(x + Math.cos((i * Math.PI) / 4) * (i % 2 ? s * 0.3 : s), y + Math.sin((i * Math.PI) / 4) * (i % 2 ? s * 0.3 : s));
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (borde) linea(c, borde);
}
function corazon(c: C, x: number, y: number, s: number, color: string): void {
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
export function corazones(c: C, t: number, desde: number, x: number, y: number, cuantos = 5): void {
  for (let i = 0; i < cuantos; i++) {
    const u = entre(t, desde + i * 0.16, desde + i * 0.16 + 1.7);
    if (u > 0 && u < 1) corazon(c, x + (i - (cuantos - 1) / 2) * 0.55 + Math.sin(u * 7 + i) * 0.1, y + u * 1.3, 0.15 * Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.75), i % 2 ? COLORES.amarillo : COLORES.rosa);
  }
}
/** Nieve, o lluvia si `cae` es grande: llena la vista. */
export function nieve(c: C, t: number, v: Vista, cuantos: number, { cae = 0.8, va = 0, alfa = 1, talla = 1, rayas = 0 } = {}): void {
  if (alfa <= 0) return;
  const [ancho, alto] = [v.der - v.izq + 1, v.arriba - v.abajo + 1];
  // De cerca, copos más finos: que no tapen las caras.
  const f = Math.min(1, (ancho - 1) / 9) * talla;
  c.globalAlpha = alfa;
  c.beginPath();
  for (let i = 0; i < cuantos; i++) {
    const vel = 0.7 + suerte(i + 9) * 0.6;
    const x = v.izq + giraEn(suerte(i) * ancho + t * va * vel + Math.sin(t * 1.1 + i) * 0.25 - v.izq, ancho);
    const y = v.abajo + giraEn(suerte(i + 50) * alto - t * cae * vel - v.abajo, alto);
    const r = (0.03 + suerte(i + 30) * 0.035) * f;
    c.moveTo(x + (rayas ? 0 : r), y);
    if (rayas) c.lineTo(x - (va / cae) * rayas * f, y + rayas * f);
    else c.arc(x, y, r, 0, Math.PI * 2);
  }
  if (rayas) linea(c, 0.025 * f, NIEVE);
  else {
    c.fillStyle = NIEVE;
    c.fill();
  }
  c.globalAlpha = 1;
}
/** Rachas de viento: rayas que cruzan hacia `lado`. */
export function viento(c: C, t: number, v: Vista, cuantas: number, alfa: number, lado = -1): void {
  if (alfa <= 0) return;
  const largo = v.der - v.izq + 4;
  c.beginPath();
  for (let i = 0; i < cuantas; i++) {
    const x = (v.izq + v.der) / 2 + lado * (giraEn(suerte(i) * largo + t * (7 + suerte(i + 3) * 4), largo) - largo / 2);
    const y = v.abajo + suerte(i + 40) * (v.arriba - v.abajo);
    c.moveTo(x, y);
    c.quadraticCurveTo(x + lado * 0.5, y + 0.1, x + lado * (0.9 + suerte(i + 7)), y);
  }
  c.globalAlpha = alfa;
  linea(c, 0.04 * Math.min(1, largo / 13), NIEVE);
  c.globalAlpha = 1;
}
/** Trozos que saltan desde (x, y) en el segundo `en`: gotas, nieve o papel. */
export function trozos(c: C, t: number, en: number, x: number, y: number, color: string, cuantos = 9, fuerza = 1): void {
  const s = t - en;
  if (s < 0 || s > 0.9) return;
  for (let i = 0; i < cuantos; i++) {
    // Repartidos con la proporción áurea: que no salgan en fila.
    const a = Math.PI * (0.1 + 0.8 * ((i * 0.618 + en) % 1));
    const v = (0.9 + 2.7 * ((i * 0.382 + 0.2) % 1)) * fuerza;
    const px = x + Math.cos(a) * v * s;
    const py = y + Math.sin(a) * v * s - 4.4 * s * s;
    const r = (0.6 + 0.8 * suerte(i)) * (0.1 * (1 - s) + 0.03) * Math.min(1, fuerza + 0.3);
    poligono(c, color, [px - r, py, px, py + r * 1.3, px + r, py, px, py - r], 0.02);
  }
}
