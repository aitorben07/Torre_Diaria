// Guardar y recuperar la copia del progreso, en Ajustes (sexta versión, 5.3).
// Guardar comparte el archivo si el navegador puede y, si no, lo descarga.
// Recuperar solo se ofrece con el inicio debajo, para no cambiar el progreso
// con una partida a medias, y siempre enseña lo que hay y lo que llega antes de
// sustituir. Nada del archivo se escribe en la página salvo números ya validados.
import { leerCopia, MAX_COPIA, nombreCopia, textoCopia, type FalloCopia } from "../logica/copia.ts";
import { rachaDeHoy } from "../logica/diarios.ts";
import { totalEstrellas } from "../logica/niveles.ts";
import type { Progreso } from "../logica/progreso.ts";
import type { Clave } from "../logica/textos/es.ts";
import { compartir, descargar, puedeCompartirArchivos } from "./compartir.ts";
import { formatearNumero, tx } from "./idioma.ts";

export type AccionesCopia = {
  /** Relee y devuelve el progreso y el día de hoy. */
  releer(): { progreso: Progreso; hoy: number };
  /** ¿Están los Ajustes abiertos sobre el inicio? */
  puedeRecuperar(): boolean;
  /** Sustituye todo el progreso y recarga; `false` si no se ha podido, sin cambiar nada. */
  sustituir(copia: Progreso): boolean;
};

const FALLOS: Readonly<Record<FalloCopia, Clave>> = { noEsCopia: "copiaNoEs", danada: "copiaDanada", masNueva: "copiaMasNueva" };

const porId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export class PanelCopia {
  private copia: Progreso | null = null;
  /** Cuenta los archivos elegidos: si se elige otro mientras se lee uno, vale el último. */
  private vez = 0;

  constructor(private readonly acciones: AccionesCopia) {
    const archivo = porId<HTMLInputElement>("copia-archivo");
    porId("copia-guardar").addEventListener("click", () => void this.guardar());
    porId("copia-recuperar").addEventListener("click", () => archivo.click());
    archivo.addEventListener("change", () => {
      const elegido = archivo.files?.[0];
      // Vacío: elegir otra vez el mismo archivo vuelve a avisar.
      if (elegido) void this.leer(elegido).finally(() => (archivo.value = ""));
    });
    porId("copia-cancelar").addEventListener("click", () => this.cerrarVentana());
    porId("copia-sustituir").addEventListener("click", () => this.sustituir());
  }

  /** Al abrir o repintar los Ajustes. */
  pintar(): void {
    porId("copia-recuperar").hidden = !this.acciones.puedeRecuperar();
    this.decir(null);
  }

  private ventana(): HTMLDialogElement {
    return porId<HTMLDialogElement>("ventana-copia");
  }

  ventanaAbierta(): boolean {
    return this.ventana().open;
  }

  cerrarVentana(): void {
    this.copia = null;
    if (this.ventanaAbierta()) this.ventana().close();
  }

  private decir(clave: Clave | null): void {
    porId("copia-mensaje").textContent = clave ? tx(clave) : "";
  }

  private async guardar(): Promise<void> {
    this.decir(null);
    const { progreso, hoy } = this.acciones.releer();
    const archivo = new File([textoCopia(progreso, hoy)], nombreCopia(hoy), { type: "application/json" });
    if (puedeCompartirArchivos(archivo)) {
      const hecho = await compartir("", archivo);
      if (hecho === "cancelado") return;
      if (hecho === "compartido") return this.decir("copiaGuardada");
    }
    descargar(archivo, archivo.name);
    this.decir("copiaGuardada");
  }

  private async leer(archivo: File): Promise<void> {
    const vez = ++this.vez;
    this.decir(null);
    let leida: Progreso | FalloCopia = "noEsCopia";
    try {
      // El tamaño, antes de leerlo: uno enorme no se carga en memoria.
      if (archivo.size <= MAX_COPIA) leida = leerCopia(await archivo.text());
    } catch {
      // Ilegible: se queda en «no es una copia».
    }
    if (vez !== this.vez || !this.acciones.puedeRecuperar()) return;
    if (typeof leida === "string") return this.decir(FALLOS[leida]);
    this.copia = leida;
    const { progreso, hoy } = this.acciones.releer();
    for (const [columna, p] of [["ahora", progreso], ["copia", leida]] as const) {
      porId(`copia-${columna}-estrellas`).textContent = formatearNumero(totalEstrellas(p));
      porId(`copia-${columna}-monedas`).textContent = formatearNumero(p.monedas);
      porId(`copia-${columna}-racha`).textContent = formatearNumero(rachaDeHoy(p, hoy));
    }
    if (!this.ventanaAbierta()) this.ventana().showModal();
  }

  private sustituir(): void {
    const { copia } = this;
    this.cerrarVentana();
    if (copia && this.acciones.puedeRecuperar() && !this.acciones.sustituir(copia)) this.decir("copiaError");
  }
}
