// El proyector de la historia: el lienzo con sus bandas de cine, el iris con que
// se abre y se cierra cada escena y el grano. Con él van los dibujos de
// `escenas.ts`: todo esto se descarga aparte, cuando va a verse (novena versión).
import { camaraEn, Cuadro, paso } from "./cine.ts";
import { ratioDePantalla } from "./dibujo.ts";
import type { Escena } from "./escenas.ts";
import { COLORES } from "./temas.ts";

export { ESCENAS } from "./escenas.ts";
export { ponerVoces } from "./reparto.ts";

/** Las bandas de cine: lo que tapan como poco, y lo más alta que puede ser la imagen para su ancho. */
const BANDA = 0.065;
const ALTO_MAXIMO = 1.3;
/** El iris: se abre un poco, espera sobre lo que importa y se abre del todo; al final, al revés. */
export const IRIS_S = 1.5;
const OJO = 0.3;

/** La viñeta que toca en `segundo`: la última que ya ha empezado. */
export function quietaEn(escena: Escena, segundo: number): number {
  return Math.max(0, escena.quietas.findLastIndex(([desde]) => segundo >= desde));
}

/** Cuánto se abre el iris en `t`, de 0 a 1. */
export function iris(t: number, dura: number): number {
  const abre = (u: number) => OJO * paso(u, 0.05, 0.4) + (1 - OJO) * paso(u, 0.75, IRIS_S);
  return Math.min(abre(t), abre(dura - t));
}

/** Una escena ya montada en su lienzo: pinta el segundo que se le pida. */
export class Proyector {
  private readonly c: CanvasRenderingContext2D;
  private grano: CanvasPattern | null = null;
  private pintado = -1;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly escena: Escena,
  ) {
    this.c = canvas.getContext("2d")!;
    this.ajustar();
  }

  ajustar(): void {
    const { width, height } = this.canvas.getBoundingClientRect();
    const ratio = ratioDePantalla();
    this.canvas.width = Math.max(1, Math.round(width * ratio));
    this.canvas.height = Math.max(1, Math.round(height * ratio));
    this.grano ??= this.crearGrano();
    this.pintado = -1;
  }

  /** `quieta`: sin iris. */
  pintar(t: number, quieta: boolean): void {
    // Mientras llega la música o con movimiento reducido, con una vez basta.
    if (t === this.pintado) return;
    this.pintado = t;
    const { c, escena } = this;
    const { width: w, height: h } = this.canvas;
    const alto = Math.min(h * (1 - 2 * BANDA), w * ALTO_MAXIMO);
    const cam = camaraEn(t, escena.tomas, quieta ? [] : escena.golpes);
    const q = new Cuadro(c, w, h, alto, cam);
    c.setTransform(1, 0, 0, 1, 0, 0);
    escena.pintar(q, t);
    this.revelar(q, t);
    c.fillStyle = COLORES.tinta;
    const abierto = quieta ? 1 : iris(t, escena.dura);
    if (abierto < 1) {
      const [x, y] = q.punto(...escena.foco(t));
      // Con el iris cerrado del todo no queda ni un punto.
      const lejos = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
      c.beginPath();
      c.rect(0, 0, w, h);
      const pequeno = Math.min(w, alto) * 0.33;
      const r = abierto <= OJO ? (abierto / OJO) * pequeno : pequeno + ((abierto - OJO) / (1 - OJO)) * (lejos - pequeno);
      c.arc(x, y, r, 0, Math.PI * 2, true);
      c.fill();
    }
    const banda = (h - alto) / 2;
    c.fillRect(0, 0, w, banda);
    c.fillRect(0, h - banda, w, banda + 1);
  }

  /** El papel y la lente: algo de grano que se mueve y los bordes más oscuros. */
  private revelar({ w, h, alto }: Cuadro, t: number): void {
    const { c } = this;
    if (this.grano) {
      const n = Math.floor(t * 10);
      c.save();
      c.translate((n * 53) % 128, (n * 97) % 128);
      c.fillStyle = this.grano;
      c.fillRect(-128, -128, w + 256, h + 256);
      c.restore();
    }
    const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, alto) * 0.45, w / 2, h / 2, Math.hypot(w, alto) * 0.56);
    g.addColorStop(0, `${COLORES.tinta}00`);
    g.addColorStop(1, `${COLORES.tinta}48`);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }

  private crearGrano(): CanvasPattern | null {
    const lado = 128;
    const papel = document.createElement("canvas");
    papel.width = papel.height = lado;
    const p = papel.getContext("2d")!;
    const datos = p.createImageData(lado, lado);
    for (let i = 0; i < datos.data.length; i += 4) {
      const claro = Math.random() < 0.5;
      datos.data.set([claro ? 255 : 30, claro ? 250 : 27, claro ? 235 : 51, Math.random() ** 3 * 26], i);
    }
    p.putImageData(datos, 0, 0);
    return this.c.createPattern(papel, "repeat");
  }
}
