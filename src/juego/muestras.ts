// Muestras de la colección (C3): una torre de cuatro piezas fijas dibujada con
// el mismo `Lienzo` del juego, de cerca, con el tema y el escenario del
// artículo. Se pinta una vez al abrir la colección (no por fotograma).
import type { Pieza } from "../logica/piezas.ts";
import type { CuerpoVisible, EstadoPartida } from "../logica/simulacion.ts";
import { Lienzo } from "./dibujo.ts";
import { PASO_ESTELA, VIDA_ESTELA } from "./grua.ts";
import type { Escenario, Tema } from "./temas.ts";

/** Metros de mundo que caben en una muestra: la plataforma entera y algo de cielo. */
const VISTA = { anchoVista: 5.2, altoVista: 6 };

const pieza = (forma: Pieza["forma"], ancho: number, alto: number, color: number): Pieza => ({ forma, ancho, alto, color });

/** Bloque, tablón, cuadrado y trapecio apilados, con un poco de desorden. */
const TORRE: CuerpoVisible[] = (() => {
  const piezas: Array<[Pieza, number, number]> = [
    [pieza("bloque", 1.25, 0.8, 0), -0.1, 0],
    [pieza("tablon", 2.0, 0.32, 3), 0.05, 0],
    [pieza("cuadrado", 0.9, 0.9, 1), 0.15, 0.02],
    [pieza("triangulo", 1.2, 0.7, 2), 0.05, 0],
  ];
  let y = 0;
  return piezas.map(([p, x, angulo]) => {
    const cuerpo = { pieza: p, x, y: y + p.alto / 2, angulo };
    y += p.alto;
    return cuerpo;
  });
})();

const ESTADO: EstadoPartida = {
  fase: "apuntando",
  pasos: 0,
  puntos: 0,
  // Con altura 0 la cámara no se mueve: la muestra sale igual siempre.
  altura: 0,
  vidas: 3,
  combo: 0,
  objetivo: 0,
  viento: 0,
  punteria: 0,
  plataforma: 0,
  colgada: null,
  cuerpos: TORRE,
  guardada: null,
  reloj: { quedan: 0, total: 1, acabando: false },
};

/** Más cerca aún, por encima del muelle: el gancho o la estela con una pieza. */
const VISTA_GRUA = { gancho: { anchoVista: 1.6, altoVista: 1.3, camara: 2.1 }, estela: { anchoVista: 2.2, altoVista: 1.9, camara: 1.9 } };
const PIEZA_GRUA = pieza("bloque", 1.05, 0.7, 2);
const COLGANDO: EstadoPartida = { ...ESTADO, colgada: { pieza: PIEZA_GRUA, x: 0, y: 0.45, angulo: 0, velocidad: 0, kilos: 0 }, cuerpos: [] };
const CAYENDO: EstadoPartida = { ...ESTADO, fase: "esperando", cuerpos: [{ pieza: PIEZA_GRUA, x: 0, y: 0.1, angulo: 0 }] };
/** Marcas de la estela en su muestra. */
const MARCAS_MUESTRA = 9;

const lienzos = new WeakMap<HTMLCanvasElement, Lienzo>();

/** Pinta en `canvas` (ya visible, con su tamaño CSS) la torre de muestra con `tema` y `escenario`. */
export function pintarMuestra(canvas: HTMLCanvasElement, tema: Tema, escenario: Escenario): void {
  let lienzo = lienzos.get(canvas);
  if (!lienzo) {
    lienzo = new Lienzo(canvas, null, VISTA);
    lienzos.set(canvas, lienzo);
  }
  lienzo.cambiarTema(tema, escenario);
  lienzo.ajustar();
  lienzo.reiniciarCamara();
  lienzo.dibujar(ESTADO, 0);
}

/** Pinta en `canvas` el gancho o la estela `id`, con el tema y el escenario equipados. */
export function pintarMuestraGrua(canvas: HTMLCanvasElement, tipo: "gancho" | "estela", id: string, tema: Tema, escenario: Escenario): void {
  let lienzo = lienzos.get(canvas);
  if (!lienzo) {
    lienzo = new Lienzo(canvas, null, VISTA_GRUA[tipo]);
    lienzos.set(canvas, lienzo);
  }
  lienzo.cambiarTema(tema, escenario);
  lienzo.ponerGrua(tipo === "gancho" ? id : "", tipo === "estela" ? id : "estela-ninguna");
  lienzo.ajustar();
  lienzo.reiniciarCamara();
  if (tipo === "estela") {
    for (let i = MARCAS_MUESTRA; i > 0; i--) lienzo.rastro.seguir(0, 0.45 + i * PASO_ESTELA, -i * (VIDA_ESTELA / (MARCAS_MUESTRA + 1)));
  }
  lienzo.dibujar(tipo === "gancho" ? COLGANDO : CAYENDO, 0);
}
