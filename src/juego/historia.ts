// La historia: enseña una escena de `escenas.ts` a pantalla completa, con su
// música. Aquí están el reloj, el telón que la une con el juego y cómo se
// salta; el lienzo y los dibujos (`proyector.ts`) se descargan aparte, sin
// prisa, para no cargarlos al abrir el juego.
import type { NombreEscena } from "./escenas.ts";
import type { Proyector } from "./proyector.ts";

type Cine = typeof import("./proyector.ts");
/** Las escenas, en su orden. */
export const NOMBRES_ESCENAS: readonly NombreEscena[] = ["puerto", "ciudad", "nubes", "glaciar", "final"];

/** Lo que se espera, como mucho, a que llegue la música: con mala conexión, la escena sale sin ella y la coge después. */
const ESPERA_MUSICA_MS = 1500;
/** Al volver de un tirón, la escena sigue por donde iba. */
const TIRON_MS = 250;
/** El toque que abre la escena no la salta. */
const SIN_TOQUES_MS = 700;
/** Lo que tarda el telón en cerrarse sobre el juego y en abrirse después. */
const TELON_MS = 420;

export type AccionesHistoria = {
  /** La escena ha terminado o, `saltada`, se ha cortado. */
  acabar(nombre: NombreEscena, saltada: boolean, vista: boolean): void;
  /** ¿Se puede empezar ya con su música? */
  musicaLista(): boolean;
  reducido(): boolean;
};

const porId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export class Historia {
  private nombre: NombreEscena | null = null;
  private proyector: Proyector | null = null;
  private segundos = 0;
  private empezada = false;
  private abiertaEn = 0;
  private ultimo = 0;
  private cerrando = false;
  private marcha: Animation | null = null;
  private cine: Cine | null = null;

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

  /** Descarga el cine, si aún no está. */
  async precargar(): Promise<Cine | null> {
    try {
      this.cine ??= await import("./proyector.ts");
    } catch {
      // Sin conexión y sin guardar: `abrir` lo resuelve.
    }
    return this.cine;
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
    this.segundos = 0;
    this.empezada = false;
    this.abiertaEn = this.ultimo = performance.now();
    void this.precargar().then((cine) => {
      if (this.nombre !== nombre || this.proyector) return;
      // Si no se ha podido descargar, el juego sigue sin ella.
      if (!cine) return this.acabar(true, false);
      cine.ponerVoces(nombre);
      const canvas = document.createElement("canvas");
      porId("historia-planos").replaceChildren(canvas);
      this.proyector = new cine.Proyector(canvas, cine.ESCENAS[nombre]);
    });
    porId("historia").dataset.escena = nombre;
    porId("historia").dataset.plano = "0";
    porId("historia-saltar").focus();
  }

  /** `vista`: false si no se ha podido descargar; queda para otra vez. */
  acabar(saltada = true, vista = true): void {
    const nombre = this.nombre;
    if (!nombre) return;
    this.nombre = null;
    // Su lienzo ocupa memoria: fuera.
    this.proyector = null;
    porId("historia-planos").replaceChildren();
    delete porId("historia").dataset.escena;
    this.acciones.acabar(nombre, saltada, vista);
    if (!this.nombre) this.telon(true);
  }

  /** En cada fotograma, mientras está abierta. */
  dibujar(ahora: number): void {
    const { cine, proyector } = this;
    if (!this.nombre) return;
    if (!cine || !proyector) {
      this.ultimo = ahora;
      return;
    }
    const escena = cine.ESCENAS[this.nombre];
    const pasado = Math.min(TIRON_MS, Math.max(0, ahora - this.ultimo));
    this.ultimo = ahora;
    if (!this.empezada) this.empezada = this.acciones.musicaLista() || ahora - this.abiertaEn > ESPERA_MUSICA_MS;
    if (this.empezada) this.segundos += pasado / 1000;
    if (this.segundos >= escena.dura) {
      this.acabar(false);
      return;
    }
    const quieta = this.acciones.reducido();
    const vineta = cine.quietaEn(escena, this.segundos);
    porId("historia").dataset.plano = String(vineta);
    proyector.pintar(quieta ? escena.quietas[vineta]![1] : this.segundos, quieta);
  }
}
