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
import { actor, bote, caja, CAJAS, casita, CESTA, EN_CESTA, gaviota, globo, nido, noray, pasajera, pegatina, piensa, PISOS, sombra, TODAS, TRANVIA, tranvia, type Cara, type Parada, type Quien } from "./reparto.ts";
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
    // Rayas de imprenta en la parte de abajo.
    for (let i = 0; i < 4; i++) franja(c, halo, x - r, y - r * (0.35 + i * 0.17), r * 2 * Math.sqrt(1 - (0.35 + i * 0.17) ** 2) * 0.99, 0.05, 0);
  });
}
function nubes(q: Cuadro, t: number, p: number, y: number, s: number, color: string, sombraDe: string, cada = 5): void {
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
  nubes(q, t, 0.08, 4.4, 0.55, "#FFF1E0", "#F6C9A8", 4);
  nubes(q, t, 0.18, 5.2, 0.8, NIEVE, "#F3C6B0", 6.5);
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
function muelle(c: C, t: number): void {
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
  void t;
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
  quietas: [[0, 2.6], [5, 7.2], [10, 16.8], [18, 21.2], [23, 25.9]],
  pintar(q, t) {
    fondoPuerto(q, t);
    // La plaza y el muelle.
    q.capa(1, (c, v) => {
      plaza(c, v);
      cable(c, v, 3.7, 6.2);
      franja(c, TINTA, 6.1, 0.1, 0.1, 3.65);
      muelle(c, t);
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
      // El lazo de la amarilla se desata y hace de cuerda.
      const lanza = paso(t, 14.65, 15);
      if (t > 14.05 && t < 16.7) {
        const [ax, ay] = [TORRE_X + 0.3, PISOS[1] + 0.62];
        const recoge = paso(t, 16.25, 16.7);
        const [bx, by] = t < 14.65 ? [ax + 0.35 * paso(t, 14.05, 14.6), ay - 0.5 * paso(t, 14.05, 14.6)] : t < 15.625 ? [mezcla(ax + 0.35, CAE_X - 0.3, lanza), mezcla(ay - 0.5, -0.75, lanza) + Math.sin(lanza * Math.PI) * 1.1] : [TORRE_X + 0.4, mezcla(PISOS[3] + 0.3, ay, recoge)];
        const tensa = t > 15;
        cabo(c, [[ax, ay], [mezcla(ax, bx, 0.5), mezcla(ay, by, 0.5) + (tensa ? 0.02 : 0.5 * lanza - 0.2)], [bx, by]], 0.13);
        cabo(c, [[ax, ay], [mezcla(ax, bx, 0.5), mezcla(ay, by, 0.5) + (tensa ? 0.02 : 0.5 * lanza - 0.2)], [bx, by]], 0.08, COLORES.rosa);
      }
      // La turquesa.
      const pasos: Parada[] = [[0, 1.2, 0], [6.25, 1.2, 0], [7.4, 1.62, 0], [8.7, 1.72, 0], [9.375, CAE_X, -2, 1.4], [15.625, CAE_X, -1.1], [16.25, TORRE_X + baile * 3, PISOS[3], 1.3], ...alTranvia(21.375, PISOS[3], 2)];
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
      mar(c, t, v, -1.9, "#587ABD", "#A9C0E8", 1.5);
      for (const x of [-3.4, 8.2]) {
        poligono(c, "#3A3560", [x - 0.3, -4, x + 0.3, -4, x + 0.26, -0.75, x - 0.26, -0.75], 0);
        bola(c, x, -0.75, 0.36, "#3A3560", 0, 0.14);
        cabo(c, [[x, -1.1], [x + 2, -2.4], [x + 5, -1.6]], 0.12, "#3A3560");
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
const subida = (t: number) => (t < 24.375 ? 0 : Math.min((t - 24.375) ** 2 * 0.36, 0.6 + (t - 25.6) * 0.9 + Math.max(0, t - 25.6) ** 2 * 0.28));
const globoCiudad = (t: number): [number, number] => [GLOBO_X + subida(t) * 0.12, TECHO + 0.38 + Math.sin(t * 1.3) * 0.04 + subida(t)];

function fondoCiudad(q: Cuadro, t: number): void {
  const tarde = paso(t, 0, 30);
  q.cielo(mezclar("#FFD3B8", "#FF9F8A", tarde), mezclar("#F9C9CB", "#F2A6B8", tarde), mezclar("#C6CFE8", "#A9A0DC", tarde));
  sol(q, 2.4, 3.6 - tarde * 0.9, 1.05, "#FF7F6B", "#FFD27A");
  nubes(q, t, 0.1, 5.2, 0.7, "#FFE9E0", "#EDB4BE", 4.5);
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
  franja(c, mezclar(COLORES.piedra, "#8D7FB0", 0.35), v.izq, -3, v.der - v.izq, 3.12);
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
function edificio(c: C, t: number, v: Vista): void {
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
  void v;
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
    [14.2, 24.2, 11, 7.6], [15.2, 24.05, 12, 4.4], [16.1, 24, 12.25, 3.2], [16.6, 24.2, 11.7, 5], [17.5, 25.6, 10.2, 7.4], [19, 24.6, 14.6, 8], [20.3, 26.6, 10.6, 7], [21.7, 27.2, 10.4, 6.2], [22.5, 26.15, 9.4, 2.1], [24, 26.2, 9.42, 1.9],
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
        edificio(c, t, v);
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
        if (t >= bajan(i) && t < llega) actor(c, t, quien, [[bajan(i), de, 0.37], [bajan(i) + 0.42, de + 0.5, 0, 0.6], [llega, CASA_X + 1.75, 0.2]], {}, 0);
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
      const tira = Math.max(golpe(t, ...VUELTAS), 0);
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
        if (t > 17.5 && t < 20.7) pasajera(c, t, "amarilla", { cara: t < 18.4 ? "susto" : "feliz", mira: -1, alza: t > 18.6 && t < 19.8 ? 2 : 0 }, [0.25, mezcla(-0.35, 0.6, paso(t, 17.9, 18.2))]);
      });
      for (const [i, quien] of TODAS.entries()) {
        const sale = 11.3 + (3 - i) * 0.14;
        if (t < sale || dentro(quien) || (quien === "amarilla" && t > 17.5 && t < 20.7)) continue;
        const suelo = quien === "amarilla" ? 17.5 : 17.3 + i * 0.09;
        const [mx, my] = cesta(quien);
        const paradas: Parada[] = [[sale, CASA_X + 2.6, TECHO], [12, cola(i), TECHO], [llegan[i]! - 0.45, cola(i), TECHO], [llegan[i]!, TORRE_CIUDAD + baile * i, TECHO + PISOS[i]!, 0.9], [16.4 + i * 0.05, TORRE_CIUDAD + baile * i, TECHO + PISOS[i]!]];
        if (quien === "amarilla") paradas.push([suelo, GLOBO_X, TECHO + 0.7, 1.4], [20.7, GLOBO_X, TECHO + 0.9], [21.15, NORAY_X - 0.85, TECHO, 0.9], [25.15, NORAY_X - 0.85, TECHO], [25.625, mx, my, 0.9]);
        else paradas.push([suelo, suelos[quien], TECHO, 0.5], [18.7 + i * 0.1, suelos[quien], TECHO], [20 + i * 0.06, 25.3 - [0, 0, 0.75, 1.6][i]! - 0.3, TECHO], [montan[quien] - 0.5, 25.3 - [0, 0, 0.75, 1.6][i]! - 0.3, TECHO], [montan[quien], mx, my, 1.2]);
        const enTorre = t > llegan[i]! && t < 16.4;
        const cayendo = t > 16.4 && t < suelo;
        actor(c, t, quien, paradas, {
          cara: cayendo || (t > 16.3 && t < 17.6) ? "susto" : t > 15.3 && t < 16.4 && quien !== "turquesa" ? "miedo" : t > 17.6 && t < 18.7 ? "triste" : t > 24.2 && quien === "amarilla" ? "susto" : t > 22.4 && t < 24.1 && tira > 0.05 ? "miedo" : t > 19.8 ? "feliz" : "bien",
          ...(enTorre ? { mira: 1, alza: 1.6, giro: -baile * 0.5, aplasta: (golpe(t, llegan[i]! + 0.625) * 0.6) - (quien === "turquesa" ? estira : 0) } : {}),
          ...(cayendo ? { giro: Math.sin(entre(t, 16.4, suelo) * Math.PI) * (i % 2 ? -1.1 : 0.9) } : {}),
          ...(t > 17.6 && t < 19.6 && quien !== "amarilla" ? { mira: 1, alza: t < 18.3 ? 1 : 2 } : {}),
          ...(quien === "amarilla" && t > 21.2 && t < 25.1 ? { mira: 1, alza: t < 24.1 ? -0.6 : 1.4, giro: tira * 0.7, aplasta: tira * 0.5 } : {}),
        }, enTorre ? undefined : TECHO);
      }
      trozos(c, t, 24.12, NORAY_X, TECHO + 0.3, "#D9A05B", 7, 0.35);
    });
    // Lo que pasa muy cerca: un coche, una farola y, arriba, las nubes que se atraviesan.
    q.capa(1.6, (c, v) => {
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
      void v;
    });
    q.luz(bx, by + 1.5, 4, "#FFC46B", 0.22 * Math.max(rato(t, 24.4, 24.5, 25.3, 25.6), rato(t, 26.3, 26.4, 27.2, 27.5)));
  },
};

export const ESCENAS: Readonly<Record<NombreEscena, Escena>> = { puerto, ciudad, nubes: puerto, glaciar: puerto, final: puerto };
