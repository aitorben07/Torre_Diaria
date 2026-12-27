// Ganchos y estelas de la grúa (sexta versión): solo dibujo, no cambian la
// partida. Medidas en metros con la y hacia arriba, como en el mundo. El gancho
// va de la pieza (`y` − 0,22) al cable (`y` + 0,16). La estela son marcas que
// deja la pieza al caer y se borran solas.
import { COLORES, mezclar } from "./temas.ts";

const CONTORNO = 0.03;

type Contexto = CanvasRenderingContext2D;

/** Trazo de color con borde de tinta: el mismo camino dos veces. */
function tubo(c: Contexto, ruta: Path2D, color: string, ancho: number): void {
  c.strokeStyle = COLORES.tinta;
  c.lineWidth = ancho + 2 * CONTORNO;
  c.stroke(ruta);
  c.strokeStyle = color;
  c.lineWidth = ancho;
  c.stroke(ruta);
}

function relleno(c: Contexto, ruta: Path2D, color: string): void {
  c.fillStyle = color;
  c.fill(ruta);
  c.strokeStyle = COLORES.tinta;
  c.lineWidth = CONTORNO;
  c.stroke(ruta);
}

/** Cada gancho, con el origen en el centro de su sitio. */
const GANCHOS: Readonly<Record<string, (c: Contexto) => void>> = {
  "gancho-clasico": (c) => {
    c.fillStyle = COLORES.amarillo;
    c.strokeStyle = COLORES.tinta;
    c.lineWidth = CONTORNO;
    c.beginPath();
    c.rect(-0.13, 0.02, 0.26, 0.14);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(0, 0.02);
    c.lineTo(0, -0.2);
    c.stroke();
  },
  "gancho-ancla": (c) => {
    const ancla = new Path2D();
    ancla.moveTo(0, 0.12);
    ancla.lineTo(0, -0.17);
    ancla.moveTo(-0.13, 0.05);
    ancla.lineTo(0.13, 0.05);
    ancla.moveTo(-0.24, -0.02);
    ancla.quadraticCurveTo(-0.2, -0.17, 0, -0.17);
    ancla.quadraticCurveTo(0.2, -0.17, 0.24, -0.02);
    tubo(c, ancla, COLORES.azul, 0.06);
    const argolla = new Path2D();
    argolla.arc(0, 0.16, 0.05, 0, Math.PI * 2);
    relleno(c, argolla, COLORES.papel);
  },
  "gancho-iman": (c) => {
    // Herradura con los polos hacia la pieza.
    c.lineCap = "butt";
    const cuerpo = new Path2D();
    cuerpo.moveTo(-0.15, -0.2);
    cuerpo.lineTo(-0.15, 0);
    cuerpo.arc(0, 0, 0.15, Math.PI, 0, true);
    cuerpo.lineTo(0.15, -0.2);
    tubo(c, cuerpo, COLORES.rosa, 0.11);
    for (const x of [-0.15, 0.15]) {
      const polo = new Path2D();
      polo.rect(x - 0.07, -0.21, 0.14, 0.09);
      relleno(c, polo, COLORES.papel);
    }
  },
  "gancho-mano": (c) => {
    // Guante que coge la pieza: puño, palma y tres dedos.
    const dedos = new Path2D();
    for (const x of [-0.13, 0, 0.13]) {
      dedos.moveTo(x, -0.04);
      dedos.lineTo(x * 1.25, -0.16);
    }
    tubo(c, dedos, COLORES.papel, 0.08);
    const palma = new Path2D();
    palma.roundRect(-0.19, -0.09, 0.38, 0.17, 0.06);
    relleno(c, palma, COLORES.papel);
    const puno = new Path2D();
    puno.roundRect(-0.12, 0.06, 0.24, 0.11, 0.03);
    relleno(c, puno, COLORES.turquesa);
  },
  "gancho-garra": (c) => {
    const pinzas = new Path2D();
    for (const lado of [-1, 1]) {
      pinzas.moveTo(lado * 0.05, 0.06);
      pinzas.quadraticCurveTo(lado * 0.3, 0.06, lado * 0.25, -0.08);
      pinzas.lineTo(lado * 0.13, -0.18);
    }
    pinzas.moveTo(0, 0);
    pinzas.lineTo(0, -0.17);
    tubo(c, pinzas, COLORES.plata, 0.055);
    const eje = new Path2D();
    eje.arc(0, 0.07, 0.1, 0, Math.PI * 2);
    relleno(c, eje, COLORES.naranja);
  },
  "gancho-corona": (c) => {
    c.strokeStyle = COLORES.tinta;
    c.lineWidth = CONTORNO;
    c.beginPath();
    c.moveTo(0, -0.1);
    c.lineTo(0, -0.21);
    c.stroke();
    const corona = new Path2D();
    corona.moveTo(-0.2, -0.13);
    corona.lineTo(-0.25, 0.13);
    corona.lineTo(-0.11, 0.02);
    corona.lineTo(0, 0.17);
    corona.lineTo(0.11, 0.02);
    corona.lineTo(0.25, 0.13);
    corona.lineTo(0.2, -0.13);
    corona.closePath();
    relleno(c, corona, COLORES.amarillo);
    for (const [x, color] of [[-0.11, COLORES.turquesa], [0, COLORES.rosa], [0.11, COLORES.turquesa]] as const) {
      const gema = new Path2D();
      gema.arc(x, -0.06, 0.035, 0, Math.PI * 2);
      relleno(c, gema, color);
    }
  },
};

/** Ganchos que se saben pintar, para comprobar que no falta ninguno del catálogo. */
export const GANCHOS_DIBUJO: readonly string[] = Object.keys(GANCHOS);

/** Pinta el gancho en (`x`, `y`); uno desconocido, el clásico. */
export function pintarGancho(c: Contexto, id: string, x: number, y: number): void {
  c.save();
  c.translate(x, y);
  c.lineCap = "round";
  c.lineJoin = "round";
  (GANCHOS[id] ?? GANCHOS["gancho-clasico"]!)(c);
  c.restore();
}

/** Metros que baja la pieza entre dos marcas de la estela. */
export const PASO_ESTELA = 0.14;
/** Lo que dura cada marca, en ms. */
export const VIDA_ESTELA = 420;
/** Marcas que se guardan como mucho. */
export const MARCAS_MAX = 24;

type Marca = { x: number; y: number; desde: number; n: number };

const ARCOIRIS = [COLORES.rosa, COLORES.naranja, COLORES.amarillo, COLORES.verde, COLORES.azul] as const;
const BURBUJA = mezclar(COLORES.papel, COLORES.turquesa, 0.35);

/** Marca `n` con lo que le `queda` (de 1 a 0); `sube` es 0 con movimiento reducido. */
const MARCAS: Readonly<Record<string, (c: Contexto, marca: Marca, queda: number, sube: number) => void>> = {
  "estela-puntos": (c, { x, y, n }, queda) => {
    const punto = new Path2D();
    punto.arc(x + (n % 2 === 0 ? -0.09 : 0.09), y, 0.03 + 0.055 * queda, 0, Math.PI * 2);
    relleno(c, punto, n % 2 === 0 ? COLORES.rosa : COLORES.amarillo);
  },
  "estela-burbujas": (c, { x, y, n }, queda, sube) => {
    const cx = x + [-0.17, 0.08, -0.04, 0.19][n % 4]!;
    const cy = y + sube * 0.25;
    const radio = [0.11, 0.07, 0.09, 0.06][n % 4]!;
    c.globalAlpha = Math.min(1, queda * 2);
    const burbuja = new Path2D();
    burbuja.arc(cx, cy, radio, 0, Math.PI * 2);
    relleno(c, burbuja, BURBUJA);
    c.fillStyle = COLORES.papel;
    c.beginPath();
    c.arc(cx - radio * 0.35, cy + radio * 0.35, radio * 0.25, 0, Math.PI * 2);
    c.fill();
  },
  "estela-chispas": (c, { x, y, n }, queda) => {
    const cx = x + [-0.14, 0.12, 0][n % 3]!;
    const r = 0.05 + 0.11 * queda;
    const chispa = new Path2D();
    for (let i = 0; i < 8; i++) {
      const angulo = (i * Math.PI) / 4 + n * 0.4;
      const radio = i % 2 === 0 ? r : r * 0.35;
      chispa.lineTo(cx + Math.cos(angulo) * radio, y + Math.sin(angulo) * radio);
    }
    chispa.closePath();
    relleno(c, chispa, n % 3 === 2 ? COLORES.naranja : COLORES.amarillo);
  },
};

/** Estelas que se saben pintar, además de «ninguna». */
export const ESTELAS_DIBUJO: readonly string[] = [...Object.keys(MARCAS), "estela-arcoiris"];

/** Las marcas que va dejando la pieza que cae. */
export class Rastro {
  private marcas: Marca[] = [];
  private cuantas = 0;

  /** La pieza que cae pasa por (`x`, `y`): deja una marca si ha bajado lo bastante desde la anterior. */
  seguir(x: number, y: number, ahora: number): void {
    const ultima = this.marcas.at(-1);
    if (ultima && ultima.y - y < PASO_ESTELA && ultima.y >= y) return;
    this.marcas.push({ x, y, desde: ahora, n: this.cuantas++ });
    if (this.marcas.length > MARCAS_MAX) this.marcas.shift();
  }

  vaciar(): void {
    this.marcas = [];
    this.cuantas = 0;
  }

  /** Marcas que aún se ven. */
  get vivas(): number {
    return this.marcas.length;
  }

  pintar(c: Contexto, id: string, ahora: number, reducido = false): void {
    this.marcas = this.marcas.filter((m) => ahora - m.desde < VIDA_ESTELA);
    if (this.marcas.length === 0) return;
    const queda = (m: Marca) => 1 - (ahora - m.desde) / VIDA_ESTELA;
    c.save();
    c.lineJoin = "round";
    if (id === "estela-arcoiris") {
      // Cinco franjas de marca en marca, más finas cuanto más viejas.
      c.lineCap = "butt";
      for (let i = 1; i < this.marcas.length; i++) {
        const [a, b] = [this.marcas[i - 1]!, this.marcas[i]!];
        // De otra pieza, que ya había caído.
        if (b.y > a.y) continue;
        const ancho = (m: Marca) => 0.075 * Math.min(1, queda(m) * 1.5);
        const medio = ARCOIRIS.length / 2;
        c.fillStyle = COLORES.tinta;
        franja(c, a, b, (m) => [-medio * ancho(m) - CONTORNO, medio * ancho(m) + CONTORNO]);
        for (const [j, color] of ARCOIRIS.entries()) {
          c.fillStyle = color;
          franja(c, a, b, (m) => [(j - medio) * ancho(m), (j + 1 - medio) * ancho(m)]);
        }
      }
    } else {
      const marcar = MARCAS[id];
      if (marcar) for (const m of this.marcas) marcar(c, m, queda(m), reducido ? 0 : 1 - queda(m));
    }
    c.restore();
  }
}

/** Trozo de franja entre dos marcas; `bordes` da los metros a la derecha de cada una. Pisa un poco la anterior para que no se vea la junta. */
function franja(c: Contexto, a: Marca, b: Marca, bordes: (m: Marca) => [number, number]): void {
  const [desdeA, hastaA] = bordes(a);
  const [desdeB, hastaB] = bordes(b);
  c.beginPath();
  c.moveTo(a.x + desdeA, a.y + 0.02);
  c.lineTo(a.x + hastaA, a.y + 0.02);
  c.lineTo(b.x + hastaB, b.y);
  c.lineTo(b.x + desdeB, b.y);
  c.fill();
}
