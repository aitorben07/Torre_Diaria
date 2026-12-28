// Los dibujos de la historia (séptima versión): cinco escenas sin texto, hechas
// de planos. Cada plano es una función del segundo de la escena, sin memoria:
// el mismo segundo sale siempre igual. Se pintan en metros (y hacia arriba)
// sobre el cielo, la costa y el mar del juego, que pone `Lienzo`; el reloj, los
// lienzos y los botones están en `historia.ts`.
//
// La caja turquesa perdió lo que decía su pegatina al caer al mar, y busca su
// casa con tres amigas: la amarilla (lleva un lazo), la rosa (alta, le asustan
// las alturas) y la morada (la más vieja, con gafas).
//
// Los segundos de los golpes son los de `scripts/musica/escenas.py`: si se
// cambia uno, se cambia el otro.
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
type Dibujo = "casa" | "mojada" | "media" | "otra" | "estrella" | "flor" | "pez";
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
  const mitad = dibujo === "media" || dibujo === "otra";
  // La media de la turquesa acaba en su borde derecho, y la otra empieza en el izquierdo: juntas, encajan.
  const [x0, ancho] = mitad ? [dibujo === "media" ? -0.5 : 0, 0.5] : [-0.5, 1];
  franja(c, TINTA, x0 + 0.05, -0.56, ancho, 1);
  franja(c, "#FBF6EC", x0, -0.5, ancho, 1);
  if (dibujo === "casa" || mitad) {
    c.save();
    c.beginPath();
    c.rect(x0, -0.5, ancho, 3);
    c.clip();
    casita(c, humo);
    c.restore();
  } else if (dibujo === "mojada") {
    // La tinta corrida: solo queda una ventana encendida.
    c.globalAlpha = 0.5;
    for (const [bx, by, r, color] of [[-0.18, 0.15, 0.22, COLORES.rosa], [0.16, 0.2, 0.2, COLORES.tarde], [0.1, -0.2, 0.24, COLORES.verde], [-0.2, -0.2, 0.18, COLORES.azul]] as const) bola(c, bx, by, r, color);
    c.globalAlpha = 1;
    franja(c, TINTA, -0.13, -0.13, 0.28, 0.28);
    franja(c, COLORES.amarillo, -0.09, -0.09, 0.2, 0.2);
  } else if (dibujo === "estrella") destello(c, 0, 0, 0.4, COLORES.azul);
  else if (dibujo === "flor") {
    for (let i = 0; i < 5; i++) bola(c, Math.cos(i * 1.257) * 0.2, Math.sin(i * 1.257) * 0.2, 0.15, COLORES.verde);
    bola(c, 0, 0, 0.12, COLORES.amarillo);
  } else {
    bola(c, -0.06, 0, 0.27, COLORES.naranja, 0, 0.17);
    poligono(c, COLORES.naranja, [0.14, 0, 0.38, 0.18, 0.38, -0.18], 0);
  }
  c.beginPath();
  c.rect(x0, -0.5, ancho, 1);
  linea(c, 0.06);
  c.restore();
}

// Las cajas.
export type Quien = "turquesa" | "amarilla" | "rosa" | "morada" | "azul" | "vecina" | "vecino" | "gris";
const CAJAS: Readonly<Record<Quien, { w: number; h: number; color: string; lleva: Dibujo | null }>> = {
  turquesa: { w: 0.95, h: 0.78, color: COLORES.turquesa, lleva: "mojada" },
  amarilla: { w: 0.82, h: 0.82, color: COLORES.amarillo, lleva: "estrella" },
  rosa: { w: 0.7, h: 1.02, color: COLORES.rosa, lleva: "flor" },
  morada: { w: 1.15, h: 0.72, color: COLORES.violeta, lleva: "pez" },
  azul: { w: 0.95, h: 0.78, color: COLORES.azul, lleva: "otra" },
  vecina: { w: 0.8, h: 0.7, color: COLORES.naranja, lleva: null },
  vecino: { w: 0.7, h: 0.85, color: COLORES.verde, lleva: null },
  gris: { w: 0.85, h: 0.7, color: COLORES.piedra, lleva: null },
};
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
    const media = lleva === "media";
    const s = media || lleva === "otra" ? 0.44 : 0.29;
    pegatina(c, lleva, media ? w / 2 : lleva === "otra" ? -w / 2 : w / 2 - 0.2, -h / 2 + (s === 0.44 ? 0.27 : 0.19), s, s === 0.44 ? 0 : -0.08, humo);
  }
  // La cara, algo a la izquierda si la pegatina ocupa el otro lado.
  const cx = mira * 0.07 + (lleva === "otra" ? 0.1 : lleva === "media" ? -0.12 : lleva ? -0.05 : 0);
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
  if (cara === "susto") {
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

/** Bloque de hielo con (o sin) una caja dentro. */
function bloque(c: C, t: number, quien: Quien, x: number, y: number, grietas: number): void {
  caja(c, t, quien, x, y + 0.14, { cara: grietas > 0.7 ? "susto" : "dormida" });
  c.globalAlpha = 0.5;
  poligono(c, mezclar(COLORES.tarde, PAPEL, 0.3), [x - 0.66, y, x + 0.64, y, x + 0.6, y + 1.08, x + 0.3, y + 1.2, x - 0.58, y + 1.14], 0);
  c.globalAlpha = 1;
  c.beginPath();
  for (const [px, py] of [[-0.66, 0], [0.64, 0], [0.6, 1.08], [0.3, 1.2], [-0.58, 1.14]] as const) c.lineTo(x + px, y + py);
  c.closePath();
  linea(c);
  c.beginPath();
  c.moveTo(x - 0.45, y + 0.6);
  c.lineTo(x - 0.4, y + 0.98);
  c.lineTo(x - 0.2, y + 1);
  linea(c, 0.06, "#FFFFFF");
  if (grietas <= 0) return;
  c.beginPath();
  for (const lado of [-1, 1]) {
    c.moveTo(x + lado * 0.05, y + 1.1);
    for (let i = 1; i <= 5; i++) if (i / 5 <= grietas + 0.1) c.lineTo(x + lado * (0.09 * i + (i % 2) * 0.12), y + 1.1 - i * 0.2);
  }
  linea(c, 0.03);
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

/** Una fila de cajas que hace lo mismo, una detrás de otra. */
const AMIGAS: readonly Quien[] = ["morada", "amarilla", "rosa"];

const puerto: Escena = {
  dura: 20,
  planos: [
    {
      // La grúa descarga el barco; el cable tiembla y la turquesa se cae.
      desde: 0, fondo: "puerto", suelo: true, ancho: 7.8, centro: 1.7, quieta: 3,
      pintar(c, t, v) {
        const balanceo = Math.sin(t * 1.15) * 0.05;
        c.save();
        c.translate(0, balanceo);
        poligono(c, COLORES.azul, [3.2, 1.05, 14, 1.05, 14, -1.4, 3.75, -1.4]);
        poligono(c, COLORES.rosa, [3.55, -0.5, 14, -0.5, 14, -1.4, 3.75, -1.4]);
        for (const [i, color] of [COLORES.naranja, COLORES.verde, COLORES.amarillo, COLORES.turquesa].entries()) poligono(c, color, [4 + i * 1.7, 1.05, 5.6 + i * 1.7, 1.05, 5.6 + i * 1.7, 1.9, 4 + i * 1.7, 1.9]);
        c.restore();
        agua(c, t, v, -0.75, 1, mezclar(PAPEL, COLORES.azul, 0.35), 2.12);
        const [gx, gy] = viaje(t, [[0, 3.1, 4.3], [2.6, 2.75, 2.5], [5.94, 2.75, 2.5]]);
        const tiembla = t > 5 && t < 5.94 ? Math.sin(t * 55) * 0.05 : 0;
        const vaiven = Math.sin(t * 1.7) * 0.13 * (1 - entre(t, 4.4, 5));
        const suelta = Math.max(0, t - 5.94);
        const y = gy - 2.95 * suelta * suelta;
        const x = gx + vaiven + tiembla;
        // El cable, que al soltarse sube de un tirón.
        const gancho = gy + CAJAS.turquesa.h + 0.16 + (suelta ? Math.min(1.2, suelta * 5) : 0);
        c.beginPath();
        c.moveTo(gx, v.arriba + 1);
        c.lineTo(x, gancho + 0.2);
        linea(c, 0.05);
        poligono(c, COLORES.naranja, [x - 0.18, gancho + 0.2, x + 0.18, gancho + 0.2, x + 0.12, gancho, x - 0.12, gancho]);
        if (!suelta) {
          c.beginPath();
          c.moveTo(x, gancho);
          c.lineTo(x - 0.35, y + CAJAS.turquesa.h);
          c.moveTo(x, gancho);
          c.lineTo(x + 0.35, y + CAJAS.turquesa.h);
          linea(c, 0.03);
        }
        if (y > -1.6) caja(c, t, "turquesa", x, y, { giro: suelta ? -suelta * 0.9 : vaiven * 0.5 + tiembla, cara: t > 5 ? "susto" : "feliz", lleva: "casa" });
        agua(c, t, v, -0.8, 0.8, mezclar(PAPEL, COLORES.azul, 0.35), 2.12);
        trozos(c, t, 7, 2.75, -0.7, COLORES.tarde, 13);
        const asustadas = t > 5.94;
        for (const [i, quien] of AMIGAS.entries()) {
          const px = [-1.3, -0.1, 0.95][i]!;
          caja(c, t, quien, px + (asustadas ? entre(t, 6, 6.6) * 0.25 : 0), asustadas ? viaje(t, [[7, 0, 0], [7.35, 0, 0, 0.3]])[1] : bote(t, 0.07, i * 0.3), { cara: t > 5 ? "susto" : "feliz", mira: 1 });
        }
      },
    },
    {
      // Sola en el agua: la tinta se corre y de la pegatina solo queda una ventana.
      desde: 7.5, fondo: "puerto", suelo: false, ancho: 4.2, centro: -0.3, quieta: 10.4,
      pintar(c, t, v) {
        velo(c, v, NOCHE, 0.42);
        for (let i = 0; i < 9; i++) destello(c, (suerte(i) * 2 - 1) * v.medio, 1.2 + suerte(i + 20) * (v.arriba - 1.2), 0.09 + 0.05 * Math.sin(t * 2 + i), COLORES.estrella, 0);
        const azul = mezclar(mezclar(PAPEL, COLORES.azul, 0.35), NOCHE, 0.42);
        const y = -1.02 + Math.sin(t * 1.9) * 0.07;
        const x = 0.35 - (t - 7.5) * 0.09;
        const borrada = paso(t, 8.4, 9.8);
        const giro = Math.sin(t * 1.4) * 0.1;
        const cara = t < 8 ? "susto" : t < 11.4 ? "triste" : "bien";
        const pose = { giro, cara, mira: t > 11.4 ? -1 : 0, escala: 1.15 } as const;
        caja(c, t, "turquesa", x, y, { ...pose, lleva: "casa" });
        c.globalAlpha = borrada;
        caja(c, t, "turquesa", x, y, pose);
        c.globalAlpha = 1;
        // La tinta que se va por el agua.
        for (let i = 0; i < 7; i++) {
          const u = entre(t, 8.4 + i * 0.22, 10.6 + i * 0.22);
          if (u <= 0 || u >= 1) continue;
          c.globalAlpha = 0.75 * (1 - u);
          bola(c, x + 0.35 + u * (0.5 + suerte(i)), -0.95 - u * 0.35 * suerte(i + 4), 0.06 + u * 0.1, [COLORES.rosa, COLORES.amarillo, COLORES.verde][i % 3]!, 0, 0.04 + u * 0.05);
          c.globalAlpha = 1;
        }
        agua(c, t, v, -0.82, 0.72, azul);
        for (const r of [0.8, 1.15]) {
          c.beginPath();
          c.ellipse(x, -0.86, r + Math.sin(t * 1.9) * 0.05, 0.09, 0, Math.PI, Math.PI * 2);
          linea(c, 0.03, PAPEL);
        }
      },
    },
    {
      // Las amigas hacen una torre, le lanzan el lazo y la suben.
      desde: 12.5, fondo: "puerto", suelo: true, ancho: 6.4, centro: 1.9, quieta: 18.4,
      pintar(c, t, v) {
        const azul = mezclar(PAPEL, COLORES.azul, 0.35);
        const x = 1.3;
        const pisos = [0, CAJAS.morada.h, CAJAS.morada.h + CAJAS.amarilla.h, CAJAS.morada.h + CAJAS.amarilla.h + CAJAS.rosa.h];
        const baile = Math.sin(t * 3.1) * 0.05 * entre(t, 14.4, 15) * (1 - entre(t, 16.4, 16.8));
        // Del montón a la fila, y el abrazo en 17,5.
        const fila = { morada: -1.45, amarilla: -0.45, turquesa: 0.45, rosa: 1.28 };
        const aprieta = paso(t, 17.3, 17.5) - 0.5 * paso(t, 18.2, 19);
        const sitio = (quien: keyof typeof fila, llega: number, desde: number, piso: number, sale: number): [number, number] => {
          const [px, py] = viaje(t, [[llega - 0.45, desde, 0], [llega, x + baile * piso, pisos[piso]!, 0.9], [sale, x + baile * piso, pisos[piso]!], [sale + 0.45, fila[quien], 0, 0.5]]);
          return [px - aprieta * fila[quien] * 0.12, py];
        };
        const contenta = t > 14.375 ? "feliz" : "bien";
        const [mx, my] = sitio("morada", 12.5, -0.2, 0, 17.05);
        const [ax, ay] = sitio("amarilla", 13.125, -1, 1, 16.9);
        const [rx, ry] = sitio("rosa", 13.75, -1.6, 2, 16.7);
        const flota = -1.15 + Math.sin(t * 1.9) * 0.06;
        const [tx, ty] = t < 13.85 ? [2.75, flota] : viaje(t, [[13.85, 2.75, flota], [14.375, x + baile * 3, pisos[3]!, 1.1], [16.5, x + baile * 3, pisos[3]!], [16.95, fila.turquesa, 0, 0.5]]);
        const saltos = t > 15 && t < 16.5 ? Math.sin(t * 40) * 0.05 * (1 - entre(t, 15, 15.8)) : 0;
        caja(c, t, "morada", mx, my, { aplasta: golpe(t, 12.5, 13.125, 17.5), cara: contenta, mira: t < 14.3 ? 1 : 0 });
        if (t > 13.3 && t < 14.375) {
          // El lazo de la amarilla, que hace de cuerda.
          const u = paso(t, 13.3, 13.75);
          c.beginPath();
          c.moveTo(ax + 0.3, ay + 0.5);
          c.quadraticCurveTo(ax + 0.9 * u, ay + 1.1 * u, ax + 0.3 + (tx - ax - 0.3) * u, ay + 0.5 + (ty + 0.6 - ay - 0.5) * u);
          linea(c, 0.13);
          linea(c, 0.08, COLORES.rosa);
        }
        caja(c, t, "amarilla", ax, ay, { giro: baile * 0.5, aplasta: golpe(t, 13.125, 13.75, 17.35), cara: contenta, mira: t < 14.3 ? 1 : 0 });
        caja(c, t, "rosa", rx, ry, { giro: baile * 0.8, aplasta: golpe(t, 13.75, 14.375, 17.2), cara: contenta, mira: t < 14.3 ? 1 : 0 });
        caja(c, t, "turquesa", tx + saltos, ty, { giro: baile + (t < 14.375 ? Math.sin(t * 1.4) * 0.12 : 0), aplasta: golpe(t, 14.375, 17), cara: t < 13.7 ? "triste" : t < 14.375 ? "susto" : "feliz" });
        if (t < 14.1) agua(c, t, v, -0.8, 0.8, azul, 2.12);
        if (t > 13.85) trozos(c, t, 13.85, 2.75, -0.7, COLORES.tarde);
        trozos(c, t, 15, x, pisos[3]! + 0.4, COLORES.tarde, 12);
        corazones(c, t, 17.5, 0, 1.15, 6);
      },
    },
  ],
};

/** Un letrero redondo colgado encima de una puerta. */
function letrero(c: C, dibujo: Dibujo, x: number, y: number): void {
  pegatina(c, dibujo, x, y, 0.62);
}

const ciudad: Escena = {
  dura: 15,
  planos: [
    {
      // En tranvía por la avenida.
      desde: 0, fondo: "ciudad", suelo: false, ancho: 6.2, centro: 1.5, quieta: 2,
      pintar(c, t, v) {
        const hecho = t < 3.9 ? t * 3.4 : 13.26 + 3.4 * ((t - 3.9) - (Math.min(t, 5) - 3.9) ** 2 / 2.2);
        const tren = -0.15 - 3.6 * (1 - paso(t, -0.6, 1.1));
        franja(c, mezclar(COLORES.piedra, NOCHE, 0.2), -v.medio - 1, v.abajo - 1, v.medio * 2 + 2, 0.7 - v.abajo + 0.3);
        franja(c, COLORES.piedra, -v.medio - 1, -0.02, v.medio * 2 + 2, 0.2);
        for (let i = 0; i < 9; i++) {
          // Farolas y árboles que pasan.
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
        const bota = Math.abs(Math.sin(hecho * 1.6)) * 0.035;
        c.save();
        c.translate(tren, bota - 0.35);
        c.rotate(golpe(t, 4.8) * -0.12);
        c.beginPath();
        c.moveTo(0.6, 2.95);
        c.lineTo(0, 3.5);
        c.lineTo(0.5, 4.05);
        linea(c, 0.05);
        franja(c, TINTA, -v.medio - 3 - tren, 4.05, v.medio * 2 + 8, 0.03);
        for (const x of [-2.2, -0.75, 0.75, 2.2]) franja(c, TINTA, x - 0.04, 0.9, 0.08, 1.75);
        for (const [i, quien] of (["morada", "rosa", "turquesa", "amarilla"] as const).entries()) caja(c, t, quien, -1.62 + i * 1.08, 0.72 + bote(t, 0.1, i * 0.16), { cara: i === 1 && t > 4.3 ? "susto" : "feliz", mira: t > 4.4 ? 0 : 1, giro: golpe(t, 4.8) * -0.5 });
        poligono(c, COLORES.rosa, [-2.5, 0.2, 2.5, 0.2, 2.6, 0.95, -2.6, 0.95], 0.045);
        franja(c, PAPEL, -2.55, 0.72, 5.1, 0.1);
        poligono(c, COLORES.amarillo, [-2.7, 2.62, 2.7, 2.62, 2.45, 2.95, -2.45, 2.95], 0.045);
        bola(c, 2.42, 0.5, 0.1, COLORES.estrella, 0.03);
        for (const x of [-1.5, 1.5]) {
          bola(c, x, 0.08, 0.3, COLORES.plata, 0.05);
          c.beginPath();
          for (const a of [0, Math.PI / 2]) {
            c.moveTo(x + Math.cos(a - hecho * 3) * 0.24, 0.08 + Math.sin(a - hecho * 3) * 0.24);
            c.lineTo(x - Math.cos(a - hecho * 3) * 0.24, 0.08 - Math.sin(a - hecho * 3) * 0.24);
          }
          linea(c, 0.04);
        }
        c.restore();
      },
    },
    {
      // Cada puerta tiene su dibujo, y ninguno es el suyo.
      desde: 5, fondo: "ciudad", suelo: false, ancho: 6.2, centro: 0.9, quieta: 7.85,
      pintar(c, t, v) {
        const pared = "#D9694A";
        velo(c, v, pared, 1);
        c.beginPath();
        for (let y = 0.2, fila = 0; y < v.arriba + 0.3; y += 0.3, fila++) {
          c.moveTo(-v.medio - 1, y);
          c.lineTo(v.medio + 1, y);
          for (let x = -Math.ceil(v.medio) - 1 + (fila % 2) * 0.35; x < v.medio + 1; x += 0.7) {
            c.moveTo(x, y);
            c.lineTo(x, y + 0.3);
          }
        }
        linea(c, 0.02, oscurecer(pared, 0.16));
        // Ventanas del piso de arriba.
        for (let y = 3.6; y < v.arriba; y += 1.9) for (let i = -3; i <= 3; i++) poligono(c, (i * 3 + Math.round(y)) % 4 ? NOCHE : COLORES.amarillo, [i * 2.05 - 0.4, y, i * 2.05 + 0.4, y, i * 2.05 + 0.4, y + 1, i * 2.05 - 0.4, y + 1]);
        franja(c, COLORES.piedra, -v.medio - 1, v.abajo - 1, v.medio * 2 + 2, 1 - v.abajo);
        franja(c, oscurecer(COLORES.piedra, 0.25), -v.medio - 1, v.abajo - 1, v.medio * 2 + 2, 0.55 - v.abajo);
        franja(c, TINTA, -v.medio - 1, -0.02, v.medio * 2 + 2, 0.035);
        franja(c, TINTA, -v.medio - 1, -0.45, v.medio * 2 + 2, 0.035);
        const puertas = [[-2.05, "estrella", "vecina", 5.8, 6.75], [0, "flor", "vecino", 7.1, 8], [2.05, "pez", "gris", 8.35, 9.2]] as const;
        for (const [x, dibujo, quien, abre, cierra] of puertas) {
          const abierta = paso(t, abre, abre + 0.2) - paso(t, cierra - 0.12, cierra);
          poligono(c, TINTA, [x - 0.62, 0, x + 0.62, 0, x + 0.62, 1.75, x - 0.62, 1.75]);
          if (abierta > 0.02) {
            franja(c, COLORES.amarillo, x - 0.52, 0, 1.04, 1.65);
            // Dice que no: aquí no es.
            const no = Math.sin((t - abre) * 13) * 0.07 * entre(t, abre + 0.3, abre + 0.4);
            c.save();
            c.beginPath();
            c.rect(x - 0.52, 0, 1.04, 1.65);
            c.clip();
            caja(c, t, quien, x + no, 0, { mira: no * 12, lleva: dibujo });
            c.restore();
          }
          // La hoja se abre hacia un lado: se estrecha.
          const hoja = 1.04 * (1 - abierta * 0.88);
          poligono(c, COLORES.azul, [x - 0.52, 0, x - 0.52 + hoja, 0, x - 0.52 + hoja, 1.65, x - 0.52, 1.65]);
          if (abierta < 0.3) bola(c, x + 0.36, 0.75, 0.06, COLORES.amarillo, 0.025);
          letrero(c, dibujo, x, 2.3);
        }
        const [tx, ty] = viaje(t, [[4.8, -4.6, -0.25], [5.2, -2.9, -0.25, 0.4], [5.625, -1.02, -0.25, 0.5], [6.8, -1.02, -0.25], [7.05, 1.02, -0.25, 0.6], [8.05, 1.02, -0.25], [8.3, 1.08, -0.25, 0.25]]);
        const pena = t > 9.1;
        caja(c, t, "turquesa", tx, ty - 0.1, { cara: t > 7.8 ? "triste" : "bien", aplasta: golpe(t, 5.625, 7.05, 8.3), mira: pena ? -0.6 : t > 8 ? 1 : t > 5.7 && t < 6.8 ? -1 : t > 7.05 ? -1 : 0 });
        const detras: readonly Parada[] = [[5, -4.2, -1.3], [5.4, -2.6, -1.3, 0.35], [5.9, -0.75, -1.3, 0.35], [7.2, -0.75, -1.3], [7.6, -0.2, -1.3, 0.4], [8.4, -0.2, -1.3], [8.8, 0.1, -1.3, 0.4]];
        const [ax, ay] = viaje(t, detras);
        const apoyo = paso(t, 9.2, 9.6);
        caja(c, t, "amarilla", ax + apoyo * 0.3, ay + apoyo * 0.35, { giro: -apoyo * 0.12, aplasta: golpe(t, 5.9, 7.6, 8.8), mira: 1 });
        const [rx, ry] = viaje(t - 0.15, detras);
        caja(c, t, "rosa", rx - 0.85, ry - 0.1, { aplasta: golpe(t - 0.15, 5.9, 7.6, 8.8), mira: 1 });
        const [mx, my] = viaje(t - 0.25, detras);
        caja(c, t, "morada", mx - 1.8, my - 0.1, { aplasta: golpe(t - 0.25, 5.9, 7.6, 8.8), mira: 1 });
      },
    },
    {
      // Una torre en la azotea, para ver más lejos: allá arriba hay una isla.
      desde: 10, fondo: "ciudad", suelo: true, ancho: 6.2, centro: 2.65, quieta: 13.6,
      pintar(c, t, v) {
        velo(c, v, NOCHE, 0.3);
        const luz = paso(t, 12.4, 13.4);
        // La isla entre las nubes, que se apartan.
        c.globalAlpha = luz * 0.5;
        for (const r of [1.5, 1.1]) bola(c, 1.75, 5.1, r, COLORES.estrella);
        c.globalAlpha = luz;
        poligono(c, "#B8733F", [1.05, 4.95, 2.45, 4.95, 2.05, 4.45, 1.75, 4.15, 1.4, 4.5]);
        poligono(c, COLORES.verde, [0.98, 4.95, 2.52, 4.95, 2.4, 5.12, 1.1, 5.12]);
        for (const [x, h] of [[1.45, 0.4], [2, 0.28]] as const) {
          franja(c, TINTA, x - 0.03, 5.1, 0.06, h, luz);
          c.globalAlpha = luz;
          bola(c, x, 5.15 + h, 0.2, COLORES.verde, 0.03);
        }
        c.globalAlpha = 1;
        nube(c, 0.6 - luz * 1.9, 4.6, 0.75);
        nube(c, 2.5 + luz * 1.1, 4.5, 0.85);
        const base = -0.3;
        let y = 0;
        const orden = ["morada", "vecina", "rosa", "amarilla", "turquesa"] as const;
        for (const [i, quien] of orden.entries()) {
          const cae = 10 + i * 0.47;
          const baile = Math.sin(t * 2.6) * 0.035 * i * entre(t, 11.9, 12.4) * (1 - 0.6 * entre(t, 13.4, 14.4));
          const [px, py] = viaje(t, [[cae - 0.4, base + (i % 2 ? 3.4 : -3.6), y + 0.6], [cae, base + baile, y, 0.7]]);
          if (t > cae - 0.4) caja(c, t, quien, px, py, { giro: baile * 0.4, aplasta: golpe(t, cae, cae + 0.47), cara: t > 12.5 ? "feliz" : quien === "rosa" ? "miedo" : "bien", mira: t > 12 ? 1 : 0 });
          y += CAJAS[quien].h;
        }
        const brillo = entre(t, 12.5, 12.9) * (1 - entre(t, 13.6, 14.2));
        destello(c, base + 0.36, y - CAJAS.turquesa.h + 0.25, brillo * 0.32);
      },
    },
  ],
};

const nubes: Escena = {
  dura: 15,
  planos: [
    {
      // Sobre una nube, por encima de todo. A la rosa no le hace gracia.
      desde: 0, fondo: "nubes", suelo: false, ancho: 5.6, centro: 1, quieta: 3,
      pintar(c, t, v) {
        for (let i = 0; i < 5; i++) nube(c, giraEn(i * 3.4 - t * (0.35 + (i % 2) * 0.2), v.medio * 2 + 5) - v.medio - 2.5, 3.2 + suerte(i) * (v.arriba - 3), 0.5 + (i % 3) * 0.12);
        const y = -3.2 + 3.1 * paso(t, -0.3, 2.3) + Math.sin(t * 1.6) * 0.08;
        const orden = [["amarilla", -1.45], ["turquesa", -0.5], ["rosa", 0.35], ["morada", 1.32]] as const;
        for (const [quien, x] of orden) {
          const miedo = quien === "rosa";
          caja(c, t, quien, x + (miedo ? Math.sin(t * 38) * 0.018 : 0), y + 0.78 + (miedo ? 0 : bote(t, 0.06, x)), { cara: miedo ? "miedo" : t > 2 ? "feliz" : "bien", mira: quien === "amarilla" ? 1 : quien === "morada" ? -1 : 0 });
        }
        nube(c, -0.95, y, 1.05);
        nube(c, 0.95, y - 0.05, 1.1);
        // Dos pájaros de papel.
        for (const i of [0, 1]) {
          const x = giraEn(t * 0.9 + i * 0.9, v.medio * 2 + 3) - v.medio - 1.5;
          const alto = 2.9 + i * 0.35;
          const ala = Math.sin(t * 9 + i) * 0.13;
          c.beginPath();
          c.moveTo(x - 0.3, alto + ala);
          c.quadraticCurveTo(x - 0.12, alto + 0.12, x, alto);
          c.quadraticCurveTo(x + 0.12, alto + 0.12, x + 0.3, alto + ala);
          linea(c, 0.05);
        }
      },
    },
    {
      // El viento se lleva la pegatina, y la que salta a por ella es la rosa.
      desde: 5, fondo: "nubes", suelo: true, ancho: 6.6, centro: 1.7, quieta: 9.3,
      pintar(c, t, v) {
        // Rayas de aire.
        for (let i = 0; i < 8; i++) {
          const x = giraEn(t * 6 + i * 2.3, v.medio * 2 + 5) - v.medio - 3;
          const y = 0.4 + i * 0.55;
          c.beginPath();
          c.moveTo(x, y);
          c.quadraticCurveTo(x + 0.6, y + 0.12, x + 1.3, y);
          linea(c, 0.045, "#FFFFFF");
        }
        const cogida = t >= 9.375;
        const quien = (nombre: Quien, x: number, salta: number, mas: Pose = {}) => {
          const [, y] = viaje(t, [[salta, x, 0], [salta + 0.7, x, 0, 1]]);
          caja(c, t, nombre, x, y, { aplasta: golpe(t, salta + 0.7), mira: t < 6.6 ? 0.6 : 1, giro: -0.04, cara: t > 8.8 && !cogida ? "susto" : cogida ? "feliz" : "bien", ...mas });
        };
        quien("turquesa", -1.4, 5.6, { lleva: t > 5.2 ? null : "mojada", cara: cogida ? "feliz" : "susto" });
        quien("amarilla", -0.42, 6.3);
        quien("morada", 0.62, 7.4);
        // La rosa tiembla, toma carrera y salta más allá del borde.
        const [rx, ry] = viaje(t, [[8.55, 1.6, 0], [8.72, 1.45, 0], [9.375, 2.75, 1.5, 0.35], [9.95, 1.6, 0, 0.5]]);
        const miedo = t < 8.3;
        caja(c, t, "rosa", rx + (miedo ? Math.sin(t * 38) * 0.018 : 0), ry, { cara: miedo ? "miedo" : cogida ? "feliz" : "susto", mira: 1, aplasta: golpe(t, 9.95) + (t > 8.55 && t < 8.75 ? 0.2 : 0), giro: t > 8.72 && t < 9.95 ? -0.18 : 0 });
        if (t < 5.2) return;
        const paradas: readonly Parada[] = [[5.2, -1.12, 0.2], [6.3, -0.1, 2.35], [7.1, -1, 2.9], [7.9, 0.6, 2.5], [8.6, 1.7, 3.1], [9.375, 2.95, 2.45]];
        let [px, py] = viaje(t, paradas);
        const vuela = 1 - entre(t, 9, 9.375);
        px += Math.sin(t * 5) * 0.16 * vuela;
        py += Math.cos(t * 7) * 0.16 * vuela;
        if (cogida) [px, py] = [rx + 0.2, ry + 0.95];
        pegatina(c, "mojada", px, py, 0.55, cogida ? 0.1 : Math.sin(t * 6) * 0.9);
        destello(c, px + 0.1, py + 0.3, 0.4 * Math.sin(entre(t, 9.375, 9.95) * Math.PI));
      },
    },
    {
      // En globo hacia el frío; al secarse, en la pegatina se ve media casa.
      desde: 10, fondo: "nubes", suelo: false, ancho: 6.3, centro: 2.45, quieta: 13.4,
      pintar(c, t, v) {
        for (let i = 0; i < 4; i++) nube(c, (i % 2 ? 1 : -1) * (1.7 + suerte(i) * v.medio * 0.5), v.arriba + 1.5 - giraEn(i * 2.7 + t * 0.9, v.arriba - v.abajo + 3), 0.55);
        velo(c, v, COLORES.tarde, 0.25 * entre(t, 11.5, 14));
        const y = -1.4 + 1.5 * paso(t, 9.4, 12) + Math.sin(t * 1.4) * 0.09;
        const x = Math.sin(t * 0.9) * 0.14;
        c.save();
        c.translate(x, y);
        c.rotate(Math.sin(t * 0.9 + 0.8) * 0.03);
        c.beginPath();
        for (const lado of [-1, 1]) {
          c.moveTo(lado * 1.2, 0.8);
          c.lineTo(lado * 0.75, 2.4);
        }
        linea(c, 0.04);
        // El globo, a gajos.
        bola(c, 0.07, 3.35, 1.5, oscurecer(COLORES.naranja, 0.35), 0, 1.65);
        for (const [i, rx] of [1.5, 1.05, 0.55].entries()) bola(c, 0, 3.42, rx, [COLORES.naranja, PAPEL, COLORES.rosa][i]!, 0.035, 1.65);
        poligono(c, COLORES.amarillo, [-0.6, 1.98, 0.6, 1.98, 0.42, 1.72, -0.42, 1.72]);
        const seca = t > 12.5;
        const pose = (cara: Cara, mas: Pose = {}): Pose => ({ escala: 0.82, cara, ...mas });
        caja(c, t, "morada", -0.74, 0.86 + bote(t, 0.04), pose("bien", { mira: 1 }));
        caja(c, t, "rosa", 0.92, 0.62 + bote(t, 0.05, 0.2), pose("feliz"));
        caja(c, t, "amarilla", 0.3, 0.52 + bote(t, 0.05, 0.4), pose("feliz", { mira: -1 }));
        caja(c, t, "turquesa", -0.52, 0.5 + bote(t, 0.03, 0.1), pose(seca ? "feliz" : "bien", { lleva: seca ? "media" : "mojada" }));
        destello(c, -0.16, 0.78, 0.45 * Math.sin(entre(t, 12.4, 13.2) * Math.PI));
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
        nieve(c, t, v, 46, entre(t, 11.4, 13));
      },
    },
  ],
};

const HIELO = mezclar(COLORES.tarde, PAPEL, 0.35);
const NIEVE = "#FBF6EC";
const pino = (c: C, x: number, y: number, s: number) => {
  franja(c, TINTA, x - 0.05 * s, y, 0.1 * s, 0.3 * s);
  for (let i = 0; i < 3; i++) poligono(c, COLORES.verde, [x - (0.5 - i * 0.11) * s, y + (0.25 + i * 0.36) * s, x + (0.5 - i * 0.11) * s, y + (0.25 + i * 0.36) * s, x, y + (0.85 + i * 0.36) * s]);
};

const glaciar: Escena = {
  dura: 15,
  planos: [
    {
      // Tobogán de hielo, en fila, hasta el montón de nieve.
      desde: 0, fondo: "glaciar", suelo: false, ancho: 6.6, centro: 0.9, quieta: 2.2,
      pintar(c, t, v) {
        const m = 0.32;
        const cuesta = (x: number) => 0.1 - x * m;
        const f = Math.min(t, 4.375);
        const hecho = f * 3 + f * f * 0.55;
        const lado = v.medio + 1;
        for (let i = 0; i < 6; i++) {
          const x = giraEn(i * 3.1 - hecho * 0.55, 18.6) - 9.3;
          if (Math.abs(x) < lado + 1) pino(c, x, cuesta(x) + 0.35, 1.1 + (i % 3) * 0.25);
        }
        poligono(c, NIEVE, [-lado, cuesta(-lado) + 0.5, lado, cuesta(lado) + 0.5, lado, v.abajo - 1, -lado, v.abajo - 1]);
        poligono(c, HIELO, [-lado, cuesta(-lado), lado, cuesta(lado), lado, cuesta(lado) - 0.75, -lado, cuesta(-lado) - 0.75]);
        c.beginPath();
        for (let i = 0; i < 11; i++) {
          const x = giraEn(i * 1.7 - hecho, 18.7) - 9.35;
          const baja = 0.2 + (i % 3) * 0.18;
          c.moveTo(x, cuesta(x) - baja);
          c.lineTo(x + 0.7, cuesta(x + 0.7) - baja);
        }
        linea(c, 0.05, "#FFFFFF");
        const freno = paso(t, 4.1, 4.375);
        const monton = 6.5 - 4.9 * paso(t, 3.7, 4.375);
        for (const [i, quien] of (["turquesa", "amarilla", "rosa", "morada"] as const).entries()) {
          const x = 1.35 - i * 1.12 + freno * (i === 0 ? 0.1 : i * 0.16) + Math.sin(t * 2.2 + i) * 0.08 * (1 - freno);
          const salta = Math.max(0, Math.sin(t * 2.51 - i * 0.5)) ** 6 * 0.5 * (1 - freno);
          caja(c, t, quien, x, cuesta(x) - 0.3 + salta, { giro: -Math.atan(m) + salta * 0.3, cara: t > 4 ? "susto" : quien === "rosa" && t < 1.6 ? "miedo" : "feliz", mira: 1, aplasta: golpe(t, 4.375 + i * 0.06), lleva: quien === "turquesa" ? "media" : undefined });
          for (let j = 0; j < 3 && t < 4.375; j++) {
            // Nieve que levantan.
            const u = giraEn(t * 2.2 + i * 0.3 + j / 3, 1);
            bola(c, x - 0.45 - u * 0.6, cuesta(x - 0.45 - u * 0.6) - 0.2 + u * 0.25, 0.11 * (1 - u) + 0.02, "#FFFFFF");
          }
        }
        for (const [dx, r] of [[0.9, 0.62], [0.35, 0.5], [1.6, 0.8]] as const) bola(c, monton + 0.55 + dx, cuesta(monton + 0.55 + dx) + 0.05, r, NIEVE, 0.035);
        trozos(c, t, 4.375, 2.1, 0.2, "#FFFFFF", 15);
        nieve(c, t, v, 40);
      },
    },
    {
      // Una cueva, y en el hielo, cajas dormidas.
      desde: 5, fondo: "glaciar", suelo: false, ancho: 6, centro: 1, quieta: 8.6,
      pintar(c, t, v) {
        const hondo = "#28315F";
        velo(c, v, mezclar(hondo, COLORES.azul, 0.25), 1);
        // Paredes de hielo, carámbanos y suelo.
        const lado = v.medio + 1;
        for (let i = -7; i <= 7; i++) {
          const x = i * 0.85;
          const largo = 0.5 + suerte(i + 20) * 1.1;
          poligono(c, mezclar(COLORES.azul, COLORES.tarde, 0.35), [x - 0.45, 4.2, x + 0.45, 4.2, x, 4.2 - largo]);
        }
        franja(c, mezclar(COLORES.azul, COLORES.tarde, 0.2), -lado, 4.18, lado * 2, Math.max(0, v.arriba - 3));
        franja(c, mezclar(COLORES.azul, COLORES.tarde, 0.6), -lado, v.abajo - 1, lado * 2, 1.1 - v.abajo);
        franja(c, TINTA, -lado, 0.08, lado * 2, 0.035);
        const dormidas = [["vecina", -1.85], ["azul", 0], ["vecino", 1.85]] as const;
        for (const [quien, x] of dormidas) bloque(c, t, quien, x, 0.12, 0);
        // Su respiración, en burbujas de vaho.
        for (const [i, [, x]] of dormidas.entries()) {
          const u = giraEn(t * 0.55 + i * 0.33, 1);
          c.globalAlpha = 0.8 * (1 - u);
          bola(c, x + 0.35 + u * 0.25, 1.35 + u * 0.7, 0.05 + u * 0.09, NIEVE, 0.02);
          c.globalAlpha = 1;
        }
        const camino: readonly Parada[] = [[5, -4, -0.75], [5.6, -2.9, -0.75, 0.3], [6.25, -1.8, -0.75, 0.3], [6.9, -0.75, -0.75, 0.3], [7.5, 0.2, -0.75, 0.3]];
        const [tx, ty] = viaje(t, camino);
        // Oscuridad, con luz alrededor de la turquesa.
        const luz = c.createRadialGradient(tx, 0.4, 0.8, tx, 0.4, 3.1 + paso(t, 7.5, 9) * 1.6);
        luz.addColorStop(0, "#1A184000");
        luz.addColorStop(1, "#1A1840D9");
        c.fillStyle = luz;
        c.fillRect(-lado, v.abajo - 1, lado * 2, v.arriba - v.abajo + 2);
        const asombro: Cara = t > 7.5 && t < 8.7 ? "susto" : "bien";
        caja(c, t, "turquesa", tx, ty, { aplasta: golpe(t, 5.6, 6.25, 6.9, 7.5), mira: t < 7.5 ? 1 : -0.4, cara: asombro, lleva: "media" });
        for (const [i, quien] of (["amarilla", "rosa", "morada"] as const).entries()) {
          const [x, y] = viaje(t - 0.2 - i * 0.12, camino);
          const sitio = i === 0 ? 1.15 : i === 1 ? -0.98 : -2.05;
          const px = i === 0 ? viaje(t, [[7.7, -5, 0], [7.7, -5, 0]])[0] : x + sitio;
          if (i > 0) caja(c, t, quien, px, y - 0.1, { aplasta: golpe(t - 0.2 - i * 0.12, 5.6, 6.25, 6.9, 7.5), mira: 1, cara: quien === "rosa" ? asombro : "bien" });
        }
        const [ax, ay] = viaje(t, [[7.2, -v.medio - 1, -1.35], [7.6, -1.6, -1.35, 0.3], [8, -0.2, -1.35, 0.3], [8.4, 1.35, -0.85, 0.3]]);
        caja(c, t, "amarilla", ax, ay, { aplasta: golpe(t, 7.6, 8, 8.4), mira: t > 8.4 ? 0.4 : 1, cara: t > 8.4 && t < 9.2 ? "susto" : "bien" });
      },
    },
    {
      // Les dan calor hasta que el hielo cruje, y salen.
      desde: 10, fondo: "glaciar", suelo: false, ancho: 6, centro: 1.4, quieta: 13,
      pintar(c, t, v) {
        const lado = v.medio + 1;
        poligono(c, NIEVE, [-lado, 0.25, lado, 0.25, lado, v.abajo - 1, -lado, v.abajo - 1]);
        const dormidas = [["azul", 0, 11.25], ["vecina", -1.75, 11.45], ["vecino", 1.75, 11.7]] as const;
        let y = 0.1;
        for (const [i, [quien, x, rompe]] of dormidas.entries()) {
          const llega = rompe + 0.42;
          if (t < rompe) bloque(c, t, quien, x + Math.sin(t * 45) * 0.02 * entre(t, 10.6, 11.2), 0.1, entre(t, 10.4, rompe));
          else {
            const [px, py] = i === 0 ? viaje(t, [[rompe, x, 0.24], [rompe + 0.31, 0, 0.1, 0.4]]) : viaje(t, [[rompe, x, 0.24], [llega, 0, y, 0.8]]);
            caja(c, t, quien, px, py + (t > 12.5 ? 0 : 0), { aplasta: golpe(t, i ? llega : rompe + 0.31, 11.87, 12.12, 12.5), cara: t > 12.2 ? "feliz" : "susto", giro: Math.sin(t * 2.6) * 0.02 * i * entre(t, 12.2, 12.6) });
          }
          y += CAJAS[quien].h;
        }
        for (const [, x, rompe] of dormidas) trozos(c, t, rompe, x, 0.7, HIELO, 11);
        const abrazo = t < 11.25 ? Math.sin(t * 9) * 0.03 : 0;
        const alegria = t > 12.5;
        for (const [i, [quien, x]] of ([["morada", -2.3], ["turquesa", -0.85], ["amarilla", 0.75], ["rosa", 2.3]] as const).entries()) {
          const salto = alegria ? Math.max(0, Math.sin(((t - 12.5) / 0.625) * Math.PI + (i % 2) * Math.PI)) * 0.32 * (1 - entre(t, 14, 15)) : 0;
          caja(c, t, quien, x + abrazo, -0.75 + salto, { giro: t < 11.25 ? (i % 2 ? 0.05 : -0.05) : 0, cara: t < 11.2 ? "miedo" : t < 12.2 ? "susto" : "feliz", mira: i < 2 ? 0.6 : -0.6, lleva: quien === "turquesa" ? "media" : undefined });
        }
        // El calor.
        for (let i = 0; i < 6; i++) {
          const u = giraEn(t * 0.9 + i / 6, 1);
          if (t < 11.25) corazon(c, -2 + i * 0.8, 0.5 + u * 1.2, 0.1 * Math.sin(u * Math.PI));
        }
        corazones(c, t, 12.5, 0, 2.5, 6);
        nieve(c, t, v, 40);
      },
    },
  ],
};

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

const final: Escena = {
  dura: 17.5,
  planos: [
    {
      // Todas juntas miran la aurora.
      desde: 0, fondo: "glaciar", suelo: true, ancho: 6, centro: 1.9, quieta: 3,
      pintar(c, t, v) {
        velo(c, v, "#1A1840", 0.76);
        estrellas(c, t, v, 2.6);
        aurora(c, t, v, 3.3, entre(t, -1, 2));
        for (const [i, [quien, x]] of ([["morada", -1.5], ["amarilla", -0.65], ["turquesa", 0.12], ["azul", 0.95], ["rosa", 1.66]] as const).entries()) {
          caja(c, t, quien, x, 0, { escala: 0.84, aplasta: Math.sin(t * 1.5 + i) * 0.025, cara: t > 3 && i % 2 === 0 ? "feliz" : "bien", mira: Math.sin(t * 0.6) * 0.8, lleva: quien === "turquesa" ? "media" : undefined });
        }
      },
    },
    {
      // Las dos medias pegatinas encajan: es una casa.
      desde: 5, fondo: "glaciar", suelo: false, ancho: 3.7, centro: 0.65, quieta: 9.4,
      pintar(c, t, v) {
        velo(c, v, "#1A1840", 0.76);
        estrellas(c, t, v, 1.9);
        aurora(c, t, v, 2.2, 0.8);
        const lado = v.medio + 1;
        poligono(c, mezclar(NIEVE, NOCHE, 0.18), [-lado, 0.02, lado, 0.02, lado, v.abajo - 1, -lado, v.abajo - 1]);
        // Se ven las pegatinas, se acercan a saltitos y se juntan en 8,75.
        const x = viaje(t, [[5, 1.35, 0], [6.4, 1.35, 0], [6.75, 1.1, 0], [7.2, 1.1, 0], [7.55, 0.82, 0], [8.3, 0.82, 0], [8.75, 0.475, 0]])[0];
        const salto = t < 8.75 ? Math.max(viaje(t, [[6.4, 0, 0], [6.75, 0, 0, 0.18]])[1], viaje(t, [[7.2, 0, 0], [7.55, 0, 0, 0.18]])[1], viaje(t, [[8.3, 0, 0], [8.75, 0, 0, 0.28]])[1]) : 0;
        const juntas = t >= 8.75;
        const cara: Cara = juntas ? "feliz" : t > 6 && t < 7.2 ? "susto" : "bien";
        const humo = entre(t, 9, 9.8) * (0.8 + 0.2 * Math.sin(t * 4));
        const aplasta = golpe(t, 6.75, 7.55, 8.75);
        if (juntas) {
          c.globalAlpha = 0.3 * (1 - entre(t, 9.4, 10));
          for (const r of [1.3, 1]) bola(c, 0, 0.35, r * paso(t, 8.7, 9.1), COLORES.estrella);
          c.globalAlpha = 1;
        }
        caja(c, t, "azul", x, salto, { cara, aplasta, mira: -1, humo });
        caja(c, t, "turquesa", -x, salto, { cara, aplasta, mira: 1, lleva: "media", humo });
        if (juntas) for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4 + 0.3;
          const u = entre(t, 8.75, 9.45);
          destello(c, Math.cos(a) * (0.45 + u * 1.1), 0.3 + Math.sin(a) * (0.45 + u * 1.1), 0.16 * (1 - u));
        }
        // Y se ve entera, en grande: la casa que buscaban.
        const crece = paso(t, 9, 9.6);
        if (crece > 0) pegatina(c, "casa", 0, 0.27 + crece * 1.35, 0.44 + crece * 0.75, 0, humo);
        corazones(c, t, 9.1, 0, 0.95, 4);
        nieve(c, t, v, 24, 0.9);
      },
    },
    {
      // A lo lejos, una ventana encendida. Hacia allí se van.
      desde: 10, fondo: "glaciar", suelo: false, ancho: 6.4, centro: 1.7, quieta: 14.5,
      pintar(c, t, v) {
        velo(c, v, "#1A1840", 0.72 - 0.25 * entre(t, 10, 17));
        estrellas(c, t, v, 3.6);
        aurora(c, t, v, 4.3, 0.55);
        const lado = v.medio + 1;
        const nieveDeNoche = mezclar(NIEVE, NOCHE, 0.16);
        poligono(c, mezclar(NIEVE, NOCHE, 0.42), [-lado, 1.5, -2, 2.2, -0.6, 1.9, 0.9, 2.65, 2.4, 2.1, lado, 2.5, lado, 0, -lado, 0]);
        poligono(c, nieveDeNoche, [-lado, 1.3, -1.4, 1.5, 0.2, 1.25, 2, 1.55, lado, 1.2, lado, v.abajo - 1, -lado, v.abajo - 1]);
        // El camino, en eses, más estrecho cuanto más lejos.
        const pie = Math.min(-2.2, v.abajo - 0.4);
        const camino = (u: number): [number, number, number] => [Math.sin(u * 5.2) * 1.15 * (1 - u * 0.72) + 0.9 * u, pie + (2.55 - pie) * u ** 0.62, 0.95 * (1 - u) ** 1.4 + 0.045];
        for (const [color, mas] of [[TINTA, 0.05], [mezclar(COLORES.papelOscuro, COLORES.amarillo, 0.25), 0]] as const) {
          c.beginPath();
          for (let u = 0; u <= 1.001; u += 0.02) {
            const [x, y, w] = camino(u);
            c.lineTo(x - w - mas, y);
          }
          for (let u = 1; u >= -0.001; u -= 0.02) {
            const [x, y, w] = camino(u);
            c.lineTo(x + w + mas, y);
          }
          c.fillStyle = color;
          c.fill();
        }
        for (const [x, y, s] of [[-2.6, 1.1, 0.75], [2.5, 0.9, 0.9], [-1.9, 1.35, 0.45], [2, 1.4, 0.45], [-2.9, -0.5, 1.3], [3, -1, 1.5]] as const) pino(c, x, y, s);
        // La casa de la pegatina.
        const [hx, hy] = camino(1);
        c.globalAlpha = 0.3 + 0.12 * Math.sin(t * 2.2);
        bola(c, hx, hy + 0.2, 0.62, COLORES.amarillo);
        c.globalAlpha = 1;
        c.save();
        c.translate(hx, hy + 0.13);
        c.scale(0.95, 0.95);
        franja(c, TINTA, 0.1, 0.12, 0.09, 0.24);
        poligono(c, COLORES.amarillo, [-0.22, -0.14, 0.22, -0.14, 0.22, 0.1, -0.22, 0.1], 0.03);
        poligono(c, COLORES.rosa, [-0.3, 0.08, 0, 0.32, 0.3, 0.08], 0.03);
        franja(c, TINTA, -0.05, -0.14, 0.1, 0.15);
        c.restore();
        for (let i = 0; i < 4; i++) {
          const u = giraEn(t * 0.35 + i / 4, 1);
          c.globalAlpha = 0.8 * (1 - u);
          bola(c, hx + 0.14 + u * 0.4, hy + 0.5 + u * 0.8, 0.05 + u * 0.09, NIEVE);
          c.globalAlpha = 1;
        }
        // De la última a la primera, para que las de delante tapen.
        const avance = 0.4 + 0.36 * paso(t, 9.6, 16.8);
        const grupo = ["turquesa", "azul", "amarilla", "rosa", "morada"] as const;
        for (const [i, quien] of grupo.entries()) {
          const u = Math.max(0, avance - i * 0.1 * (1 - avance * 0.6));
          const [x, y, w] = camino(u);
          const escala = Math.max(0.16, w * 0.95);
          caja(c, t, quien, x + (i % 2 ? 0.3 : -0.2) * w, y + bote(t, 0.16, i * 0.13) * escala, { escala, cara: "feliz", mira: 0.5, lleva: quien === "turquesa" ? "media" : undefined });
        }
        nieve(c, t, v, 40, 0.9);
      },
    },
  ],
};

export const ESCENAS = { puerto, ciudad, nubes, glaciar, final } as const satisfies Record<string, Escena>;
export type NombreEscena = keyof typeof ESCENAS;
