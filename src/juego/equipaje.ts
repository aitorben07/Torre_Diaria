// El equipaje (novena versión): lo que convierte cada pieza en un bulto que
// alguien facturó, como las cajas de la historia. Según la forma, una caja, una
// maleta, un baúl, un regalo, un tubo, una bolsa o una maleta de cabina, y a
// veces con la pegatina de su casa. Es solo pintura: la forma física no cambia.
// En metros, con el centro de la pieza en el origen y la y hacia arriba.
import type { Pieza } from "../logica/piezas.ts";
import { cabo, linea, poligono, type C } from "./cine.ts";
import { crearAzarVisual } from "./efectos.ts";
import { pegatina, type Dibujo } from "./reparto.ts";
import { mezclar, oscurecer } from "./temas.ts";

export type Bulto = "caja" | "maleta" | "baul" | "regalo" | "tubo" | "plana" | "bolsa" | "cabina";
const BULTOS: Readonly<Record<Pieza["forma"], readonly Bulto[]>> = {
  bloque: ["maleta", "caja", "baul", "maleta"],
  cuadrado: ["regalo", "caja"],
  tablon: ["tubo", "plana"],
  triangulo: ["bolsa"],
  columna: ["cabina"],
};
const PEGATINAS: readonly Dibujo[] = ["casa", "estrella", "flor", "pez", "arbol", "cactus", "volcan", "concha"];
/** Una de cada tantas lleva pegatina. */
const PARTE_CON_PEGATINA = 0.45;

type Medidas = Pick<Pieza, "forma" | "ancho" | "alto" | "color">;

/** Qué bulto es la pieza y qué pegatina lleva: siempre lo mismo para las mismas medidas y color. */
export function bultoDe(pieza: Medidas): { bulto: Bulto; pegatina: Dibujo | null; giro: number } {
  const azar = crearAzarVisual(Math.round(pieza.ancho * 100) * 1009 + Math.round(pieza.alto * 100) * 31 + pieza.color);
  const [a, b, c, d] = [azar(), azar(), azar(), azar()];
  const tipos = BULTOS[pieza.forma];
  return { bulto: tipos[Math.floor(a * tipos.length)]!, pegatina: b < PARTE_CON_PEGATINA ? PEGATINAS[Math.floor(c * PEGATINAS.length)]! : null, giro: (d - 0.5) * 0.4 };
}

/** `ruta`: el contorno, para no salirse; `limpia`: sin pegatina (la piedra). */
export function pintarEquipaje(c: C, pieza: Medidas, color: string, contorno: string, ruta: Path2D, limpia = false): void {
  const { bulto, pegatina: dibujo, giro } = bultoDe(pieza);
  const w = pieza.ancho / 2;
  const h = pieza.alto / 2;
  const oscuro = oscurecer(color, 0.28);
  const claro = mezclar(color, "#FFF3D6", 0.55);
  const fina = 0.022;
  const tira = (x: number, y: number, ancho: number, alto: number, relleno: string) => {
    c.fillStyle = relleno;
    c.fillRect(x, y, ancho, alto);
    c.strokeStyle = contorno;
    c.lineWidth = fina;
    c.strokeRect(x, y, ancho, alto);
  };
  const trazo = (puntos: ReadonlyArray<readonly [number, number, number, number]>, grosor = fina, tinta = contorno) => {
    c.beginPath();
    for (const [x1, y1, x2, y2] of puntos) {
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
    }
    linea(c, grosor, tinta);
  };
  c.save();
  c.clip(ruta);
  c.lineJoin = c.lineCap = "round";
  if (bulto === "caja") {
    // Cinta de embalar arriba y abajo, con el corte en pico, y la raya de las solapas.
    trazo([[-w, h - 0.13, w, h - 0.13]]);
    tira(-0.09, h - 0.24, 0.18, 0.3, claro);
    tira(-0.09, -h - 0.05, 0.18, 0.17, claro);
    // «Este lado arriba».
    for (const x of [-w + 0.13, -w + 0.23]) trazo([[x, -h + 0.09, x, -h + 0.2], [x, -h + 0.2, x - 0.035, -h + 0.16], [x, -h + 0.2, x + 0.035, -h + 0.16]], 0.024, oscuro);
  } else if (bulto === "maleta") {
    // Asa, dos correas con su hebilla y la raya por donde se abre.
    trazo([[-w, -h * 0.42, w, -h * 0.42]], 0.02, oscuro);
    cabo(c, [[-0.13, h + 0.01], [-0.11, h - 0.1], [0.11, h - 0.1], [0.13, h + 0.01]], 0.05, contorno);
    for (const lado of [-1, 1]) {
      tira(lado * w * 0.72 - 0.05, -h, 0.1, 2 * h, oscuro);
      tira(lado * w * 0.72 - 0.065, h * 0.1, 0.13, 0.09, claro);
    }
  } else if (bulto === "baul") {
    // Cantoneras, un fleje y el cierre.
    trazo([[-w, h * 0.55, w, h * 0.55]], 0.03, oscuro);
    for (const a of [-1, 1]) for (const b of [-1, 1]) poligono(c, claro, [a * w, b * h, a * (w - 0.2), b * h, a * w, b * (h - 0.2)], fina);
    tira(-0.06, h * 0.55 - 0.07, 0.12, 0.12, claro);
  } else if (bulto === "regalo") {
    const cinta = mezclar(color, "#FFFFFF", 0.62);
    tira(-0.07, h - 0.17, 0.14, 0.2, cinta);
    tira(-0.07, -h - 0.02, 0.14, h * 0.62, cinta);
    for (const lado of [-1, 1]) poligono(c, cinta, [0, h - 0.07, lado * 0.2, h - 0.01, lado * 0.2, h - 0.15], fina);
  } else if (bulto === "tubo") {
    for (const lado of [-1, 1]) {
      tira(lado > 0 ? w - 0.16 : -w, -h, 0.16, 2 * h, claro);
      trazo([[lado * (w - 0.26), -h, lado * (w - 0.26), h]], 0.02, oscuro);
    }
    trazo([[-w + 0.4, h * 0.35, w - 0.4, h * 0.35]], 0.03, claro);
  } else if (bulto === "plana") {
    trazo([[-w, 0, w, 0]], 0.02, oscuro);
    for (const lado of [-1, 1]) {
      tira(lado * w * 0.55 - 0.05, -h, 0.1, 2 * h, oscuro);
      tira(lado * w * 0.55 - 0.065, -0.04, 0.13, 0.08, claro);
    }
    cabo(c, [[-0.12, h + 0.01], [-0.1, h - 0.07], [0.1, h - 0.07], [0.12, h + 0.01]], 0.04, contorno);
  } else if (bulto === "bolsa") {
    // Bolsa de viaje: cremallera arriba, dos asas y el fondo reforzado.
    trazo([[-w * 0.62, h - 0.12, w * 0.62, h - 0.12]], 0.05, oscuro);
    c.setLineDash([0.025, 0.045]);
    trazo([[-w * 0.6, h - 0.12, w * 0.6, h - 0.12]], 0.03, claro);
    c.setLineDash([]);
    cabo(c, [[-w * 0.42, -h * 0.5], [-w * 0.32, h * 0.5], [w * 0.32, h * 0.5], [w * 0.42, -h * 0.5]], 0.075, contorno);
    cabo(c, [[-w * 0.42, -h * 0.5], [-w * 0.32, h * 0.5], [w * 0.32, h * 0.5], [w * 0.42, -h * 0.5]], 0.04, claro);
    tira(-w, -h, 2 * w, 0.13, oscuro);
  } else {
    // Maleta de cabina: asa, canales a lo alto y ruedas.
    cabo(c, [[-0.07, h + 0.01], [-0.06, h - 0.09], [0.06, h - 0.09], [0.07, h + 0.01]], 0.04, contorno);
    trazo([-0.6, -0.2, 0.2, 0.6].map((x) => [x * w, -h + 0.2, x * w, h - 0.2] as const), 0.028, oscuro);
    tira(-w, -h, 2 * w, 0.09, oscuro);
  }
  c.restore();
  if (!dibujo || limpia) return;
  c.save();
  c.lineJoin = "round";
  // Abajo a la derecha, como en la historia; en las que no tienen cara, donde quepa entera.
  const conCara = pieza.forma === "bloque" || pieza.forma === "cuadrado";
  const lado = conCara ? Math.min(0.28, h * 0.72) : pieza.forma === "tablon" ? Math.min(0.24, pieza.alto * 0.72) : 0.3;
  const [x, y] = conCara ? [w - lado * 0.72, -h + lado * 0.68] : pieza.forma === "tablon" ? [w * 0.28, 0] : [0, pieza.forma === "columna" ? h * 0.15 : -h * 0.12];
  pegatina(c, dibujo, x, y, lado, giro);
  c.restore();
}
