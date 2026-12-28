// Cajas perdidas (séptima versión): ocho niveles sueltos a los lados del
// camino, dos por mundo, que se abren con estrellas. Una vida, sin objetos ni
// ventajas; no dan monedas ni estrellas y no cierran nada. Al rescatar una caja,
// su dibujo pasa a la Tienda (`catalogo.ts`); con las ocho, el Tesoro. La
// dificultad la comprueba `npm run medir:perdidas`. Todo es puro.
import { FRICCION_HIELO } from "./hielo.ts";
import { MUNDOS, nivelDisponible, totalEstrellas, type Mundo } from "./niveles.ts";
import type { Progreso } from "./progreso.ts";
import type { Objetivo, OpcionesPartida } from "./simulacion.ts";

export type CajaPerdida = {
  /** El tema de piezas que da, y también su nombre en `v7.rescatadas`. */
  id: string;
  mundo: Mundo;
  /** Nivel del camino a cuyo lado está: siempre uno de los que van pegados a un borde. */
  junto: number;
  /** Estrellas que pide. */
  estrellas: number;
  velocidad: number;
  objetivo: Objetivo;
} & Pick<OpcionesPartida, "viento" | "plataforma" | "hielo">;

export const PERDIDAS: readonly CajaPerdida[] = [
  { id: "faro", mundo: "puerto", junto: 4, estrellas: 10, velocidad: 2, objetivo: { tipo: "combo", combo: 7 } },
  { id: "marinero", mundo: "puerto", junto: 8, estrellas: 20, velocidad: 2.1, objetivo: { tipo: "altura", metros: 10 } },
  { id: "ladrillo", mundo: "ciudad", junto: 16, estrellas: 30, velocidad: 2.2, objetivo: { tipo: "piezas", piezas: 18 }, viento: { fuerza: 0.7 } },
  { id: "periodico", mundo: "ciudad", junto: 22, estrellas: 40, velocidad: 1.8, objetivo: { tipo: "perfectos", perfectos: 14 }, viento: { fuerza: 0.55 } },
  { id: "algodon", mundo: "nubes", junto: 30, estrellas: 60, velocidad: 1.9, objetivo: { tipo: "altura", metros: 11 }, plataforma: { amplitud: 0.8, velocidad: 0.4 } },
  { id: "cometin", mundo: "nubes", junto: 36, estrellas: 75, velocidad: 1.7, objetivo: { tipo: "combo", combo: 9 }, plataforma: { amplitud: 0.6, velocidad: 0.3 }, viento: { fuerza: 0.4 } },
  { id: "escarcha", mundo: "glaciar", junto: 46, estrellas: 95, velocidad: 1.9, objetivo: { tipo: "altura", metros: 10 }, hielo: { cada: 2, friccion: FRICCION_HIELO } },
  { id: "pinguino", mundo: "glaciar", junto: 52, estrellas: 115, velocidad: 2.1, objetivo: { tipo: "piezas", piezas: 18 }, hielo: { cada: 2, friccion: FRICCION_HIELO }, plataforma: { amplitud: 0.6, velocidad: 0.3 }, viento: { fuerza: 0.4 } },
];

/** El tema que se gana al rescatarlas todas. */
export const TESORO = "tesoro";

/** La caja número `numero`, de 1 a 8. */
export function perdidaPorNumero(numero: number): CajaPerdida | null {
  return PERDIDAS[numero - 1] ?? null;
}

export function semillaPerdida(caja: CajaPerdida): string {
  return `perdida-${caja.id}`;
}

export function opcionesDePerdida({ velocidad, objetivo, viento, plataforma, hielo }: CajaPerdida): OpcionesPartida {
  // Con el modo del reto, la simulación no deja usar objetos.
  return { vidas: 1, velocidad, formas: "todas", objetivo, especiales: false, modo: "reto", ...(viento && { viento }), ...(plataforma && { plataforma }), ...(hielo && { hielo }) };
}

export function rescatada(p: Progreso, id: string): boolean {
  return p.v7.rescatadas.includes(id);
}

/** ¿Se puede jugar? Con sus estrellas y con su mundo empezado; una vez rescatada, siempre. */
export function perdidaAbierta(p: Progreso, caja: CajaPerdida): boolean {
  if (rescatada(p, caja.id)) return true;
  return totalEstrellas(p) >= caja.estrellas && nivelDisponible(p, MUNDOS.find((m) => m.id === caja.mundo)!.desde);
}

/** Apunta la caja rescatada. Repetida, devuelve el mismo progreso. */
export function rescatar(p: Progreso, id: string): Progreso {
  if (rescatada(p, id) || !PERDIDAS.some((c) => c.id === id)) return p;
  return { ...p, v7: { ...p.v7, rescatadas: [...p.v7.rescatadas, id] } };
}
