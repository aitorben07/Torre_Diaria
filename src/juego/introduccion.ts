// Introducción (C24-C26): el tutorial de tres pantallas antes de la primera
// partida (o desde «Cómo se juega» en Ajustes) y las notas de las secciones,
// con «Entendido». Solo DOM: lo visto se guarda en `principal.ts` con
// `avisos.ts`. Las pantallas y sus dibujos están en el HTML (`#tutorial`).
import type { Aviso } from "../logica/avisos.ts";
import { t } from "../logica/idioma.ts";

const porId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export const PASOS_TUTORIAL = 3;

export type AccionesTutorial = {
  /** Se ha acabado o saltado: se marca como visto y sigue lo que se había pedido. */
  acabar(): void;
};

export class Tutorial {
  private paso = 0;

  constructor(private readonly acciones: AccionesTutorial) {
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
    porId("tutorial").dataset.paso = String(this.paso + 1);
    porId("tutorial-cuenta").textContent = t("es", "tutorialCuenta", { n: this.paso + 1, total: PASOS_TUTORIAL });
    porId("tutorial-siguiente").textContent = t("es", this.paso >= PASOS_TUTORIAL - 1 ? "tutorialJugar" : "tutorialSiguiente");
  }
}

/** Nota de cada sección la primera vez que se abre (C25): su `<aside>` y el aviso que la recuerda. */
export const NOTAS: ReadonlyArray<{ panel: "retos" | "niveles" | "tienda"; aviso: Aviso }> = [
  { panel: "retos", aviso: "seccion-retos" },
  { panel: "niveles", aviso: "seccion-niveles" },
  { panel: "tienda", aviso: "seccion-tienda" },
];

/** Muestra u oculta la nota de `panel`. */
export function mostrarNota(panel: "retos" | "niveles" | "tienda", visible: boolean): void {
  porId(`nota-${panel}`).hidden = !visible;
}
