// La historia: enseña una escena de `escenas.ts` a pantalla
// completa, con su música. Aquí están el reloj, los lienzos y cómo se salta;
// los dibujos, en `escenas.ts`. Cada plano lleva su propio `Lienzo`, el mismo
// del juego, que le pone el cielo, la costa y el mar de su escenario.
import { Lienzo, type CapaEfectos } from "./dibujo.ts";
import { ESCENAS, ponerVoces, type Escena, type NombreEscena, type Plano, type Vista } from "./escenas.ts";
import { escenarioPorId, TEMA_RISO } from "./temas.ts";

/** Lo que se espera, como mucho, a que llegue la música: con mala conexión, la escena sale sin ella y la coge después. */
const ESPERA_MUSICA_MS = 1500;
/** Lo que dura el paso de un plano a otro, y la salida al papel del final. */
const FUNDIDO_S = 0.3;
const SALIDA_S = 0.6;
/** Al volver de un tirón, la escena sigue por donde iba. */
const TIRON_MS = 250;
/** El toque que abre la escena no la salta. */
const SIN_TOQUES_MS = 700;
/** Lo que se ve por encima y por debajo del centro de un plano, como poco, según su ancho. */
const MEDIO_ALTO = 0.475;

export type AccionesHistoria = {
  /** La escena ha terminado o, `saltada`, se ha cortado. */
  acabar(nombre: NombreEscena, saltada: boolean): void;
  /** ¿Se puede empezar ya con su música? */
  musicaLista(): boolean;
  reducido(): boolean;
};

const porId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

/** El plano que toca en `segundo`: el último que ya ha empezado. */
export function planoEn(escena: Escena, segundo: number): number {
  return Math.max(0, escena.planos.findLastIndex((plano) => segundo >= plano.desde));
}

/** Un plano ya montado: pinta el segundo que se le pida. */
export class LienzoPlano {
  private readonly lienzo: Lienzo;
  private vista: Vista = { medio: 1, abajo: 0, arriba: 1 };
  private segundo = 0;

  constructor(
    canvas: HTMLCanvasElement,
    private readonly plano: Plano,
  ) {
    this.lienzo = new Lienzo(canvas, null, { anchoVista: plano.ancho, altoVista: plano.ancho * MEDIO_ALTO * 2, sinSuelo: !plano.suelo });
    const capa: CapaEfectos = {
      sacudida: () => ({ x: 0, y: 0 }),
      deformacion: () => ({ x: 1, y: 1 }),
      dibujarMundo: (c) => {
        c.save();
        plano.pintar(c, this.segundo, this.vista);
        c.restore();
      },
      dibujarPantalla: () => undefined,
      reducido: () => true,
      ponerPlataforma: () => undefined,
    };
    this.lienzo.usarEfectos(capa);
    this.lienzo.cambiarTema(TEMA_RISO, escenarioPorId(plano.fondo));
    this.ajustar();
  }

  ajustar(): void {
    this.segundo = -1;
    this.lienzo.ajustar();
    const { medioAlto } = this.lienzo.centrarEn(0);
    // De pie sobra alto: va casi todo al cielo, y no al agua o a la calle.
    const centro = this.plano.centro + Math.max(0, medioAlto - this.plano.ancho * MEDIO_ALTO) * 0.4;
    const { medioAncho } = this.lienzo.centrarEn(centro);
    this.vista = { medio: medioAncho, abajo: centro - medioAlto, arriba: centro + medioAlto };
  }

  pintar(segundo: number): void {
    // Quieta (mientras llega la música o con movimiento reducido), con una vez basta.
    if (segundo === this.segundo) return;
    this.segundo = segundo;
    this.lienzo.dibujar(null, segundo * 1000);
  }
}

export class Historia {
  private nombre: NombreEscena | null = null;
  private lienzos: { canvas: HTMLCanvasElement; plano: LienzoPlano | null }[] = [];
  private segundos = 0;
  private empezada = false;
  private abiertaEn = 0;
  private ultimo = 0;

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
    window.addEventListener("resize", () => {
      for (const { plano } of this.lienzos) plano?.ajustar();
    });
  }

  get abierta(): boolean {
    return this.nombre !== null;
  }

  /** Por dónde va la escena, para su música. */
  get segundo(): number {
    return this.segundos;
  }

  /** Empieza la escena (con `#historia` ya a la vista): monta un plano por fotograma mientras llega la música. */
  abrir(nombre: NombreEscena): void {
    this.nombre = nombre;
    ponerVoces(nombre);
    this.segundos = 0;
    this.empezada = false;
    this.abiertaEn = this.ultimo = performance.now();
    this.lienzos = ESCENAS[nombre].planos.map(() => {
      const canvas = document.createElement("canvas");
      canvas.style.opacity = "0";
      return { canvas, plano: null };
    });
    porId("historia-planos").replaceChildren(...this.lienzos.map(({ canvas }) => canvas));
    porId("historia").dataset.escena = nombre;
    porId("historia").dataset.plano = "0";
    porId("historia-saltar").focus();
  }

  acabar(saltada = true): void {
    const nombre = this.nombre;
    if (!nombre) return;
    this.nombre = null;
    // Sus lienzos ocupan memoria: fuera.
    this.lienzos = [];
    porId("historia-planos").replaceChildren();
    delete porId("historia").dataset.escena;
    this.acciones.acabar(nombre, saltada);
  }

  /** En cada fotograma, mientras está abierta. */
  dibujar(ahora: number): void {
    if (!this.nombre) return;
    const escena: Escena = ESCENAS[this.nombre];
    const pasado = Math.min(TIRON_MS, Math.max(0, ahora - this.ultimo));
    this.ultimo = ahora;
    const falta = this.lienzos.findIndex(({ plano }) => plano === null);
    if (falta >= 0) this.lienzos[falta]!.plano = new LienzoPlano(this.lienzos[falta]!.canvas, escena.planos[falta]!);
    else if (!this.empezada) this.empezada = this.acciones.musicaLista() || ahora - this.abiertaEn > ESPERA_MUSICA_MS;
    if (this.empezada) this.segundos += pasado / 1000;
    if (this.segundos >= escena.dura) {
      this.acabar(false);
      return;
    }
    this.pintar(escena);
  }

  private pintar(escena: Escena): void {
    const t = this.segundos;
    const actual = planoEn(escena, t);
    const quieta = this.acciones.reducido();
    const sale = quieta ? 1 : Math.min(1, (escena.dura - t) / SALIDA_S);
    porId("historia").dataset.plano = String(actual);
    for (const [i, { canvas, plano }] of this.lienzos.entries()) {
      const { desde, quieta: fija } = escena.planos[i]!;
      const entra = quieta ? 1 : Math.min(1, (t - desde + (i === 0 ? 0.02 : 0)) / FUNDIDO_S);
      // El anterior se queda debajo, quieto, mientras entra el nuevo.
      const seVe = i === actual || (i === actual - 1 && t - escena.planos[actual]!.desde < FUNDIDO_S);
      canvas.style.opacity = !seVe ? "0" : i === actual ? String(Math.max(0, Math.min(entra, sale))) : "1";
      if (i === actual) plano?.pintar(quieta ? fija : t);
    }
  }
}
