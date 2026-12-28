// La historia: enseña una escena de `escenas.ts` a pantalla completa, con su
// música. Aquí están el reloj, el lienzo con sus bandas de cine, el iris con
// que se abre y se cierra cada escena, el telón que la une con el juego y cómo
// se salta; los dibujos, en `escenas.ts`.
import { camaraEn, Cuadro, paso } from "./cine.ts";
import { ratioDePantalla } from "./dibujo.ts";
import { ESCENAS, type Escena, type NombreEscena } from "./escenas.ts";
import { ponerVoces } from "./reparto.ts";
import { COLORES } from "./temas.ts";

/** Lo que se espera, como mucho, a que llegue la música: con mala conexión, la escena sale sin ella y la coge después. */
const ESPERA_MUSICA_MS = 1500;
/** Al volver de un tirón, la escena sigue por donde iba. */
const TIRON_MS = 250;
/** El toque que abre la escena no la salta. */
const SIN_TOQUES_MS = 700;
/** Las bandas de cine: lo que tapan como poco, y lo más alta que puede ser la imagen para su ancho. */
const BANDA = 0.065;
const ALTO_MAXIMO = 1.3;
/** Lo que tarda el telón en cerrarse sobre el juego y en abrirse después. */
const TELON_MS = 420;
/** El iris: se abre un poco, espera sobre lo que importa y se abre del todo; al final, al revés. */
export const IRIS_S = 1.5;
const OJO = 0.3;

export type AccionesHistoria = {
  /** La escena ha terminado o, `saltada`, se ha cortado. */
  acabar(nombre: NombreEscena, saltada: boolean): void;
  /** ¿Se puede empezar ya con su música? */
  musicaLista(): boolean;
  reducido(): boolean;
};

const porId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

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

export class Historia {
  private nombre: NombreEscena | null = null;
  private proyector: Proyector | null = null;
  private segundos = 0;
  private empezada = false;
  private abiertaEn = 0;
  private ultimo = 0;
  private cerrando = false;
  private marcha: Animation | null = null;

  constructor(private readonly acciones: AccionesHistoria) {
    porId("historia-saltar").addEventListener("click", (evento) => {
      evento.stopPropagation();
      this.acabar();
    });
    // La tecla que la abrió, aún apretada, no la salta.
    porId("historia-saltar").addEventListener("keydown", (evento) => {
      if (evento.repeat) evento.preventDefault();
    });
    porId("historia").addEventListener("click", () => {
      if (performance.now() - this.abiertaEn > SIN_TOQUES_MS) this.acabar();
    });
    window.addEventListener("resize", () => this.proyector?.ajustar());
    // Mientras se cierra el telón no se toca nada del juego.
    window.addEventListener("keydown", (evento) => this.cerrando && (evento.preventDefault(), evento.stopImmediatePropagation()), true);
  }

  get abierta(): boolean {
    return this.nombre !== null;
  }

  /** Por dónde va la escena, para su música. */
  get segundo(): number {
    return this.segundos;
  }

  /** El telón: un círculo que se cierra sobre el juego (y entonces, `despues`) o que se abre sobre él. */
  private telon(abre: boolean, despues?: () => void): void {
    if (this.acciones.reducido()) return despues?.();
    const telon = porId("telon");
    telon.hidden = false;
    // Si aún se estaba abriendo, manda el último.
    this.marcha?.cancel();
    this.cerrando = !abre;
    const lados = ["0", "150vmax"].map((lado) => ({ width: lado, height: lado }));
    const marcha = this.marcha = telon.firstElementChild!.animate(lados, { duration: TELON_MS, easing: "ease-in-out", direction: abre ? "normal" : "reverse", fill: "both" });
    marcha.onfinish = () => {
      this.cerrando = false;
      despues?.();
      telon.hidden = true;
      marcha.cancel();
    };
  }

  /** Cierra el telón sobre lo que se ve y, a oscuras, `cambia` a la escena. Entre dos escenas no hace falta. */
  entrar(cambia: () => void): void {
    this.telon(false, cambia);
  }

  /** Empieza la escena, con `#historia` ya a la vista. */
  abrir(nombre: NombreEscena): void {
    this.nombre = nombre;
    ponerVoces(nombre);
    this.segundos = 0;
    this.empezada = false;
    this.abiertaEn = this.ultimo = performance.now();
    const canvas = document.createElement("canvas");
    porId("historia-planos").replaceChildren(canvas);
    this.proyector = new Proyector(canvas, ESCENAS[nombre]);
    porId("historia").dataset.escena = nombre;
    porId("historia").dataset.plano = "0";
    porId("historia-saltar").focus();
  }

  acabar(saltada = true): void {
    const nombre = this.nombre;
    if (!nombre) return;
    this.nombre = null;
    // Su lienzo ocupa memoria: fuera.
    this.proyector = null;
    porId("historia-planos").replaceChildren();
    delete porId("historia").dataset.escena;
    this.acciones.acabar(nombre, saltada);
    if (!this.nombre) this.telon(true);
  }

  /** En cada fotograma, mientras está abierta. */
  dibujar(ahora: number): void {
    if (!this.nombre) return;
    const escena: Escena = ESCENAS[this.nombre];
    const pasado = Math.min(TIRON_MS, Math.max(0, ahora - this.ultimo));
    this.ultimo = ahora;
    if (!this.empezada) this.empezada = this.acciones.musicaLista() || ahora - this.abiertaEn > ESPERA_MUSICA_MS;
    if (this.empezada) this.segundos += pasado / 1000;
    if (this.segundos >= escena.dura) {
      this.acabar(false);
      return;
    }
    const quieta = this.acciones.reducido();
    const vineta = quietaEn(escena, this.segundos);
    porId("historia").dataset.plano = String(vineta);
    this.proyector?.pintar(quieta ? escena.quietas[vineta]![1] : this.segundos, quieta);
  }
}
