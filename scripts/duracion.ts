// Jugadores simulados para medir cuánto dura una partida y cuántos puntos da
// (B4). Cada perfil intenta soltar la pieza cuando pasa por el objetivo (el
// centro de la pieza más alta), la primera vez que pasa, con un error de tiempo
// aleatorio fijado por semilla: a más velocidad, el mismo error de tiempo aleja
// más la pieza del objetivo. Es orientativo: un jugador real también espera,
// duda o apunta a otro sitio. Con viento o plataforma (quinta versión, A4)
// apunta a la puntería, compensando el viento solo en parte.
import { crearGenerador, fechaDeDia } from "../src/logica/semilla.ts";
import { AMPLITUD, AMPLITUD_TORRES, MARCHA, PASO, Partida, type EstadoPartida, type OpcionesPartida } from "../src/logica/simulacion.ts";

export type Perfil = {
  nombre: string;
  /** El toque llega con un error uniforme entre -errorMs y +errorMs. */
  errorMs: number;
  /** Parte del desvío del viento que compensa al apuntar (A4; supuesto, sin medir en personas). */
  compensa: number;
};

export const PERFILES: Perfil[] = [
  { nombre: "novato", errorMs: 180, compensa: 0.6 },
  { nombre: "medio", errorMs: 90, compensa: 0.85 },
  { nombre: "experto", errorMs: 40, compensa: 0.95 },
];

/** Tope de seguridad: 30 minutos de partida. */
export const MAX_PASOS = 108_000;

export type Medida = {
  semilla: string;
  segundos: number;
  /** Piezas soltadas. */
  soltadas: number;
  /** Piezas colocadas (las que puntúan). */
  piezas: number;
  puntos: number;
  perfectos: number;
  /** Mejor combo y doradas colocadas, para la economía (F1, quinta versión). */
  comboMax: number;
  doradas: number;
  monedas: number;
  alturaMax: number;
  terminada: boolean;
  /** Objetivo de nivel cumplido (E2); sin objetivo, `false`. */
  victoria: boolean;
  /** Segundo de la primera suelta (B2 de la tercera versión). */
  primeraS: number | null;
  /** Cadencia inicial: mediana de segundos entre las sueltas de las piezas 1 a 10 (B2). */
  cadenciaS: number | null;
  /** Segundo en que se coloca la décima pieza, o `null` si no llega (B2). */
  decimaS: number | null;
  /** Piezas especiales que han llegado a colgar (L1 de la tercera versión). */
  especiales: number;
};

/** Sueltas que miden la cadencia inicial: de la 1 a la 10. */
export const SUELTAS_CADENCIA = 10;

/**
 * Pasos que faltan para soltar la pieza que cuelga de modo que acabe en
 * `blanco`, a la altura `cima`: el primero en que lo cruza dentro de dos idas y
 * vueltas o, si no lo alcanza, el que más se acerca. Cuenta con su inercia, el
 * viento, la grúa y la base móvil (`destinoDesde`).
 */
export function pasosHasta(partida: Partida, blanco: number, cima: number, velocidad: number, amplitud: number = AMPLITUD): number {
  const distancia = (n: number) => partida.destinoDesde(partida.pasos + n, cima) - blanco;
  const limite = Math.ceil((8 * amplitud) / (velocidad * MARCHA * PASO));
  let [cercano, minima, ahora] = [0, Infinity, distancia(0)];
  for (let n = 0; n < limite; n++) {
    const luego = distancia(n + 1);
    if (ahora === 0 || ahora * luego < 0) return Math.abs(ahora) <= Math.abs(luego) ? n : n + 1;
    if (Math.abs(luego) < minima) [cercano, minima] = [n + 1, Math.abs(luego)];
    ahora = luego;
  }
  return cercano;
}

/**
 * A dónde apunta (décima versión): al objetivo de siempre; con dos torres, a la
 * más baja; y con un bicho posado, lo justo hacia él para que la
 * pieza lo pille.
 */
export function blancoDe({ objetivo, columnas, bicho, colgada }: EstadoPartida): number {
  let blanco = objetivo;
  if (columnas?.length) {
    const alturas = columnas.map((c) => c.altura);
    blanco = columnas[alturas.indexOf(Math.min(...alturas))]!.x;
  }
  if (bicho && colgada) {
    const hueco = Math.abs(bicho.x - blanco) - colgada.pieza.ancho / 2 + 0.08;
    if (hueco > 0) blanco += Math.sign(bicho.x - blanco) * hueco;
  }
  return blanco;
}

/** La cima a la que va: con columnas, la de la suya. */
function cimaHacia({ columnas, altura }: EstadoPartida, x: number): number {
  if (!columnas?.length) return altura;
  return columnas.reduce((mejor, c) => (Math.abs(c.x - x) < Math.abs(mejor.x - x) ? c : mejor)).altura;
}

/** ¿Es este el mejor paso de esta pasada para que la pieza acabe en `x`? Para quien juega paso a paso (las pruebas). */
export function llegaA(partida: Partida, x: number): boolean {
  if (partida.fase !== "apuntando") return false;
  const cima = cimaHacia(partida.estado(), x);
  const lejos = (n: number) => Math.abs(partida.destinoDesde(partida.pasos + n, cima) - x);
  return lejos(0) < 0.05 && lejos(0) <= lejos(1);
}

/**
 * Juega una partida con el perfil dado. El azar del error depende solo de la
 * semilla, del perfil y del `intento` (E2 repite cada nivel con errores distintos).
 * Con `hastaPiezas`, al colocarlas deja caer las demás para acabar cuanto antes
 * (J12 de la sexta versión): las suelta nada más aparecer, fuera de la torre.
 */
export function jugarConPerfil(semilla: string, perfil: Perfil, opciones: OpcionesPartida = {}, intento: number = 0, hastaPiezas: number = Infinity): Medida {
  const azar = crearGenerador(intento === 0 ? `${semilla}|${perfil.nombre}` : `${semilla}|${perfil.nombre}|${intento}`);
  const partida = new Partida(semilla, opciones);
  let soltadas = 0;
  let pasoToque: number | null = null;
  const pasosSueltas: number[] = [];
  let colocadas = 0;
  let pasoDecima: number | null = null;
  let especiales = 0;
  while (!partida.terminada && partida.pasos < MAX_PASOS) {
    const estado = partida.estado();
    const { colgada, viento } = estado;
    if (!colgada) {
      pasoToque = null;
    } else if (pasoToque === null) {
      // El viento se compensa solo en parte: lo que falte, se va con él.
      const blanco = blancoDe(estado);
      const apunta = blanco + viento * (1 - perfil.compensa);
      const alObjetivo = pasosHasta(partida, apunta, cimaHacia(estado, blanco), colgada.velocidad, opciones.torres ? AMPLITUD_TORRES : AMPLITUD);
      const error = Math.round(((azar() * 2 - 1) * perfil.errorMs) / (PASO * 1000));
      pasoToque = colocadas >= hastaPiezas ? partida.pasos : partida.pasos + Math.max(1, alObjetivo + error);
      if (colgada.especial) especiales++;
    }
    if (colgada && partida.pasos === pasoToque && partida.soltar()) soltadas++;
    partida.paso();
    for (const evento of partida.tomarEventos()) {
      if (evento.tipo === "soltada" && pasosSueltas.length < SUELTAS_CADENCIA) pasosSueltas.push(evento.paso);
      if (evento.tipo === "colocada" && ++colocadas === 10) pasoDecima = evento.paso;
    }
  }
  const { puntos, pasos, terminada, piezas, perfectos, comboMax, doradas, monedas, alturaMax, victoria } = partida.resultado();
  const intervalos = pasosSueltas.slice(1).map((paso, i) => (paso - pasosSueltas[i]!) / 60);
  return {
    semilla,
    segundos: pasos / 60,
    soltadas,
    piezas,
    puntos,
    perfectos,
    comboMax,
    doradas,
    monedas,
    alturaMax,
    terminada,
    victoria,
    primeraS: pasosSueltas.length > 0 ? pasosSueltas[0]! / 60 : null,
    cadenciaS: intervalos.length > 0 ? mediana(intervalos) : null,
    decimaS: pasoDecima === null ? null : pasoDecima / 60,
    especiales,
  };
}

export function mediana(valores: number[]): number {
  const orden = [...valores].sort((a, b) => a - b);
  const medio = Math.floor(orden.length / 2);
  return orden.length % 2 === 1 ? orden[medio]! : (orden[medio - 1]! + orden[medio]!) / 2;
}

/** El valor en el puesto `ceil(n · parte)` de menor a mayor: con 0,25, el percentil 25. */
export function percentil(valores: readonly number[], parte: number): number {
  return [...valores].sort((a, b) => a - b)[Math.max(0, Math.ceil(valores.length * parte) - 1)]!;
}

export type Medicion = { perfil: string; medianaS: number; medianaPuntos: number; medidas: Medida[] };

/** Mide el perfil en `dias` días seguidos desde `desde` (número de día del reto). */
export function medirPerfil(perfil: Perfil, dias: number, desde: number = 1): Medicion {
  const medidas = Array.from({ length: dias }, (_, i) => jugarConPerfil(fechaDeDia(desde + i), perfil));
  return {
    perfil: perfil.nombre,
    medianaS: mediana(medidas.map((m) => m.segundos)),
    medianaPuntos: mediana(medidas.map((m) => m.puntos)),
    medidas,
  };
}
