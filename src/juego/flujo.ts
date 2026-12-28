// Flujo de pantallas (B5): máquina de estados pura, sin DOM ni reloj. La página
// (`principal.ts`) le pasa la acción, la hora y lo que sabe de los días, y
// ejecuta la orden que recibe. Así las transiciones se prueban con Vitest.
// Retos, Misiones, Niveles, Tienda y Ajustes (C3, D2, E3 y, en la v3, C2) se abren
// encima de la pantalla que hubiera; si era una partida, queda en pausa y al
// cerrar sigue. Desde la v3 se abre en la pantalla de inicio y la partida se
// puede pausar en todos los modos (E1).
import type { Libre, Reto } from "../logica/reto.ts";
import type { NombreEscena } from "./escenas.ts";

/**
 * En la pantalla de fin y en «¿Seguir?» se ignoran toques y teclas durante
 * este tiempo (impacto, 2.5): la pulsación que traía el jugador no cuenta.
 */
export const ESPERA_FIN_MS = 700;

/**
 * `oficial`: el primer intento del día de hoy, que se guarda (C20: ya no hay atrasados);
 * `repeticion`: las piezas de hoy ya jugado, que no cuenta (D1);
 * `nivel`: un nivel del mapa (E3);
 * `experto` y `repeticionExperto`: el reto experto de hoy y su repetición (E3
 * de la quinta versión), con las mismas reglas que los dos del reto diario;
 * `semana`: la regla de la semana, las veces que se quiera (sexta versión);
 * `perdida`: una Caja perdida del mapa, las veces que se quiera (séptima versión).
 */
export type Modo = "libre" | "oficial" | "repeticion" | "nivel" | "experto" | "repeticionExperto" | "semana" | "perdida";
/**
 * `seguir`: «¿Seguir?» al perder la última vida en la libre, con la partida quieta (I3).
 * `tutorial`: las tres pantallas de la primera partida, o «Cómo se juega» desde Ajustes (C24, C26).
 * `historia`: una escena, antes de la primera partida o desde el mapa (séptima versión).
 */
export type Pantalla = "inicio" | "reto" | "jugando" | "pausa" | "seguir" | "fin" | "retos" | "misiones" | "niveles" | "tienda" | "ajustes" | "tutorial" | "historia";
/** Pantallas que se abren encima de otra. */
export type Panel = "retos" | "misiones" | "niveles" | "tienda" | "ajustes";

export type Flujo = {
  pantalla: Pantalla;
  modo: Modo;
  dia: number;
  /** Número del nivel en el modo `nivel` y de la caja en el modo `perdida`; 0 en los demás. */
  nivel: number;
  /** Momento (en ms, del reloj que use la página) en que se mostró el fin o «¿Seguir?». */
  finDesde: number;
  /** Con un panel abierto, la pantalla a la que se vuelve al cerrarlo. */
  debajo: Exclude<Pantalla, Panel> | null;
  /**
   * En el tutorial y en la historia, lo que viene al acabarlos (C24, C26): la vuelta a Ajustes o al mapa
   * (`flujo` y `orden`) o la acción que pidió una partida y desde dónde
   * (`accion` y `desde`), que se resuelve al acabar, con el día de entonces.
   */
  tras?: { flujo: Flujo; orden: Orden } | { desde: Flujo; accion: Accion };
};

/** Lo que la página tiene que hacer tras la acción. */
export type Orden =
  /** `nivel` solo en los modos `nivel` y `perdida`; `codigo`, en la partida libre del enlace de un amigo (F2). */
  | { tipo: "jugar"; modo: Modo; dia: number; nivel?: number; codigo?: string }
  | { tipo: "resultado"; dia: number }
  | { tipo: "reto" }
  /** Pantalla de inicio (E2): se deja la partida que hubiera. */
  | { tipo: "inicio" }
  /** La partida queda en pausa con su panel (E3). */
  | { tipo: "pausa" }
  /** «¿Seguir?» con la partida quieta (I3). */
  | { tipo: "seguir" }
  /** El tutorial (C24); la partida no corre mientras tanto. */
  | { tipo: "tutorial" }
  /** Una escena de la historia. */
  | { tipo: "historia"; escena: NombreEscena }
  /** El mapa otra vez, tras una escena: sigue por donde estaba. */
  | { tipo: "mapa" }
  /** Con `nivel`, el mapa se abre con la ventana de ese nivel (C13). */
  | { tipo: "panel"; panel: Panel; nivel?: number }
  /** Se cierra el panel y se vuelve a `pantalla` (si es una partida, sigue). */
  | { tipo: "volver"; pantalla: Exclude<Pantalla, Panel> }
  | { tipo: "nada" };

export type Accion =
  /** La partida en marcha ha terminado (también tras «No, ver resultado» en «¿Seguir?»). */
  | { tipo: "terminar" }
  /** Se ha perdido la última vida y hay con qué seguir: «¿Seguir?» (I3). */
  | { tipo: "ofrecerSeguir" }
  /** Se ha pagado seguir: la partida continúa con 1 vida (I3). */
  | { tipo: "seguirTrasPerder" }
  /** «Otra vez» o «Partida libre»; con `codigo`, la partida libre del enlace de un amigo (F2). */
  | { tipo: "libre"; codigo?: string }
  /** «Jugar» en la ficha de un día: el oficial de hoy si no se ha jugado, o el resultado de uno ya jugado (C20). */
  | { tipo: "jugarDia"; dia: number }
  /** «Jugar otra vez (no cuenta)»: las piezas de hoy, ya jugado (C20: solo el de hoy). */
  | { tipo: "repetirDia"; dia: number }
  /** «Jugar el reto experto»: el de hoy, si está abierto y sin jugar (E3, quinta versión). */
  | { tipo: "jugarExperto"; dia: number }
  /** «Jugar otra vez (no cuenta)» del reto experto de hoy, ya jugado. */
  | { tipo: "repetirExperto"; dia: number }
  /** «Jugar» en la tarjeta de la semana, u «Otra vez» en su fin (sexta versión). */
  | { tipo: "jugarSemana" }
  /** «Jugar el reto» desde el aviso del enlace del amigo; si su día ya pasó, «Jugar el reto de hoy» (C21). */
  | { tipo: "jugarReto"; reto: Reto }
  /** «Jugar» en la ficha de un nivel, o «Repetir» en su fin (E3). */
  | { tipo: "jugarNivel"; nivel: number }
  /** «Jugar» en la ventana de una Caja perdida, o «Repetir» en su fin. */
  | { tipo: "jugarPerdida"; caja: number }
  /** «Siguiente nivel» en el fin de un nivel ganado: abre el mapa con su ventana (C13). */
  | { tipo: "siguienteNivel" }
  | { tipo: "abrir"; panel: Panel }
  | { tipo: "cerrar" }
  /** «Inicio» en el fin, en la pausa (salvo en el reto diario) o en un panel (E1). */
  | { tipo: "inicio" }
  /** Botón de pausa, Escape o P durante la partida, o la pestaña que se oculta (E3). */
  | { tipo: "pausar" }
  /** «Seguir» en la pausa. */
  | { tipo: "seguirPartida" }
  /** «Cómo se juega» en Ajustes (C26): el tutorial, y al acabarlo, de vuelta a Ajustes. */
  | { tipo: "verTutorial" }
  /** «Jugar» en la última pantalla del tutorial, «Saltar» o Escape (C24). */
  | { tipo: "acabarTutorial" }
  /** Una escena: desde el mapa, al abrirse un mundo o al tocar su nombre; desde Ajustes, la historia entera. */
  | { tipo: "verHistoria"; escena: NombreEscena }
  /** La escena ha terminado o se ha saltado. */
  | { tipo: "acabarHistoria" };

export type Contexto = {
  ahora: number;
  hoy: number;
  jugado: (dia: number) => boolean;
  /** ¿Se puede jugar ya el nivel? (E1: el 1, o el siguiente a uno completado.) Sin ella, ninguno. */
  nivelDisponible?: (nivel: number) => boolean;
  /** ¿Está abierta la Caja perdida, de 1 a 8? Sin ella, ninguna. */
  perdidaAbierta?: (caja: number) => boolean;
  /** Reto experto (E3, quinta versión): si está abierto y si su día ya tiene intento. Sin él, no se juega. */
  experto?: { abierto: boolean; jugado: (dia: number) => boolean };
  /** ¿Falta ver el tutorial? Con `true`, la primera partida que se pida espera tras él (C24). */
  tutorial?: boolean;
  /** ¿Falta ver el principio de la historia? Va antes de la primera partida, y antes del tutorial. */
  presentacion?: boolean;
};

const NADA: Orden = { tipo: "nada" };

/**
 * Al abrir la página: con un reto válido o el enlace de una partida libre
 * (F2), su aviso; sin ellos, la pantalla de inicio (E1; en la v2 era la
 * partida libre ya en marcha). El reto manda.
 */
export function abrir(reto: Reto | null, hoy: number, libre: Libre | null = null): { flujo: Flujo; orden: Orden } {
  if (!reto && libre) return { flujo: { pantalla: "reto", modo: "libre", dia: hoy, nivel: 0, finDesde: -Infinity, debajo: null }, orden: { tipo: "reto" } };
  if (reto) return { flujo: { pantalla: "reto", modo: "oficial", dia: reto.dia, nivel: 0, finDesde: -Infinity, debajo: null }, orden: { tipo: "reto" } };
  return { flujo: enInicio(hoy), orden: NADA };
}

/** Estado de la pantalla de inicio. */
export function enInicio(hoy: number): Flujo {
  return { pantalla: "inicio", modo: "libre", dia: hoy, nivel: 0, finDesde: -Infinity, debajo: null };
}

/** Estado de una partida recién empezada. */
export function empezar(modo: Modo, dia: number, nivel: number = 0): Flujo {
  return { pantalla: "jugando", modo, dia, nivel: modo === "nivel" || modo === "perdida" ? nivel : 0, finDesde: -Infinity, debajo: null };
}

/** Estado al mostrar un resultado ya guardado: sin espera, porque no viene de una partida. */
export function verResultado(dia: number): Flujo {
  return { pantalla: "fin", modo: "oficial", dia, nivel: 0, finDesde: -Infinity, debajo: null };
}

/**
 * El reto diario, el experto y sus repeticiones no se pueden dejar a medias: se podrían mirar
 * las piezas y empezar otra vez. Se pausan, pero desde la pausa solo se abren
 * los Ajustes y no hay «Inicio» ni «Abandonar» (impacto §5, R-3). La regla de
 * la semana sí: se repite cuanto se quiera y solo cuenta la mejor marca.
 */
export function sinSalida(modo: Modo): boolean {
  return modo !== "libre" && modo !== "nivel" && modo !== "semana" && modo !== "perdida";
}

/** ¿Acepta la pantalla toques y botones? En el fin y en «¿Seguir?», solo pasados `ESPERA_FIN_MS`. */
export function aceptaEntrada(flujo: Flujo, ahora: number): boolean {
  return (flujo.pantalla !== "fin" && flujo.pantalla !== "seguir") || ahora - flujo.finDesde >= ESPERA_FIN_MS;
}

/**
 * Siguiente estado y orden tras una acción. Las acciones ignoradas devuelven el
 * mismo estado y `nada`. Si falta ver el tutorial, la partida pedida espera
 * tras él, en cualquier modo (C24).
 */
export function transicion(flujo: Flujo, accion: Accion, contexto: Contexto): { flujo: Flujo; orden: Orden } {
  if (flujo.pantalla === "tutorial" || flujo.pantalla === "historia") {
    // En el tutorial y en la historia solo cuenta acabarlos: entonces, lo que se había pedido.
    const tras = flujo.tras;
    if (accion.tipo !== (flujo.pantalla === "tutorial" ? "acabarTutorial" : "acabarHistoria") || !tras) return { flujo, orden: NADA };
    if (!("accion" in tras)) return tras;
    // La acción se resuelve ahora: si el tutorial ha cruzado la medianoche, con el día nuevo.
    // Si ya no lleva a nada (el día pedido ha pasado), al inicio.
    // Tras la historia puede tocar aún el tutorial.
    const siguiente = flujo.pantalla === "historia" ? transicion(tras.desde, tras.accion, { ...contexto, presentacion: false }) : paso(tras.desde, tras.accion, contexto);
    return siguiente.orden.tipo === "nada" ? { flujo: enInicio(contexto.hoy), orden: { tipo: "inicio" } } : siguiente;
  }
  const siguiente = paso(flujo, accion, contexto);
  if (siguiente.orden.tipo === "jugar" && contexto.presentacion) return { flujo: { ...flujo, pantalla: "historia", tras: { desde: flujo, accion } }, orden: { tipo: "historia", escena: "puerto" } };
  if (siguiente.orden.tipo === "jugar" && contexto.tutorial) return { flujo: { ...flujo, pantalla: "tutorial", tras: { desde: flujo, accion } }, orden: { tipo: "tutorial" } };
  return siguiente;
}

function paso(flujo: Flujo, accion: Accion, { ahora, hoy, jugado, nivelDisponible = () => false, perdidaAbierta = () => false, experto }: Contexto): { flujo: Flujo; orden: Orden } {
  if (accion.tipo === "terminar") {
    if (flujo.pantalla !== "jugando" && flujo.pantalla !== "seguir") return { flujo, orden: NADA };
    return { flujo: { ...flujo, pantalla: "fin", finDesde: ahora }, orden: NADA };
  }
  if (!aceptaEntrada(flujo, ahora)) return { flujo, orden: NADA };
  const jugarDia = (dia: number): { flujo: Flujo; orden: Orden } => {
    if (dia < 1 || dia > hoy) return { flujo, orden: NADA };
    if (jugado(dia)) return { flujo: verResultado(dia), orden: { tipo: "resultado", dia } };
    // Un día pasado sin jugar ya no se juega (C20).
    if (dia !== hoy) return { flujo, orden: NADA };
    return { flujo: empezar("oficial", dia), orden: { tipo: "jugar", modo: "oficial", dia } };
  };
  const jugarNivel = (nivel: number): { flujo: Flujo; orden: Orden } => {
    if (!nivelDisponible(nivel)) return { flujo, orden: NADA };
    return { flujo: empezar("nivel", hoy, nivel), orden: { tipo: "jugar", modo: "nivel", dia: hoy, nivel } };
  };
  switch (accion.tipo) {
    case "ofrecerSeguir":
      if (flujo.pantalla !== "jugando" || flujo.modo !== "libre") return { flujo, orden: NADA };
      return { flujo: { ...flujo, pantalla: "seguir", finDesde: ahora }, orden: { tipo: "seguir" } };
    case "seguirTrasPerder":
      if (flujo.pantalla !== "seguir") return { flujo, orden: NADA };
      return { flujo: { ...flujo, pantalla: "jugando", finDesde: -Infinity }, orden: { tipo: "volver", pantalla: "jugando" } };
    case "libre":
      if (accion.codigo) return { flujo: empezar("libre", hoy), orden: { tipo: "jugar", modo: "libre", dia: hoy, codigo: accion.codigo } };
      return { flujo: empezar("libre", hoy), orden: { tipo: "jugar", modo: "libre", dia: hoy } };
    case "jugarDia":
      return jugarDia(accion.dia);
    case "jugarReto":
      // El reto de hoy del amigo: el intento oficial, o su resultado si ya se jugó. Si su día ya
      // pasó, el botón es «Jugar el reto de hoy» (C21): el de hoy, nunca el del enlace.
      return jugarDia(accion.reto.dia === hoy ? accion.reto.dia : hoy);
    case "jugarNivel":
      return jugarNivel(accion.nivel);
    case "jugarPerdida":
      if (!perdidaAbierta(accion.caja)) return { flujo, orden: NADA };
      return { flujo: empezar("perdida", hoy, accion.caja), orden: { tipo: "jugar", modo: "perdida", dia: hoy, nivel: accion.caja } };
    case "siguienteNivel": {
      // C13: no empieza el nivel; abre el mapa con la ventana del siguiente, para leer su objetivo.
      if (flujo.pantalla !== "fin" || flujo.modo !== "nivel" || !nivelDisponible(flujo.nivel + 1)) return { flujo, orden: NADA };
      return { flujo: mapaDesdeFin(hoy), orden: { tipo: "panel", panel: "niveles", nivel: flujo.nivel + 1 } };
    }
    case "repetirDia":
      if (!jugado(accion.dia) || accion.dia !== hoy) return { flujo, orden: NADA };
      return { flujo: empezar("repeticion", accion.dia), orden: { tipo: "jugar", modo: "repeticion", dia: accion.dia } };
    case "jugarExperto":
    case "repetirExperto": {
      // Como el oficial: solo el de hoy, un intento que cuenta y, después, repeticiones que no.
      const repite = accion.tipo === "repetirExperto";
      if (!experto?.abierto || accion.dia !== hoy || experto.jugado(hoy) !== repite) return { flujo, orden: NADA };
      const modo = repite ? "repeticionExperto" : "experto";
      return { flujo: empezar(modo, hoy), orden: { tipo: "jugar", modo, dia: hoy } };
    }
    case "jugarSemana":
      return { flujo: empezar("semana", hoy), orden: { tipo: "jugar", modo: "semana", dia: hoy } };
    case "abrir": {
      // Desde «¿Seguir?» no se abre nada: se sigue o se ve el resultado (I3).
      if (flujo.pantalla === accion.panel || flujo.pantalla === "seguir") return { flujo, orden: NADA };
      // El reto diario en marcha no se deja a medias: con él en marcha o en pausa, solo los Ajustes.
      if (enReto(flujo) && (flujo.pantalla === "jugando" || accion.panel !== "ajustes")) return { flujo, orden: NADA };
      // El mapa abierto desde el fin vuelve al inicio, no al fin ya visto (C13).
      if (flujo.pantalla === "fin" && accion.panel === "niveles") return { flujo: mapaDesdeFin(hoy), orden: { tipo: "panel", panel: "niveles" } };
      const debajo = flujo.debajo ?? (flujo.pantalla as Exclude<Pantalla, Panel>);
      return { flujo: { ...flujo, pantalla: accion.panel, debajo }, orden: { tipo: "panel", panel: accion.panel } };
    }
    case "cerrar":
      if (!flujo.debajo) return { flujo, orden: NADA };
      return { flujo: { ...flujo, pantalla: flujo.debajo, debajo: null }, orden: { tipo: "volver", pantalla: flujo.debajo } };
    case "pausar":
      if (flujo.pantalla !== "jugando") return { flujo, orden: NADA };
      return { flujo: { ...flujo, pantalla: "pausa" }, orden: { tipo: "pausa" } };
    case "seguirPartida":
      if (flujo.pantalla !== "pausa") return { flujo, orden: NADA };
      return { flujo: { ...flujo, pantalla: "jugando" }, orden: { tipo: "volver", pantalla: "jugando" } };
    case "verTutorial":
      // Desde Ajustes (también sobre la pausa del reto): al acabar, Ajustes otra vez, con lo de debajo igual.
      if (flujo.pantalla !== "ajustes") return { flujo, orden: NADA };
      return { flujo: { ...flujo, pantalla: "tutorial", tras: { flujo, orden: { tipo: "panel", panel: "ajustes" } } }, orden: { tipo: "tutorial" } };
    case "verHistoria":
      if (flujo.pantalla !== "niveles" && flujo.pantalla !== "ajustes") return { flujo, orden: NADA };
      return { flujo: { ...flujo, pantalla: "historia", tras: { flujo, orden: flujo.pantalla === "niveles" ? { tipo: "mapa" } : { tipo: "panel", panel: "ajustes" } } }, orden: { tipo: "historia", escena: accion.escena } };
    case "acabarHistoria":
    case "acabarTutorial":
      return { flujo, orden: NADA };
    case "inicio": {
      const base = flujo.debajo ?? flujo.pantalla;
      if (base !== "fin" && base !== "pausa" && base !== "inicio") return { flujo, orden: NADA };
      if (flujo.pantalla === "inicio" || enReto(flujo)) return { flujo, orden: NADA };
      return { flujo: enInicio(hoy), orden: { tipo: "inicio" } };
    }
  }
}

/** El mapa abierto desde el fin: debajo queda el inicio, así «Volver» no lleva al fin ya visto (C13). */
function mapaDesdeFin(hoy: number): Flujo {
  return { ...enInicio(hoy), pantalla: "niveles", debajo: "inicio" };
}

/** ¿Hay un reto diario o experto (o su repetición) en marcha o en pausa, quizá con un panel encima? */
function enReto(flujo: Flujo): boolean {
  const base = flujo.debajo ?? flujo.pantalla;
  return (base === "jugando" || base === "pausa") && sinSalida(flujo.modo);
}
