// Los balcones de los niveles (duodécima versión): junto a la torre hay
// algo del lugar —un faro, un edificio, islotes o un acantilado— y en cada
// balcón espera una de las cajas de la historia. Cuando la torre llega a su
// altura, salta a ella. Va a la izquierda: a la derecha están los botones. Solo dibujo: quién sube y cuándo lo dice la simulación.
// En metros del mundo: no se mueven con la base móvil.
import type { BalconVisible } from "../logica/simulacion.ts";
import { caja, CAJAS, type Quien } from "./cajas.ts";
import { bola, destello, entre, franja, linea, nube, NIEVE, PAPEL, paso, poligono, suerte, TINTA, type C } from "./cine.ts";
import { COLORES, mezclar, oscurecer } from "./temas.ts";

/** Centro del balcón y la mitad de su ancho: la pieza que se mece no llega casi nunca, y pasa por delante. */
export const BALCON_X = -3.85;
const MEDIO = 0.68;
/** Por dónde empieza lo que sale del mar. */
const PIE = -1.2;
const ESPERAN: readonly Quien[] = ["amarilla", "rosa", "morada", "turquesa"];
const ESCALA = 0.85;
/** El salto a la torre, lo que se queda arriba y cuándo se mete en ella, en segundos. */
const SALTO_S = 0.75;
const FIN_S = 1.9;

type Salto = { quien: Quien; desde: number; altura: number; x: number; y: number };

export class Balcones {
  private saltos: Salto[] = [];

  reiniciar(): void {
    this.saltos = [];
  }

  /** La del balcón `i` salta a la torre, en (x, y) de la plataforma. */
  saltar(i: number, { altura }: BalconVisible, x: number, y: number, ahora: number): void {
    this.saltos.push({ quien: ESPERAN[i % 4]!, desde: ahora, altura, x, y });
  }

  /** Detrás de la torre: lo del lugar, sus balcones y quien espera. `t`, en segundos; con 0, quietos. */
  detras(c: C, t: number, balcones: readonly BalconVisible[], escenario: string): void {
    c.save();
    c.lineJoin = c.lineCap = "round";
    if (escenario !== "nubes") {
      const alturas = balcones.map((b) => b.altura);
      c.save();
      // Se dibuja hacia fuera.
      c.scale(-1, 1);
      (escenario === "ciudad" ? edificio : escenario === "glaciar" ? acantilado : faro)(c, t, Math.max(...alturas), alturas);
      c.restore();
    }
    const siguiente = balcones.findIndex((b) => !b.subida);
    for (const [i, b] of balcones.entries()) {
      const flota = escenario === "nubes" ? Math.sin(t * 1.1 + i * 2) * 0.05 : 0;
      const x = BALCON_X;
      const y = b.altura + flota;
      suelo(c, x, y, escenario, i === siguiente);
      if (b.subida) {
        banderin(c, x - 0.3, y, t);
        continue;
      }
      const quien = ESPERAN[i % 4]!;
      if (i !== siguiente) {
        caja(c, t + i, quien, x, y, { escala: ESCALA, mira: 1 });
        continue;
      }
      // La siguiente da saltitos y hace señas.
      const bote = Math.abs(Math.sin(t * 4.2)) * 0.14;
      caja(c, t, quien, x, y + bote, { escala: ESCALA, mira: 1, alza: -0.5, cara: "feliz", giro: Math.sin(t * 4.2) * 0.06 });
      const alto = y + CAJAS[quien].h * ESCALA + 0.42 + Math.sin(t * 5) * 0.06;
      poligono(c, oscurecer(COLORES.rosa, 0.45), [x - 0.16, alto + 0.24, x + 0.24, alto + 0.24, x + 0.04, alto - 0.04], 0);
      poligono(c, COLORES.rosa, [x - 0.2, alto + 0.28, x + 0.2, alto + 0.28, x, alto], 0.035);
    }
    c.restore();
  }

  /** Delante de todo: las que saltan. */
  delante(c: C, ahora: number, plataforma: number, quieto: boolean): void {
    this.saltos = this.saltos.filter((s) => ahora - s.desde < FIN_S * 1000);
    if (quieto) return;
    for (const { quien, desde, altura, x, y } of this.saltos) {
      const s = (ahora - desde) / 1000;
      const u = entre(s, 0, SALTO_S);
      const [x0, x1] = [BALCON_X, x + plataforma];
      const alto = 0.9 + Math.max(0, y - altura) * 0.4;
      const px = x0 + (x1 - x0) * u;
      const py = altura + (y - altura) * u + 4 * alto * u * (1 - u);
      const cae = s - SALTO_S;
      const aplasta = cae > 0 && cae < 0.5 ? 0.25 * Math.cos(cae * 14) * Math.exp(-cae * 6.5) : 0;
      // Arriba, se mete en la torre.
      const guarda = 1 - paso(s, FIN_S - 0.35, FIN_S);
      caja(c, s, quien, px, py, { escala: ESCALA * guarda, cara: "feliz", giro: u * (1 - u) * 1.6, aplasta, mira: 1 });
      if (cae > 0) destello(c, px + 0.45, py + 0.8, 0.16 * guarda * Math.abs(Math.sin(cae * 7)));
    }
  }
}

/** Donde se apoya cada una; el siguiente, amarillo, para que se vea la altura a la que hay que llegar. */
function suelo(c: C, x: number, y: number, escenario: string, siguiente: boolean): void {
  const izq = x - MEDIO;
  if (escenario === "nubes") {
    poligono(c, mezclar(COLORES.violeta, COLORES.tinta, 0.25), [izq + 0.05, y - 0.1, x - 0.3, y - 0.55, x + 0.05, y - 0.8, x + 0.35, y - 0.5, x + MEDIO - 0.05, y - 0.1]);
    nube(c, x - 0.1, y - 0.62, 0.5);
  } else if (escenario !== "glaciar") {
    // Las escuadras que lo sujetan.
    c.beginPath();
    for (const dx of [-0.35, 0.35]) {
      c.moveTo(x + dx, y - 0.14);
      c.lineTo(x + dx - 0.22, y - 0.42);
    }
    linea(c, 0.06);
  }
  const color = siguiente ? COLORES.amarillo : escenario === "glaciar" ? NIEVE : escenario === "nubes" ? COLORES.verde : escenario === "ciudad" ? COLORES.plata : mezclar(COLORES.naranja, COLORES.tinta, 0.25);
  franja(c, TINTA, izq + 0.05, y - 0.2, MEDIO * 2, 0.16);
  franja(c, color, izq, y - 0.16, MEDIO * 2, 0.16);
  c.beginPath();
  c.rect(izq, y - 0.16, MEDIO * 2, 0.16);
  linea(c);
}

/** El que ya está vacío se queda con su banderín. */
function banderin(c: C, x: number, y: number, t: number): void {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x, y + 0.75);
  linea(c, 0.045);
  poligono(c, COLORES.verde, [x, y + 0.75, x - 0.4, y + 0.6 + Math.sin(t * 3) * 0.03, x, y + 0.42], 0.03);
}

/** Ventana con marco; encendida, amarilla. */
function ventana(c: C, x: number, y: number, ancho: number, alto: number, color: string): void {
  franja(c, color, x, y, ancho, alto);
  c.beginPath();
  c.rect(x, y, ancho, alto);
  linea(c, 0.025);
}

function faro(c: C, t: number, cima: number): void {
  const [abajo, arriba] = [PIE, cima + 1.35];
  const medio = (y: number) => 0.62 - 0.2 * entre(y, abajo, arriba);
  const x = 4.05;
  poligono(c, TINTA, [x - 0.56, abajo, x + 0.68, abajo, x + 0.48, arriba, x - 0.36, arriba], 0);
  for (let i = 0, y = abajo; y < arriba; i++, y += 0.75) {
    const y2 = Math.min(arriba, y + 0.75);
    poligono(c, i % 2 ? PAPEL : COLORES.rosa, [x - medio(y), y, x + medio(y), y, x + medio(y2), y2, x - medio(y2), y2], 0);
  }
  poligono(c, "transparent", [x - medio(abajo), abajo, x + medio(abajo), abajo, x + medio(arriba), arriba, x - medio(arriba), arriba]);
  ventana(c, x - 0.3, arriba, 0.6, 0.45, mezclar(COLORES.amarillo, PAPEL, 0.3 + 0.3 * Math.sin(t * 2)));
  poligono(c, COLORES.rosa, [x - 0.42, arriba + 0.45, x + 0.42, arriba + 0.45, x, arriba + 0.85]);
}

function edificio(c: C, _t: number, cima: number, suyos: readonly number[]): void {
  const arriba = cima + 1.35;
  const [izq, ancho] = [3.3, 2.6];
  franja(c, TINTA, izq + 0.06, PIE, ancho, arriba - PIE - 0.06);
  franja(c, mezclar(COLORES.azul, COLORES.tinta, 0.35), izq, PIE, ancho, arriba - PIE);
  franja(c, COLORES.plata, izq - 0.08, arriba - 0.02, ancho + 0.16, 0.14);
  for (let i = 0, y = 0.1; y < arriba - 0.7; i++, y += 0.85) {
    if (suyos.some((a) => y + 0.55 > a - 0.5 && y < a + 1.15)) continue;
    for (const [j, dx] of [0.2, 0.8, 1.4, 2].entries()) ventana(c, izq + dx, y, 0.36, 0.5, suerte(i * 4 + j) < 0.45 ? COLORES.amarillo : mezclar(COLORES.tinta, COLORES.azul, 0.25));
  }
  // La puerta que da a cada balcón.
  for (const a of suyos) ventana(c, -BALCON_X - 0.42, a, 0.84, 1.05, mezclar(COLORES.naranja, PAPEL, 0.45));
  c.beginPath();
  c.moveTo(izq, PIE);
  c.lineTo(izq, arriba);
  c.lineTo(izq + ancho, arriba);
  linea(c);
}

function acantilado(c: C, _t: number, cima: number, suyos: readonly number[]): void {
  const hielo = mezclar(COLORES.azul, NIEVE, 0.62);
  // La pared entra y sale; bajo cada saliente, asoma hasta él.
  const puntos: number[] = [7, PIE, 3.35, PIE];
  for (let i = 0, y = PIE + 0.6; y < cima + 1.2; i++, y += 0.55) puntos.push(suyos.some((a) => Math.abs(y - a + 0.35) < 0.3) ? 3.3 : 3.55 + suerte(i + 3) * 0.35, y);
  puntos.push(4.1, cima + 1.5, 4.7, cima + 1.75, 7, cima + 1.6);
  poligono(c, hielo, puntos);
  c.beginPath();
  for (let i = 0, y = 0.2; y < cima + 1; i++, y += 0.9) {
    const x = 4 + suerte(i + 11) * 0.7;
    c.moveTo(x, y);
    c.lineTo(x + 0.2, y + 0.4);
    c.lineTo(x + 0.05, y + 0.6);
  }
  linea(c, 0.03, mezclar(COLORES.azul, NIEVE, 0.25));
  for (const [i, dx] of [0, 0.7, 1.5].entries()) bola(c, 4.35 + dx, cima + 1.62, 0.5, NIEVE, 0, 0.14 + i * 0.02);
}
