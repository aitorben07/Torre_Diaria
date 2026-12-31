// Simulación de la partida sin pantalla, con planck (D2). Es el único archivo
// que importa planck. La pantalla (src/juego) usa la misma API de pasos
// (`paso()` y `soltar()`), así que una partida en pantalla equivale a
// `jugar(semilla, toques, opciones)`. Los puntos, el combo y las vidas los
// lleva el `Marcador` de `puntuacion.ts` (B2).
//
// Reglas de determinismo (T4): todo se cuenta en pasos de 1/60 s; el vaivén es
// una onda sin trigonometría (`movimiento.ts`); las
// opciones del mundo son constantes; los cuerpos se crean siempre en el mismo
// orden; y aquí no se lee el reloj ni se usa azar. planck sí usa seno y coseno
// por dentro, así que el resultado solo se garantiza igual en el mismo motor.
import { Box, Polygon, Vec2, WeldJoint, World, type Body, type Fixture } from "planck";
import { bandadaDe, ladoBandada, EMPUJE_BANDADA, MARGEN_APLASTAR, PACIENCIA, PUNTOS_BANDADA, PUNTOS_BICHO, PUNTOS_JEFE_VENCIDO, sitioDe, visitaDe, type OpcionBichos, type TipoBicho } from "./bichos.ts";
import { especialDe, MONEDAS_DORADA, type Especial } from "./especiales.ts";
import { densidadDe, kilosDe, masaDe } from "./bultos.ts";
import type { OpcionGrua } from "./movimiento.ts";
import { esDeHielo, type OpcionHielo } from "./hielo.ts";
import { balanceoEn, CABLE, CABLE_CORTO, plataformaEn, vaivenEn } from "./movimiento.ts";
import { Secuencia, verticesPieza, type Forma, type FormasSecuencia, type Pieza } from "./piezas.ts";
import { calidadDeSuelta, Marcador, VIDAS_INICIALES, type Calidad } from "./puntuacion.ts";
import { siguienteRitmo, velocidadDe, VEL_INICIAL } from "./ritmo.ts";
import type { Ventajas } from "./ventajas.ts";
import { aceleracionDe, desvioDe, type OpcionViento } from "./viento.ts";

/**
 * Versión de las reglas: se guarda con cada resultado (B1). 1: la v1; 2: la
 * v2 (velocidad fija por pieza); 3: la tercera versión (velocidad por ritmo,
 * recorrido y caída más cortos). Los días guardados con otra versión conservan
 * sus puntos y su medalla (`diarios.ts`, R16). 5: la duodécima versión, con
 * inercia, pesos y viento de verdad.
 */
export const REGLAS = 5;

/** Paso fijo de la simulación, en segundos. */
export const PASO = 1 / 60;
export const ITERACIONES_VELOCIDAD = 8;
export const ITERACIONES_POSICION = 3;
export const OPCIONES_MUNDO = {
  gravity: { x: 0, y: -10 },
  allowSleep: true,
  warmStarting: true,
  continuousPhysics: true,
  subStepping: false,
  blockSolve: true,
} as const;

/** Plataforma de 4 m de ancho con la cara superior en y = 0. */
export const PLATAFORMA_MEDIO_ANCHO = 2;
export const PLATAFORMA_ALTO = 1;

/** El vaivén va de -AMPLITUD a +AMPLITUD, parándose en los extremos. */
export const AMPLITUD = 2;
/** Con dos torres, el vaivén llega más lejos. */
export const AMPLITUD_TORRES = 3.2;
/**
 * Metros que avanza la carga por cada uno que dice la velocidad: la del ritmo y
 * los niveles es nominal. Un péndulo va por el centro 1,5 veces más deprisa
 * que de media, y esa velocidad se la lleva la pieza al soltarla.
 */
export const MARCHA = 0.5;
/** Radianes que se inclina la que cuelga por cada m/s² de viento: la mitad de lo que daría un péndulo quieto. */
const INCLINA_VIENTO = 0.05;
/** Lo que puede faltarle a la torre, en metros, para que salten a ella desde un balcón. */
export const SALTO_BALCON = 0.3;
/** Con dos bases, una pieza cuyo centro está en el hueco, a más de esto del borde, hace de puente y no vale. */
const MARGEN_PUENTE = 0.25;
/** Una pieza es de una columna si la tapa o le falta como mucho esto. */
const MARGEN_COLUMNA = 0.35;
/** Hueco entre la cima de la torre y la base de la pieza que cuelga. */
export const HUECO_COLGADA = 1.2;
/** Lo que resbala al caer, de lo que daría el rozamiento solo: algo se va en girar y en mover la de abajo. Medido. */
const RESBALA = 0.5;
/** Lo que se frenan por segundo las piezas que se tocan, como cartón sobre cartón: sin esto, la torre tiembla y anda sola. Al aire no se frena nada. */
const AMORTIGUA = 4;

/** Espera mínima y máxima, en pasos, antes de que aparezca la siguiente pieza. */
export const ESPERA_MIN = 20;
export const ESPERA_MAX = 120;
export const UMBRAL_QUIETA = 0.05;
/**
 * Reglas 4 (C17, I4): la pieza de cemento pasa a piedra en el primer paso,
 * tras tocar la torre, en que va más despacio que esto (m/s y rad/s), o al
 * contar como colocada si llega antes. Igual a `UMBRAL_QUIETA`, esperaría a
 * la colocada (de mediana 10 pasos, y hasta 84).
 */
export const UMBRAL_CEMENTO = 0.15;

/** Fuera de estos límites la pieza se da por caída. */
export const LIMITE_X = 12;

/**
 * Al caer una pieza, la partida sigue simulando hasta que todas las piezas que
 * siguen en el mundo están quietas, o como mucho estos pasos, y entonces cierra
 * el episodio: retira lo caído y resta una vida (B1).
 */
export const MAX_PASOS_ASENTAR = 180;
/** Al cerrar un episodio también se retiran las piezas que bajan más rápido que esto (m/s). */
export const BAJADA_RETIRAR = 0.5;

/**
 * Como mucho estas piezas dinámicas: al soltar una pieza nueva, las más
 * antiguas que estén dormidas o quietas pasan a estáticas («cementadas», B3).
 */
export const MAX_DINAMICAS = 6;

/** Pasos que `jugar` sigue simulando tras el último toque si nadie pone límite. */
export const MARGEN_PASOS = 600;

export const FRICCION = 0.75;

export type Fase = "apuntando" | "esperando" | "asentando" | "fin";

/** `especial`: dorada, pegajosa o cemento (H1); sin el campo, una pieza normal. `hielo`: resbala (4.1, sexta versión); nunca con `especial`. */
export type CuerpoVisible = { pieza: Pieza; x: number; y: number; angulo: number; cementada?: boolean; especial?: Especial; hielo?: true };

export type EstadoPartida = {
  fase: Fase;
  pasos: number;
  puntos: number;
  /** Altura actual de la torre (piezas sobre la plataforma). */
  altura: number;
  vidas: number;
  combo: number;
  /** x del objetivo: centro de la pieza en pie más alta, o 0 si no hay ninguna. */
  objetivo: number;
  /** Desvío del viento, en metros y con signo, de la pieza de este turno (A1, `viento.ts`); 0 sin viento. */
  viento: number;
  /** x donde habría que soltar para acabar en el objetivo con la velocidad de ahora: solo para las pruebas y los jugadores simulados. */
  punteria: number;
  /**
   * x de la plataforma móvil en metros (A2); 0 sin ella. Las demás x del
   * estado, de los eventos y del resultado van en sus coordenadas: para verlas en
   * el mundo, la pantalla les suma esta.
   */
  plataforma: number;
  /** Pieza que cuelga, con su velocidad de vaivén en m/s (B1), o `null` mientras se espera o al acabar. */
  colgada: (CuerpoVisible & { velocidad: number; kilos: number }) | null;
  /** Piezas que siguen en el mundo; las caídas se retiran al cerrar cada episodio. */
  cuerpos: CuerpoVisible[];
  /** Pieza apartada con `guardar()` (A3), o `null`. */
  guardada: { pieza: Pieza; especial?: Especial; hielo?: true } | null;
  /**
   * Reloj de arena (C11): piezas que aún frena, contando la que cuelga, de
   * `total` (`RELOJ_PIEZAS`, salvo con su ventaja). Sin reloj activo, `quedan` es 0. `acabando`:
   * la última pieza del reloj ya está soltada y aún no cuelga la siguiente.
   */
  reloj: { quedan: number; total: number; acabando: boolean };
  /** Lo que sigue, solo en las partidas que lo llevan. Metros que el balanceo aparta la pieza de su sitio en la grúa (décima versión). */
  balanceo?: number;
  /** Quien está posado en la torre (novena versión): `x` e `y`, sus patas; `lado`, hacia dónde mira; `pasos`, los que lleva; `picadas`, las que ha dado. */
  bicho?: BichoVisible;
  /** Hacia dónde empujará la bandada que se ha anunciado en este turno. */
  bandada?: number;
  /** Lo que hay que alcanzar (décima versión). */
  balcones?: BalconVisible[];
  /** x y altura de la cima de cada torre o columna. */
  columnas?: Array<{ x: number; altura: number }>;
  /** Medio ancho y centro de cada base, si no es la de siempre (undécima versión). */
  bases?: readonly Base[];
};

export type BichoVisible = { tipo: TipoBicho; x: number; y: number; lado: number; pasos: number; picadas: number; vidas: number };
/** Un balcón del lugar, junto a la torre, donde alguien espera (duodécima versión), y si ya ha subido a ella. */
export type BalconVisible = { altura: number; subida: boolean };
/** Una de las bases de un nivel con más de una torre. */
export type Base = { x: number; medio: number };

export type FormaColocada = { forma: Forma; color: number; ancho: number; alto: number; especial?: Especial };

/** Eventos de la partida, en orden, para la pantalla (B1). Solo informan: no cambian la física. */
export type Evento =
  /** `x`: donde se suelta; `destino`: donde se espera que acabe. La calidad se sabe al colocarse. */
  | { tipo: "soltada"; paso: number; indice: number; x: number; destino: number }
  | { tipo: "colocada"; paso: number; indice: number; calidad: Calidad; combo: number; puntos: number }
  | { tipo: "caida"; paso: number; vidas: number; perdidas: number }
  | { tipo: "vidaExtra"; paso: number; vidas: number }
  | { tipo: "hito"; paso: number; metros: number }
  | { tipo: "cementada"; paso: number; piezas: number }
  /**
   * Una especial actúa (H2). `efecto`: en la dorada, las monedas de más; en la
   * pegajosa, las piezas a las que se une; en la de cemento, las que pasan a
   * piedra en el paso en que se apoya (C17), ella incluida.
   */
  | { tipo: "especial"; paso: number; especial: Especial; indice: number; efecto: number }
  /**
   * Los bichos (novena y décima versión). `llega`: se posa; `aplastado`: le ha
   * caído la pieza encima (el jefe, `golpe` hasta el último); `huye`: se va sin más;
   * `pica`: le queda una pieza de paciencia; `tira`: se lleva la última pieza.
   */
  | { tipo: "bicho"; paso: number; bicho: TipoBicho; que: "llega" | "aplastado" | "golpe" | "huye" | "pica"; x: number; y: number; puntos: number }
  | { tipo: "tirada"; paso: number; bicho: TipoBicho; cuerpo: CuerpoVisible; lado: number }
  /** La bandada: se anuncia al colgar la pieza y, al colocarla, empuja o sale espantada por un perfecto. */
  | { tipo: "bandada"; paso: number; que: "avisa" | "empuja" | "espantada"; lado: number; puntos: number }
  | { tipo: "aBordo"; paso: number; balcon: number; x: number; y: number }
  | { tipo: "fin"; paso: number; puntos: number; victoria: boolean };

/**
 * Objetivo de un nivel (E1, Anexo 1, 6): coloca N piezas, llega a N m, haz N
 * perfectos, combo de N, consigue N puntos o llega a N m con como mucho M piezas.
 */
export type Objetivo =
  | { tipo: "piezas"; piezas: number }
  | { tipo: "altura"; metros: number }
  | { tipo: "perfectos"; perfectos: number }
  | { tipo: "combo"; combo: number }
  | { tipo: "puntos"; puntos: number }
  | { tipo: "alturaConPiezas"; metros: number; piezas: number }
  /** Décima versión: llegar a los balcones de `OpcionesPartida.balcones`, aplastar bichos o vencer al jefe. */
  | { tipo: "balcones"; balcones: number }
  | { tipo: "bichos"; bichos: number }
  | { tipo: "jefe" }
  /** Undécima: que todas las torres lleguen a esa altura. */
  | { tipo: "torres"; metros: number };

/** Lo que mira un objetivo justo después de colocar una pieza. */
export type Marca = { piezas: number; altura: number; perfectos: number; combo: number; puntos: number; balcones?: number; bichos?: number; jefe?: boolean; torres?: number };

/**
 * ¿Se cumple el objetivo con esta marca? `"fallado"` solo en «N m con como
 * mucho M piezas», al colocar la pieza M sin llegar.
 */
export function evaluarObjetivo(objetivo: Objetivo, marca: Marca): "cumplido" | "fallado" | "sigue" {
  switch (objetivo.tipo) {
    case "piezas":
      return marca.piezas >= objetivo.piezas ? "cumplido" : "sigue";
    case "altura":
      return marca.altura >= objetivo.metros ? "cumplido" : "sigue";
    case "perfectos":
      return marca.perfectos >= objetivo.perfectos ? "cumplido" : "sigue";
    case "combo":
      return marca.combo >= objetivo.combo ? "cumplido" : "sigue";
    case "puntos":
      return marca.puntos >= objetivo.puntos ? "cumplido" : "sigue";
    case "alturaConPiezas":
      if (marca.altura >= objetivo.metros) return "cumplido";
      return marca.piezas >= objetivo.piezas ? "fallado" : "sigue";
    case "balcones":
      return (marca.balcones ?? 0) >= objetivo.balcones ? "cumplido" : "sigue";
    case "bichos":
      return (marca.bichos ?? 0) >= objetivo.bichos ? "cumplido" : "sigue";
    case "jefe":
      return marca.jefe ? "cumplido" : "sigue";
    case "torres":
      return (marca.torres ?? 0) >= objetivo.metros ? "cumplido" : "sigue";
  }
}

/** Opciones de una partida. Todas son datos (van en `data-opciones` para repetirla con `jugar`, G3). */
export type OpcionesPartida = {
  /** Vidas al empezar (por defecto `VIDAS_INICIALES`). */
  vidas?: number;
  /** Velocidad de la primera pieza; luego la mueve el ritmo (niveles, E1; por defecto `VEL_INICIAL`). */
  velocidad?: number;
  /** Formas de la secuencia (niveles, E1; por defecto todas). */
  formas?: FormasSecuencia;
  /** Objetivo del nivel: al cumplirse, la partida acaba con `victoria` (E1). */
  objetivo?: Objetivo;
  /** Piezas especiales de la semilla (H1; por defecto `true`; los niveles 1 a 3, `false`). */
  especiales?: boolean;
  /**
   * Modo de la partida (I1; por defecto `"libre"`). En `"reto"` no se usan
   * objetos ni se sigue (R13); en `"nivel"` se usan objetos pero no se sigue.
   */
  modo?: ModoPartida;
  /** Viento que desvía las piezas al caer (A1, quinta versión; por defecto, sin viento). */
  viento?: OpcionViento;
  /** Plataforma que va y viene (A2, quinta versión; por defecto, quieta). */
  plataforma?: OpcionPlataforma;
  /** Piezas de hielo que resbalan (4.1, sexta versión; por defecto, ninguna). */
  hielo?: OpcionHielo;
  /** Bichos que visitan la torre (novena y décima versión; por defecto, ninguno). */
  bichos?: OpcionBichos;
  /** El cable de la grúa se balancea (décima versión). */
  grua?: OpcionGrua;
  /** Alturas de los balcones donde espera alguien (duodécima versión). */
  balcones?: readonly number[];
  /** Centros de las bases, si hay más de una (undécima versión). */
  torres?: readonly Base[];
  /** Se puede guardar una pieza para después (A3, quinta versión; por defecto, no). */
  guardar?: boolean;
  /** Reglas que cambia lo equipado (D3, sexta versión): solo en la libre y en los niveles; por defecto, nada. */
  ventajas?: Ventajas;
};

/** `amplitud`: metros que se aparta del centro a cada lado; `velocidad`, en m/s. */
export type OpcionPlataforma = { amplitud: number; velocidad: number };

export type ModoPartida = "libre" | "reto" | "nivel";

/** Objetos de ayuda que se usan con una pieza colgando (I1, Anexo H). */
export type Objeto = "reloj" | "cemento";

/** Una ayuda usada en el paso `paso`: un objeto, seguir tras perder la última vida (I1) o guardar la pieza (A3). */
export type Ayuda = { paso: number; tipo: Objeto | "seguir" | "guardar" };

/** Piezas que frena el reloj de arena, contando la que cuelga (I1). */
export const RELOJ_PIEZAS = 5;

export type OpcionesJugar = OpcionesPartida & {
  /** Pasos como mucho (por defecto, el último toque o ayuda más `MARGEN_PASOS`). */
  maxPasos?: number;
  /** Ayudas usadas, cada una en su paso (`data-ayudas` en pantalla, R3). */
  ayudas?: readonly Ayuda[];
};

export type Resultado = {
  puntos: number;
  /** Altura de la torre al acabar. */
  altura: number;
  /** Altura máxima que llegó a tener la torre. */
  alturaMax: number;
  /** Piezas colocadas (las que puntuaron), en orden. */
  formas: FormaColocada[];
  /**
   * Índice en la secuencia de cada pieza de `formas`: con la semilla basta para
   * rehacerlas (C1). Si se ha guardado alguna pieza (A3), no son crecientes:
   * `aTramos` no vale para ellos.
   */
  indices: number[];
  piezas: number;
  perfectos: number;
  comboMax: number;
  vidas: number;
  /** Monedas de la partida, con las de las doradas colocadas (H2). */
  monedas: number;
  /** Doradas colocadas: cada una da `MONEDAS_DORADA` monedas (H2). */
  doradas: number;
  terminada: boolean;
  /** Objetivo de nivel cumplido; sin objetivo, siempre `false`. */
  victoria: boolean;
  /** Bichos aplastados, contando cada golpe al jefe; solo si ha habido. */
  bichos?: number;
  pasos: number;
  /** Posición final de cada pieza que sigue en el mundo, en el orden en que se soltó. */
  posiciones: Array<{ x: number; y: number; angulo: number }>;
};

/** La grúa mueve más despacio lo que más pesa. */
export function pasoDe(pieza: Pieza): number {
  return Math.min(1.08, Math.max(0.86, 1.14 - 0.18 * masaDe(pieza)));
}

/**
 * Objetivo de la suelta (B2, corrección de impacto): x del centro de la pieza
 * con la cara de arriba (`cima`, el `upperBound.y` de su caja) más alta; en
 * empate, la última de la lista (la última soltada). 0 si no hay ninguna.
 */
export function objetivoDe(piezas: Array<{ x: number; cima: number }>): number {
  let objetivo = 0;
  let cima = -Infinity;
  for (const pieza of piezas) {
    if (pieza.cima >= cima) {
      cima = pieza.cima;
      objetivo = pieza.x;
    }
  }
  return objetivo;
}

/** Con el campo `especial` o `hielo` solo si lo es: las piezas normales quedan igual que antes de H1. */
function conEspecial<T extends object>(valor: T, especial: Especial | null, hielo: boolean = false): T & { especial?: Especial; hielo?: true } {
  if (especial) return { ...valor, especial };
  return hielo ? { ...valor, hielo } : valor;
}

type Soltada = { pieza: Pieza; cuerpo: Body; fixture: Fixture; cementada: boolean; especial: Especial | null; hielo: boolean; indice: number };

/** Pieza soltada que aún no cuenta como colocada. `tocado`: ya ha tocado la torre (o la plataforma), para el cemento (C17) y el viento. `distancia`: lo que se aparta del centro de la de debajo. */
type EnEspera = { indice: number; soltada: Soltada; tocado: boolean; distancia: number };

/** Piezas por debajo de un cemento que aún se movían al cementarlo (C17): pasan a piedra en cuanto están quietas. */
type CementoPendiente = { indice: number; piezas: Soltada[] };

/** Quien está posado: sobre qué pieza, a cuánto de su centro, desde cuándo y cuánto aguanta. */
type Posado = { tipo: TipoBicho; sobre: Soltada; dx: number; desde: number; picadas: number; vidas: number; };

export class Partida {
  private readonly mundo = new World(OPCIONES_MUNDO);
  private readonly secuencia: Secuencia;
  private readonly marcador: Marcador;
  /** Piezas soltadas que siguen en el mundo, en orden de soltado. */
  private soltadas: Soltada[] = [];
  private readonly colocadas: FormaColocada[] = [];
  /** Índice en la secuencia de cada pieza colocada (el guardado de C1 guarda solo esto). */
  private readonly indicesColocadas: number[] = [];
  private eventos: Evento[] = [];
  private faseActual: Fase = "apuntando";
  private pasosHechos = 0;
  /**
   * Índice en la secuencia de la pieza que cuelga: da su forma, su especial y
   * el de los eventos. Sin guardar piezas (A3), es igual a `turno`.
   */
  private indice = 0;
  /** Piezas ya resueltas (A3): da el lado de salida, la tolerancia y el viento, que no cambian al guardar. */
  private turno = 0;
  /** Primer índice de la secuencia que aún no ha salido. */
  private indiceNuevo = 1;
  /** Índice de la pieza guardada (A3), o `null`. */
  private indiceGuardado: number | null = null;
  /** Ya se ha guardado desde la última suelta. */
  private yaGuardada = false;
  private readonly conGuardar: boolean;
  /**
   * Distancia recorrida por la pieza que cuelga hasta `pasoTramo`, el paso en
   * que cambió su velocidad por última vez (al colgarla o con el reloj, I1).
   * Desde ahí suma `velocidad · PASO` por paso: sin reloj da lo mismo que antes.
   */
  private distanciaTramo = 0;
  private pasoTramo = 0;
  private pasoSoltada = 0;
  private pasoCaida = 0;
  private enEspera: EnEspera | null = null;
  private colgadaY = 0;
  private readonly objetivoNivel: Objetivo | null;
  private victoria = false;
  /** Ritmo (B1): sube al soltar y baja al caer. */
  private ritmo = 0;
  private readonly velocidadInicial: number;
  /** Velocidad de la pieza que cuelga, fijada al colgarla. */
  private velocidadColgada = 0;
  private readonly semilla: string;
  private readonly conEspeciales: boolean;
  /** Cementos ya de piedra con piezas de debajo por cementar en cuanto estén quietas (C17). */
  private cementos: CementoPendiente[] = [];
  /** Cementos colocados por tiempo (`ESPERA_MAX`) que aún iban deprisa: pasan a piedra al frenar (C19). */
  private sinFraguar: Soltada[] = [];
  private readonly modo: ModoPartida;
  /** Piezas que aún frena el reloj de arena, contando la que cuelga (I1). */
  private relojPiezas = 0;
  /** La última suelta gastó la última pieza del reloj (C11): el anillo sigue lleno hasta que cuelgue otra. */
  private relojAcabado = false;
  /** Piezas convertidas en cemento con el objeto (I1), por índice. */
  private readonly cementoUsado = new Set<number>();
  /** Ya se ha seguido una vez en esta partida (I1). */
  private seguida = false;
  private readonly ventajas: Ventajas;
  private readonly relojTotal: number;
  private readonly viento: OpcionViento | undefined;
  private readonly plataforma: OpcionPlataforma | undefined;
  private readonly hielo: OpcionHielo | undefined;
  /** El viento de la pieza de este turno, ya calculado. */
  private aire: { turno: number; indice: number; a: number } | null = null;
  private readonly bichos: OpcionBichos | undefined;
  private readonly grua: OpcionGrua | undefined;
  private readonly balcones: BalconVisible[];
  private readonly bases: readonly Base[] | undefined;
  /** Las x donde se apila: las de las bases. Vacía, la torre de siempre. */
  private readonly columnas: readonly number[];
  private readonly amplitud: number;
  private posado: Posado | null = null;
  /** Altura a la que viene el próximo jefe, o `null` si no queda ninguno. */
  private proximoJefe: number | null = null;
  /** El jefe que se ha retirado y vuelve: los golpes que le quedan y desde qué turno. Mientras, manda a su bandada. */
  private jefeVuelve: { vidas: number; turno: number } | null = null;
  private jefeVencido = false;
  private aplastados = 0;
  /** Hacia dónde empujará la bandada de este turno; 0 si no hay. */
  private bandada = 0;
  /** Último turno en que se miró quién viene: guardar la pieza no trae a otro. */
  private turnoMirado = -1;

  constructor(semilla: string, opciones: OpcionesPartida = {}) {
    this.semilla = semilla;
    this.conEspeciales = opciones.especiales ?? true;
    this.modo = opciones.modo ?? "libre";
    this.secuencia = new Secuencia(semilla, { formas: opciones.formas });
    this.ventajas = opciones.ventajas ?? {};
    this.relojTotal = this.ventajas.relojPiezas ?? RELOJ_PIEZAS;
    this.marcador = new Marcador(opciones.vidas ?? VIDAS_INICIALES, this.ventajas);
    this.velocidadInicial = opciones.velocidad ?? VEL_INICIAL;
    this.objetivoNivel = opciones.objetivo ?? null;
    // Sin su ventaja, el viento es el de las opciones, sin recalcular nada (J10).
    const { viento } = opciones;
    this.viento = viento && this.ventajas.viento !== undefined ? { fuerza: viento.fuerza * this.ventajas.viento } : viento;
    this.plataforma = opciones.plataforma;
    this.hielo = opciones.hielo && this.ventajas.hielo !== undefined ? { ...opciones.hielo, friccion: this.ventajas.hielo } : opciones.hielo;
    this.conGuardar = opciones.guardar ?? false;
    this.bichos = opciones.bichos;
    this.proximoJefe = opciones.bichos?.jefe?.desde ?? null;
    this.grua = opciones.grua;
    this.balcones = (opciones.balcones ?? []).map((altura) => ({ altura, subida: false }));
    this.bases = opciones.torres;
    this.columnas = this.bases?.map((b) => b.x) ?? [];
    this.amplitud = this.bases ? AMPLITUD_TORRES : AMPLITUD;
    for (const { x, medio } of this.bases ?? [{ x: 0, medio: PLATAFORMA_MEDIO_ANCHO }]) {
      const base = this.mundo.createBody({ type: "static", position: new Vec2(x, -PLATAFORMA_ALTO / 2) });
      base.createFixture({ shape: new Box(medio, PLATAFORMA_ALTO / 2), friction: FRICCION });
    }
    this.colgarPieza();
  }

  get fase(): Fase {
    return this.faseActual;
  }

  get pasos(): number {
    return this.pasosHechos;
  }

  get terminada(): boolean {
    return this.faseActual === "fin";
  }

  /**
   * Suelta la pieza que cuelga. Devuelve `false` (y no hace nada) si no hay
   * ninguna. No se la recoloca: sigue desde donde está, con su inclinación, su
   * velocidad y su giro (duodécima versión).
   */
  soltar(): boolean {
    if (this.faseActual !== "apuntando") return false;
    this.cementar(MAX_DINAMICAS - 1);
    const pieza = this.piezaActual();
    const { v, angulo, giro } = this.carga();
    const base = plataformaEn(this.pasosHechos, this.plataforma);
    const x = this.xColgada();
    const destino = this.destinoDesde(this.pasosHechos, this.columnas.length > 0 ? this.columnaCercana().altura : this.alturaTorre(this.sobrePlataforma()));
    const hielo = this.hieloEn(this.indice);
    const cuerpo = this.mundo.createBody({ type: "dynamic", position: new Vec2(x, this.colgadaY), angle: angulo, linearVelocity: new Vec2(v - base.v, 0), angularVelocity: giro });
    const fixture = cuerpo.createFixture({
      shape: new Polygon(verticesPieza(pieza).map((v) => new Vec2(v.x, v.y))),
      density: densidadDe(pieza),
      friction: hielo ? this.hielo!.friccion : (this.ventajas.rozamiento ?? FRICCION),
      restitution: 0,
    });
    const soltada: Soltada = { pieza, cuerpo, fixture, cementada: false, especial: this.especialActual(), hielo, indice: this.indice };
    this.soltadas.push(soltada);
    this.yaGuardada = false;
    this.ritmo = siguienteRitmo(this.ritmo, "soltada");
    this.relojAcabado = this.relojPiezas === 1;
    if (this.relojPiezas > 0) this.relojPiezas--;
    this.enEspera = { indice: this.indice, soltada, tocado: false, distancia: 0 };
    this.eventos.push({ tipo: "soltada", paso: this.pasosHechos, indice: this.indice, x, destino });
    this.faseActual = "esperando";
    this.pasoSoltada = this.pasosHechos;
    return true;
  }

  /**
   * Usa un objeto con la pieza que cuelga (I1, Anexo H). Devuelve `false` (y
   * no cambia nada) si no se puede: sin pieza colgando, en el reto diario
   * (R13), el reloj con otro activo o el cemento sobre una especial.
   * - Reloj: la pieza que cuelga y las siguientes, `relojTotal` en todo, van a la
   *   velocidad × `RELOJ_MULT`. La que cuelga sigue desde donde está.
   * - Cemento: la pieza que cuelga pasa a ser de cemento (H2).
   */
  usar(objeto: Objeto): boolean {
    if (!this.puedeUsar(objeto)) return false;
    if (objeto === "reloj") {
      this.relojPiezas = this.relojTotal;
      this.relojAcabado = false;
      this.cambiarVelocidad(this.velocidadDeColgar());
      return true;
    }
    this.cementoUsado.add(this.indice);
    return true;
  }

  /** ¿Haría algo `usar(objeto)` ahora? La barra de objetos desactiva el botón si no (I3). */
  puedeUsar(objeto: Objeto): boolean {
    if (this.modo === "reto" || this.faseActual !== "apuntando") return false;
    return objeto === "reloj" ? this.relojPiezas <= 0 : this.especialActual() === null;
  }

  /**
   * Guarda la pieza que cuelga (A3): con el hueco vacío sale la siguiente de la
   * secuencia; con una ya guardada, se intercambian. La que sale empieza desde
   * el borde. Devuelve `false` (y no cambia nada) sin la opción, sin pieza
   * colgando o si ya se ha guardado desde la última suelta.
   */
  guardar(): boolean {
    if (!this.puedeGuardar()) return false;
    const sale = this.indiceGuardado ?? this.indiceNuevo++;
    this.indiceGuardado = this.indice;
    this.indice = sale;
    this.yaGuardada = true;
    this.colgarPieza();
    return true;
  }

  /** ¿Haría algo `guardar()` ahora? */
  puedeGuardar(): boolean {
    return this.conGuardar && this.faseActual === "apuntando" && !this.yaGuardada;
  }

  /**
   * Sigue tras perder la última vida (I1): solo en partida libre, una vez por
   * partida. Pone 1 vida, quita `RESPIRO_SEGUIR` al ritmo y cuelga la
   * siguiente pieza. Los puntos no cambian.
   */
  seguir(): boolean {
    if (this.modo !== "libre" || this.seguida || this.faseActual !== "fin" || this.victoria || this.marcador.vidas > 0) return false;
    this.seguida = true;
    this.marcador.seguir();
    this.ritmo = siguienteRitmo(this.ritmo, "seguir");
    this.colgarPieza();
    return true;
  }

  /**
   * Avanza un paso fijo de la simulación. Cuando cae una pieza pasa a
   * «asentando»: sigue simulando sin piezas nuevas hasta que todo está quieto o
   * pasan `MAX_PASOS_ASENTAR` pasos, y entonces cierra el episodio (ver
   * `cerrarEpisodio`). Al acabar ya no hace nada.
   */
  paso(): void {
    if (this.faseActual === "fin") return;
    this.empujar();
    this.mundo.step(PASO, ITERACIONES_VELOCIDAD, ITERACIONES_POSICION);
    this.pasosHechos++;
    if (this.faseActual === "asentando") {
      // Si se posa mientras otra cae, el viento también la suelta.
      if (this.enEspera && !this.enEspera.tocado) this.enEspera.tocado = this.toca(this.enEspera.soltada.cuerpo);
      const todasQuietas = this.soltadas.filter((s) => this.sigueEnPie(s)).every((s) => this.quieta(s));
      if (todasQuietas || this.pasosHechos - this.pasoCaida >= MAX_PASOS_ASENTAR) this.cerrarEpisodio();
      return;
    }
    if (this.soltadas.some((s) => !this.sigueEnPie(s))) {
      this.faseActual = "asentando";
      this.pasoCaida = this.pasosHechos;
      return;
    }
    // Un cemento que ya era de piedra antes de este paso cuenta como colocado (I4).
    const yaDePiedra = this.enEspera?.soltada.cementada === true;
    // Antes que los cementos: también aplastan.
    if (this.enEspera && !this.enEspera.tocado && this.toca(this.enEspera.soltada.cuerpo)) {
      this.enEspera.tocado = true;
      this.caerSobreBicho(this.enEspera.soltada);
    }
    // También antes: entre dos piezas de piedra ya no hay contactos con los que medir.
    if (this.enEspera && !yaDePiedra && this.toca(this.enEspera.soltada.cuerpo)) this.enEspera.distancia = this.distanciaAlCentro(this.enEspera.soltada);
    this.revisarCementos();
    this.cementarPendientes();
    if (this.faseActual === "esperando") {
      const espera = this.pasosHechos - this.pasoSoltada;
      // Si aún vuela, no se cuenta: con la torre alta, una que falla tarda más de `ESPERA_MAX` en llegar al mar.
      const porTiempo = espera >= ESPERA_MAX && this.toca(this.soltadas.at(-1)!.cuerpo);
      if ((espera >= ESPERA_MIN && this.quieta(this.soltadas.at(-1)!)) || porTiempo || yaDePiedra) {
        if (this.haceDePuente(this.soltadas.at(-1)!)) {
          this.faseActual = "asentando";
          this.pasoCaida = this.pasosHechos;
          return;
        }
        this.colocarEnEspera();
        this.siguienteTurno();
        if (!this.revisarObjetivo()) {
          this.picar();
          this.colgarPieza();
        }
      }
    }
  }

  /** Devuelve los eventos ocurridos desde la última llamada y vacía la cola. */
  tomarEventos(): Evento[] {
    const eventos = this.eventos;
    this.eventos = [];
    return eventos;
  }

  estado(): EstadoPartida {
    const pieza = this.piezaActual();
    const objetivo = this.objetivo();
    const viento = this.desvioActual();
    return {
      fase: this.faseActual,
      pasos: this.pasosHechos,
      puntos: this.marcador.puntos,
      altura: this.alturaTorre(this.sobrePlataforma()),
      vidas: this.marcador.vidas,
      combo: this.marcador.combo,
      objetivo,
      viento,
      punteria: this.faseActual === "apuntando" ? this.punteriaA(this.columnas.length > 0 ? this.columnaCercana() : { x: objetivo, altura: this.alturaTorre(this.sobrePlataforma()) }) : objetivo,
      plataforma: plataformaEn(this.pasosHechos, this.plataforma).x,
      colgada:
        this.faseActual === "apuntando"
          ? conEspecial({ pieza, x: this.xColgada(), y: this.colgadaY, angulo: this.carga().angulo, velocidad: this.velocidadColgada, kilos: kilosDe(pieza) }, this.especialActual(), this.hieloEn(this.indice))
          : null,
      cuerpos: this.soltadas.map(({ pieza, cuerpo, cementada, especial, hielo }) => {
        const p = cuerpo.getPosition();
        return conEspecial({ pieza, x: p.x, y: p.y, angulo: cuerpo.getAngle(), cementada }, especial, hielo);
      }),
      guardada: this.indiceGuardado === null ? null : conEspecial({ pieza: this.secuencia.pieza(this.indiceGuardado) }, this.especialEn(this.indiceGuardado), this.hieloEn(this.indiceGuardado)),
      reloj: { quedan: this.relojPiezas, total: this.relojTotal, acabando: this.relojAcabado && this.faseActual !== "apuntando" },
      ...(this.grua && { balanceo: balanceoEn(this.pasosHechos, this.grua).x }),
      ...(this.posado && { bicho: this.bichoVisible(this.posado) }),
      ...(this.bandada !== 0 && { bandada: this.bandada }),
      ...(this.balcones.length > 0 && { balcones: this.balcones.map((b) => ({ ...b })) }),
      ...(this.columnas.length > 0 && { columnas: this.columnas.map((x) => this.cimaDeColumna(x)) }),
      ...(this.bases && { bases: this.bases }),
    };
  }

  resultado(): Resultado {
    const m = this.marcador;
    return {
      puntos: m.puntos,
      altura: this.alturaTorre(this.sobrePlataforma()),
      alturaMax: m.alturaMax,
      formas: this.colocadas.map((f) => ({ ...f })),
      indices: [...this.indicesColocadas],
      piezas: m.piezas,
      perfectos: m.perfectos,
      comboMax: m.comboMax,
      vidas: m.vidas,
      monedas: m.monedas,
      doradas: m.doradas,
      terminada: this.terminada,
      victoria: this.victoria,
      ...(this.bichos && { bichos: this.aplastados }),
      pasos: this.pasosHechos,
      posiciones: this.soltadas.map(({ cuerpo }) => {
        const p = cuerpo.getPosition();
        return { x: p.x, y: p.y, angulo: cuerpo.getAngle() };
      }),
    };
  }

  /** Uniones de pegajosas que siguen en el mundo (H2, para las pruebas). */
  get uniones(): number {
    return this.mundo.getJointCount();
  }

  private piezaActual(): Pieza {
    return this.secuencia.pieza(this.indice);
  }

  /** La pieza que estaba en espera ya está resuelta: toca la siguiente de la secuencia. */
  private siguienteTurno(): void {
    this.turno++;
    this.indice = this.indiceNuevo++;
  }

  /** Especial de la pieza que cuelga (H1). */
  private especialActual(): Especial | null {
    return this.especialEn(this.indice);
  }

  /** Especial de la pieza `indice` de la secuencia (H1), también si es de cemento por el objeto (I1). */
  private especialEn(indice: number): Especial | null {
    if (this.cementoUsado.has(indice)) return "cemento";
    return especialDe(this.semilla, indice, { especiales: this.conEspeciales, reglas: REGLAS });
  }

  /** ¿Es de hielo la pieza `indice`? (4.1) Una especial, tampoco la de cemento por el objeto, nunca lo es. */
  private hieloEn(indice: number): boolean {
    return this.hielo !== undefined && this.especialEn(indice) === null && esDeHielo(this.semilla, indice, this.hielo);
  }

  /** Distancia recorrida por la pieza que cuelga hasta este paso. */
  private distanciaColgada(): number {
    return this.distanciaTramo + (this.pasosHechos - this.pasoTramo) * this.velocidadColgada * MARCHA * PASO;
  }

  /** Cómo va la carga en el paso `paso`, en el mundo: dónde está, a qué velocidad, cuánto se inclina y cuánto gira (en m, m/s, rad y rad/s). */
  private carga(paso: number = this.pasosHechos): { x: number; v: number; angulo: number; giro: number } {
    const recorrida = this.distanciaColgada() + (paso - this.pasosHechos) * this.velocidadColgada * MARCHA * PASO;
    const largo = vaivenEn(recorrida, this.turno % 2 === 1, this.amplitud, this.velocidadColgada * MARCHA);
    const corto = balanceoEn(paso, this.grua);
    return {
      x: largo.x + corto.x,
      v: largo.v + corto.v,
      // El viento la empuja hacia donde sopla: cuelga torcida.
      angulo: largo.x / CABLE + corto.x / CABLE_CORTO + this.vientoActual() * INCLINA_VIENTO,
      giro: largo.v / CABLE + corto.v / CABLE_CORTO,
    };
  }

  /** x de la pieza que cuelga, en las coordenadas de la plataforma (A2). */
  private xColgada(): number {
    return this.carga().x - plataformaEn(this.pasosHechos, this.plataforma).x;
  }

  /** Aceleración que da el viento a la pieza de este turno, en m/s²: más cuanto más ligera y más alta. */
  private vientoActual(): number {
    if (this.aire?.turno !== this.turno || this.aire.indice !== this.indice) this.aire = { turno: this.turno, indice: this.indice, a: aceleracionDe(this.desvioActual(), this.piezaActual()) };
    return this.aire.a;
  }

  /**
   * Dónde acabaría la pieza, sobre algo a la altura `cima`, si se soltara en el
   * paso `paso`: la parábola con su velocidad y el viento, lo que se haya movido
   * la base y lo que resbale al caer. Es una estimación para las pruebas y los
   * jugadores simulados; la partida no la usa.
   */
  destinoDesde(paso: number, cima: number): number {
    const { x, v } = this.carga(paso);
    const cae = Math.sqrt(Math.max(0, this.colgadaY - this.piezaActual().alto / 2 - cima) / 5);
    const a = this.vientoActual();
    const base = plataformaEn(paso + cae / PASO, this.plataforma);
    const llega = v + a * cae - base.v;
    const hielo = this.hieloEn(this.indice);
    const roza = Math.sqrt((hielo ? this.hielo!.friccion : (this.ventajas.rozamiento ?? FRICCION)) * FRICCION);
    return x + v * cae + (a * cae * cae) / 2 - base.x + (RESBALA * llega * Math.abs(llega)) / (20 * roza);
  }

  /** x donde habría que estar, yendo como ahora, para acabar en `cima`. */
  private punteriaA({ x, altura }: { x: number; altura: number }): number {
    return this.xColgada() + x - this.destinoDesde(this.pasosHechos, altura);
  }

  /** Desvío del viento de la pieza de este turno (A1). */
  private desvioActual(): number {
    return desvioDe(this.semilla, this.turno, this.viento);
  }

  /** La cima de la columna más cercana a la pieza que cuelga (o a la que cae). */
  private columnaCercana(): { x: number; altura: number } {
    const donde = this.faseActual === "apuntando" ? this.xColgada() : (this.soltadas.at(-1)?.cuerpo.getPosition().x ?? 0);
    return this.columnas.map((x) => this.cimaDeColumna(x)).reduce((mejor, c) => (Math.abs(c.x - donde) < Math.abs(mejor.x - donde) ? c : mejor));
  }

  /**
   * Las fuerzas de este paso. Lo que se toca se frena un poco. El viento empuja la pieza mientras vuela. Con
   * base móvil, la física va en las coordenadas de la base: que ella acelere es
   * lo mismo que una gravedad algo ladeada, así que lo que vuela sigue recto en
   * el mundo y la torre nota sus vaivenes.
   */
  private empujar(): void {
    for (const { cuerpo, cementada } of this.soltadas) {
      if (cementada || !cuerpo.isAwake()) continue;
      const freno = this.toca(cuerpo) ? AMORTIGUA : 0;
      cuerpo.setLinearDamping(freno);
      cuerpo.setAngularDamping(freno);
    }
    if (this.plataforma) {
      const [antes, luego] = [plataformaEn(this.pasosHechos, this.plataforma).v, plataformaEn(this.pasosHechos + 1, this.plataforma).v];
      this.mundo.setGravity(new Vec2((antes - luego) / PASO, OPCIONES_MUNDO.gravity.y));
    }
    if (!this.enEspera || this.enEspera.tocado) return;
    const a = this.vientoActual();
    const { cuerpo } = this.enEspera.soltada;
    if (a !== 0) cuerpo.applyForceToCenter(new Vec2(a * cuerpo.getMass(), 0));
  }

  /** Cambia la velocidad de la pieza que cuelga sin moverla: lo recorrido hasta aquí se guarda (I1). */
  private cambiarVelocidad(velocidad: number): void {
    this.distanciaTramo = this.distanciaColgada();
    this.pasoTramo = this.pasosHechos;
    this.velocidadColgada = velocidad;
  }

  /** Velocidad de la pieza que se cuelga con el ritmo, el combo y el reloj de ahora (B1, I1). */
  private velocidadDeColgar(): number {
    return velocidadDe(this.ritmo, { inicial: this.velocidadInicial, combo: this.marcador.combo, reloj: this.relojPiezas > 0, racha: this.ventajas.racha, tope: this.ventajas.tope }) * pasoDe(this.piezaActual());
  }

  private objetivo(): number {
    // Con columnas, el de la que está más cerca de la pieza que cuelga (o de la que cae).
    if (this.columnas.length > 0) return this.columnaCercana().x;
    return objetivoDe(
      this.sobrePlataforma().map((s) => ({ x: s.cuerpo.getPosition().x, cima: s.fixture.getAABB(0).upperBound.y })),
    );
  }

  /** Lo que se ha quedado una pieza del centro de la que tiene debajo; en el suelo, del de la base o su columna. */
  private distanciaAlCentro(soltada: Soltada): number {
    const { x, y } = soltada.cuerpo.getPosition();
    let debajo: Soltada | null = null;
    for (let borde = soltada.cuerpo.getContactList(); borde; borde = borde.next ?? null) {
      if (!borde.contact.isTouching()) continue;
      const otra = this.soltadas.find((s) => s.cuerpo === borde!.other);
      if (otra && otra.cuerpo.getPosition().y < y && (!debajo || otra.fixture.getAABB(0).upperBound.y > debajo.fixture.getAABB(0).upperBound.y)) debajo = otra;
    }
    if (debajo) return Math.abs(x - debajo.cuerpo.getPosition().x);
    return Math.min(...(this.columnas.length > 0 ? this.columnas : [0]).map((c) => Math.abs(x - c)));
  }

  /**
   * La pieza en espera cuenta como colocada: puntos, combo, vida extra e hitos,
   * y el efecto de su especial (H2): la dorada dobla sus puntos de colocada y da
   * monedas; la pegajosa se une a las piezas que toca; el cemento, si aún no
   * es de piedra, pasa a piedra ahora (C17).
   */
  private colocarEnEspera(): void {
    const enEspera = this.enEspera;
    if (!enEspera) return;
    this.enEspera = null;
    const pieza = this.secuencia.pieza(enEspera.indice);
    const { especial } = enEspera.soltada;
    const calidad = calidadDeSuelta(enEspera.distancia, this.turno, this.ventajas);
    const { puntos, combo, vidaExtra } = this.marcador.colocar(calidad, { dorada: especial === "dorada" });
    this.colocadas.push(conEspecial({ forma: pieza.forma, color: pieza.color, ancho: pieza.ancho, alto: pieza.alto }, especial));
    this.indicesColocadas.push(enEspera.indice);
    const paso = this.pasosHechos;
    this.eventos.push({ tipo: "colocada", paso, indice: enEspera.indice, calidad, combo, puntos });
    if (especial === "dorada") this.eventos.push({ tipo: "especial", paso, especial, indice: enEspera.indice, efecto: MONEDAS_DORADA });
    else if (especial === "pegajosa") this.pegar(enEspera.soltada);
    else if (especial === "cemento" && !enEspera.soltada.cementada) {
      // Colocada por tiempo aún deslizando (C19): espera a ir despacio, como en la espera.
      if (this.lenta(enEspera.soltada)) this.cementarDesde(enEspera.soltada);
      else this.sinFraguar.push(enEspera.soltada);
    }
    if (vidaExtra) this.eventos.push({ tipo: "vidaExtra", paso, vidas: this.marcador.vidas });
    for (const metros of this.marcador.medirAltura(this.alturaTorre(this.sobrePlataforma()))) {
      this.eventos.push({ tipo: "hito", paso, metros });
    }
    this.pasarBandada(enEspera.soltada, calidad);
    this.subirABordo();
  }

  /**
   * Pegajosa colocada (H2): una `WeldJoint` con cada pieza que toca en ese
   * momento, nunca con la plataforma (impacto: así no hace de ancla). Se crea
   * fuera de `mundo.step`. Al retirar una pieza unida, `destroyBody` quita
   * también la unión.
   */
  private pegar(soltada: Soltada): void {
    const tocadas: Soltada[] = [];
    for (let borde = soltada.cuerpo.getContactList(); borde; borde = borde.next ?? null) {
      if (!borde.contact.isTouching()) continue;
      const otra = this.soltadas.find((s) => s.cuerpo === borde!.other);
      if (otra && otra !== soltada && !tocadas.includes(otra)) tocadas.push(otra);
    }
    // En el orden en que se soltaron: el orden de las uniones no depende de la lista de contactos.
    tocadas.sort((a, b) => this.soltadas.indexOf(a) - this.soltadas.indexOf(b));
    const ancla = soltada.cuerpo.getPosition();
    for (const otra of tocadas) this.mundo.createJoint(new WeldJoint({}, otra.cuerpo, soltada.cuerpo, new Vec2(ancla.x, ancla.y)));
    this.eventos.push({ tipo: "especial", paso: this.pasosHechos, especial: "pegajosa", indice: soltada.indice, efecto: tocadas.length });
  }

  /**
   * Cemento en espera (C17, I4): en cuanto ha tocado la torre y va más
   * despacio que `UMBRAL_CEMENTO`, pasa a piedra con lo de debajo, sin
   * esperar a contar como colocado. También los colocados por tiempo que aún
   * deslizaban (`sinFraguar`). Se llama tras `mundo.step` y nunca en
   * «asentando».
   */
  private revisarCementos(): void {
    if (this.sinFraguar.length > 0) {
      this.sinFraguar = this.sinFraguar.filter((s) => !s.cementada && this.soltadas.includes(s) && this.sigueEnPie(s));
      for (const cemento of this.sinFraguar.filter((s) => this.lenta(s))) this.cementarDesde(cemento);
      this.sinFraguar = this.sinFraguar.filter((s) => !s.cementada);
    }
    const enEspera = this.enEspera;
    if (!enEspera || enEspera.soltada.especial !== "cemento" || enEspera.soltada.cementada) return;
    const { cuerpo } = enEspera.soltada;
    enEspera.tocado ||= this.toca(cuerpo);
    if (enEspera.tocado && this.lenta(enEspera.soltada)) this.cementarDesde(enEspera.soltada);
  }

  /** ¿Toca algo el cuerpo? */
  private toca(cuerpo: Body): boolean {
    for (let borde = cuerpo.getContactList(); borde; borde = borde.next ?? null) if (borde.contact.isTouching()) return true;
    return false;
  }

  /** ¿Va más despacio que `UMBRAL_CEMENTO`, en línea y en giro? (C17) */
  private lenta({ cuerpo }: Soltada): boolean {
    return Vec2.lengthOf(cuerpo.getLinearVelocity()) < UMBRAL_CEMENTO && Math.abs(cuerpo.getAngularVelocity()) < UMBRAL_CEMENTO;
  }

  /**
   * El cemento y todas las piezas en pie con la cima por debajo de la suya
   * pasan a piedra (H2, C17). Las de debajo que aún se mueven quedan
   * pendientes hasta que estén quietas (`cementarPendientes`).
   */
  private cementarDesde(cemento: Soltada): void {
    const cima = cemento.fixture.getAABB(0).upperBound.y;
    const debajo = this.enPie().filter((s) => s !== cemento && !s.cementada && s.fixture.getAABB(0).upperBound.y <= cima + 1e-9);
    const quietas = debajo.filter((s) => !s.cuerpo.isAwake() || this.lenta(s));
    this.pasarAPiedra([cemento, ...quietas]);
    const piezas = 1 + quietas.length;
    const pendientes = debajo.filter((s) => !quietas.includes(s));
    if (pendientes.length > 0) this.cementos.push({ indice: cemento.indice, piezas: pendientes });
    this.eventos.push({ tipo: "cementada", paso: this.pasosHechos, piezas });
    this.eventos.push({ tipo: "especial", paso: this.pasosHechos, especial: "cemento", indice: cemento.indice, efecto: piezas });
  }

  /**
   * Piezas de debajo de un cemento que aún se movían (C17): pasan a piedra en
   * el primer paso en que están quietas. Si mientras tanto caen o se
   * retiran, se olvidan.
   */
  private cementarPendientes(): void {
    if (this.cementos.length === 0) return;
    let piezas = 0;
    for (const cemento of this.cementos) {
      cemento.piezas = cemento.piezas.filter((s) => !s.cementada && this.soltadas.includes(s) && this.sigueEnPie(s));
      const quietas = cemento.piezas.filter((s) => !s.cuerpo.isAwake() || this.lenta(s));
      this.pasarAPiedra(quietas);
      piezas += quietas.length;
      cemento.piezas = cemento.piezas.filter((s) => !s.cementada);
    }
    this.cementos = this.cementos.filter((c) => c.piezas.length > 0);
    if (piezas > 0) this.eventos.push({ tipo: "cementada", paso: this.pasosHechos, piezas });
  }

  /**
   * Pasa piezas a estáticas fuera de `mundo.step` (C17). `setType` borra sus
   * contactos y planck solo los vuelve a buscar al empezar el paso si se acaba
   * de crear un fixture: sin buscarlos aquí, lo que se apoya en ellas caería
   * un paso sin apoyo. `findNewContacts` existe en planck 1.5.1 pero no está
   * en sus tipos (`planck.d.ts`), de ahí la conversión; una prueba avisa si
   * desaparece al actualizar planck.
   */
  private pasarAPiedra(piezas: readonly Soltada[]): void {
    if (piezas.length === 0) return;
    for (const s of piezas) {
      s.cuerpo.setType("static");
      s.cementada = true;
    }
    (this.mundo as unknown as { findNewContacts(): void }).findNewContacts();
  }

  /**
   * Con objetivo de nivel, tras colocar una pieza (ya asentada): si se cumple,
   * la partida acaba con victoria; si ya no se puede cumplir, sin ella.
   * Devuelve si ha acabado.
   */
  private revisarObjetivo(): boolean {
    if (!this.objetivoNivel) return false;
    const m = this.marcador;
    const marca = { piezas: m.piezas, altura: this.alturaTorre(this.sobrePlataforma()), perfectos: m.perfectos, combo: m.combo, puntos: m.puntos, balcones: this.balcones.filter((b) => b.subida).length, bichos: this.aplastados, jefe: this.jefeVencido, torres: Math.min(...this.columnas.map((x) => this.cimaDeColumna(x).altura)) };
    const estado = evaluarObjetivo(this.objetivoNivel, marca);
    if (estado === "sigue") return false;
    this.acabar(estado === "cumplido");
    return true;
  }

  private acabar(victoria: boolean): void {
    this.victoria = victoria;
    this.faseActual = "fin";
    this.eventos.push({ tipo: "fin", paso: this.pasosHechos, puntos: this.marcador.puntos, victoria });
  }

  /**
   * Fin de un episodio de caída (B1): retira, en el orden en que se soltaron, las
   * piezas caídas, las que quedan fuera de la plataforma y las que siguen
   * bajando deprisa, para que un derrumbe que aún resbala no cueste otra vida.
   * Resta una vida y da un respiro al ritmo; si quedan, cuelga la siguiente
   * pieza sobre lo que sigue en pie. La pieza que estaba en espera no puntúa.
   */
  private cerrarEpisodio(): void {
    const retirar = this.soltadas.filter((s) => (!s.cementada && this.debeRetirarse(s)) || (s === this.enEspera?.soltada && this.haceDePuente(s)));
    for (const s of retirar) this.mundo.destroyBody(s.cuerpo);
    this.soltadas = this.soltadas.filter((s) => !retirar.includes(s));
    // Con el derrumbe se asustan; el jefe se queda, si le queda torre.
    if (this.posado) {
      const { tipo, vidas } = this.posado;
      if (tipo !== "jefe" || !this.ultimaDeArriba()) this.contarBicho("huye");
      this.posado = null;
      if (tipo === "jefe") {
        this.posar("jefe", vidas);
        // Sin torre donde posarse, volverá.
        if (!this.posado) this.jefeVuelve = { vidas, turno: this.turno + 1 };
      }
    }
    this.bandada = 0;
    const vidas = this.marcador.caer();
    this.ritmo = siguienteRitmo(this.ritmo, "caida", this.ventajas.respiro);
    this.eventos.push({ tipo: "caida", paso: this.pasosHechos, vidas, perdidas: retirar.length });
    if (this.enEspera) {
      this.enEspera = null;
      this.siguienteTurno();
    }
    if (vidas <= 0) {
      this.acabar(false);
      return;
    }
    this.colgarPieza();
  }

  /** Entre las dos bases, apoyada en ambas: no es de ninguna torre, así que cuenta como caída. */
  private haceDePuente({ cuerpo }: Soltada): boolean {
    if (!this.bases) return false;
    const { x } = cuerpo.getPosition();
    const lados = this.bases.map((b) => b.x);
    return x > Math.min(...lados) && x < Math.max(...lados) && this.bases.every((b) => Math.abs(x - b.x) > b.medio + MARGEN_PUENTE);
  }

  private debeRetirarse(s: Soltada): boolean {
    const p = s.cuerpo.getPosition();
    return (
      !this.sigueEnPie(s) || !this.sobreBase(p.x) || s.cuerpo.getLinearVelocity().y < -BAJADA_RETIRAR
    );
  }

  /** La cima de la columna `x`: el centro y la altura de su pieza más alta o, sin ninguna, la base. */
  private cimaDeColumna(x: number): { x: number; altura: number } {
    let cima = { x, altura: 0 };
    for (const s of this.sobrePlataforma()) {
      const { lowerBound, upperBound } = s.fixture.getAABB(0);
      if (x < lowerBound.x - MARGEN_COLUMNA || x > upperBound.x + MARGEN_COLUMNA || upperBound.y < cima.altura) continue;
      cima = { x: s.cuerpo.getPosition().x, altura: upperBound.y };
    }
    return cima;
  }

  /** Altura de la cara de arriba de una pieza en la x dada (la de su caja si no la cruza). */
  private caraEn({ pieza, cuerpo, fixture }: Soltada, x: number): number {
    const puntos = verticesPieza(pieza).map((v) => cuerpo.getWorldPoint(new Vec2(v.x, v.y)));
    let y = -Infinity;
    for (const [i, a] of puntos.entries()) {
      const b = puntos[(i + 1) % puntos.length]!;
      if (a.x === b.x || x < Math.min(a.x, b.x) || x > Math.max(a.x, b.x)) continue;
      y = Math.max(y, a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x));
    }
    return y === -Infinity ? fixture.getAABB(0).upperBound.y : y;
  }

  private bichoVisible({ tipo, sobre, dx, desde, picadas, vidas }: Posado): BichoVisible {
    const x = sobre.cuerpo.getPosition().x + dx;
    return { tipo, x, y: this.caraEn(sobre, x), lado: dx < 0 ? 1 : -1, pasos: this.pasosHechos - desde, picadas, vidas };
  }

  /** Lo que hace el bicho posado, con su sitio, para la pantalla. */
  private contarBicho(que: "llega" | "aplastado" | "golpe" | "huye" | "pica", puntos = 0): void {
    if (!this.posado) return;
    const { tipo, x, y } = this.bichoVisible(this.posado);
    this.eventos.push({ tipo: "bicho", paso: this.pasosHechos, bicho: tipo, que, x, y, puntos });
  }

  /** La pieza más alta de la torre, donde se posan, o `null`. */
  private ultimaDeArriba(): Soltada | null {
    let arriba: Soltada | null = null;
    for (const s of this.sobrePlataforma()) if (!arriba || s.fixture.getAABB(0).upperBound.y >= arriba.fixture.getAABB(0).upperBound.y) arriba = s;
    return arriba;
  }

  private posar(tipo: TipoBicho, vidas: number, picadas = 0): void {
    const sobre = this.ultimaDeArriba();
    if (!sobre) return;
    const { lowerBound, upperBound } = sobre.fixture.getAABB(0);
    // En el trapecio, la cara de arriba es la mitad de ancha.
    const medio = ((upperBound.x - lowerBound.x) / 2) * (sobre.pieza.forma === "triangulo" ? 0.5 : 1);
    this.posado = { tipo, sobre, dx: medio * sitioDe(this.semilla, this.turno, tipo), desde: this.pasosHechos, picadas, vidas };
  }

  /** Al colgar la pieza de un turno nuevo, quién viene. */
  private mirarBichos(): void {
    const { bichos } = this;
    if (!bichos || this.turnoMirado === this.turno) return;
    this.turnoMirado = this.turno;
    const altura = this.alturaTorre(this.sobrePlataforma());
    if (altura <= 0) return;
    this.bandada = 0;
    if (this.jefeVuelve) {
      if (this.turno >= this.jefeVuelve.turno) {
        this.posar("jefe", this.jefeVuelve.vidas);
        this.jefeVuelve = null;
        this.contarBicho("llega");
      } else this.avisarBandada(ladoBandada(this.semilla, this.turno));
      return;
    }
    if (this.posado?.tipo !== "jefe" && bichos.jefe && this.proximoJefe !== null && altura >= this.proximoJefe) {
      this.contarBicho("huye");
      this.proximoJefe = bichos.jefe.cada ? this.proximoJefe + bichos.jefe.cada : null;
      this.posar("jefe", bichos.jefe.vidas);
      this.contarBicho("llega");
      return;
    }
    if (this.posado) return;
    const viene = visitaDe(this.semilla, this.turno, altura, bichos);
    if (viene) {
      this.posar(viene, 1);
      this.contarBicho("llega");
      return;
    }
    this.avisarBandada(bandadaDe(this.semilla, this.turno, altura, bichos.bandada));
  }

  private avisarBandada(lado: number): void {
    this.bandada = lado;
    if (lado !== 0) this.eventos.push({ tipo: "bandada", paso: this.pasosHechos, que: "avisa", lado, puntos: 0 });
  }

  /** La pieza que caía acaba de tocar algo: si le ha caído encima al bicho, lo aplasta; si no, la despistada se va. */
  private caerSobreBicho({ fixture }: Soltada): void {
    const posado = this.posado;
    if (!posado) return;
    const { x, y } = this.bichoVisible(posado);
    const { lowerBound, upperBound } = fixture.getAABB(0);
    const margen = MARGEN_APLASTAR[posado.tipo];
    const encima = x >= lowerBound.x - margen && x <= upperBound.x + margen && Math.abs(lowerBound.y - y) < 0.4;
    if (!encima) {
      if (posado.tipo !== "despistada") return;
      this.contarBicho("huye");
      this.posado = null;
      return;
    }
    this.aplastados++;
    const puntos = PUNTOS_BICHO[posado.tipo];
    posado.vidas--;
    if (posado.vidas > 0) {
      this.marcador.sumar(puntos);
      this.contarBicho("golpe", puntos);
      this.jefeVuelve = { vidas: posado.vidas, turno: this.turno + 2 };
      this.posado = null;
      return;
    }
    const total = puntos + (posado.tipo === "jefe" ? PUNTOS_JEFE_VENCIDO : 0);
    this.marcador.sumar(total);
    this.contarBicho("aplastado", total);
    if (posado.tipo === "jefe") this.jefeVencido = true;
    this.posado = null;
  }

  /**
   * Tras colocar una pieza sin aplastarlo, el que pica sube a ella y picotea; a
   * las `PACIENCIA`, la tira: desaparece de la torre, sin quitar vida. La piedra
   * no se la puede llevar, ni la única pieza que hay.
   */
  private picar(): void {
    const posado = this.posado;
    if (!posado || posado.tipo === "despistada") return;
    const { tipo, vidas } = posado;
    const picadas = posado.picadas + 1;
    this.posar(tipo, vidas, picadas);
    if (!this.posado) return;
    if (picadas < PACIENCIA) {
      this.contarBicho("pica");
      return;
    }
    const { sobre, dx } = this.posado;
    if (!sobre.cementada && this.sobrePlataforma().length > 1) {
      const p = sobre.cuerpo.getPosition();
      const cuerpo = conEspecial({ pieza: sobre.pieza, x: p.x, y: p.y, angulo: sobre.cuerpo.getAngle() }, sobre.especial, sobre.hielo);
      this.eventos.push({ tipo: "tirada", paso: this.pasosHechos, bicho: tipo, cuerpo, lado: dx < 0 ? 1 : -1 });
      this.mundo.destroyBody(sobre.cuerpo);
      this.soltadas = this.soltadas.filter((s) => s !== sobre);
    }
    if (tipo === "jefe") this.posar("jefe", vidas);
    else {
      this.contarBicho("huye");
      this.posado = null;
    }
  }

  /** La bandada anunciada pasa al colocarse la pieza: la empuja un poco, salvo que sea un perfecto. */
  private pasarBandada(soltada: Soltada, calidad: Calidad): void {
    const lado = this.bandada;
    if (lado === 0) return;
    this.bandada = 0;
    if (calidad === "perfecto") {
      this.marcador.sumar(PUNTOS_BANDADA);
      this.eventos.push({ tipo: "bandada", paso: this.pasosHechos, que: "espantada", lado, puntos: PUNTOS_BANDADA });
      return;
    }
    this.eventos.push({ tipo: "bandada", paso: this.pasosHechos, que: "empuja", lado, puntos: 0 });
    if (soltada.cementada) return;
    // Las altas y estrechas, más flojo: que resbalen sin volcar.
    const { ancho, alto } = soltada.pieza;
    const vuelco = 0.8 * Math.sqrt(10 * (Math.sqrt(ancho * ancho + alto * alto) - alto));
    soltada.cuerpo.setLinearVelocity(new Vec2(lado * Math.min(EMPUJE_BANDADA, vuelco), 0));
  }

  /** Quien espera en un balcón salta a la torre cuando su cima llega hasta allí. */
  private subirABordo(): void {
    if (this.balcones.every((b) => b.subida)) return;
    const cima = this.ultimaDeArriba();
    if (!cima) return;
    const y = cima.fixture.getAABB(0).upperBound.y;
    for (const [i, b] of this.balcones.entries()) {
      if (b.subida || y < b.altura - SALTO_BALCON) continue;
      b.subida = true;
      this.eventos.push({ tipo: "aBordo", paso: this.pasosHechos, balcon: i, x: cima.cuerpo.getPosition().x, y });
    }
  }

  /** Cuelga la pieza actual con la velocidad del ritmo, del combo y del reloj de ese momento (B1, I1). */
  private colgarPieza(): void {
    this.colgadaY = this.alturaTorre(this.enPie()) + HUECO_COLGADA + this.piezaActual().alto / 2;
    this.velocidadColgada = this.velocidadDeColgar();
    this.distanciaTramo = 0;
    this.pasoTramo = this.pasosHechos;
    this.faseActual = "apuntando";
    this.mirarBichos();
  }

  /**
   * Si hay más de `maximo` piezas dinámicas, pasan a estáticas las más antiguas
   * que estén dormidas o quietas (B3). Se hace al soltar, justo antes de crear
   * la pieza nueva (fuera de `mundo.step` y nunca durante «asentando»):
   * `setType` borra los contactos del cuerpo y planck solo los vuelve a buscar
   * al empezar el paso si se acaba de crear un fixture, como la pieza nueva. Al
   * colgar la pieza, en cambio, las de encima caerían un paso sin apoyo (un
   * salto de 1 cm medido). Basta con «quieta» porque la torre no siempre llega
   * a dormirse antes del toque siguiente.
   */
  private cementar(maximo: number): void {
    let dinamicas = this.soltadas.filter((s) => !s.cementada).length;
    let cementadas = 0;
    for (const s of this.soltadas) {
      if (dinamicas <= maximo) break;
      if (s.cementada || (s.cuerpo.isAwake() && !this.quieta(s))) continue;
      s.cuerpo.setType("static");
      s.cementada = true;
      dinamicas--;
      cementadas++;
    }
    if (cementadas > 0) this.eventos.push({ tipo: "cementada", paso: this.pasosHechos, piezas: cementadas });
  }

  private sigueEnPie({ cuerpo }: Soltada): boolean {
    const p = cuerpo.getPosition();
    return p.y >= 0 && Math.abs(p.x) <= LIMITE_X;
  }

  private quieta({ cuerpo }: Soltada): boolean {
    return (
      Vec2.lengthOf(cuerpo.getLinearVelocity()) < UMBRAL_QUIETA && Math.abs(cuerpo.getAngularVelocity()) < UMBRAL_QUIETA
    );
  }

  private enPie(): Soltada[] {
    return this.soltadas.filter((s) => this.sigueEnPie(s));
  }

  /** Piezas con el centro por encima de la cara superior de la plataforma y dentro de su ancho. */
  private sobrePlataforma(): Soltada[] {
    return this.soltadas.filter(({ cuerpo }) => {
      const p = cuerpo.getPosition();
      return p.y > 0 && this.sobreBase(p.x);
    });
  }

  /** ¿Está `x` encima de alguna base? */
  private sobreBase(x: number): boolean {
    return this.bases ? this.bases.some((b) => Math.abs(x - b.x) <= b.medio) : Math.abs(x) <= PLATAFORMA_MEDIO_ANCHO;
  }

  /**
   * Altura en metros de la parte más alta de las piezas dadas. La pieza nueva
   * cuelga sobre todas las que siguen en pie, para no nacer dentro de ninguna.
   */
  private alturaTorre(piezas: Soltada[]): number {
    let altura = 0;
    for (const s of piezas) altura = Math.max(altura, s.fixture.getAABB(0).upperBound.y);
    return altura;
  }
}

/**
 * Reproduce una partida: en cada paso cuyo número esté en `toques`, suelta la
 * pieza (si cuelga alguna) antes de avanzar. Las `ayudas` de un paso se aplican
 * antes que su toque, en el orden de la lista; el seguir, en el paso en que
 * acabó la partida (I1). Sigue hasta que la partida acaba o se llega a
 * `opciones.maxPasos` (por defecto, el último toque o ayuda más
 * `MARGEN_PASOS`). Si una pieza ya ha caído, termina de asentar aunque pase el
 * límite, como la pantalla.
 */
export function jugar(semilla: string, toques: number[], opciones: OpcionesJugar = {}): Resultado {
  const { maxPasos, ayudas = [], ...deLaPartida } = opciones;
  const partida = new Partida(semilla, deLaPartida);
  const pendientes = new Set(toques);
  const porPaso = [...ayudas].sort((a, b) => a.paso - b.paso);
  const limite = maxPasos ?? Math.max(-1, ...toques, ...ayudas.map((a) => a.paso)) + 1 + MARGEN_PASOS;
  let siguiente = 0;
  for (;;) {
    for (; siguiente < porPaso.length && porPaso[siguiente]!.paso <= partida.pasos; siguiente++) {
      const { paso, tipo } = porPaso[siguiente]!;
      if (paso < partida.pasos) continue;
      if (tipo === "seguir") partida.seguir();
      else if (tipo === "guardar") partida.guardar();
      else partida.usar(tipo);
    }
    if (partida.terminada || !(partida.pasos < limite || partida.fase === "asentando")) break;
    if (pendientes.has(partida.pasos)) partida.soltar();
    partida.paso();
    partida.tomarEventos();
  }
  return partida.resultado();
}
