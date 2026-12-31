// Introducción (C24-C26): el tutorial de tres pantallas antes de la primera
// partida (o desde «Cómo se juega» en Ajustes). Solo DOM: lo visto se guarda en
// `principal.ts` con `avisos.ts`. Las pantallas y sus dibujos están en el HTML (`#tutorial`).
import { tx } from "./idioma.ts";
import { GESTOS, Mascota } from "./mascota.ts";

const porId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export const PASOS_TUTORIAL = 3;

export type AccionesTutorial = {
  /** Se ha acabado o saltado: se marca como visto y sigue lo que se había pedido. */
  acabar(): void;
  reducido(): boolean;
  /** Suena al hablar. */
  habla(): void;
};

/** El gesto con que la mascota dice cada pantalla. */
const GESTO_DE_PASO = [GESTOS.explica, GESTOS.contenta, GESTOS.asustada] as const;

export class Tutorial {
  private paso = 0;
  private readonly mascota: Mascota;

  constructor(private readonly acciones: AccionesTutorial) {
    this.mascota = new Mascota(acciones.reducido, porId<HTMLCanvasElement>("tutorial-mascota"));
    porId("tutorial-siguiente").addEventListener("click", () => this.siguiente());
    porId("tutorial-saltar").addEventListener("click", () => this.saltar());
  }

  /** «Saltar» o Escape: acaba sin ver el resto. */
  saltar(): void {
    this.acciones.acabar();
  }

  /** Muestra la primera pantalla (con el panel ya visible); el foco va a «Siguiente». */
  abrir(): void {
    this.paso = 0;
    this.pintar();
    porId("tutorial-siguiente").focus();
  }

  /** «Siguiente», Espacio o Intro: la pantalla siguiente; en la última, acaba. */
  siguiente(): void {
    if (this.paso >= PASOS_TUTORIAL - 1) {
      this.acciones.acabar();
      return;
    }
    this.paso++;
    this.pintar();
  }

  private pintar(): void {
    for (const pantalla of document.querySelectorAll<HTMLElement>("#tutorial .tutorial-paso")) {
      pantalla.hidden = Number(pantalla.dataset.paso) !== this.paso + 1;
    }
    this.mascota.poner(GESTO_DE_PASO[this.paso]!);
    this.acciones.habla();
    porId("tutorial").dataset.paso = String(this.paso + 1);
    porId("tutorial-cuenta").textContent = tx("tutorialCuenta", { n: this.paso + 1, total: PASOS_TUTORIAL });
    porId("tutorial-siguiente").textContent = tx(this.paso >= PASOS_TUTORIAL - 1 ? "tutorialJugar" : "tutorialSiguiente");
  }
}
