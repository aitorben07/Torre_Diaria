// Compartir un resultado (F3): con la imagen como archivo si el navegador lo
// admite (`navigator.canShare({ files })`), si no solo el texto, y si no hay
// `navigator.share`, «Compartir» copia el texto (C12). «Descargar imagen» sale en
// la ficha de un día si no se pueden compartir archivos y, en el fin, en lugar
// de «Compartir» si compartir no tiene permiso. La imagen se genera al mostrar
// el fin (o la ficha del día) y queda en memoria: «Compartir» llama a `share`
// sin esperas, porque Safari exige que siga reciente el toque (impacto, 2.3).
// Solo se comparte lo mínimo: el archivo y un `text` que ya lleva el enlace.
import { aPNG, lienzoDeImagen, type DatosImagen } from "./imagen.ts";

export type Compartido = "compartido" | "cancelado" | "sinPermiso" | "error";

/** Archivo vacío de prueba para `canShare`: solo cuenta el tipo. */
function archivoDePrueba(): File | null {
  try {
    return new File([new Uint8Array(0)], "torre-diaria.png", { type: "image/png" });
  } catch {
    return null;
  }
}

/** ¿Admite el navegador compartir este archivo? Sin él, una imagen PNG. */
export function puedeCompartirArchivos(prueba: File | null = archivoDePrueba()): boolean {
  if (!prueba || typeof navigator.share !== "function" || typeof navigator.canShare !== "function") return false;
  try {
    return navigator.canShare({ files: [prueba] });
  } catch {
    return false;
  }
}

/**
 * Comparte el texto (que ya lleva el enlace) y, si se admite, el archivo. Sin
 * `url`: con `text` y `url` a la vez algunas apps se quedan con uno de los
 * dos. Cancelar no es un error; sin permiso (el toque ya no cuenta), tampoco:
 * quien llama ofrece «Descargar imagen».
 */
export async function compartir(texto: string, archivo: File | null = null): Promise<Compartido> {
  try {
    const conArchivo = archivo !== null && typeof navigator.canShare === "function" && navigator.canShare({ files: [archivo] });
    await navigator.share(conArchivo ? { files: [archivo], ...(texto ? { text: texto } : {}) } : { text: texto });
    return "compartido";
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return "cancelado";
    if (error instanceof DOMException && error.name === "NotAllowedError") return "sinPermiso";
    return "error";
  }
}

/** Descarga el PNG con un enlace temporal; la dirección `blob:` se revoca después. */
export function descargar(blob: Blob, nombre: string): void {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  enlace.className = "fuera-de-vista";
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  // El navegador lee la dirección después del clic, y con el equipo cargado puede
  // tardar: revocarla al segundo llegó a cancelar la descarga. Se revoca al minuto.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/**
 * La imagen de un resultado, preparada de antemano. `preparar` la dibuja;
 * `archivo` la da al momento si ya está, y `blob`
 * espera a que esté. Una preparación nueva deja sin efecto la anterior.
 */
export class ImagenCompartida {
  private vez = 0;
  private hecho: { blob: Blob; archivo: File; nombre: string } | null = null;
  private pendiente: Promise<Blob | null> = Promise.resolve(null);

  preparar(datos: DatosImagen, nombre: string): void {
    const vez = ++this.vez;
    this.hecho = null;
    this.pendiente = (async () => {
      try {
        const lienzo = await lienzoDeImagen(datos);
        if (vez !== this.vez) return null;
        const blob = await aPNG(lienzo);
        if (vez !== this.vez) return null;
        this.hecho = { blob, archivo: new File([blob], nombre, { type: "image/png" }), nombre };
        return blob;
      } catch {
        return null;
      }
    })();
  }

  /** El archivo si ya está generado (sin esperar). */
  get archivo(): File | null {
    return this.hecho?.archivo ?? null;
  }

  get nombre(): string | null {
    return this.hecho?.nombre ?? null;
  }

  /** El PNG, esperando a que se genere; `null` si falló. */
  blob(): Promise<Blob | null> {
    return this.hecho ? Promise.resolve(this.hecho.blob) : this.pendiente;
  }
}
