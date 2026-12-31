// La mascota (novena versión): la caja turquesa de la historia, que explica el
// tutorial, dice los avisos y celebra o anima al acabar. Es solo un lienzo
// pequeño con su gesto; lo que dice lo escribe quien la llama. Se mueve sola
// mientras está a la vista; con movimiento reducido, un dibujo quieto.
import { linea, type C } from "./cine.ts";
import { ratioDePantalla } from "./dibujo.ts";
import { caja, type Cara } from "./reparto.ts";
import { COLORES } from "./temas.ts";

/** `habla`: mueve la boca al entrar; `senala`: hacia dónde mira, -1 a 1; `salta`: celebra. */
export type Gesto = { cara: Cara; habla?: boolean; senala?: number; salta?: boolean };

export const GESTOS = {
  explica: { cara: "bien", habla: true, senala: 0.8 },
  contenta: { cara: "feliz", habla: true, salta: true },
  asustada: { cara: "susto", habla: true },
  celebra: { cara: "feliz", salta: true },
  tranquila: { cara: "bien" },
  anima: { cara: "triste" },
} as const satisfies Record<string, Gesto>;

/** Lo que tarda en entrar y lo que está hablando, en segundos. */
const ENTRA_S = 0.35;
const HABLA_S = 1.5;
/** Metros que caben a lo ancho del lienzo: la caja, con sitio para saltar. */
const VISTA = 1.3;

export class Mascota {
  readonly canvas: HTMLCanvasElement;
  private gesto: Gesto = GESTOS.explica;
  private desde = 0;
  private marcha = 0;

  constructor(
    private readonly reducido: () => boolean,
    canvas: HTMLCanvasElement = document.createElement("canvas"),
  ) {
    this.canvas = canvas;
    canvas.classList.add("mascota");
    canvas.setAttribute("aria-hidden", "true");
  }

  /** Entra con este gesto, con el lienzo ya a la vista. */
  poner(gesto: Gesto): void {
    this.gesto = gesto;
    this.desde = performance.now();
    this.canvas.dataset.cara = gesto.cara;
    cancelAnimationFrame(this.marcha);
    this.pintar();
  }

  /** Vuelve a moverse donde estaba, tras haber estado oculta. */
  seguir(): void {
    cancelAnimationFrame(this.marcha);
    this.pintar();
  }

  private pintar = (): void => {
    const { canvas } = this;
    // Oculta o fuera de la página, se para: `poner` la despierta.
    if (!canvas.isConnected || canvas.clientWidth === 0) return;
    const lado = Math.round(canvas.clientWidth * ratioDePantalla());
    if (canvas.width !== lado) canvas.width = canvas.height = lado;
    const c = canvas.getContext("2d")!;
    const quieta = this.reducido();
    const t = quieta ? 9 : (performance.now() - this.desde) / 1000;
    const k = lado / VISTA;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, lado, lado);
    c.setTransform(k, 0, 0, -k, lado / 2, lado * 0.94);
    this.dibujar(c, t, quieta);
    if (!quieta) this.marcha = requestAnimationFrame(this.pintar);
  };

  private dibujar(c: C, t: number, quieta: boolean): void {
    const { cara, habla = false, senala = 0, salta = false } = this.gesto;
    const entra = Math.min(1, t / ENTRA_S);
    // Entra de un bote y se aplasta al caer.
    const rebota = t < ENTRA_S ? 0 : Math.exp(-(t - ENTRA_S) * 6) * Math.cos((t - ENTRA_S) * 18);
    const bote = salta && !quieta ? Math.max(0, Math.sin(t * 7)) * 0.2 : 0;
    const respira = quieta ? 0 : Math.sin(t * 2.4) * 0.012;
    const abre = habla && !quieta && t > ENTRA_S && t < HABLA_S ? Math.abs(Math.sin(t * 15)) * (0.55 + 0.45 * Math.sin(t * 6.1)) : 0;
    const y = (1 - entra) * -0.9 + bote;
    if (cara === "susto" && !quieta) c.translate(Math.sin(t * 40) * 0.012, 0);
    c.save();
    c.beginPath();
    c.rect(-1, 0, 2, 2);
    c.clip();
    caja(c, t, "turquesa", 0, Math.max(-0.9, y) + 0.03, { cara, mira: senala, aplasta: rebota * 0.16 + respira, giro: salta && !quieta ? Math.sin(t * 3.5) * 0.08 : 0, abre });
    c.restore();
    c.beginPath();
    c.moveTo(-0.55, 0.015);
    c.lineTo(0.55, 0.015);
    linea(c, 0.03, COLORES.tinta);
  }
}
