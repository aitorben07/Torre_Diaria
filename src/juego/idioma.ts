// Idioma de la página (C28, C29): el que sale de `navigator.languages` al
// arrancar o el que se elige en Ajustes. Las pantallas lo leen al pintarse con
// `tx` y con los `formatear*` de aquí, que ya llevan el idioma puesto. Los
// textos fijos del HTML están en español y llevan su clave en `data-t` (y la
// de su `aria-label` en `data-t-aria`): `escribirTextosFijos` los reescribe.
import { formatearAltura as alturaEn, formatearNumero as numeroEn, t, type Clave, type Idioma, type Valores } from "../logica/idioma.ts";
import { formatearPiezas as piezasEn, formatearPuntos as puntosEn } from "../logica/tarjeta.ts";

let actual: Idioma = "es";
/** Idioma en el que está escrito ahora el HTML: el de `index.astro` es el español. */
let escrito: Idioma = "es";

export function idiomaActual(): Idioma {
  return actual;
}

export function ponerIdioma(idioma: Idioma): void {
  actual = idioma;
}

/** Texto de `clave` en el idioma de la página. */
export function tx(clave: Clave, valores?: Valores): string {
  return t(actual, clave, valores);
}

export const formatearNumero = (numero: number): string => numeroEn(numero, actual);
export const formatearAltura = (altura: number): string => alturaEn(altura, actual);
export const formatearPuntos = (puntos: number): string => puntosEn(puntos, actual);
export const formatearPiezas = (piezas: number): string => piezasEn(piezas, actual);

/**
 * Reescribe los textos fijos (`data-t`) y sus `aria-label` (`data-t-aria`) en
 * el idioma de la página, y pone `<html lang>` y `data-idioma`. Si el HTML ya
 * está en ese idioma, no toca los textos: en español se queda el de la página.
 */
export function escribirTextosFijos(raiz: ParentNode = document): void {
  const html = document.documentElement;
  html.lang = actual;
  html.dataset.idioma = actual;
  if (escrito === actual) return;
  escrito = actual;
  for (const nodo of raiz.querySelectorAll<HTMLElement>("[data-t]")) nodo.textContent = tx(nodo.dataset.t as Clave);
  for (const nodo of raiz.querySelectorAll<HTMLElement>("[data-t-aria]")) nodo.setAttribute("aria-label", tx(nodo.dataset.tAria as Clave));
}

/** El texto con su primera letra en mayúscula («racha de 3 días» da «Racha de 3 días»). */
export function mayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
