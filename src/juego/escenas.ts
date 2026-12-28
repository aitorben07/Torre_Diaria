// La historia: cinco escenas sin texto, cada una en un solo plano secuencia.
// Aquí está el guion de cada una: por dónde va la cámara (`tomas`), qué hace
// cada quien y a qué segundo. Con qué se dibuja, en `cine.ts` y `reparto.ts`;
// el reloj y las bandas, en `historia.ts`.
//
// Lo que se cuenta, y cómo siguen los mundos nuevos, en `docs/diseno/historia.md`:
// una gaviota se lleva la etiqueta de la caja turquesa, la de su casa, y ella y
// sus amigas van detrás. Cada escena acaba en la imagen con que empieza la siguiente.
//
// Los segundos de los golpes son los de `scripts/musica/escenas.py`: si se
// cambia uno, se cambia el otro. Lo que dice cada caja, en `voces.json`.
import type VOCES from "../musica/voces.json";
import { bola, cabo, corazones, Cuadro, curva, destello, entre, franja, giraEn, golpe, ladera, linea, mezcla, nieve, NIEVE, nube, PAPEL, paso, poligono, rato, repite, suerte, TINTA, trozos, viento, type C, type Toma, type Vista } from "./cine.ts";
import { actor, andar, bote, caja, CAJAS, casita, CESTA, EN_CESTA, gaviota, globo, nido, noray, pasajera, pegatina, piensa, PISOS, sombra, TODAS, TRANVIA, tranvia, type Cara, type Parada, type Quien } from "./reparto.ts";
import { COLORES, mezclar, oscurecer } from "./temas.ts";

export type Escena = {
  dura: number;
  tomas: readonly Toma[];
  /** Sacudidas de la cámara: `[segundo, fuerza]`. */
  golpes: readonly (readonly [number, number])[];
  /** Sobre qué se abre y se cierra el iris. */
  foco(t: number): [number, number];
  /** Las viñetas de movimiento reducido: desde cuándo y qué segundo se enseña. */
  quietas: readonly (readonly [number, number])[];
  pintar(q: Cuadro, t: number): void;
};
export type NombreEscena = keyof typeof VOCES;

const NOCHE = "#2C2960";
const AZUL = mezclar(PAPEL, COLORES.azul, 0.35);
const SOGA = "#B8733F";

// Lo que se repite en los fondos.
type Barrio = { cada: number; min: number; max: number; base: number; color: string; luz: string; encendidas: number; desde?: number; hasta?: number; borde?: number };
/** Una fila de edificios, cada uno con su tejado y sus ventanas. */
function edificios(c: C, v: Vista, { cada, min, max, base, color, luz, encendidas, desde = -1e9, hasta = 1e9, borde = 0 }: Barrio): void {
  repite(v, cada, 1, (x, i) => {
    if (x < desde || x > hasta) return;
    const [a, b] = [suerte(i + 11), suerte(i + 47)];
    const ancho = cada * (0.78 + 0.2 * b);
    const alto = min + (max - min) * a;
    const tono = mezclar(color, i % 3 ? PAPEL : COLORES.rosa, 0.05 + 0.12 * b);
    const cima = base + alto;
    c.beginPath();
    c.rect(x, v.abajo, ancho, cima - v.abajo);
    c.fillStyle = tono;
    c.fill();
    if (borde) linea(c, borde);
    const s = cada / 1.6;
    const oscuro = oscurecer(tono, 0.16);
    // La cara en sombra y el remate: tejado, depósito, antena o terraza.
    franja(c, oscuro, x + ancho * 0.82, v.abajo, ancho * 0.18, cima - v.abajo, 0.6);
    const tipo = i & 3;
    if (tipo === 0) poligono(c, oscuro, [x - 0.06 * s, cima, x + ancho / 2, cima + 0.5 * s, x + ancho + 0.06 * s, cima], borde);
    else if (tipo === 1) {
      for (const dx of [0.3, 0.6]) franja(c, oscuro, x + ancho * dx, cima, 0.05 * s, 0.24 * s);
      poligono(c, oscuro, [x + ancho * 0.22, cima + 0.22 * s, x + ancho * 0.72, cima + 0.22 * s, x + ancho * 0.72, cima + 0.6 * s, x + ancho * 0.47, cima + 0.76 * s, x + ancho * 0.22, cima + 0.6 * s], borde);
    } else if (tipo === 2) {
      franja(c, oscuro, x + ancho * 0.5, cima, 0.04 * s, 0.9 * s);
      franja(c, oscuro, x + ancho * 0.5 - 0.14 * s, cima + 0.55 * s, 0.32 * s, 0.04 * s);
      franja(c, oscuro, x + ancho * 0.12, cima, ancho * 0.3, 0.2 * s);
    } else franja(c, oscuro, x - 0.05 * s, cima - 0.03 * s, ancho + 0.1 * s, 0.12 * s);
    const columnas = 3;
    const w = ancho / (columnas * 2 + 1);
    for (let y = cima - w * 2.6, fila = 0; y > Math.max(base, v.abajo - 1) && fila < 14; y -= w * 2.3, fila++) {
      if (y > v.arriba) continue;
      for (let j = 0; j < columnas; j++) {
        const viva = suerte(i * 31 + fila * 7 + j) < encendidas;
        franja(c, viva ? luz : oscuro, x + w * (1 + j * 2), y, w, w * 1.4, viva ? 0.95 : 0.55);
      }
    }
  });
}
/** Destellos y rizos de una franja de mar. */
function mar(c: C, t: number, v: Vista, y: number, color: string, cresta: string, talla = 1): void {
  ladera(c, v, color, (x) => y + Math.sin(x * 2.6 / talla + t * 1.7) * 0.04 * talla + Math.sin(x * 1.1 / talla - t) * 0.03 * talla, 0.2 * talla);
  c.beginPath();
  repite(v, 1.3 * talla, 1, (x, i) => {
    const px = x + suerte(i) * talla + Math.sin(t * 0.8 + i) * 0.15 * talla;
    const py = y - (0.14 + suerte(i + 8) * 0.4) * talla;
    c.moveTo(px, py);
    c.quadraticCurveTo(px + 0.16 * talla, py + 0.07 * talla, px + (0.35 + 0.3 * suerte(i + 3)) * talla, py);
  });
  linea(c, 0.035 * talla, cresta);
}
function sol(q: Cuadro, x: number, y: number, r: number, color: string, halo: string, p = 0.05): void {
  q.capa(p, (c) => {
    for (let i = 3; i > 0; i--) {
      c.globalAlpha = 0.13;
      bola(c, x, y, r * (1 + i * 0.32), halo);
    }
    c.globalAlpha = 1;
    bola(c, x + 0.06, y - 0.05, r, halo);
    bola(c, x, y, r, color);
  });
}
function cumulos(q: Cuadro, t: number, p: number, y: number, s: number, color: string, sombraDe: string, cada = 5): void {
  q.capa(p, (c, v) => repite({ ...v, izq: v.izq + t * 0.12 * p, der: v.der + t * 0.12 * p }, cada, 3, (x, i) => nube(c, x + suerte(i + 5) * cada * 0.6 - t * 0.12 * p, y + suerte(i + 21) * 1.8, s * (0.7 + 0.6 * suerte(i)), color, sombraDe)));
}
/** Pájaros a lo lejos. */
function bandada(c: C, t: number, x: number, y: number, s: number, cuantos: number): void {
  c.beginPath();
  for (let i = 0; i < cuantos; i++) {
    const px = x + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.55 * s + t * 0.25 * s;
    const py = y - Math.ceil(i / 2) * 0.22 * s + Math.sin(t * 1.3 + i) * 0.06 * s;
    const ala = Math.sin(t * 7 + i * 1.7) * 0.1 * s;
    c.moveTo(px - 0.2 * s, py + ala);
    c.quadraticCurveTo(px - 0.08 * s, py + 0.08 * s, px, py);
    c.quadraticCurveTo(px + 0.08 * s, py + 0.08 * s, px + 0.2 * s, py + ala);
  }
  linea(c, 0.035 * s);
}

// ── Puerto ────────────────────────────────────────────────────────────────
const AGUA_Y = -0.85;
/** Donde se levanta la torre, donde cae la turquesa y dónde está la barca. */
const TORRE_X = 1.15;
const CAE_X = 2.95;
const BARCA_X = 4.15;
const PARADA_X = 9.4;

function fondoPuerto(q: Cuadro, t: number): void {
  const baja = paso(t, 0, 30);
  q.cielo("#FFB98C", mezclar("#FBD9C0", "#FFC7A0", baja), "#C9DDDA", COLORES.tarde);
  sol(q, -0.9, 2.75 - baja * 0.5, 1.15, "#FF8F63", COLORES.amarillo);
  cumulos(q, t, 0.08, 4.4, 0.55, "#FFF1E0", "#F6C9A8", 4);
  cumulos(q, t, 0.18, 5.2, 0.8, NIEVE, "#F3C6B0", 6.5);
  q.capa(0.14, (c, v) => {
    bandada(c, t, -2.4, 4.6, 0.6, 5);
    ladera(c, v, "#D9B7C4", (x) => 1.5 + Math.sin(x * 0.7 + 1) * 0.25 + Math.sin(x * 1.9) * 0.08);
  });
  q.capa(0.45, (c, v) => {
    // La ciudad, al otro lado de la bahía.
    edificios(c, v, { cada: 0.62, min: 0.7, max: 2.6, base: 1.05, color: "#A08CCB", luz: COLORES.estrella, encendidas: 0.6, desde: 3.1, hasta: 9 });
    // Un cabo con su faro, que da vueltas.
    poligono(c, "#C08F9F", [-6, 0.8, -5.2, 1.5, -3.6, 1.55, -2.7, 1.2, -2.2, 0.8], 0);
    poligono(c, PAPEL, [-4.35, 1.5, -3.95, 1.5, -4.02, 3.1, -4.28, 3.1], 0.02);
    for (const y of [1.85, 2.4]) franja(c, COLORES.rosa, -4.31, y, 0.33, 0.24);
    poligono(c, TINTA, [-4.36, 3.1, -3.94, 3.1, -3.94, 3.16, -4.36, 3.16], 0);
    bola(c, -4.15, 3.32, 0.15, COLORES.estrella, 0.02);
    poligono(c, COLORES.rosa, [-4.36, 3.46, -4.15, 3.68, -3.94, 3.46], 0.02);
    const luz = Math.cos(t * 1.1);
    c.globalAlpha = 0.35;
    poligono(c, COLORES.estrella, [-4.15, 3.34, -4.15 + luz * 5, 3.34 + 0.35, -4.15 + luz * 5, 3.34 - 0.25], 0);
    c.globalAlpha = 1;
  });
  q.capa(0.4, (c, v) => mar(c, t, v, 1.05, "#9DB4D9", "#D5DDEB", 0.5));
  q.capa(0.6, (c, v) => {
    // Un carguero amarrado, con su grúa y su humo.
    c.save();
    c.translate(-2.2 + Math.sin(t * 0.3) * 0.05, 0.62 + Math.sin(t * 1.1) * 0.025);
    for (let i = 0; i < 4; i++) {
      const u = (t * 0.22 + i / 4) % 1;
      c.globalAlpha = 0.5 * (1 - u);
      bola(c, 1.05 + u * 1.3, 1.75 + u * 1.2, 0.14 + u * 0.28, PAPEL);
    }
    c.globalAlpha = 1;
    poligono(c, COLORES.rosa, [0.92, 1.1, 1.2, 1.1, 1.2, 1.65, 0.92, 1.65], 0.03);
    franja(c, TINTA, 0.92, 1.5, 0.28, 0.15);
    poligono(c, PAPEL, [0.6, 0.5, 1.75, 0.5, 1.75, 1.1, 0.6, 1.1], 0.03);
    for (let i = 0; i < 4; i++) franja(c, COLORES.azul, 0.7 + i * 0.26, 0.76, 0.15, 0.16);
    for (const [i, color] of [COLORES.amarillo, COLORES.turquesa, COLORES.violeta, COLORES.naranja].entries()) poligono(c, mezclar(color, PAPEL, 0.25), [-2 + i * 0.62, 0.45, -1.42 + i * 0.62, 0.45, -1.42 + i * 0.62, 0.45 + (i % 2 ? 0.7 : 0.38), -2 + i * 0.62, 0.45 + (i % 2 ? 0.7 : 0.38)], 0.025);
    poligono(c, "#46558F", [-2.5, 0.5, 2.3, 0.5, 1.95, -0.3, -2.1, -0.3], 0.035);
    franja(c, COLORES.rosa, -2.18, -0.18, 4.2, 0.14);
    c.restore();
    mar(c, t, v, 0.52, "#8CA6D4", "#CBD6EC", 0.7);
    // Boyas.
    for (const x of [1.9, 5.4]) {
      const y = 0.42 + Math.sin(t * 1.6 + x) * 0.04;
      poligono(c, COLORES.naranja, [x - 0.12, y, x + 0.12, y, x + 0.05, y + 0.34, x - 0.05, y + 0.34], 0.025);
      bola(c, x, y + 0.4, 0.05, COLORES.estrella, 0.02);
    }
  });
  q.capa(0.8, (c, v) => mar(c, t, v, -0.1, "#7E9BD0", "#B9CBEA", 0.85));
}
/** El muelle de madera, con sus pilotes, su farol y lo que se deja en los puertos. */
function muelle(c: C): void {
  for (let x = -5.6; x < 2.1; x += 1.25) {
    franja(c, oscurecer(COLORES.naranja, 0.62), x, -3, 0.2, 2.9);
    franja(c, TINTA, x + 0.15, -3, 0.05, 2.9, 0.5);
  }
  poligono(c, oscurecer(COLORES.naranja, 0.35), [-6.2, -0.3, 2.15, -0.3, 2.15, -0.05, -6.2, -0.05]);
  poligono(c, "#E8935A", [-6.2, -0.12, 2.2, -0.12, 2.2, 0.02, -6.2, 0.02]);
  c.beginPath();
  for (let x = -5.9; x < 2.1; x += 0.42) {
    c.moveTo(x, -0.1);
    c.lineTo(x, 0);
  }
  linea(c, 0.02, oscurecer("#E8935A", 0.4));
  // Neumáticos de defensa.
  for (const x of [-1.9, 0.6]) {
    cabo(c, [[x, -0.1], [x, -0.3]], 0.03);
    bola(c, x, -0.5, 0.21, TINTA);
    bola(c, x, -0.5, 0.1, "#7E9BD0");
  }
  // Un farol con su cartel, cajones de pescado y una maroma.
  franja(c, TINTA, -2.72, 0, 0.09, 2.6);
  cabo(c, [[-2.68, 2.55], [-2.4, 2.85], [-2.15, 2.6]], 0.06);
  bola(c, -2.15, 2.42, 0.15, COLORES.estrella, 0.03, 0.18);
  for (const [x, y, color] of [[-4.1, 0, COLORES.verde], [-3.45, 0, COLORES.azul], [-3.8, 0.42, COLORES.naranja]] as const) {
    const tono = mezclar(color, PAPEL, 0.35);
    poligono(c, tono, [x - 0.3, y, x + 0.3, y, x + 0.3, y + 0.4, x - 0.3, y + 0.4], 0.03);
    for (const dy of [0.13, 0.27]) franja(c, oscurecer(tono, 0.3), x - 0.28, y + dy, 0.56, 0.025);
  }
  for (const [y, r] of [[0.05, 0.3], [0.13, 0.26], [0.2, 0.2]] as const) {
    bola(c, -2.1, y, r, SOGA, 0.025, 0.06);
  }
}
/** La plaza del tranvía, al otro lado del agua: el tope de la vía y la marquesina. */
function plaza(c: C, v: Vista): void {
  const x = 5.2;
  if (v.der < x) return;
  poligono(c, oscurecer(COLORES.piedra, 0.28), [x, -3, v.der + 1, -3, v.der + 1, -0.7, x, -0.7]);
  c.beginPath();
  for (let i = 0; x + 0.7 * i < v.der; i++) {
    c.moveTo(x + 0.7 * i, -0.72);
    c.lineTo(x + 0.7 * i, -0.95);
  }
  linea(c, 0.02, oscurecer(COLORES.piedra, 0.45));
  poligono(c, COLORES.piedra, [x - 0.06, -0.72, v.der + 1, -0.72, v.der + 1, 0.12, x + 0.1, 0.12]);
  for (const y of [-0.42, -0.62]) franja(c, TINTA, x + 1, y, v.der - x, 0.05);
  poligono(c, COLORES.rosa, [x + 0.75, -0.65, x + 0.95, -0.65, x + 0.95, 0.1, x + 0.75, 0.1], 0.03);
  for (const y of [-0.45, -0.15]) franja(c, PAPEL, x + 0.76, y, 0.18, 0.13);
  // Marquesina, banco y bolardos.
  for (const px of [11.6, 13.7]) franja(c, TINTA, px, 0.1, 0.08, 2.5);
  poligono(c, COLORES.turquesa, [11.2, 2.55, 14.2, 2.55, 14, 2.85, 11.4, 2.85]);
  poligono(c, SOGA, [12, 0.45, 13.3, 0.45, 13.3, 0.56, 12, 0.56], 0.03);
  for (const px of [12.15, 13.05]) franja(c, TINTA, px, 0.1, 0.06, 0.36);
  bola(c, 11.65, 3.2, 0.27, COLORES.amarillo, 0.04);
  franja(c, TINTA, 11.52, 3.12, 0.26, 0.14);
  repite({ ...v, izq: Math.max(v.izq, 15) }, 3.4, 0, (px) => {
    franja(c, oscurecer(COLORES.naranja, 0.45), px - 0.07, 0.1, 0.14, 1.1);
    bola(c, px, 1.75, 0.66, COLORES.verde, 0.035, 0.78);
    bola(c, px - 0.2, 1.95, 0.25, mezclar(COLORES.verde, PAPEL, 0.3));
  });
}
const cable = (c: C, v: Vista, y: number, desde: number): void => franja(c, TINTA, Math.max(v.izq, desde), y, Math.max(0, v.der - Math.max(v.izq, desde)), 0.03);

/** De la torre al tranvía: al muelle, a la barca, a la plaza y arriba. */
const alTranvia = (desde: number, piso: number, asiento: number): Parada[] => [
  [desde, TORRE_X, piso],
  [desde + 0.4, 1.8, 0, 0.35],
  [desde + 0.85, 1.85, 0],
  [desde + 1.3, BARCA_X, -0.42, 0.9],
  [desde + 1.45, BARCA_X, -0.42],
  [desde + 1.9, 5.7, 0, 0.8],
  [desde + 2.6, PARADA_X - 1.9 + asiento * 1.08, 0],
  [desde + 3, PARADA_X - 1.62 + asiento * 1.08, 0.37, 0.75],
];
const BARCAZOS = [22.675, 22.9875, 23.3, 23.6125];

const puerto: Escena = {
  dura: 30,
  tomas: [
    [0, 1.42, 0.3, 1.9], [1.3, 1.4, 0.34, 2.1], [2.9, 1.3, 1.15, 4.2], [4.5, 1, 1.75, 8.2], [5.3, 1.7, 1.9, 7.6], [6.25, 1.6, 0.75, 3.9], [7.5, 1.8, 0.6, 3.4], [8.7, 2, 0.4, 3.9], [9.5, 2.7, -0.4, 5],
    [11.2, 3.3, -0.4, 4.7], [12.4, 1.7, 0.5, 6.4], [13.7, 1.35, 1.2, 5.6], [14.35, 1.4, 1.15, 3], [15.1, 1.9, 0.65, 8], [16.25, 1.5, 1.6, 7.2], [17.5, 1.25, 2.7, 3.6], [19, 1.2, 2.88, 2.2], [19.7, 1.7, 2.9, 2.8],
    [21.3, 9.2, 2.8, 9.6], [22.4, 6.2, 1.5, 9], [23.7, 7, 1.3, 7.6], [25.4, 9.1, 1.25, 6.4], [26.4, 9.9, 1.4, 6.6], [28.2, 14.6, 2.7, 8.8], [30, 19.1, 4.5, 5.6],
  ],
  golpes: [[6.25, 0.7], [9.375, 0.8], [12.5, 0.35], [13.125, 0.3], [13.75, 0.3], [16.25, 0.4]],
  foco: (t) => (t < 9 ? [1.46, 0.22] : [curva(t, GAVIOTA_PUERTO)[0]! + 0.3, curva(t, GAVIOTA_PUERTO)[1]! + 0.4]),
  quietas: [[0, 3.8], [5, 7.2], [10, 16.8], [18, 19], [21, 25.9]],
  pintar(q, t) {
    fondoPuerto(q, t);
    // La plaza y el muelle.
    q.capa(1, (c, v) => {
      plaza(c, v);
      cable(c, v, 3.7, 6.2);
      franja(c, TINTA, 6.1, 0.1, 0.1, 3.65);
      muelle(c);
      // El pilote donde se posa la gaviota.
      poligono(c, oscurecer(COLORES.naranja, 0.5), [3.72, -3, 3.98, -3, 3.98, 0.3, 3.72, 0.3]);
      franja(c, PAPEL, 3.72, 0.12, 0.26, 0.18);
      // La barca.
      c.save();
      c.translate(BARCA_X, -0.98 + Math.sin(t * 1.5) * 0.04 - golpe(t, ...BARCAZOS) * 0.5);
      c.rotate(Math.sin(t * 1.2) * 0.03 + golpe(t, ...BARCAZOS) * 0.35);
      poligono(c, oscurecer(COLORES.turquesa, 0.35), [-0.62, 0.42, 0.62, 0.42, 0.56, 0.56, -0.56, 0.56], 0.03);
      poligono(c, COLORES.turquesa, [-0.85, 0.52, 0.95, 0.52, 0.62, -0.05, -0.58, -0.05], 0.04);
      franja(c, PAPEL, -0.76, 0.3, 1.58, 0.09);
      c.restore();
    });
    const [gx, gy] = curva(t, GAVIOTA_PUERTO) as [number, number];
    const robada = t > 6.25;
    const flota = t > 9.375 && t < 15.625;
    // Quién mira qué.
    const mirada = (x: number): Pose2 => (t < 3.6 ? { mira: 1 } : t < 8.8 ? { mira: Math.max(-1, Math.min(1, (gx - x) * 0.6)), alza: Math.max(-0.5, Math.min(2, (gy - 0.4) * 0.6)) } : t < 12 ? { mira: 1, alza: -1.2 } : {});
    q.capa(1, (c, v) => {
      // El tranvía llega, abre y se va.
      const llega = 1 - paso(t, 20.8, 23.75);
      const sale = Math.max(0, t - 26.25);
      const tx = PARADA_X + llega * 19 + (sale < 2 ? sale * sale * 0.9 : 3.6 + (sale - 2) * 3.6);
      const sube = (i: number) => 24.375 + ORDEN[TRANVIA[i]!] * 0.3125;
      if (t > 20) tranvia(c, t, tx, -0.35 - golpe(t, ...[0, 1, 2, 3].map(sube)) * 0.12, tx, (i) => t >= sube(i), 1, t > 26 ? "feliz" : "bien");
      // Las amigas.
      const baile = Math.sin(t * 3.1) * 0.05 * rato(t, 13.8, 14.4, 17.5, 18.5) + 0.05 * rato(t, 14.95, 15.1, 15.5, 15.7) * Math.sin(t * 40);
      const pisos: Readonly<Record<"morada" | "amarilla" | "rosa", readonly [number, number, number]>> = { morada: [-1.55, 0.85, 12.5], amarilla: [-0.65, -0.12, 13.125], rosa: [0.18, -0.95, 13.75] };
      for (const quien of ["morada", "amarilla", "rosa"] as const) {
        const [casa, borde, monta] = pisos[quien];
        const piso = TODAS.indexOf(quien);
        const baja = 21.375 + ORDEN[quien] * 0.3125;
        const asiento = TRANVIA.indexOf(quien);
        if (t >= baja + 3) continue;
        const paradas: Parada[] = [[0, casa, 0], [9.1 + piso * 0.12, casa, 0], [10.1 + piso * 0.15, borde, 0], [monta - 0.45, borde, 0], [monta, TORRE_X + baile * piso, PISOS[piso]!, 0.9], ...alTranvia(baja, PISOS[piso]!, asiento)];
        const enTorre = t > monta && t < baja;
        actor(c, t, quien, paradas, {
          cara: t > 5.4 && t < 10 ? "susto" : t < 5 || (t > 16.25 && t < 18.4) || t > 24 ? "feliz" : t > 14.95 && t < 15.625 ? "miedo" : "bien",
          ...mirada(casa),
          ...(enTorre ? { mira: t < 16 ? 1 : t < 19.4 ? 0.2 : 1, alza: quien === "rosa" || t < 16 ? 0 : 0.8, giro: baile * piso * 0.4, aplasta: golpe(t, monta + 0.625, 16.25) * 0.5 } : {}),
          ...(quien === "amarilla" ? { lazo: 1 - rato(t, 14.05, 14.65, 16.6, 17.2) } : {}),
        }, t > 9 && t < baja ? undefined : 0);
      }
      // La turquesa.
      const pasos: Parada[] = [[0, 1.2, 0], [6.25, 1.2, 0], [7.4, 1.62, 0], [8.7, 1.72, 0], [9.375, CAE_X, -2, 1.4], [15.625, CAE_X, -1.1], [16.25, TORRE_X + baile * 3, PISOS[3], 1.3], ...alTranvia(21.375, PISOS[3], 2)];
      // El lazo de la amarilla se desata y hace de cuerda.
      const lanza = paso(t, 14.65, 15);
      if (t > 14.05 && t < 16.7) {
        const [ax, ay] = [TORRE_X + 0.3, PISOS[1] + 0.62];
        const recoge = paso(t, 16.25, 16.7);
        const volando = andar(t, pasos);
        const [bx, by] = t < 14.65 ? [ax + 0.35 * paso(t, 14.05, 14.6), ay - 0.5 * paso(t, 14.05, 14.6)] : t < 15.625 ? [mezcla(ax + 0.35, CAE_X - 0.3, lanza), mezcla(ay - 0.5, -0.75, lanza) + Math.sin(lanza * Math.PI) * 1.1] : t < 16.25 ? [volando.x - 0.3 * (1 - recoge), volando.y + 0.3] : [mezcla(TORRE_X, ax, recoge), mezcla(PISOS[3] + 0.3, ay, recoge)];
        const tensa = t > 15;
        cabo(c, [[ax, ay], [mezcla(ax, bx, 0.5), mezcla(ay, by, 0.5) + (tensa ? 0.02 : 0.5 * lanza - 0.2)], [bx, by]], 0.13);
        cabo(c, [[ax, ay], [mezcla(ax, bx, 0.5), mezcla(ay, by, 0.5) + (tensa ? 0.02 : 0.5 * lanza - 0.2)], [bx, by]], 0.08, COLORES.rosa);
      }
      if (flota) {
        const sale2 = paso(t, 9.9, 10.35);
        const tira = rato(t, 14.95, 15.2, 15.5, 15.625);
        if (t > 9.9) caja(c, t, "turquesa", CAE_X - tira * 0.08, -2.1 + sale2 * 0.86 + Math.sin(t * 1.9) * 0.06 + tira * 0.1, { giro: Math.sin(t * 1.4) * 0.12 + tira * 0.12, cara: t < 11 ? "susto" : t > 14.6 ? "susto" : "triste", mira: t < 12 ? 1 : -1, alza: 1.4 });
        // Un hilo de agua que le cae y burbujas de cuando estaba abajo.
        for (let i = 0; i < 6; i++) {
          const u = entre(t, 9.5 + i * 0.1, 10.1 + i * 0.1);
          if (u > 0 && u < 1) bola(c, CAE_X - 0.4 + suerte(i) * 0.8, -1.5 + u * 0.62, 0.05 + 0.04 * suerte(i + 4), NIEVE, 0.015);
        }
      } else if (t < 24.375) {
        const borde = rato(t, 7.4, 7.8, 8.5, 8.75);
        const mira = t < 3.4 ? 0.7 : t < 6.25 ? 1 : t < 9 ? 1 : t < 19.3 ? 0.9 : 1;
        actor(c, t, "turquesa", pasos, {
          cara: t < 4.9 ? "feliz" : t < 6.25 || (t > 7.4 && t < 9.5) ? "susto" : t < 7.4 ? "miedo" : t < 16.25 ? "susto" : t < 18.1 ? "feliz" : t < 19.5 ? "triste" : "bien",
          mira, alza: t < 3.6 ? -0.8 : t < 6.2 ? 1.6 : t > 18.1 && t < 19.4 ? -1 : t > 19.4 && t < 21.4 ? 0.9 : 0,
          giro: robada && t < 7.4 ? Math.sin(t * 34) * 0.04 - 0.1 : borde * (Math.sin((t - 7.4) * 9) * 0.22 - 0.1) + (t > 8.75 && t < 9.4 ? -(t - 8.75) * 2.4 : 0) + (t > 16.9 && t < 17.5 ? Math.sin(t * 46) * 0.12 : 0) + baile,
          lleva: t < 7.4 && !robada ? "casa" : null, humo: 0.8 + 0.2 * Math.sin(t * 4),
        }, t < 8.75 || t > 21.7 ? 0 : undefined);
      }
      // Su casa, tal como la imagina.
      piensa(c, 1.95, 2.15, 0.82 * rato(t, 2.1, 2.7, 4.3, 4.7), 1, () => {
        c.scale(1.35, 1.35);
        casita(c, 0.8 + 0.2 * Math.sin(t * 4));
      });
      if (t < 5) corazones(c, t, 2.7, 1.95, 3, 3);
      for (const [en, x, y, n] of [[16.9, TORRE_X - 0.3, PISOS[3] + 0.5, 9], [17.15, TORRE_X + 0.3, PISOS[3] + 0.5, 9]] as const) trozos(c, t, en, x, y, COLORES.tarde, n, 0.7);
      trozos(c, t, 7.4, 1.95, 0.4, NIEVE, 7, 0.45);
      // La gaviota.
      const posada = t > 10.2 && t < 13;
      gaviota(c, t, gx, gy + (posada ? golpe(t, 10.2) * -0.3 : 0), {
        mira: t < 7.5 || (t > 9 && t < 13) ? -1 : 1, posada, lleva: robada ? "casa" : null, planea: Math.max(rato(t, 3.4, 3.8, 5, 5.4), rato(t, 5.5, 5.7, 6.1, 6.2)),
        giro: t > 5.4 && t < 6.25 ? 0.55 : robada && t < 7.4 ? -0.35 + Math.sin(t * 30) * 0.06 : posada && t > 10.5 && t < 12 ? 0.18 * Math.abs(Math.sin((t - 10.5) * 9)) : 0,
        canta: (t > 4 && t < 4.8) || (t > 10.5 && t < 12) || (t > 20.2 && t < 21) || (t > 28 && t < 28.8),
      });
      // El agua de delante.
      c.globalAlpha = 0.86;
      mar(c, t, v, AGUA_Y, "#6F90CB", "#C9D8F2");
      c.globalAlpha = 1;
      trozos(c, t, 9.375, CAE_X, AGUA_Y, NIEVE, 15, 1.25);
      trozos(c, t, 9.42, CAE_X, AGUA_Y, COLORES.tarde, 11, 0.8);
      trozos(c, t, 15.625, CAE_X, AGUA_Y, COLORES.tarde, 13);
      for (const en of [9.4, 9.8, 15.65]) {
        const u = entre(t, en, en + 1.4);
        if (u <= 0 || u >= 1) continue;
        c.beginPath();
        c.ellipse(CAE_X, AGUA_Y - 0.12, 0.3 + u * 1.5, 0.05 + u * 0.13, 0, 0, Math.PI * 2);
        c.globalAlpha = 1 - u;
        linea(c, 0.035, NIEVE);
        c.globalAlpha = 1;
      }
    });
    // Muy cerca de la cámara, a contraluz.
    q.capa(1.7, (c, v) => {
      mar(c, t, v, -4, "#587ABD", "#A9C0E8", 1.5);
      for (const x of [-3.4, 8.2]) {
        poligono(c, "#3A3560", [x - 0.3, v.abajo - 1, x + 0.3, v.abajo - 1, x + 0.26, -1.6, x - 0.26, -1.6], 0);
        bola(c, x, -1.6, 0.36, "#3A3560", 0, 0.14);
        cabo(c, [[x, -1.95], [x + 2, -3.2], [x + 5, -2.4]], 0.12, "#3A3560");
      }
    });
    q.luz(-0.9, 2.7, 9, "#FFB46B", 0.28);
  },
};
type Pose2 = { mira?: number; alza?: number };
/** En qué orden suben al tranvía. */
const ORDEN: Readonly<Record<Quien, number>> = { turquesa: 0, rosa: 1, amarilla: 2, morada: 3 };
const GAVIOTA_PUERTO: readonly (readonly number[])[] = [
  [3.2, 6.6, 5.4], [4.5, 4, 4.7], [5.2, 3.2, 4.2], [5.7, 2.8, 2.7], [6.25, 2.22, 0.02], [7.4, 2.62, 0.3], [8.2, 3.4, 1.5], [9.2, 4.6, 1.9], [10.2, 3.85, 0.3], [13, 3.85, 0.3], [14.2, 5.4, 2.2], [17, 8, 3.6], [20.5, 10, 4.1], [24, 13, 4], [27, 16, 4], [30, 19.4, 4.3],
];

// ── Ciudad ────────────────────────────────────────────────────────────────
/** El portal, la escalera de cristal y la azotea, a `TECHO` metros. */
const CASA_X = 18.6;
const TECHO = 9;
const TRAMOS = 8;
const PARA_X = 17;
const TORRE_CIUDAD = 23.35;
const ANTENA_X = 24.8;
const NORAY_X = 26.15;
const GLOBO_X = 27.9;
/** Metros andados por el tranvía: frena entre 4,4 y 5,6. */
const rodado = (t: number) => (t < 4.4 ? t * 3.4 : 14.96 + 3.4 * ((Math.min(t, 5.6) - 4.4) - (Math.min(t, 5.6) - 4.4) ** 2 / 2.4));
/** Lo que ha subido el globo desde que se suelta. */
const subida = (t: number) => (t < 25.6 ? Math.max(0, t - 24.375) ** 2 * 0.36 : 0.54 + (t - 25.6) * 0.88 + (t - 25.6) ** 2 * 0.28);
const globoCiudad = (t: number): [number, number] => [GLOBO_X + subida(t) * 0.12, TECHO + 0.38 + Math.sin(t * 1.3) * 0.04 + subida(t)];

function fondoCiudad(q: Cuadro, t: number): void {
  const tarde = paso(t, 0, 30);
  q.cielo(mezclar("#FFD3B8", "#FF9F8A", tarde), mezclar("#F9C9CB", "#F2A6B8", tarde), mezclar("#C6CFE8", "#A9A0DC", tarde));
  sol(q, 2.4, 3.6 - tarde * 0.9, 1.05, "#FF7F6B", "#FFD27A");
  cumulos(q, t, 0.1, 5.2, 0.7, "#FFE9E0", "#EDB4BE", 4.5);
  q.capa(0.14, (c, v) => edificios(c, v, { cada: 0.8, min: 0.8, max: 3, base: 1, color: "#D9AFCB", luz: "#FFF3C4", encendidas: 0.15 }));
  q.velo("#FFD9C9", 0.25);
  q.capa(0.3, (c, v) => {
    edificios(c, v, { cada: 1.25, min: 1.2, max: 4.6, base: 0.6, color: "#A988C9", luz: "#FFE9A8", encendidas: 0.35 + tarde * 0.25 });
    bandada(c, t, 1, 6.6, 0.5, 5);
  });
  q.capa(0.55, (c, v) => edificios(c, v, { cada: 2.1, min: 1.8, max: 4.7, base: 0.2, color: "#7F6BBB", luz: COLORES.amarillo, encendidas: 0.4 + tarde * 0.2, borde: 0.025 }));
}
/** La calle: tiendas con toldo, farolas, árboles, ropa tendida y las vías. */
function calle(c: C, t: number, v: Vista): void {
  if (v.abajo > 4.5) return;
  const colores = [COLORES.turquesa, COLORES.naranja, COLORES.verde, COLORES.rosa, COLORES.azul];
  repite({ ...v, der: Math.min(v.der, CASA_X - 3.5) }, 4.6, 0, (x, i) => {
    const n = giraEn(i, 5);
    const pared = mezclar(["#E9B08E", "#E8C98F", "#C9B5DD", "#EBA7A7", "#B9CFC4"][n]!, PAPEL, 0.25);
    const alto = 4.3 + suerte(i) * 1.6;
    poligono(c, pared, [x, 0.1, x + 4.5, 0.1, x + 4.5, alto, x, alto], 0.03);
    franja(c, oscurecer(pared, 0.2), x - 0.06, alto - 0.12, 4.62, 0.22);
    // Escaparate, toldo a rayas y puerta.
    poligono(c, "#FFF0C2", [x + 0.4, 0.45, x + 2.6, 0.45, x + 2.6, 1.75, x + 0.4, 1.75], 0.03);
    franja(c, NIEVE, x + 0.6, 0.55, 0.18, 1.1, 0.5);
    for (let j = 0; j < 3; j++) bola(c, x + 0.8 + j * 0.65, 0.68, 0.2, mezclar(colores[(n + j) % 5]!, PAPEL, 0.2), 0.025);
    for (let j = 0; j < 6; j++) poligono(c, j % 2 ? PAPEL : colores[n]!, [x + 0.28 + j * 0.41, 2.25, x + 0.69 + j * 0.41, 2.25, x + 0.66 + j * 0.44, 1.7, x + 0.2 + j * 0.44, 1.7], 0.02);
    poligono(c, oscurecer(colores[(n + 2) % 5]!, 0.2), [x + 3.1, 0.1, x + 4, 0.1, x + 4, 1.85, x + 3.1, 1.85], 0.03);
    bola(c, x + 3.85, 0.95, 0.04, COLORES.amarillo);
    // Ventanas con contraventanas, y alguna con flores.
    for (let j = 0; j < 3; j++) {
      const px = x + 0.55 + j * 1.35;
      poligono(c, suerte(i * 5 + j) > 0.5 ? "#FFE9A8" : "#8E9CC9", [px, 2.85, px + 0.7, 2.85, px + 0.7, 3.8, px, 3.8], 0.025);
      for (const dx of [-0.2, 0.72]) franja(c, colores[(n + 1) % 5]!, px + dx, 2.85, 0.18, 0.95);
      if (suerte(i * 3 + j) > 0.45) {
        franja(c, SOGA, px - 0.08, 2.72, 0.86, 0.14);
        for (let m = 0; m < 4; m++) bola(c, px + 0.05 + m * 0.2, 2.92, 0.09, m % 2 ? COLORES.rosa : COLORES.verde);
      }
    }
  });
  // La acera y la calzada.
  franja(c, mezclar(COLORES.piedra, "#8D7FB0", 0.35), v.izq, v.abajo - 1, v.der - v.izq, 1.12 - v.abajo);
  franja(c, COLORES.piedra, v.izq, -0.14, v.der - v.izq, 0.28);
  franja(c, TINTA, v.izq, -0.17, v.der - v.izq, 0.03);
  repite(v, 1.4, 0, (x) => franja(c, oscurecer(COLORES.piedra, 0.25), x, -0.12, 0.02, 0.24));
  for (const y of [-0.42, -0.62]) franja(c, TINTA, v.izq, y, v.der - v.izq, 0.05);
  repite(v, 1.9, 0, (x) => franja(c, PAPEL, x, -1.35, 0.9, 0.1, 0.8));
  repite(v, 5.2, 1, (x, i) => {
    if (x > CASA_X - 2 && x < CASA_X + 11) return;
    if (i % 2) {
      franja(c, TINTA, x - 0.05, 0.1, 0.1, 3.1);
      cabo(c, [[x, 3.1], [x + 0.2, 3.5], [x + 0.6, 3.35]], 0.06);
      bola(c, x + 0.62, 3.2, 0.16, COLORES.estrella, 0.03);
    } else {
      franja(c, oscurecer(COLORES.naranja, 0.5), x - 0.08, 0.1, 0.16, 1.4);
      const mece = Math.sin(t * 1.1 + i) * 0.05;
      bola(c, x + mece, 2.1, 0.75, COLORES.verde, 0.035, 0.85);
      bola(c, x - 0.25 + mece, 2.4, 0.26, mezclar(COLORES.verde, PAPEL, 0.3));
    }
  });
  cable(c, v, 3.7, v.izq);
}
/** El edificio de la gaviota: el portal, la escalera a la vista y, arriba, la azotea. */
function edificio(c: C, t: number): void {
  const [x, ancho] = [CASA_X, 12.2];
  const pared = "#E08B78";
  poligono(c, pared, [x, 0.1, x + ancho, 0.1, x + ancho, TECHO, x, TECHO], 0.045);
  franja(c, oscurecer(pared, 0.18), x + ancho - 1, 0.1, 1, TECHO - 0.1);
  c.beginPath();
  for (let y = 0.5, i = 0; y < TECHO - 0.3; y += 0.32, i++) for (let j = 0; j < 9; j++) {
    const px = x + 0.3 + j * 1.35 + (i % 2) * 0.6;
    if (suerte(i * 13 + j) < 0.4) {
      c.moveTo(px, y);
      c.lineTo(px + 0.36, y);
    }
  }
  linea(c, 0.03, oscurecer(pared, 0.22));
  // Vecinas asomadas: un gato, una planta, una lámpara.
  for (let fila = 0; fila < 4; fila++) for (let j = 0; j < 3; j++) {
    const [px, py] = [x + 6.2 + j * 1.85, 1.35 + fila * 1.95];
    const viva = (fila + j) % 3 !== 1;
    poligono(c, viva ? "#FFE3A0" : "#7C83BD", [px, py, px + 1.05, py, px + 1.05, py + 1.2, px, py + 1.2], 0.035);
    if (viva) {
      if (j === 0) {
        poligono(c, TINTA, [px + 0.3, py, px + 0.34, py + 0.42, px + 0.4, py + 0.56, px + 0.48, py + 0.44, px + 0.58, py + 0.44, px + 0.66, py + 0.56, px + 0.72, py + 0.42, px + 0.76, py], 0);
        for (const ox of [0.44, 0.61]) bola(c, px + ox, py + 0.33, 0.035, COLORES.estrella);
        cabo(c, [[px + 0.76, py + 0.05], [px + 1, py + 0.1], [px + 0.95, py + 0.35 + Math.sin(t * 3 + fila) * 0.08]], 0.06);
      } else if (j === 1) {
        poligono(c, COLORES.naranja, [px + 0.35, py, px + 0.7, py, px + 0.76, py + 0.28, px + 0.29, py + 0.28], 0.02);
        for (const a of [-0.5, 0, 0.5]) cabo(c, [[px + 0.52, py + 0.28], [px + 0.52 + a * 0.3, py + 0.65], [px + 0.52 + a * 0.75, py + 0.75]], 0.07, COLORES.verde);
      } else {
        franja(c, TINTA, px + 0.5, py + 0.72, 0.03, 0.48);
        poligono(c, COLORES.rosa, [px + 0.25, py + 0.5, px + 0.78, py + 0.5, px + 0.65, py + 0.75, px + 0.38, py + 0.75], 0.02);
      }
    }
    franja(c, PAPEL, px + 0.5, py, 0.05, 1.2);
    franja(c, PAPEL, px - 0.1, py - 0.12, 1.25, 0.14);
  }
  // La escalera de cristal.
  const [ex, ew] = [x + 1.3, 3.9];
  poligono(c, "#FFD98C", [ex, 0.1, ex + ew, 0.1, ex + ew, TECHO - 0.35, ex, TECHO - 0.35], 0.045);
  for (let i = 0; i < TRAMOS; i++) {
    const [a, b] = i % 2 ? [ex + ew - 0.3, ex + 0.3] : [ex + 0.3, ex + ew - 0.3];
    const y = 0.15 + i * PELDANO;
    cabo(c, [[a, y], [b, y + PELDANO]], 0.13, "#C9895A");
    cabo(c, [[a, y + 0.5], [b, y + PELDANO + 0.5]], 0.03, "#A06A48");
  }
}
const PELDANO = (TECHO - 1.2) / TRAMOS;
/** Por delante de quien sube: los barrotes del cristal y el portal. */
function cristales(c: C): void {
  const [ex, ew] = [CASA_X + 1.3, 3.9];
  for (let y = 0.1; y < TECHO - 0.4; y += 1.72) franja(c, TINTA, ex, y, ew, 0.05);
  for (let j = 0; j <= 3; j++) franja(c, TINTA, ex + (j * ew) / 3 - 0.02, 0.1, 0.05, TECHO - 0.45);
  c.globalAlpha = 0.18;
  poligono(c, NIEVE, [ex + 0.3, 0.1, ex + 1, 0.1, ex + 2.9, TECHO - 0.35, ex + 2.2, TECHO - 0.35], 0);
  c.globalAlpha = 1;
}
/** La azotea: la caseta, el depósito, la ropa tendida y la antena. */
function azotea(c: C, t: number): void {
  const x = CASA_X;
  for (const [px, alto, color] of [[x + 0.4, 1.1, "#C9786C"], [x + 11, 0.85, "#C9786C"]] as const) poligono(c, color, [px, TECHO, px + 0.6, TECHO, px + 0.6, TECHO + alto, px, TECHO + alto]);
  // Ropa que se mueve con el aire.
  for (const px of [x + 9.95, x + 11.9]) franja(c, TINTA, px, TECHO, 0.06, 1.6);
  cabo(c, [[x + 9.98, TECHO + 1.55], [x + 10.9, TECHO + 1.35], [x + 11.93, TECHO + 1.55]], 0.025);
  for (const [i, color] of [COLORES.azul, COLORES.amarillo, PAPEL].entries()) {
    const px = x + 10.15 + i * 0.58;
    const d = Math.sin(t * 2.6 + i) * 0.08;
    poligono(c, color, [px, TECHO + 1.43, px + 0.45, TECHO + 1.42, px + 0.45 + d, TECHO + 0.8, px + d, TECHO + 0.82], 0.025);
  }
  poligono(c, COLORES.piedra, [x - 0.2, TECHO - 0.1, x + 12.4, TECHO - 0.1, x + 12.4, TECHO + 0.02, x - 0.2, TECHO + 0.02]);
  poligono(c, "#B79BD6", [x + 1.6, TECHO, x + 3.6, TECHO, x + 3.6, TECHO + 1.75, x + 1.6, TECHO + 1.75]);
  poligono(c, COLORES.piedra, [x + 1.45, TECHO + 1.75, x + 3.75, TECHO + 1.75, x + 3.75, TECHO + 1.92, x + 1.45, TECHO + 1.92]);
  // La puerta se abre de golpe.
  const abre = paso(t, 11.1, 11.3);
  poligono(c, "#4C3F78", [x + 2.05, TECHO, x + 3.15, TECHO, x + 3.15, TECHO + 1.4, x + 2.05, TECHO + 1.4]);
  poligono(c, COLORES.amarillo, [x + 3.15, TECHO, x + 3.15 - 1.1 * (1 - abre * 1.35), TECHO - 0.06 * abre, x + 3.15 - 1.1 * (1 - abre * 1.35), TECHO + 1.4 + 0.05 * abre, x + 3.15, TECHO + 1.4]);
  const tiembla = Math.sin(t * 40) * golpe(t, 16.25) * 0.12;
  c.beginPath();
  c.moveTo(ANTENA_X, TECHO);
  c.lineTo(ANTENA_X + tiembla, TECHO + 3.1);
  for (const [y, a] of [[2.75, 0.3], [2.4, 0.42], [2.05, 0.3]] as const) {
    c.moveTo(ANTENA_X - a + tiembla, TECHO + y);
    c.lineTo(ANTENA_X + a + tiembla, TECHO + y);
  }
  linea(c, 0.07);
}
/** Por dónde sube quien ha entrado en el portal en `entra`. */
function escalera(entra: number, sale: number): Parada[] {
  const [a, b] = [CASA_X + 1.75, CASA_X + 4.75];
  const cada = (sale - entra) / TRAMOS;
  return Array.from({ length: TRAMOS + 1 }, (_, i) => [entra + i * cada, i % 2 ? b : a, 0.2 + i * PELDANO] as const);
}

const GAVIOTA_CIUDAD: readonly (readonly number[])[] = [
  [0, 2.4, 3.9], [2.2, 10, 4], [3.6, 15.2, 3.3], [4.8, 18.4, 4.4], [6, 20, 7.6], [7.4, 22.6, 11.4], [8.6, ANTENA_X, TECHO + 3.1], [16.25, ANTENA_X, TECHO + 3.1], [17, 25.7, TECHO + 4.4], [18.4, 24.6, TECHO + 6.6], [20, 22.4, TECHO + 8.6],
];
const VUELTAS = [22.5, 23.125, 23.75];

const ciudad: Escena = {
  dura: 30,
  tomas: [
    [0, 2.7, 4.2, 5.6], [1.6, 5.8, 2.6, 8.8], [2.7, 9.3, 1.1, 5.4], [3.8, 13.2, 1.5, 6], [5.2, 17.6, 2.1, 8.2], [6.6, 19.4, 1.5, 7.2], [7.5, 21.4, 1.4, 6.6], [10.6, 21.9, 7.4, 7], [11.6, 22.6, 10.3, 7.4], [12.6, 24, 10.6, 7.8],
    [14.2, 24.2, 11, 7.6], [15.2, 24.05, 12, 4.4], [16.1, 24, 12.25, 3.2], [16.6, 24.2, 11.7, 5], [17.5, 25.6, 10.2, 7.4], [19, 26, 11.7, 9.2], [20.3, 26.6, 10.6, 7], [21.7, 27.2, 10.4, 6.2], [22.5, 26.15, 9.4, 2.1], [24, 26.2, 9.42, 1.9],
    [24.9, 27, 10.6, 6], [26, 28, 11.8, 8.4], [28, 28.3, 15.6, 11], [30, 28.7, 21, 9],
  ],
  golpes: [[5.6, 0.3], [11.25, 0.6], [12.5, 0.3], [13.125, 0.3], [13.75, 0.3], [14.375, 0.3], [17.5, 0.7], [24.1, 0.5]],
  foco: (t) => (t < 9 ? [curva(t, GAVIOTA_CIUDAD)[0]! + 0.3, curva(t, GAVIOTA_CIUDAD)[1]! + 0.4] : [globoCiudad(t)[0], globoCiudad(t)[1] + 1.2]),
  quietas: [[0, 3], [6, 9], [11, 15.9], [18, 23.4], [25, 27.4]],
  pintar(q, t) {
    fondoCiudad(q, t);
    const [gx, gy] = curva(t, GAVIOTA_CIUDAD) as [number, number];
    const fuera = 1 - 0.75 * paso(t, 17, 20);
    const [bx, by] = globoCiudad(t);
    const e = 0.85;
    q.capa(1, (c, v) => {
      calle(c, t, v);
      if (v.der > CASA_X - 1) {
        edificio(c, t);
        // Suben corriendo: se las ve por el cristal.
        for (const [i, quien] of TODAS.entries()) {
          const entra = 7.35 + (3 - i) * 0.17;
          if (t > entra && t < entra + 3.6) actor(c, t, quien, escalera(entra, entra + 3.6), { escala: 0.62 });
        }
        cristales(c);
        azotea(c, t);
      }
    });
    // La gaviota se esconde entre las nubes.
    if (t > 17) q.capa(1, (c) => {
      gaviota(c, t, gx, gy, { lleva: "casa", escala: fuera, mira: -1, canta: t < 18.4 });
      nube(c, 22.2, TECHO + 8.9, 1.25, "#FFE9E0", "#EDB4BE");
      nube(c, 24, TECHO + 9.4, 0.9, "#FFE9E0", "#EDB4BE");
    });
    q.capa(1, (c) => {
      // El tranvía, su frenazo y las cuatro que bajan.
      const x = rodado(t);
      const frena = rato(t, 4.4, 4.7, 5.4, 5.7);
      const bajan = (i: number) => 6.1 + (3 - i) * 0.14;
      if (t < 12) tranvia(c, t, x, -0.35, x, (i) => t < bajan(i), 1, t < 4.4 ? "feliz" : "bien");
      if (t > 4.5 && t < 6) for (const px of [-1.5, 1.5]) trozos(c, t, 4.6, x + px, -0.6, COLORES.amarillo, 5, 0.4 * frena + 0.1);
      for (const [i, quien] of TRANVIA.entries()) {
        const de = PARA_X - 1.62 + i * 1.08;
        const llega = 7.35 + (3 - TODAS.indexOf(quien)) * 0.17;
        if (t >= bajan(i) && t < llega) actor(c, t, quien, [[bajan(i), de, 0.37], [bajan(i) + 0.42, de + 0.5, 0, 0.6], [llega, CASA_X + 1.75, 0.2]], { escala: 1 - 0.38 * paso(t, llega - 0.5, llega) }, 0);
      }
    });
    if (t <= 17) q.capa(1, (c) => gaviota(c, t, gx, gy, {
      lleva: "casa", mira: t > 8.4 ? -1 : 1, posada: t > 8.6 && t < 16.25, planea: rato(t, 1.6, 2.1, 3, 3.4), canta: (t > 3.2 && t < 4.2) || (t > 9.6 && t < 10.4) || t > 16.25,
      giro: t < 5.6 ? 0.3 * rato(t, 3.8, 4.8, 5.4, 6) : t > 16.25 ? 0.25 : golpe(t, 15.9) * 0.8,
    }));
    q.capa(1, (c) => {
      if (t < 11) {
        globo(c, bx, by, e, Math.sin(t * 1.1) * 0.03, () => undefined);
        return;
      }
      // La torre: tres empujones para llegar… y por los suelos.
      const llegan = [12.5, 13.125, 13.75, 14.375];
      const cae = Math.max(0, t - 16.4);
      const baile = Math.sin(t * 3.3) * 0.05 * rato(t, 14.4, 14.9, 16.6, 17) + cae * 0.16;
      const suelos: Readonly<Record<Quien, number>> = { morada: 24.5, amarilla: GLOBO_X + 0.25, rosa: 22.6, turquesa: 23.55 };
      const montan: Readonly<Record<Quien, number>> = { morada: 21.25, rosa: 21.5625, turquesa: 21.875, amarilla: 25.625 };
      const tira = Math.max(...VUELTAS.map((en) => rato(t, en - 0.12, en + 0.03, en + 0.12, en + 0.45)));
      const cesta = (quien: Quien): [number, number] => [bx + CESTA[quien][0] * e, by + CESTA[quien][1] * e];
      const balancea = Math.sin(t * 1.1) * 0.03 + golpe(t, 17.5, 21.25, 21.5625, 21.875, 25.625) * 0.25;
      const cola = (n: number) => CASA_X + 5.9 - n * 0.02 - 0.72 * n;
      const dentro = (quien: Quien) => t >= montan[quien];
      // La turquesa se estira hasta rozar la etiqueta.
      const estira = Math.max(rato(t, 14.8, 15, 15.05, 15.2), rato(t, 15.35, 15.95, 16.2, 16.4)) * 0.3;
      if (t < 24.1) noray(c, NORAY_X, TECHO, 3 - VUELTAS.filter((en) => t > en).length + VUELTAS.reduce((suma, en) => suma + (t > en && t < en + 0.4 ? 1 - entre(t, en, en + 0.4) : 0), 0), [bx - 0.95, by + 0.1], t > 20.9 ? [[NORAY_X - 0.3, TECHO + 0.1 + tira * 0.3], [NORAY_X - 0.52 - tira * 0.2, TECHO + 0.3]] : [[NORAY_X - 0.3, TECHO + 0.04], [NORAY_X - 0.5, TECHO + 0.05]]);
      else {
        noray(c, NORAY_X, TECHO, 0, null, null);
        // La punta suelta da un latigazo y se queda colgando.
        const s = t - 24.1;
        const onda = Math.sin(s * 9) * Math.exp(-s * 1.6);
        const [ax, ay] = [bx - 0.95, by + 0.05];
        for (const [g, color] of [[0.085, TINTA], [0.055, "#D9A05B"]] as const) cabo(c, [[ax, ay], [ax - 0.35 - onda * 0.9, ay - 0.35 + onda * 0.4], [ax - 0.1 + onda * 1.1, ay - 0.8], [ax - 0.2 - onda * 0.6, ay - 1.25 + Math.abs(onda) * 0.9]], g, color);
      }
      const llama = Math.max(rato(t, 24.4, 24.5, 25.3, 25.6), rato(t, 26.3, 26.4, 27.2, 27.5));
      if (llama > 0) {
        c.globalAlpha = llama;
        for (const [r, color] of [[0.24, COLORES.naranja], [0.15, COLORES.amarillo], [0.07, NIEVE]] as const) bola(c, bx, by + 1.62 * e + r * 0.9, r * 0.75, color, 0, r * (1.7 + 0.4 * Math.sin(t * 50)));
        c.globalAlpha = 1;
      }
      const caraDe = (quien: Quien): Cara => (t > 26 ? "feliz" : t > 24.2 && t < 25.7 && quien !== "amarilla" ? "susto" : "bien");
      globo(c, bx, by, e, balancea, () => {
        for (const quien of EN_CESTA) if (dentro(quien)) pasajera(c, t, quien, { cara: caraDe(quien), mira: t < 25.7 ? -1 : quien === "morada" ? -0.6 : 1, alza: t < 25.7 ? -1 : 0.8, aplasta: golpe(t, montan[quien]) });
        // De la caída, la amarilla sale por la cesta: ¡un globo!
        if (t > 17.5 && t < 20.7) pasajera(c, t, "amarilla", { cara: t < 18.4 ? "susto" : "feliz", mira: -1, alza: t > 18.6 && t < 19.8 ? 2 : 0 }, [0.25 * paso(t, 17.5, 17.75), 0.38 - 0.73 * paso(t, 17.5, 17.72) + 0.95 * paso(t, 17.9, 18.2)]);
      });
      for (const [i, quien] of TODAS.entries()) {
        const sale = 11.3 + (3 - i) * 0.14;
        if (t < sale || dentro(quien) || (quien === "amarilla" && t > 17.5 && t < 20.7)) continue;
        const suelo = quien === "amarilla" ? 17.5 : 17.3 + i * 0.09;
        const [mx, my] = cesta(quien);
        const paradas: Parada[] = [[sale, CASA_X + 2.6, TECHO], [12, cola(i), TECHO], [llegan[i]! - 0.45, cola(i), TECHO], [llegan[i]!, TORRE_CIUDAD + baile * i, TECHO + PISOS[i]!, 0.9], [16.4 + i * 0.05, TORRE_CIUDAD + baile * i, TECHO + PISOS[i]!]];
        if (quien === "amarilla") paradas.push([suelo, GLOBO_X, TECHO + 0.7, 1.4], [20.7, GLOBO_X + 0.21, TECHO + 0.9], [21.15, NORAY_X - 0.85, TECHO, 0.9], [25.15, NORAY_X - 0.85, TECHO], [25.625, mx, my, 0.9]);
        else paradas.push([suelo, suelos[quien], TECHO, 0.5], [18.7 + i * 0.1, suelos[quien], TECHO], [20 + i * 0.06, 25.3 - [0, 0, 0.75, 1.6][i]! - 0.3, TECHO], [montan[quien] - 0.5, 25.3 - [0, 0, 0.75, 1.6][i]! - 0.3, TECHO], [montan[quien], mx, my, 1.2]);
        // En la cesta son algo más pequeñas: encogen por el aire, no al llegar.
        const encoge = quien === "amarilla" ? Math.max(rato(t, 16.6, 17.5, 20.7, 21.15), paso(t, 25.15, 25.625)) : paso(t, montan[quien] - 0.5, montan[quien]);
        const enTorre = t > llegan[i]! && t < 16.4;
        const cayendo = t > 16.4 && t < suelo;
        actor(c, t, quien, paradas, {
          escala: mezcla(1, 0.82 * e, encoge),
          cara: cayendo || (t > 16.3 && t < 17.6) ? "susto" : t > 15.3 && t < 16.4 && quien !== "turquesa" ? "miedo" : t > 17.6 && t < 18.7 ? "triste" : t > 24.2 && quien === "amarilla" ? "susto" : t > 22.4 && t < 24.1 && tira > 0.05 ? "miedo" : t > 19.8 ? "feliz" : "bien",
          ...(enTorre ? { mira: 1, alza: 1.6, giro: -baile * 0.5, aplasta: (golpe(t, llegan[i]! + 0.625) * 0.6) - (quien === "turquesa" ? estira : 0) } : {}),
          ...(cayendo ? { giro: Math.sin(entre(t, 16.4, suelo) * Math.PI) * (i % 2 ? -1.1 : 0.9) } : {}),
          ...(t > 17.6 && t < 19.6 && quien !== "amarilla" ? { mira: 1, alza: t < 18.3 ? 1 : 2 } : {}),
          ...(quien === "amarilla" && t > 21.2 && t < 25.1 ? { mira: 1, alza: t < 24.1 ? -0.6 : 1.4, giro: tira * 0.24, aplasta: tira * 0.14 } : {}),
        }, enTorre ? undefined : TECHO);
      }
      trozos(c, t, 24.12, NORAY_X, TECHO + 0.3, "#D9A05B", 7, 0.35);
    });
    // Lo que pasa muy cerca: un coche, una farola y, arriba, las nubes que se atraviesan.
    q.capa(1.6, (c) => {
      if (t < 6) {
        for (const x of [9.5, 19.5]) {
          franja(c, "#38315F", x, -4, 0.22, 9);
          bola(c, x + 0.1, 4.6, 0.4, "#38315F");
        }
        const cx = 24 - t * 3.2;
        poligono(c, "#4B4380", [cx - 1.9, -1.7, cx + 1.9, -1.7, cx + 1.8, -0.9, cx + 1, -0.8, cx + 0.6, -0.15, cx - 0.8, -0.15, cx - 1.2, -0.8, cx - 1.9, -0.9], 0);
        for (const dx of [-1.1, 1.1]) bola(c, cx + dx, -1.7, 0.4, "#2B2650");
      }
      if (t > 25) for (let i = 0; i < 7; i++) nube(c, 44.5 + (suerte(i) * 2 - 1) * 5, 24 + i * 2.1, 1.5 + suerte(i + 4), NIEVE, "#F0B9C4");
    });
    q.luz(bx, by + 1.5, 4, "#FFC46B", 0.22 * Math.max(rato(t, 24.4, 24.5, 25.3, 25.6), rato(t, 26.3, 26.4, 27.2, 27.5)));
  },
};

// ── Nubes ─────────────────────────────────────────────────────────────────
const G = 0.86;
/** El globo va siempre hacia la derecha: sale del mar de nubes y, con la tela rota, cae. */
const globoNubes = (t: number): [number, number] => [t * 0.55 + 2.6 * paso(t, 22.6, 27.5), -5.2 * (1 - paso(t, 0.5, 3)) + Math.sin(t * 1.4) * 0.07 - 4.6 * entre(t, 23.125, 28.5) ** 2];
/** En la tormenta todo lo que se dice es respecto al globo. */
const conGlobo = (tomas: readonly Toma[]): Toma[] => tomas.map(([t, x, y, ancho, giro = 0]) => [t, x + globoNubes(t)[0], y + globoNubes(t)[1], ancho, giro]);
const RAYOS = [7.5, 10];
const GAVIOTA_NUBES = [[0, 4.6, 6], [2.2, 3.6, 5], [4.4, 2.5, 2.7], [6, 2.7, 2.6], [7.5, 3, 2.3], [8.4, 2.4, 2.9], [9.4, 2.9, 2.5], [10, 3.1, 2.7], [10.625, 3.7, 3.9], [11.7, 3.5, 5], [13, 2.9, 3.6], [14.375, 1.78, 1.18]] as const;
const ETIQUETA_NUBES = [[10.625, 3.3, 3.9], [11.6, 0.6, 5.1], [12.6, -1.9, 3.3], [13.4, -2.7, 2.5], [14.6, -4.2, 3.6], [16.6, -3, 5.6], [18.6, 1.6, 4.6], [20.6, 4.6, 3.3], [23, 8, 2.4]] as const;

function marDeNubes(c: C, t: number, v: Vista, y: number, s: number, color: string, sombraDe: string, semilla: number): void {
  repite({ ...v, izq: v.izq + t * 0.1, der: v.der + t * 0.1 }, 1.5 * s, 2, (x, i) => nube(c, x - t * 0.1, y - 0.55 * s + suerte(i + semilla) * 0.45 * s, s * (0.95 + 0.4 * suerte(i + semilla + 9)), color, sombraDe));
  franja(c, color, v.izq, v.abajo - 1, v.der - v.izq, y - 0.6 * s - v.abajo + 1);
}
function montes(c: C, v: Vista, color: string, nieveDe: string, cada: number, alto: number, base: number, semilla: number, desde = -1e9): void {
  repite(v, cada, 2, (x, i) => {
    if (x < desde) return;
    const h = alto * (0.6 + 0.5 * suerte(i + semilla));
    const px = x + (suerte(i + semilla + 5) - 0.5) * cada * 0.5;
    poligono(c, color, [px - h * 0.95, base, px - h * 0.4, base + h * 0.62, px, base + h, px + h * 0.35, base + h * 0.6, px + h * 0.9, base], 0);
    // La cara en sombra y la nieve de la cumbre.
    c.globalAlpha = 0.5;
    poligono(c, oscurecer(color, 0.14), [px, base + h, px + h * 0.35, base + h * 0.6, px + h * 0.9, base, px + h * 0.1, base, px + h * 0.12, base + h * 0.5], 0);
    c.globalAlpha = 1;
    poligono(c, nieveDe, [px - h * 0.27, base + h * 0.75, px, base + h, px + h * 0.22, base + h * 0.75, px + h * 0.1, base + h * 0.68, px, base + h * 0.76, px - h * 0.1, base + h * 0.64], 0);
  });
}
/** Un rayo quebrado, de arriba abajo. */
function rayo(c: C, u: number, x: number, arriba: number, abajo: number): void {
  if (u <= 0 || u >= 0.4) return;
  const puntos: [number, number][] = Array.from({ length: 9 }, (_, i) => [x + (i % 2 ? 0.35 : -0.35) * (0.6 + suerte(i + x)) - i * 0.12, mezcla(arriba, abajo, i / 8)]);
  c.globalAlpha = 1 - u / 0.4;
  c.lineJoin = "miter";
  for (const [grosor, color] of [[0.34, COLORES.amarillo], [0.14, NIEVE]] as const) {
    c.beginPath();
    c.moveTo(...puntos[0]!);
    for (const p of puntos) c.lineTo(...p);
    c.moveTo(...puntos[4]!);
    c.lineTo(puntos[4]![0] + 0.9, puntos[4]![1] - 0.7);
    c.lineTo(puntos[4]![0] + 0.7, puntos[4]![1] - 1.3);
    linea(c, grosor, color);
  }
  c.globalAlpha = 1;
}

const nubes: Escena = {
  dura: 27.5,
  tomas: conGlobo([
    [0, 0, 2.6, 7], [1.6, 0.3, 2.7, 8], [3, 0.6, 2, 7.2], [4.2, 0.15, 0.85, 3.8], [5.3, 0.9, 1.2, 4.6], [6.4, 1.2, 1.9, 7], [7.5, 0.9, 2.1, 9.4], [9.4, 1.1, 2, 8.4, 0.03], [10.6, 2.2, 2.9, 6.6, -0.02], [11.5, 0.7, 2.9, 9.4], [12.1, 0.4, 2.5, 9.2], [12.9, -0.25, 1, 3.4], [13.6, -0.2, 0.95, 2.5],
    [14.3, 0.9, 1, 5], [15.7, 0.7, 1.2, 4.8], [17, 0.75, 0.9, 3.3], [18.8, 0.85, 0.85, 2.9], [20, 1.4, 1.2, 4.6], [21.6, 3.2, 1.9, 9.6], [22.8, 0.6, 2.4, 6], [23.6, 0.4, 2.2, 6.4], [25, 0.8, 2, 8], [27.5, 0.4, 1.4, 9],
  ]),
  golpes: [[7.5, 1], [10, 1], [14.375, 0.4], [15.625, 0.4], [23.125, 0.7]],
  foco: (t) => [globoNubes(t)[0], globoNubes(t)[1] + (t < 9 ? 3.4 : 1.2)],
  quietas: [[0, 4.4], [6, 8.85], [10.5, 12.1], [14, 15.2], [16, 18.4], [20, 21.6], [23, 24.4]],
  pintar(q, t) {
    const furia = paso(t, 5.6, 7.3) * (1 - paso(t, 14.8, 17.2));
    const calma = paso(t, 15.4, 18.5);
    const luzRayo = Math.max(0, ...RAYOS.map((en) => (t > en ? 1 - (t - en) / 0.45 : 0)));
    const tono = (dia: string, luego: string, noche: string) => mezclar(mezclar(dia, luego, calma), noche, furia);
    q.cielo(tono("#FFC2A6", "#FFD9C4", "#4A3F78"), tono("#F5B7C4", "#F3C3D0", "#3B3568"), tono("#A7A4DF", "#A9C3E6", "#28244F"));
    sol(q, -1.8, 3.2 - t * 0.02, 0.95, tono("#FF8B70", "#FFB489", "#584A80"), tono("#FFD98C", "#FFE6B8", "#4B4178"));
    // Lo que espera al otro lado: las montañas heladas.
    q.capa(0.12, (c, v) => montes(c, v, tono("#B7A6D6", "#9DB4DC", "#3C376D"), tono("#EBDCE9", NIEVE, "#5B548C"), 1.9, 2.6, 0.6, 3, 3.4));
    q.capa(0.2, (c, v) => {
      marDeNubes(c, t, v, 1.6, 0.55, tono("#F8D3CF", "#F6E3E4", "#4F4784"), tono("#EDB3BE", "#DCC8DC", "#3E3870"), 1);
      rayo(c, t - 8.75, 3.6, v.arriba, 1.4);
    });
    q.capa(0.42, (c, v) => {
      marDeNubes(c, t, v, 0.8, 0.85, tono("#FBDDD4", "#FBEDEA", "#5B5291"), tono("#F0B9C0", "#E0CCDE", "#463F7B"), 14);
      if (furia > 0) {
        c.globalAlpha = furia;
        repite(v, 3, 1, (x, i) => nube(c, x, 6.2 + suerte(i) * 1.4 + (1 - furia) * 3, 1.5, "#453E78", "#332E60"));
        c.globalAlpha = 1;
      }
    });
    q.capa(0.7, (c, v) => marDeNubes(c, t, v, -0.7, 1.15, tono("#FFEDE2", NIEVE, "#6C63A3"), tono("#F3C3C3", "#E3D3E2", "#524A88"), 30));
    const [gx, gy] = globoNubes(t);
    const balancea = Math.sin(t * 0.9) * 0.03 + Math.sin(t * 2.4) * 0.12 * furia - 0.13 * paso(t, 23.1, 24) + (t > 23.1 ? Math.sin(t * 7) * 0.04 : 0);
    const coge = t > 13.8 && t < 15.625;
    const e = G;
    const [tx, ty] = CESTA.turquesa;
    const [px, py] = curva(t, [[13.8, tx, ty], [14.1, 1.2, 1.55], [14.375, 2.05, 0.72], [15.1, 2.1, 0.62], [15.35, 1.1, 1.5], [15.625, tx, ty]]) as [number, number];
    const pj = (x: number, y: number): [number, number] => {
      const [s, n] = [Math.sin(balancea), Math.cos(balancea)];
      return [gx + (x * n - y * s) * e, gy + (x * s + y * n) * e];
    };
    const relativa = (puntos: readonly (readonly number[])[]): [number, number] => {
      const [x, y] = curva(t, puntos);
      return [gx + x!, gy + y!];
    };
    const [ex, ey] = relativa(ETIQUETA_NUBES);
    const suelta = t > 10.625;
    // La etiqueta vuela a lo lejos cuando acaba la tormenta.
    if (suelta && t < 23.5) q.capa(1, (c) => pegatina(c, "casa", ex, ey, 0.62 - 0.5 * paso(t, 15, 22.5), Math.sin(t * 2.3) * 0.9 + t * 1.6 * (1 - rato(t, 12.4, 12.7, 13.6, 14)), 0));
    q.capa(1, (c, v) => {
      if (furia > 0) rayo(c, t - 7.5, gx + 2.6, v.arriba, gy - 3);
      const cae = t > 23.125;
      const cara = (quien: Quien): Cara => {
        if (cae) return t < 23.4 ? "susto" : "miedo";
        if (t < 5.4) return "feliz";
        if (t < 10.6) return t > 7.4 ? "miedo" : quien === "morada" ? "susto" : "bien";
        if (t < 14.4) return quien === "turquesa" ? (t > 12.4 && t < 13.75 ? "triste" : "susto") : "susto";
        return t < 17 ? (t > 15.6 ? "feliz" : "miedo") : "bien";
      };
      const mira = t < 11 ? 0.9 : t < 12.6 ? (13 - t > 1.4 ? 0.6 : -1) : t < 13.05 ? -1 : t < 13.2 ? 0 : 1;
      const alza = t < 5.4 ? 0.9 : t < 10 ? 0.4 : t < 12.6 ? 1.6 : t < 13.05 ? 1.2 : t < 14 ? 1.5 : t > 16 && t < 19.2 ? -0.5 : t < 22.6 ? 0.2 : 1.5;
      globo(c, gx, gy, e, balancea, () => {
        for (const quien of EN_CESTA) {
          if (quien === "turquesa" && coge) continue;
          const [x, y] = CESTA[quien];
          // Para curarla se arrima; en la tormenta se agachan.
          const agacha = 0.28 * furia * (quien === "turquesa" && t > 12.3 ? 0 : 1) * (0.6 + 0.4 * Math.sin(t * 9 + x));
          pasajera(c, t, quien, { cara: cara(quien), mira, alza, giro: Math.sin(t * 2.4 + x) * 0.08 * furia, aplasta: golpe(t, 15.625) * 0.6, ...(quien === "amarilla" ? { lazo: t < 13.8 ? 1 : 0 } : {}) }, [x, y - agacha]);
        }
        if (t > 15.625) {
          const cura = rato(t, 16.6, 17, 18.6, 19);
          gaviota(c, t, 1.52, 0.5, { posada: true, mira: t < 19.4 ? -1 : 1, venda: t > 18.4, giro: t > 19.5 && t < 21.4 ? 0.14 * Math.abs(Math.sin((t - 19.5) * 5)) : -0.12 * cura - (cae ? 0.15 : 0), canta: (t > 19.5 && t < 20.6) || (t > 23.3 && t < 24.1) });
          // La venda: el lazo de la amarilla, que da tres vueltas.
          if (t > 16.7 && t < 18.5) {
            const vuelta = (t - 16.7) * 3.6 * Math.PI / 1.8 * 2;
            const punta: [number, number] = [1.55 + Math.sin(vuelta) * 0.4, 0.95 + Math.cos(vuelta) * 0.3];
            for (const [g, color] of [[0.13, TINTA], [0.08, COLORES.rosa]] as const) cabo(c, [[0.35, 1.05], [0.9, 1.35], punta], g, color);
            bola(c, 1.55, 0.92, 0.2 * paso(t, 16.8, 18), COLORES.rosa, 0.03, 0.09);
          }
        }
      });
      // Se le rasga la tela y se le va el aire.
      if (cae) {
        c.save();
        c.translate(gx, gy);
        c.scale(e, e);
        c.rotate(balancea);
        const abre = paso(t, 23.1, 23.6);
        poligono(c, NOCHE, [-0.95, 3.9, -0.95 + 0.2 * abre, 3.5, -1.02 + 0.12 * abre, 3.2, -0.8 + 0.1 * abre, 2.7, -1, 3.1, -1.12, 3.4, -1.02, 3.6], 0.03);
        for (let i = 0; i < 9; i++) {
          const u = giraEn(t * 1.9 + i / 9, 1);
          c.globalAlpha = 0.8 * (1 - u);
          bola(c, -1.1 - u * 2.1, 3.4 + u * 0.7 + Math.sin(i * 2 + t * 9) * 0.25 * u, 0.1 + u * 0.24, NIEVE, 0);
        }
        c.globalAlpha = 1;
        c.restore();
      }
      if (coge) {
        // Salta con el lazo de la amarilla atado a la cintura.
        const desde = pj(CESTA.amarilla[0] + 0.1, CESTA.amarilla[1] + 0.55);
        const hasta = pj(px, py + 0.32);
        for (const [g, color] of [[0.13, TINTA], [0.08, COLORES.rosa]] as const) cabo(c, [desde, [(desde[0] + hasta[0]) / 2, (desde[1] + hasta[1]) / 2 - 0.05 - 0.35 * rato(t, 13.8, 13.9, 14.1, 14.375)], hasta], g, color);
        caja(c, t, "turquesa", ...pj(px, py), { escala: 0.82 * e, cara: t < 14.375 ? "miedo" : "feliz", mira: 1, alza: 1, giro: -0.35 * rato(t, 13.8, 14, 14.3, 14.45) + 0.12 * Math.sin(t * 5) * rato(t, 14.4, 14.6, 15, 15.1) + 0.25 * rato(t, 15.1, 15.3, 15.4, 15.6), aplasta: golpe(t, 14.375) });
      }
      // La gaviota: vuela, se la lleva el viento y cae hecha un ovillo.
      if (t <= 15.625) {
        // Posada en la turquesa y, de un salto, en el borde de la cesta.
        const alBorde: [number, number] = [mezcla(Math.max(px, 2.05) + 0.05, 1.52, paso(t, 15.1, 15.625)), mezcla(t < 15.1 ? py + 0.66 : 1.28, 0.5, paso(t, 15.1, 15.625)) + 0.7 * Math.sin(entre(t, 15.1, 15.625) * Math.PI)];
        const [vx, vy] = t < 14.375 ? relativa(GAVIOTA_NUBES) : pj(...alBorde);
        const salta = paso(t, 15.1, 15.625);
        const cayendo = t > 11.2 && t < 14.375;
        gaviota(c, t, vx, vy, { lleva: suelta ? null : "casa", escala: mezcla(0.95, e, salta), posada: cayendo || t > 14.3, planea: rato(t, 2, 2.6, 4.6, 5.2), canta: (t > 4.2 && t < 5.1) || (t > 9.9 && t < 11) || (t > 12.9 && t < 13.7), mira: t > 14.3 ? -1 : 1, giro: cayendo ? -(t - 11.2) * 3.95 : Math.sin(t * 5.3) * 0.3 * furia });
        if (t > 10 && t < 11.4) for (let i = 0; i < 5; i++) {
          // Plumas.
          const u = entre(t, 10 + i * 0.12, 11.4);
          if (u > 0) bola(c, gx + 3.1 + Math.sin(u * 7 + i * 2.4) * 0.5 - u * (0.6 + 1.5 * suerte(i)), gy + 2.9 + suerte(i + 9) * 0.8 - u * 1.5, 0.13 - 0.05 * suerte(i), NIEVE, 0.02, 0.05);
        }
      }
      destello(c, gx + 1.9, gy + 1.4, 0.5 * rato(t, 14.3, 14.42, 14.5, 14.8), COLORES.amarillo);
      corazones(c, t, 18.7, gx + 0.9, gy + 1.7, 4);
    });
    // Por delante: nubes que pasan, lluvia y, después, nieve.
    q.capa(1.35, (c, v) => {
      marDeNubes(c, t, v, -4.2, 1.7, tono(NIEVE, NIEVE, "#8279B8"), tono("#F6CFCB", "#EADBE6", "#625999"), 50);
      nieve(c, t, v, 90, { cae: 9, va: -5, alfa: 0.55 * furia, rayas: 0.35 });
      nieve(c, t, v, 46, { cae: 0.8, va: 0.3, alfa: 0.95 * calma });
    });
    rachas(q, t, 0.7 * furia + 0.6 * paso(t, 23.2, 24));
    // Se sale de entre las nubes… y vuelve a entrar en ellas.
    q.capa(1.5, (c, v) => {
      for (const [i, en] of [0.2, 0.55, 0.9].entries()) nube(c, v.izq + (v.der - v.izq) * (0.2 + i * 0.32), mezcla(v.arriba, v.abajo - 5, entre(t, en - 0.9, en + 1.7)), 2.3, NIEVE, "#F0B9C4");
    });
    if (luzRayo > 0) q.velo(NIEVE, 0.65 * luzRayo);
  },
};
const rachas = (q: Cuadro, t: number, alfa: number, lado = -1): void => q.capa(1.2, (c, v) => viento(c, t, v, 18, alfa, lado));

// ── Glaciar ───────────────────────────────────────────────────────────────
const NIDO_X = 19;
/** El suelo helado y lo que hay detrás. `noche` y `alba`, de 0 a 1; `ventisca`, cuánto tapa. */
function fondoGlaciar(q: Cuadro, t: number, noche: number, alba: number, ventisca: number, solDe: number): void {
  const tono = (dia: string, oscuro: string, manana: string) => mezclar(mezclar(dia, oscuro, noche), manana, alba);
  q.cielo(tono("#F4DCD8", "#5B5AA6", "#FFC58F"), tono("#CFDDF0", "#383775", "#FF9FA0"), tono("#8FB3DD", "#1D1C44", "#8E86D2"));
  if (noche > 0.05) {
    estrellas(q, t, noche * (1 - alba));
    aurora(q, t, noche * (1 - alba));
  }
  if (solDe > -3) sol(q, 1.6, solDe, 0.9, alba > 0 ? "#FF7F5E" : "#FFF1C9", alba > 0 ? "#FFD27A" : "#FFE3A8");
  cumulos(q, t, 0.08, 4.6, 0.6, tono("#EEF1F7", "#4B4A8E", "#FFC3B4"), tono("#C9D3E8", "#3B3A78", "#F09AA0"), 4);
  q.capa(0.12, (c, v) => montes(c, v, tono("#A9BEE2", "#3F3F80", "#B58BC0"), tono(NIEVE, "#7D80C0", "#FFD9BF"), 2.6, 3.4, 0.8, 7));
  q.velo(tono("#E8EEF8", "#4A4A92", "#FFC6B0"), 0.22);
  q.capa(0.28, (c, v) => montes(c, v, tono("#86A4D6", "#34346E", "#9A78B8"), tono(NIEVE, "#8E93D0", "#FFE0C8"), 3.4, 3.2, 0.3, 23));
  q.capa(0.5, (c, v) => {
    // Un bosque de abetos nevados.
    ladera(c, v, tono("#D7E2F3", "#55569C", "#E3B4C4"), (x) => 0.75 + Math.sin(x * 0.6) * 0.3);
    repite(v, 0.85, 1, (x, i) => {
      if (suerte(i + 70) < 0.3) return;
      const h = 0.9 + suerte(i) * 1.1;
      const y = 0.6 + Math.sin(x * 0.6) * 0.3;
      const verde = tono("#5E8F9C", "#45609A", "#6F6294");
      franja(c, oscurecer(verde, 0.4), x - 0.05, y, 0.1, h * 0.3);
      for (const [a, b, w] of [[0.18, 0.62, 0.36], [0.42, 0.82, 0.28], [0.64, 1.02, 0.2]] as const) {
        poligono(c, verde, [x - w * h, y + a * h, x, y + b * h, x + w * h, y + a * h], 0);
        poligono(c, tono(NIEVE, "#9DA2DA", "#FFE0D0"), [x - w * h * 0.5, y + (a + b) * h * 0.5, x, y + b * h, x + w * h * 0.28, y + (a + b * 2.2) * h * 0.3125, x, y + (a * 0.8 + b * 1.2) * h * 0.5], 0);
      }
    });
  });
  q.capa(0.76, (c, v) => {
    ladera(c, v, tono("#E9EFF8", "#7577BA", "#F6C8C8"), (x) => 0.32 + Math.sin(x * 0.9 + 2) * 0.22 + Math.sin(x * 2.1) * 0.05);
    // Témpanos.
    repite(v, 6.3, 1, (x, i) => {
      const h = 0.8 + suerte(i + 3) * 0.7;
      poligono(c, tono("#A9D3EC", "#5B66B0", "#D9A9CC"), [x, 0.2, x + 0.2 * h, 0.2 + h, x + 0.65 * h, 0.2 + h * 1.25, x + 1.1 * h, 0.2 + h * 0.6, x + 1.4 * h, 0.2], 0.025);
      poligono(c, tono("#D8EEF9", "#8790D2", "#FFD0D0"), [x + 0.2 * h, 0.2 + h, x + 0.65 * h, 0.2 + h * 1.25, x + 0.6 * h, 0.2 + h * 0.5, x + 0.35 * h, 0.2], 0);
    });
  });
  q.velo("#E6EDF8", ventisca * 0.5);
}
function estrellas(q: Cuadro, t: number, alfa: number): void {
  q.capa(0.04, (c) => {
    for (let i = 0; i < 90; i++) {
      c.globalAlpha = alfa * (0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + i * 2.1)));
      const [x, y] = [(suerte(i) - 0.5) * 17, 1.6 + suerte(i + 33) * 7];
      if (i % 9) bola(c, x, y, 0.018 + suerte(i + 5) * 0.022, COLORES.estrella);
      else destello(c, x, y, 0.13, COLORES.estrella, 0);
    }
    c.globalAlpha = 1;
  });
}
/** Cortinas de luz que ondean. */
function aurora(q: Cuadro, t: number, alfa: number): void {
  q.capa(0.06, (c, v) => {
    for (const [i, color] of [COLORES.verde, COLORES.turquesa, COLORES.tarde].entries()) {
      const y = (x: number) => 3.7 + i * 0.75 + Math.sin(x * 0.55 + t * 0.32 + i * 1.7) * 0.6 + Math.sin(x * 1.3 - t * 0.22) * 0.2;
      for (let x = v.izq; x < v.der; x += 0.16) {
        c.globalAlpha = alfa * (0.13 + 0.1 * Math.sin(x * 3.1 + t * 1.1 + i));
        poligono(c, color, [x, y(x), x + 0.17, y(x + 0.17), x + 0.17, y(x) + 1.5 + Math.sin(x * 2 + t) * 0.35, x, y(x) + 1.5 + Math.sin(x * 2 + t) * 0.35], 0);
      }
    }
    c.globalAlpha = 1;
  });
}
const monticulo = (x: number) => Math.sin(x * 1.3) * 0.02 - 0.02;
function suelo(c: C, v: Vista, color: string, sombraDe: string): void {
  ladera(c, v, color, monticulo);
  for (const [y, f] of [[-0.75, 1.1], [-1.45, 0.7]] as const) ladera(c, v, sombraDe, (x) => y + Math.sin(x * f + y * 5) * 0.14);
}
function huella(c: C, x: number, i: number, color: string): void {
  bola(c, x, -0.1 - (i % 2) * 0.14, 0.13, color, 0, 0.035);
}
/** La tela del globo, encima de todo: `bultos`, dónde se mueve alguien debajo. */
function tela(c: C, t: number, x: number, ancho: number, bultos: readonly number[], alfa: number): void {
  const alto = (px: number) => {
    const u = (px - x) / ancho;
    let h = 0.34 * Math.sqrt(Math.max(0, 1 - u * u)) * (1 + 0.15 * Math.sin(px * 6));
    for (const [i, b] of bultos.entries()) h = Math.max(h, (0.82 + 0.06 * Math.sin(t * 9 + i * 2)) * Math.exp(-(((px - b) / 0.45) ** 4)) * Math.min(1, (1 - Math.abs(u)) * 5));
    return h * alfa;
  };
  const n = 7;
  for (let i = 0; i < n; i++) {
    const [a, b] = [x - ancho + (i * 2 * ancho) / n, x - ancho + ((i + 1) * 2 * ancho) / n];
    c.beginPath();
    c.moveTo(a, -0.04);
    for (let px = a; px <= b + 0.001; px += (b - a) / 8) c.lineTo(px, alto(px));
    c.lineTo(b, -0.04);
    c.closePath();
    c.fillStyle = [COLORES.naranja, PAPEL, COLORES.rosa, PAPEL][i % 4]!;
    c.fill();
    linea(c, 0.03);
  }
}
const ANDAN: Readonly<Record<Quien, number>> = { morada: 0, amarilla: 1.05, rosa: 1.95, turquesa: 2.85 };

const glaciar: Escena = {
  dura: 27.5,
  tomas: [
    [0, -3.6, 3.6, 8.4], [1.2, -0.6, 1.9, 7.4], [2.5, 2.7, 1.2, 6.4], [3.7, 3.7, 0.85, 5], [4.8, 4.8, 0.95, 5], [6, 9.2, 2.2, 10.5], [7.6, 14.6, 1.9, 8.8], [8.9, 18.6, 0.75, 3.4], [10, 18.9, 0.7, 2.6], [11, 18.35, 0.72, 2.9], [12.6, 18.2, 0.7, 2.6], [13.6, 17.4, 1.1, 5.4],
    [15.6, 17.8, 1.15, 5.2], [16.6, 18.6, 2, 7.6], [18.6, 18.9, 1.1, 5], [20, 19, 0.8, 3.6], [21.3, 18, 0.75, 2.9], [22.4, 17.7, 1, 4.4], [23.8, 18.9, 0.9, 3.8], [25, 18.7, 0.75, 2.4], [26.6, 18.35, 0.6, 1.9], [27.5, 18.3, 0.58, 1.9],
  ],
  golpes: [[1.25, 1.2], [13.75, 0.3], [14.375, 0.3], [15, 0.3], [15.625, 0.3]],
  foco: (t) => (t < 9 ? [curva(t, GLOBO_GLACIAR)[0]!, curva(t, GLOBO_GLACIAR)[1]! + 1.3] : [18.27, 0.5]),
  quietas: [[0, 0.9], [3, 4.3], [5.4, 6.6], [8.5, 10], [11, 12.7], [13.6, 16.4], [18, 21.8], [24, 25.6]],
  pintar(q, t) {
    const abrigo = paso(t, 15.7, 17);
    const anochece = paso(t, 22.4, 27);
    const racha = (1 - abrigo) * (0.55 + 0.45 * Math.max(rato(t, 4.6, 5.4, 8, 8.8), rato(t, 9.4, 9.8, 10.6, 11.2), rato(t, 12.8, 13.2, 15, 15.6)));
    fondoGlaciar(q, t, anochece, 0, racha, 4.4 - abrigo * 0.8);
    const blanco = mezclar(NIEVE, "#8286C6", anochece);
    const sombraDe = mezclar("#DCE5F3", "#6D70B4", anochece);
    // El sol se abre paso.
    if (abrigo > 0) q.capa(1, (c, v) => {
      c.globalAlpha = 0.22 * abrigo * (1 - anochece);
      for (const [a, b] of [[-0.4, 1.1], [1.6, 2.5], [2.9, 4.6]] as const) poligono(c, COLORES.estrella, [NIDO_X + 3 + a * 0.3, v.arriba, NIDO_X + 3 + b * 0.3, v.arriba, NIDO_X - 2 + b, 0, NIDO_X - 2 + a, 0], 0);
      c.globalAlpha = 1;
    });
    q.capa(1, (c, v) => {
      suelo(c, v, blanco, sombraDe);
      const [gx, gy] = curva(t, GLOBO_GLACIAR) as [number, number];
      // El surco del derrape.
      if (t > 1.25) {
        poligono(c, sombraDe, [-2.4, -0.05, gx, -0.03, gx, -0.16, -1.9, -0.13], 0);
        for (const x of [gx + 1.5, gx + 1.9]) bola(c, x, -0.02, 0.45, blanco, 0, 0.24 * paso(t, 1.25, 2.4));
      }
      for (let i = 0; i < 46; i++) {
        const x = 5 + i * 0.27;
        if (x < 5 + (t - 4.9) * 4.4 - 0.4) huella(c, x, i, sombraDe);
      }
      const tapa = paso(t, 2.2, 2.9);
      const salen = (i: number) => 3.75 + (3 - i) * 0.3125;
      if (t < 9) {
        globo(c, gx, gy + 0.36, G, t < 1.25 ? 0.16 * Math.sin(t * 5) + 0.12 : -0.12 * rato(t, 1.25, 1.4, 2.2, 2.6) + 0.05 * Math.sin(t * 22) * rato(t, 1.25, 1.3, 2, 2.5), () => {
          if (t < 2.9) for (const quien of EN_CESTA) pasajera(c, t, quien, { cara: t < 1.25 ? "susto" : "miedo", mira: 1, aplasta: golpe(t, 1.25) });
          if (t < 2.9) gaviota(c, t, 1.52, 0.5, { posada: true, venda: true, canta: t < 1 });
        }, 1 - 0.9 * paso(t, 1.35, 2.7));
        if (tapa > 0) tela(c, t, gx + 0.5, 2.1 * tapa, TODAS.flatMap((_, i) => (t < salen(i) ? [gx - 0.7 + i * 0.62 + 0.25 * Math.sin(t * 5 + i * 2) * paso(t, 3, 3.3) + 1.3 * paso(t, salen(i) - 0.5, salen(i))] : [])), tapa);
      }
      for (const [i, x] of [[0, -2], [1, -1], [2, 0.2], [3, 1.4], [4, 2.4]] as const) trozos(c, t, 1.25 + i * 0.22, x + 0.6, 0.1, NIEVE, 13, 1.3 - i * 0.15);
      // El nido y los polluelos.
      const devuelta = t > 21.25;
      const manta = t < 20.1;
      nido(c, t, NIDO_X, 0, 1 - abrigo, manta, (i) => (t > 8.9 && t < 10 && i === 1) || (t > 10.4 && t < 11.4 && i !== 1) || (t > 16.6 && t < 18.6) || (t > 23 && t < 23.7));
      // Las cuatro: salen de la tela, andan contra el viento y hacen de muro.
      const MURO: Readonly<Record<Quien, readonly [number, number, number]>> = { morada: [16.45, 0, 13.75], amarilla: [16.5, CAJAS.morada.h, 14.375], rosa: [17.42, 0, 15], turquesa: [17.4, CAJAS.rosa.h, 15.625] };
      const contra = rato(t, 4.9, 5.6, 7.4, 8.2) * racha;
      for (const [i, quien] of TODAS.entries()) {
        if (t < salen(i)) continue;
        const [mx, my, monta] = MURO[quien];
        const espera = 14.1 + ANDAN[quien];
        const paradas: Parada[] = [[salen(i), gx + 2, 0], [salen(i) + 0.4, 4 + ANDAN[quien] * 0.95, 0, 0.5], [5.2, 4 + ANDAN[quien] * 0.95, 0], [8.3 + (3 - i) * 0.1, espera, 0]];
        if (quien === "turquesa") paradas.push([9.7, espera, 0], [10.3, 17.95, 0], [13, 17.95, 0], [13.5, 17.35, 0]);
        else if (quien === "rosa") paradas.push([13, espera, 0], [13.4, 15.3, 0]);
        paradas.push([monta - 0.45, quien === "turquesa" ? 17.35 : quien === "rosa" ? 15.3 : espera, 0], [monta, mx, my, quien === "morada" ? 0.5 : 0.9]);
        // Pasado el frío, bajan a mirar.
        if (quien === "turquesa") paradas.push([19, mx, my], [19.45, 17.75, 0, 0.5]);
        if (quien === "amarilla") paradas.push([19.2, mx, my], [19.65, 15.75, 0, 0.6]);
        if (quien === "rosa") paradas.push([19.9, mx, 0], [20.4, 17, 0]);
        if (quien === "morada") paradas.push([20, mx, 0], [20.4, 16.35, 0]);
        const muro = t > monta && t < 15.9;
        const suya = quien === "turquesa";
        const arropa = suya ? rato(t, 12.1, 12.35, 12.6, 12.9) : 0;
        actor(c, t, quien, paradas, {
          cara: suya && t > 10.2 && t < 11 ? "feliz" : suya && t > 11 && t < 12.4 ? "triste" : t < 4.4 ? "susto" : contra > 0.2 || (muro && t < 15.7) ? "miedo" : (t > 15.9 && t < 18.8) || (devuelta && t < 23.6) ? "feliz" : "bien",
          giro: contra * 0.16 + (muro ? Math.sin(t * 15 + i) * 0.015 : 0) - arropa * 0.2,
          mira: t < 8.4 ? 0.8 : t > 15.8 && t < 16.4 && !suya ? -0.6 : 1,
          alza: suya && t > 10.2 && t < 12.9 ? 0.2 : t > 16.2 && t < 17.6 ? 1.6 : 0,
          aplasta: contra * 0.08 + golpe(t, monta + 0.625) * 0.3 * Number(muro) - 0.08 * Math.abs(Math.sin((t - 21.25) * 7)) * rato(t, 21.25, 21.3, 22.2, 22.5),
          ...(suya ? { lleva: devuelta ? "casa" as const : null } : quien === "amarilla" ? { lazo: 0 } : {}),
        }, muro || (t > monta && t < 19.6) ? undefined : 0);
      }
      // La gaviota, a pie, que con el ala vendada no vuela.
      const paseo: Parada[] = [[3.4, 4.2, 0], [4.2, 7.6, 0], [5, 8.2, 0], [7.8, 20.4, 0], [19.4, 20.4, 0], [20.1, 19.95, 0], [20.4, 19.95, 0], [21.1, 18.75, 0], [22.6, 18.75, 0], [23.3, 19.75, 0], [23.9, 19.75, 0], [24.7, 18.85, 0]];
      if (t > 3.4) {
        const m = paseo.findLastIndex((p) => p[0] <= t);
        const [a, ax] = paseo[m]!;
        const [b, bx] = paseo[m + 1] ?? [a + 1, ax];
        const u = entre(t, a, b);
        const x = mezcla(ax, bx, u * u * (3 - 2 * u));
        const anda = Math.abs(bx - ax) > 0.1;
        const lleva = t > 20.2 && !devuelta ? "casa" : t > 23.6 ? "arbol" : null;
        sombra(c, x, 0, 0.35);
        gaviota(c, t, x, (anda ? Math.abs(Math.sin(t * 13)) * 0.12 * Math.min(1, u * 6, (1 - u) * 6) : 0) + 0.7 * Math.sin(entre(t, 3.4, 3.8) * Math.PI), { posada: true, venda: true, escala: 0.95 * paso(t, 3.35, 3.6), lleva, mira: t < 7.8 ? (t > 4.3 && t < 4.95 ? -1 : 1) : t > 22.6 && t < 23.9 ? 1 : -1, giro: 0.4 * (rato(t, 19.95, 20.15, 20.3, 20.6) - rato(t, 23.2, 23.45, 23.75, 24)) + golpe(t, 21.25) * 0.7, canta: (t > 4.3 && t < 5) || (t > 8 && t < 8.7) || (t > 18.7 && t < 19.4) || (t > 21.6 && t < 22.3) });
      }
      corazones(c, t, 16.5, NIDO_X, 1.1, 5);
      corazones(c, t, 21.4, 17.75, 1.1, 7);
      destello(c, 17.95, 0.35, 0.55 * rato(t, 21.2, 21.3, 21.5, 21.9), COLORES.amarillo);
      // La nieve que levanta el viento, a ras de suelo.
      if (racha > 0) for (let i = 0; i < 14; i++) {
        const x = v.izq + giraEn(suerte(i) * (v.der - v.izq) + t * 5.5 - v.izq, v.der - v.izq + 1);
        if (x > 15.9 && t > 15) continue;
        c.globalAlpha = 0.6 * racha;
        bola(c, x, 0.08 + suerte(i + 6) * 0.2, 0.35, NIEVE, 0, 0.06);
        c.globalAlpha = 1;
      }
    });
    q.capa(1.4, (c, v) => {
      repite(v, 9.5, 1, (x, i) => {
        // Donde aterrizan, que no tape.
        if (!i) return;
        const h = 0.7 + 0.5 * suerte(i);
        poligono(c, mezclar("#8FC0E0", "#3F438A", anochece), [x, v.abajo - 1, x + 0.2, v.abajo + h, x + 0.7, v.abajo + h * 1.4, x + 1.3, v.abajo + h * 0.5, x + 1.7, v.abajo - 1], 0);
      });
      nieve(c, t, v, 70, { cae: 1 + racha * 1.6, va: 0.3 + racha * 6, alfa: 0.95, rayas: 0 });
    });
    rachas(q, t, 0.75 * racha, 1);
  },
};
const GLOBO_GLACIAR = [[0, -5.4, 5.4], [0.7, -3.3, 2.3], [1.25, -1.6, 0], [1.7, 0.7, 0.1], [2.5, 2.3, 0]] as const;

// ── Final ─────────────────────────────────────────────────────────────────
/** El revés de las etiquetas, juntas: por dónde pasa el camino. Los cuatro primeros sitios ya están hechos. */
const CAMINO = [[-2.1, -0.45], [-1.55, 0.3], [-0.95, -0.3], [-0.35, 0.42], [0.2, -0.35], [0.75, 0.32], [1.25, -0.42], [1.65, 0.12], [2.05, 0.5]] as const;
const DIBUJOS = ["arbol", "cactus", "volcan", "concha"] as const;
const MAPA: readonly [number, number] = [-0.8, -1.55];
const FUEGO_X = 1.75;
function sitioDelMapa(c: C, i: number, x: number, y: number): void {
  if (i === 0) {
    franja(c, COLORES.naranja, x - 0.2, y - 0.04, 0.4, 0.09);
    for (const px of [-0.15, 0.1]) franja(c, TINTA, x + px, y - 0.18, 0.04, 0.15);
    franja(c, COLORES.azul, x - 0.24, y - 0.22, 0.48, 0.06);
  } else if (i === 1) for (const [px, h, color] of [[-0.18, 0.28, COLORES.violeta], [-0.05, 0.42, COLORES.naranja], [0.09, 0.32, COLORES.turquesa]] as const) franja(c, color, x + px, y - 0.18, 0.12, h);
  else if (i === 2) for (const [px, r] of [[-0.14, 0.12], [0.02, 0.17], [0.17, 0.11]] as const) bola(c, x + px, y, r, COLORES.tarde);
  else poligono(c, COLORES.tarde, [x - 0.24, y - 0.16, x - 0.04, y + 0.22, x + 0.06, y + 0.04, x + 0.12, y + 0.12, x + 0.26, y - 0.16], 0.02);
}
/** Una caja perdida, dibujada en el cielo con estrellas. */
function constelacion(c: C, t: number, x: number, y: number, dibujo: (typeof DIBUJOS)[number], u: number): void {
  if (u <= 0) return;
  c.save();
  c.translate(x, y);
  const lados = [[-0.55, -0.45], [0.55, -0.5], [0.6, 0.42], [-0.5, 0.5]] as const;
  c.globalAlpha = 0.55 * u;
  pegatina(c, dibujo, 0.28, -0.24, 0.34, 0.1);
  c.globalAlpha = u;
  c.beginPath();
  c.moveTo(...lados[0]);
  for (let i = 1; i <= 4; i++) {
    const f = Math.min(1, u * 4 - i + 1);
    if (f <= 0) break;
    const [a, b] = [lados[i - 1]!, lados[i % 4]!];
    c.lineTo(mezcla(a[0], b[0], f), mezcla(a[1], b[1], f));
  }
  linea(c, 0.025, COLORES.estrella);
  for (const [i, [px, py]] of lados.entries()) destello(c, px, py, 0.15 + 0.04 * Math.sin(t * 4 + i), COLORES.estrella, 0);
  // Ojos, boca triste y una lágrima que cae como una estrella fugaz.
  for (const lado of [-1, 1]) bola(c, lado * 0.17, 0.14, 0.05, COLORES.estrella);
  c.beginPath();
  c.moveTo(-0.09, -0.08);
  c.quadraticCurveTo(0, 0.02, 0.09, -0.08);
  linea(c, 0.03, COLORES.estrella);
  const cae = giraEn(t * 0.55 + x, 1);
  c.globalAlpha = u * (1 - cae);
  bola(c, -0.2, 0.06 - cae * 0.75, 0.035, "#BFE3FF", 0, 0.07);
  c.restore();
  c.globalAlpha = 1;
}
const EN_CORRO: Readonly<Record<Quien, number>> = { morada: -2.6, amarilla: -1.5, rosa: -0.55, turquesa: 0.4 };

const final: Escena = {
  dura: 30,
  tomas: [
    [0, 2.35, 0.55, 1.9], [1.2, 2.3, 0.62, 2.1], [2.6, 0.2, -0.35, 7], [4.3, 0, -0.4, 6.9], [5.4, 0, 2.4, 6.4], [6.9, 0.1, 10.6, 7.8], [8.6, 0.2, 10.9, 7.4], [9.9, -0.7, -0.6, 5.8], [11.2, -0.75, -1.1, 5.3], [12.2, -1, -1.45, 5], [13.2, -2.3, -1.52, 2.8], [15.3, -0.9, -1.52, 2.7], [17.4, 0.9, -1.45, 2.6],
    [18.5, 1.1, -1.25, 2.3], [19.3, -0.6, -0.8, 5.6], [20.3, -0.9, 0.55, 3.8], [21.3, -0.4, 1.4, 6], [22.6, 0.6, 2.2, 9.4], [25, 4.6, 2.6, 11.4], [27, 8.2, 2.4, 9.6], [28, 10.4, 1.4, 6.2], [30, 13.2, 1.4, 5.6],
  ],
  golpes: [[2.5, 0.15], [3.125, 0.15], [3.75, 0.15], [4.375, 0.15], [18.125, 0.3]],
  foco: (t) => (t < 9 ? [2.32, 0.52] : [turquesaSeVa(t), 0.55]),
  quietas: [[0, 2.4], [2.9, 4.6], [5.5, 8.2], [9.4, 11.6], [12.5, 19.3], [19, 20.4], [22, 25]],
  pintar(q, t) {
    const alba = paso(t, 20.4, 24);
    fondoGlaciar(q, t, 1, alba, 0, alba > 0 ? -1.6 + 5.1 * paso(t, 20.6, 25.5) : -9);
    // Las cajas que también se perdieron.
    q.capa(0.55, (c) => {
      const apaga = 1 - paso(t, 9.3, 10.2);
      for (const [i, dibujo] of DIBUJOS.entries()) constelacion(c, t, -2 + i * 1.35, 7.75 + (i % 2) * 0.6, dibujo, entre(t, 5.9 + i * 0.5, 6.7 + i * 0.5) * apaga);
    });
    const marcha = Math.max(0, t - 22.5);
    q.capa(1, (c, v) => {
      suelo(c, v, mezclar("#8286C6", "#FFE3D6", alba), mezclar("#6D70B4", "#F0BCC0", alba));
      nido(c, t, 4, 0, 0, false, (i) => (t > 26.9 && t < 27.9) || (t > 20.8 && t < 21.6 && i === 1));
      // El quemador del globo, de hoguera.
      for (const a of [-0.5, 0.5]) {
        c.save();
        c.translate(FUEGO_X, 0.03);
        c.rotate(a);
        franja(c, oscurecer(COLORES.naranja, 0.5), -0.05, -0.05, 0.1, 0.42);
        c.restore();
      }
      poligono(c, COLORES.amarillo, [FUEGO_X - 0.24, 0.22, FUEGO_X + 0.24, 0.22, FUEGO_X + 0.16, 0.4, FUEGO_X - 0.16, 0.4], 0.03);
      const vivo = 1 - paso(t, 21, 22.4);
      if (vivo > 0) for (const [r, color] of [[0.24, COLORES.naranja], [0.16, COLORES.amarillo], [0.08, NIEVE]] as const) {
        const baila = 1 + 0.16 * Math.sin(t * 17 + r * 30);
        poligono(c, color, [FUEGO_X - r, 0.42, FUEGO_X - r * 0.9, 0.42 + r * vivo, FUEGO_X - r * 0.3 + Math.sin(t * 9) * 0.04, 0.42 + r * 2.7 * baila * vivo, FUEGO_X + r * 0.4, 0.42 + r * 1.5 * vivo, FUEGO_X + r * 0.6, 0.42 + r * 2 * vivo, FUEGO_X + r, 0.42], 0);
      }
      for (let i = 0; i < 6; i++) {
        const u = giraEn(t * 0.45 + i / 6, 1);
        c.globalAlpha = (1 - u) * vivo;
        bola(c, FUEGO_X + Math.sin(u * 7 + i) * 0.22, 0.7 + u * 2.2, 0.025, COLORES.amarillo);
      }
      c.globalAlpha = 1;
      for (let i = 0; i < 60; i++) {
        const x = 2.2 + i * 0.3;
        if (x < turquesaSeVa(t) - 0.6 && t > 22.6) huella(c, x, i, mezclar("#6D70B4", "#E7A9B4", alba));
      }
      // Las cuatro, alrededor del fuego; después, en marcha.
      for (const [i, quien] of TODAS.entries()) {
        const sitio = EN_CORRO[quien];
        const adios = quien === "turquesa" && t > 26.9 && t < 28.2;
        const x = turquesaSeVa(t) - (EN_CORRO.turquesa - sitio);
        const brio = entre(t, 22.5, 22.8) * (quien === "turquesa" ? 1 - rato(t, 26.75, 27, 28.1, 28.35) : 1);
        const salta = Math.abs(Math.sin(((t + i * 0.1) / 0.3125) * Math.PI * 0.5)) * 0.2 * brio;
        const pose: Pose3 = {
          cara: t < 5 ? "bien" : t < 9.4 ? "triste" : t < 18 ? "bien" : "feliz",
          mira: t < 5 ? 0.9 : t < 9.6 ? 0.3 : t < 12.5 ? 0 : t < 18.6 ? -0.8 + 1.7 * entre(t, 12.5, 18) : t < 21 ? [1, -0.6, 1, -1][i]! : adios ? -1 : 1,
          alza: t < 2 ? 0 : t < 5 ? -1 : t < 9.4 ? 2 : t < 18.8 ? -1.6 : t > 21 && t < 22.5 ? 1 : 0,
          ...(quien === "turquesa" ? { lleva: "casa" as const } : quien === "amarilla" ? { lazo: 0 } : {}),
        };
        if (marcha > 0) {
          sombra(c, x, 0, CAJAS[quien].w * 0.6, salta);
          caja(c, t, quien, x, salta, { ...pose, giro: Math.sin(((t + i * 0.1) / 0.625) * Math.PI) * 0.05 * brio, aplasta: salta < 0.05 ? 0.09 * brio : 0 });
        } else actor(c, t, quien, [[0, sitio, 0]], { ...pose, aplasta: 0.1 * Math.abs(Math.sin((t - 18.1) * 5)) * rato(t, 18.1, 18.3, 19.8, 20.4) }, 0);
      }
      // La gaviota reparte las etiquetas de su nido; al amanecer, ya puede volar.
      const vuela = t > 22.8;
      const [bx, by] = curva(t, [[22.8, 2.95, 0], [24, 4.2, 1.6], [26, 7.6, 3], [28, 12.4, 2.6], [30, 16.4, 3]]) as [number, number];
      gaviota(c, t, vuela ? bx : 2.95, vuela ? by : 0, { escala: 0.95, posada: !vuela, venda: !vuela, mira: vuela ? 1 : -1, lleva: t < 2.1 ? "arbol" : null, planea: rato(t, 25.6, 26.2, 27.4, 28), giro: t < 4.3 ? 0.4 * Math.max(0, Math.sin((t - 2.1) * 10)) * paso(t, 2.05, 2.1) : 0, canta: (t > 4.6 && t < 5.4) || (t > 22.9 && t < 23.8) || (t > 28 && t < 28.7) });
      if (t < 23) corazones(c, t, 19.2, -0.9, 1.3, 7);
    });
    // Las etiquetas, en la nieve; por detrás, un mapa.
    q.capa(1, (c) => {
      if (t < 2.1 || t > 23) return;
      // Al amanecer se lo guarda la turquesa.
      const guarda = 1 - paso(t, 21.2, 22);
      if (guarda <= 0) return;
      c.translate(mezcla(EN_CORRO.turquesa, MAPA[0], guarda), mezcla(0.4, MAPA[1], guarda) + Math.sin(guarda * Math.PI) * 0.5);
      c.scale(guarda, guarda);
      c.translate(-MAPA[0], -MAPA[1]);
      const juntas = paso(t, 12, 12.5);
      for (const [i, dibujo] of DIBUJOS.entries()) {
        const en = 2.5 + i * 0.625;
        if (t < en - 0.42) continue;
        const u = entre(t, en - 0.42, en);
        const gira = paso(t, 10 + i * 0.5, 10.45 + i * 0.5);
        const reposo = MAPA[0] + (i - 1.5) * (1.3 - 0.12 * juntas);
        c.save();
        c.translate(mezcla(2.3, reposo, u), mezcla(0.5, MAPA[1], u) + Math.sin(u * Math.PI) * 1.1 + Math.sin(gira * Math.PI) * 0.35 - golpe(t, en) * 0.05);
        c.rotate((1 - u) * 5 + (i % 2 ? -0.06 : 0.06) * (1 - juntas));
        const s = mezcla(0.55, 1, u);
        c.scale(s * Math.max(0.03, Math.abs(Math.cos(gira * Math.PI))), s);
        if (gira < 0.5) pegatina(c, dibujo, 0, 0, 1.1);
        else {
          franja(c, TINTA, -0.55, -0.72, 1.18, 1.36);
          franja(c, COLORES.estrella, -0.59, -0.66, 1.18, 1.36);
          c.beginPath();
          c.rect(-0.59, -0.66, 1.18, 1.36);
          linea(c, 0.03);
        }
        c.restore();
      }
      if (t < 12.5) return;
      c.save();
      c.translate(...MAPA);
      const hasta = entre(t, 12.5, 18.125) * (CAMINO.length - 1);
      c.beginPath();
      c.moveTo(...CAMINO[0]);
      let punta: readonly [number, number] = CAMINO[0];
      for (let i = 1; i < CAMINO.length; i++) {
        const u = Math.min(1, hasta - i + 1);
        if (u <= 0) break;
        const [ax, ay] = CAMINO[i - 1]!;
        const [bx, by] = CAMINO[i]!;
        punta = [mezcla(ax, bx, u), mezcla(ay, by, u)];
        c.lineTo(...punta);
      }
      c.setLineDash([0.09, 0.1]);
      linea(c, 0.05, COLORES.rosa);
      c.setLineDash([]);
      for (const [i, [x, y]] of CAMINO.entries()) {
        if (hasta < i - 0.05) continue;
        const s = 1 + 0.4 * Math.sin(entre(hasta, i - 0.05, i + 0.7) * Math.PI);
        if (i < 4) {
          sitioDelMapa(c, i, x, y);
          destello(c, x + 0.2, y + 0.26, 0.11 * s, COLORES.amarillo);
        } else if (i < 8) pegatina(c, DIBUJOS[i - 4]!, x, y, 0.42 * s);
        else {
          bola(c, x, y, 0.42 + 0.06 * Math.sin(t * 5), COLORES.amarillo);
          c.save();
          c.translate(x, y);
          c.scale(0.72 * s, 0.72 * s);
          casita(c, 1);
          c.restore();
        }
      }
      if (hasta < CAMINO.length - 1) destello(c, ...punta, 0.13 + 0.03 * Math.sin(t * 20), NIEVE);
      corazones(c, t, 18.2, 2.05, 0.8, 5);
      c.restore();
    });
    q.capa(1.4, (c, v) => nieve(c, t, v, 34, { cae: 0.6, va: 0.2, alfa: 0.9 }));
    // La luz del fuego, y a contraluz cuando sale el sol.
    q.luz(FUEGO_X, 0.6, 4.6 + 0.3 * Math.sin(t * 13), "#FF9A4D", 0.34 * (1 - paso(t, 21, 22.5)));
    q.velo("#FF9D6B", 0.16 * alba, "multiply");
    if (alba > 0) q.luz(q.cam.x + 1.7, 1.6, 8, "#FFD08A", 0.35 * alba);
  },
};
type Pose3 = { cara: Cara; mira: number; alza: number; lleva?: "casa"; lazo?: number };
/** Por dónde va la turquesa cuando se ponen en marcha; las demás, detrás. */
const turquesaSeVa = (t: number) => 0.4 + Math.max(0, t - 22.5) * 1.75;

export const ESCENAS: Readonly<Record<NombreEscena, Escena>> = { puerto, ciudad, nubes, glaciar, final };
