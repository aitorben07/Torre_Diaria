// Adornos de la temporada de invierno (sexta versión, 5.2): solo dibujo. Cada
// uno es una lista de trazados de 48 × 48 con el suelo en y = 44, que valen para
// el SVG de Retos y para el lienzo, donde se posan en el pie de la torre.
import { COLORES, mezclar, oscurecer } from "./temas.ts";

/** Color y trazado; con `ancho`, es una línea de ese grosor en lugar de un relleno. */
type Trazo = readonly [color: string, d: string, ancho?: number];

const SUELO = 44;
const CONTORNO = 1.5;
const CACAO = mezclar(COLORES.naranja, COLORES.tinta, 0.55);
const MONTON: Trazo = [COLORES.papel, "M9 44c1-5 6-7 10-5 3-3 8-3 11 0 4-2 8 0 9 5z"];

const ADORNOS: Readonly<Record<string, readonly Trazo[]>> = {
  "adorno-copo": [
    [COLORES.tarde, "M24.0 3.0 24.0 37.0M30.1 6.3 24.0 11.0 17.9 6.3M38.7 11.5 9.3 28.5M38.9 18.4 31.8 15.5 32.8 7.9M38.7 28.5 9.3 11.5M32.8 32.1 31.8 24.5 38.9 21.6M17.9 33.7 24.0 29.0 30.1 33.7M9.1 21.6 16.2 24.5 15.2 32.1M15.2 7.9 16.2 15.5 9.1 18.4", 3],
    MONTON,
  ],
  "adorno-bufanda": [
    [COLORES.plata, "M15 44V17a9 9 0 0 1 18 0v27z"],
    [COLORES.rosa, "M27 28h9v14h-9z"],
    [COLORES.papel, "M27 33h9v4h-9z"],
    [COLORES.rosa, "M11.5 21.5h25v8h-25z"],
    [COLORES.papel, "M17 21.5h5v8h-5zM27 21.5h5v8h-5z"],
  ],
  "adorno-farol": [
    [COLORES.azul, "M22 26h4v13h-4zM16 39h16v5H16z"],
    [COLORES.amarillo, "M15 10h18l-3.5 16h-11z"],
    [COLORES.azul, "M12 10 24 2.5 36 10z"],
    [COLORES.naranja, "M24 13.5c3 3.5 3 8 0 8s-3-4.5 0-8z"],
  ],
  "adorno-chocolate": [
    [COLORES.rosa, "M32 25h3a5 5 0 0 1 0 11h-4", 3.5],
    [COLORES.rosa, "M9 20h24v19a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5z"],
    [CACAO, "M9 20a12 4.5 0 0 1 24 0 12 4.5 0 0 1-24 0z"],
    [COLORES.papel, "M13 13.5h7v6h-7zM21.5 15h6.5v5.5h-6.5z"],
    [COLORES.papel, "M21 27.5a5.5 5.5 0 1 0 .01 0z"],
  ],
  "adorno-pino": [
    [COLORES.bronce, "M20 37h8v7h-8z"],
    [COLORES.verde, "M24 18 41 38H7z"],
    [oscurecer(COLORES.verde, 0.15), "M24 9 37 27H11z"],
    [COLORES.verde, "M24 2 33 16H15z"],
    [COLORES.rosa, "M17 30a2.5 2.5 0 1 0 .01 0zM27 20a2.5 2.5 0 1 0 .01 0z"],
    [COLORES.amarillo, "M30 31a2.5 2.5 0 1 0 .01 0zM20 19a2.5 2.5 0 1 0 .01 0z"],
  ],
  "adorno-trineo": [
    [COLORES.plata, "M4 42h34q6 0 6-8M12 41v-8M30 41v-8", 2.5],
    [COLORES.naranja, "M5 27.5h33v6H5z"],
    [COLORES.turquesa, "M10 11.5h19v16H10z"],
    [COLORES.amarillo, "M17.5 11.5h4v16h-4z"],
    [COLORES.amarillo, "M19.5 11.5c-8 0-8-7-4-7 3 0 4 4 4 7 0-3 1-7 4-7 4 0 4 7-4 7z"],
  ],
  "adorno-muneco": [
    [COLORES.papel, "M24 21a11.5 11.5 0 1 0 .01 0z"],
    [COLORES.papel, "M24 8a8 8 0 1 0 .01 0z"],
    [COLORES.rosa, "M16 21.5h16v4.5H16zM27 26h5v7h-5z"],
    [COLORES.violeta, "M18 1.5h12v8H18zM14 9h20v3H14z"],
    [COLORES.naranja, "M24 16.5l9 1.7-9 1.8z"],
    [COLORES.tinta, "M20.5 15.5a.6.6 0 1 0 .01 0zM27 14.5a.6.6 0 1 0 .01 0zM22 30.5a.6.6 0 1 0 .01 0zM22 36a.6.6 0 1 0 .01 0z"],
  ],
  "adorno-estrella": [
    [COLORES.bronce, "M24 30V42", 3],
    [COLORES.amarillo, "M24.0 1.0 28.8 12.4 41.1 13.4 31.8 21.5 34.6 33.6 24.0 27.2 13.4 33.6 16.2 21.5 6.9 13.4 19.2 12.4z"],
    [COLORES.tinta, "M20.5 18a1 1 0 1 0 .01 0zM27.5 18a1 1 0 1 0 .01 0z"],
    MONTON,
  ],
};

/** Los que se saben pintar, para comprobar que no falta ninguno. */
export const ADORNOS_DIBUJO: readonly string[] = Object.keys(ADORNOS);

const SVG = "http://www.w3.org/2000/svg";

export function dibujoAdorno(id: string): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 48 48");
  svg.setAttribute("aria-hidden", "true");
  const ruta = (d: string, relleno: string, trazo: string, ancho: number) => {
    const el = document.createElementNS(SVG, "path");
    for (const [nombre, valor] of [["d", d], ["fill", relleno], ["stroke", trazo], ["stroke-width", String(ancho)]] as const) el.setAttribute(nombre, valor);
    svg.append(el);
  };
  for (const [color, d, ancho] of ADORNOS[id] ?? []) {
    if (ancho === undefined) ruta(d, color, COLORES.tinta, CONTORNO);
    else {
      ruta(d, "none", COLORES.tinta, ancho + 2 * CONTORNO);
      ruta(d, "none", color, ancho);
    }
  }
  return svg;
}

/** Pinta el adorno de `alto` metros con el suelo en y = 0 y centrado en `x`; el lienzo, en metros con la y hacia arriba. */
export function pintarAdorno(c: CanvasRenderingContext2D, id: string, x: number, alto: number): void {
  const trazos = ADORNOS[id];
  if (!trazos) return;
  const escala = alto / SUELO;
  c.save();
  c.translate(x, 0);
  c.scale(escala, -escala);
  c.translate(-24, -SUELO);
  c.lineCap = "round";
  c.lineJoin = "round";
  for (const [color, d, ancho] of trazos) {
    const ruta = new Path2D(d);
    if (ancho === undefined) {
      c.fillStyle = color;
      c.fill(ruta);
    }
    c.strokeStyle = COLORES.tinta;
    c.lineWidth = ancho === undefined ? CONTORNO : ancho + 2 * CONTORNO;
    c.stroke(ruta);
    if (ancho !== undefined) {
      c.strokeStyle = color;
      c.lineWidth = ancho;
      c.stroke(ruta);
    }
  }
  c.restore();
}
