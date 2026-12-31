// Las cuatro cajas de la historia y sus pegatinas, en metros. Salen en la
// cinemática (`reparto.ts`) y en los balcones de los niveles (`balcones.ts`).
import { bola, destello, franja, giraEn, linea, PAPEL, poligono, TINTA, type C } from "./cine.ts";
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
/** Cuánto abre la boca cada una, de 0 a 1: cerrada, salvo que la historia ponga sus voces. */
let boca: (quien: Quien, t: number) => number = () => 0;
export const ponerBoca = (habla: typeof boca): void => void (boca = habla);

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
