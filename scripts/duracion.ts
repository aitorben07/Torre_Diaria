// Jugadores simulados para medir cuánto dura una partida y cuántos puntos da
// (B4). Cada perfil intenta soltar la pieza cuando pasa por el objetivo (el
// centro de la pieza más alta), la primera vez que pasa, con un error de tiempo
// aleatorio fijado por semilla: a más velocidad, el mismo error de tiempo aleja
// más la pieza del objetivo. Es orientativo: un jugador real también espera,
// duda o apunta a otro sitio. Con viento o plataforma (quinta versión, A4)
// apunta a la puntería, compensando el viento solo en parte.
import { crearGenerador, fechaDeDia } from "../src/logica/semilla.ts";
import { balanceoDe, type OpcionGrua } from "../src/logica/grua.ts";
import { AMPLITUD, AMPLITUD_TORRES, PASO, PASOS_CAIDA, pasosDeCaida, Partida, posicionPlataforma, posicionVaiven, type EstadoPartida, type OpcionesPartida, type OpcionPlataforma } from "../src/logica/simulacion.ts";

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

/** Pasos desde que aparece la pieza hasta que su centro pasa por `objetivo`. */
export function pasosHastaObjetivo(objetivo: number, velocidad: number, desdeDerecha: boolean): number {
  const distancia = desdeDerecha ? AMPLITUD - objetivo : objetivo + AMPLITUD;
  return Math.round(distancia / (velocidad * PASO));
}

/**
 * Como `pasosHastaObjetivo`, con la plataforma en marcha desde el paso
 * `desde` (A4): el primer paso en que la pieza cruza `x` contando desde donde
 * estará la plataforma cuando la pieza llegue, y con el balanceo de la grúa. Si en dos idas y vueltas no pasa por ahí, el más cercano.
 */
export function pasosConPlataforma(x: number, velocidad: number, desdeDerecha: boolean, desde: number, plataforma: OpcionPlataforma | undefined, grua?: OpcionGrua, amplitud: number = AMPLITUD, caida: number = PASOS_CAIDA): number {
  const distancia = (n: number) => posicionVaiven(n * velocidad * PASO, desdeDerecha, amplitud) + balanceoDe(desde + n, grua) - posicionPlataforma(desde + n + caida, plataforma) - x;
  const limite = Math.ceil((8 * amplitud) / (velocidad * PASO));
  let cercano = 0;
  for (let n = 0; n < limite; n++) {
    const [ahora, luego] = [distancia(n), distancia(n + 1)];
    if (ahora === 0 || ahora * luego < 0) return Math.abs(ahora) <= Math.abs(luego) ? n : n + 1;
    if (Math.abs(luego) < Math.abs(distancia(cercano))) cercano = n + 1;
  }
  return cercano;
}

/**
 * A dónde apunta (décima versión): al objetivo de siempre; con columnas, a la
 * que más falta hace; y con un bicho posado, lo justo hacia él para que la
 * pieza lo pille.
 */
export function blancoDe({ objetivo, columnas, objetos, bicho, colgada }: EstadoPartida): number {
  let blanco = objetivo;
  if (columnas?.length) {
    // La columna con un objeto pendiente al que le falta menos, o la torre más baja.
    const falta = columnas.map((c) => c.altura);
    if (objetos) {
      const pendientes = objetos.filter((o) => !o.recogido).sort((a, b) => a.y - b.y);
      const cerca = pendientes[0] ? [...columnas].sort((a, b) => Math.abs(a.x - pendientes[0]!.x) - Math.abs(b.x - pendientes[0]!.x))[0]! : columnas[0]!;
      blanco = cerca.x;
    } else blanco = columnas[falta.indexOf(Math.min(...falta))]!.x;
  }
  if (bicho && colgada) {
    const hueco = Math.abs(bicho.x - blanco) - colgada.pieza.ancho / 2 + 0.08;
    if (hueco > 0) blanco += Math.sign(bicho.x - blanco) * hueco;
  }
  return blanco;
}

/** Pasos que tarda en caer la pieza hasta donde apunta: con columnas, según la altura de la suya. */
function caidaHasta({ columnas, colgada }: EstadoPartida, x: number): number {
  if (!columnas?.length || !colgada) return PASOS_CAIDA;
  const { altura } = columnas.reduce((mejor, c) => (Math.abs(c.x - x) < Math.abs(mejor.x - x) ? c : mejor));
  return pasosDeCaida(colgada.y - colgada.pieza.alto / 2 - altura);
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
      // La pieza aparece en un extremo: el de la derecha si está en x > 0.
      const apunta = blancoDe(estado) - viento * perfil.compensa;
      const alObjetivo = opciones.plataforma || opciones.grua || opciones.torres
        ? pasosConPlataforma(apunta, colgada.velocidad, colgada.x > 0, partida.pasos, opciones.plataforma, opciones.grua, opciones.torres ? AMPLITUD_TORRES : AMPLITUD, caidaHasta(estado, apunta))
        : pasosHastaObjetivo(apunta, colgada.velocidad, colgada.x > 0);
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
