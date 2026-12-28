// Trozos que comparten Retos y Misiones: filas con icono y barra, y lo que
// sigue cerrado con su candado. Todo con `createElement` y `textContent`.
import { funcionAbierta, nivelDeFuncion, type Funcion } from "../logica/funciones.ts";
import type { Progreso } from "../logica/progreso.ts";
import { formatearNumero, tx } from "./idioma.ts";
import { iconoCandado } from "./pantallas.ts";

export function nodo<K extends keyof HTMLElementTagNameMap>(etiqueta: K, clase: string, ...hijos: Array<Node | string>): HTMLElementTagNameMap[K] {
  const el = document.createElement(etiqueta);
  el.className = clase;
  el.append(...hijos);
  return el;
}

/** Barra de lo que se lleva y «12/40» a su lado. */
export function barra(hecho: number, meta: number): [HTMLProgressElement, HTMLSpanElement] {
  const progreso = nodo("progress", "barra");
  progreso.max = meta;
  progreso.value = hecho;
  return [progreso, nodo("span", "lleva", `${formatearNumero(hecho)}/${formatearNumero(meta)}`)];
}

/**
 * Fila de una misión o de un logro: `entero` es lo que oyen los lectores; lo
 * demás se ve (icono, nombre, barra y lo que se lleva) y se les oculta.
 */
export function filaMeta(entero: string, hecha: boolean, ...visible: Node[]): HTMLLIElement {
  const dibujo = nodo("span", "meta-visible", ...visible);
  dibujo.setAttribute("aria-hidden", "true");
  return nodo("li", `meta-fila${hecha ? " hecha" : ""}`, nodo("span", "solo-lectores", entero), dibujo);
}

/** Lo cerrado, con candado y «Nivel 25» (E1). Devuelve si está abierto. */
export function pintarBloqueo(caja: HTMLElement, p: Progreso, funcion: Funcion): boolean {
  const abierta = funcionAbierta(p, funcion);
  caja.hidden = abierta;
  caja.replaceChildren(iconoCandado(), document.createTextNode(tx("nivelN", { nivel: String(nivelDeFuncion(funcion)) })));
  return abierta;
}
