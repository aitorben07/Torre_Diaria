// Ritmo de la economía (C5; F1 de la quinta versión): simula 120 días de cada
// perfil con su plan de juego (Anexo 1, 4.4) y dice cuándo compra el primer
// artículo, cuántos tiene el día 7 y qué día completa el catálogo comprable. Lleva
// un `Progreso` de verdad por las mismas funciones que la página (cobrar,
// misiones, cofre, logros, niveles, reto experto y compras), así que precios y
// premios son los del juego. Las partidas las juegan los perfiles de B4: una
// muestra de 10 libres que se reutiliza en orden, cada nivel con sus intentos
// (se pierde o se gana, sin suponer nada) y el reto experto.
// Desde la v3 (L3) hay dos planes más: comprar objetos de ayuda cada día y ver
// vídeos de monedas. Desde la sexta, otro que solo compra temas, y el equipado
// cuenta: sus ventajas y sus monedas de más.
import { CATALOGO, comprar } from "../src/logica/catalogo.ts";
import { registrarOficial } from "../src/logica/diarios.ts";
import { cobrarLibre, hitosDeAltura, monedasDePartida, sumarEstadisticas, type PartidaAcabada } from "../src/logica/economia.ts";
import { BICHOS_LIBRE } from "../src/logica/bichos.ts";
import { opcionesExperto, registrarExperto, semillaExperto } from "../src/logica/experto.ts";
import { funcionAbierta } from "../src/logica/funciones.ts";
import { cobrarLogros, LOGROS } from "../src/logica/logros.ts";
import { contarDerrota, derrotasSeguidas, ESTRELLAS_POR_NIVEL, estrellasDe, estrellasGuardadas, nivelDisponible, nivelPasado, nivelPorNumero, NIVELES, opcionesDeNivel, registrarNivel, type Nivel } from "../src/logica/niveles.ts";
import { CATALOGO_OBJETOS, comprarObjeto, estaDesbloqueado, MAX_OBJETO } from "../src/logica/objetos.ts";
import { premiarPartida } from "../src/logica/premios.ts";
import { progresoVacio, v5Vacio, type Progreso } from "../src/logica/progreso.ts";
import { monedasDeVentaja, PIEZAS_PREMIO, ventajaMonedasDe, ventajasDe } from "../src/logica/ventajas.ts";
import { cobrarSemana, estadoSemana, opcionesSemana, REGLAS_SEMANA, semillaSemana } from "../src/logica/semana.ts";
import { ADORNOS, temporadaDe } from "../src/logica/temporada.ts";
import { MONEDAS_VIDEO } from "../src/logica/recompensas.ts";
import type { OpcionesPartida } from "../src/logica/simulacion.ts";
import { jugarConPerfil, mediana, type Medida, type Perfil } from "./duracion.ts";
import type { Tarea } from "./reparto.ts";

/** Minutos de juego al día de cada perfil (Anexo 1, 4.4). */
export const MINUTOS_AL_DIA: Record<string, number> = { novato: 10, medio: 15, experto: 25 };
export const DIAS = 120;
export const MUESTRA = 10;

/** Los temas a la venta en la quinta versión: con ellos se compara el ritmo de antes. */
export const TEMAS_V5: readonly string[] = ["madera", "caramelo", "neon", "marmol", "oro", "medianoche"];

/** Partidas de nivel al día, como mucho, mientras quede alguno sin completar (F1). */
export const NIVELES_AL_DIA = 3;
/** Intentos distintos de cada nivel; después se repiten. */
const INTENTOS_NIVEL = 20;
/** Días del reto experto que se juegan de verdad, 4 de cada mecánica; después se repiten. */
const DIAS_EXPERTO = 12;

/** Lo que importa de una partida para la economía. Sin `comboMax` o `doradas`, 0. */
export type PartidaMuestra = Pick<Medida, "segundos" | "puntos" | "piezas" | "perfectos" | "alturaMax"> & { comboMax?: number; doradas?: number; /** Monedas de más de la libre por lo equipado (D3, sexta versión). */ extra?: number };

/** Las partidas de nivel y del experto de un perfil, jugadas de verdad (F1). Sin ellas, solo reto y libres, como hasta la v4. */
export type Jugadas = {
  /** `derrotas`: las seguidas en ese nivel, para su ayuda. */
  nivel(numero: number, intento: number, derrotas: number): PartidaMuestra & { victoria: boolean };
  experto(dia: number): PartidaMuestra;
  /** La regla de la semana (sexta versión); sin ella, no se juega. */
  semana?(semana: number, intento: number): PartidaMuestra;
};

/**
 * Plan de gasto (L3). `objetosAlDia`: objetos que compra cada día, el más
 * barato de los desbloqueados que no esté al máximo (no los usa: los
 * jugadores simulados no usan ayudas). `videosAlDia`: vídeos de monedas que
 * ve cada día (el de objeto no da monedas). `soloTemas`: ni ganchos ni
 * estelas. `antes`: días del juego ya pasados al empezar (26: el 1 de
 * diciembre, con la temporada). Sin plan, todo el álbum, de lo más barato a lo
 * más caro, desde el día 1.
 */
export type Plan = { objetosAlDia?: number; videosAlDia?: number; soloTemas?: boolean; antes?: number; jugadas?: Jugadas };

export type Ritmo = {
  /** Minutos de juego hasta la primera compra (`null` si no llega). */
  primeraCompraMin: number | null;
  /** Artículos comprados al acabar el día 7. */
  articulosDia7: number;
  /** Día en que se compra el último artículo (`null` si no llega en `dias`), y el último de los temas de la v5. */
  catalogoCompletoDia: number | null;
  temasV5Dia: number | null;
  /** Monedas ganadas de media al día. */
  monedasAlDia: number;
  /** Objetos comprados con monedas en todos los días (plan con objetos). */
  objetosComprados: number;
  /** Quinta versión (F1): niveles completados, día en que completa el 25 (se abre el experto) y cofres. */
  niveles: number;
  diaExperto: number | null;
  cofres: number;
  /** Premios de la semana cobrados y días de temporada hasta tener los 8 adornos (`null` si no llega). */
  semanas: number;
  adornosDias: number | null;
  /** El progreso al acabar. */
  final: Progreso;
};

/**
 * El primer nivel sin pasar que se puede jugar; con la puerta de un mundo
 * cerrada, el de menos estrellas de los pasados (entre iguales, el menos
 * jugado), para abrirla. `null` con todos pasados.
 */
export function nivelQueToca(p: Progreso, intentos: ReadonlyMap<number, number>): Nivel | null {
  const pendientes = NIVELES.filter((n) => !nivelPasado(p, n.numero));
  if (pendientes.length === 0) return null;
  const abierto = pendientes.find((n) => nivelDisponible(p, n.numero));
  if (abierto) return abierto;
  const jugados = (n: Nivel) => intentos.get(n.numero) ?? 0;
  const mejorables = NIVELES.filter((n) => nivelPasado(p, n.numero) && estrellasGuardadas(p, n.numero) < ESTRELLAS_POR_NIVEL);
  return mejorables.sort((a, b) => estrellasGuardadas(p, a.numero) - estrellasGuardadas(p, b.numero) || jugados(a) - jugados(b))[0] ?? null;
}

/** Mediana de monedas por partida de la muestra, con las doradas (L3: para comparar con el precio del reloj). */
export function monedasMedianas(muestra: readonly PartidaMuestra[]): number {
  return mediana(muestra.map((p) => monedasDePartida({ ...p, hitos: hitosDeAltura(p.alturaMax) })));
}

/**
 * Cada día: primero el reto diario oficial, los vídeos del plan, el reto
 * experto si está abierto, una partida de la semana hasta cobrar su premio, hasta `NIVELES_AL_DIA` partidas del nivel que toca
 * (`nivelQueToca`) y después libres, hasta gastar los minutos. Todo sale de los mismos
 * minutos. En cuanto le llegan las monedas compra primero los objetos del día
 * del plan y después el artículo más barato que falte.
 */
export function simular(muestra: readonly PartidaMuestra[], minutosAlDia: number, dias: number = DIAS, plan: Plan = {}): Ritmo {
  const aLaVenta = CATALOGO.flatMap((a) => ("precio" in a && a.precio > 0 && (a.tipo === "tema" || (a.tipo !== "consumible" && !plan.soloTemas)) ? [a] : [])).sort((a, b) => a.precio - b.precio);
  const { jugadas } = plan;
  let p = progresoVacio();
  let minutos = 0;
  let gastadas = 0;
  let siguiente = 0;
  let partidas = 0;
  let objetosHoy = 0;
  const intentos = new Map<number, number>();
  const ritmo: Omit<Ritmo, "final"> = { primeraCompraMin: null, articulosDia7: 0, catalogoCompletoDia: null, temasV5Dia: null, monedasAlDia: 0, objetosComprados: 0, niveles: 0, diaExperto: null, cofres: 0, semanas: 0, adornosDias: null };
  let deTemporada = 0;
  let deSemana = 0;
  const pagar = (con: Progreso) => {
    gastadas += p.monedas - con.monedas;
    p = con;
  };
  const gastar = (n: number) => {
    while (objetosHoy < (plan.objetosAlDia ?? 0)) {
      const barato = CATALOGO_OBJETOS.filter((o) => estaDesbloqueado(p, o.id) && p.objetos[o.id] < MAX_OBJETO).sort((a, b) => a.precio - b.precio)[0];
      if (!barato || p.monedas < barato.precio) break;
      pagar(comprarObjeto(p, barato.id));
      objetosHoy++;
      ritmo.objetosComprados++;
    }
    for (;;) {
      const articulo = aLaVenta.find((a) => !p.catalogo.comprados.includes(a.id));
      if (!articulo || p.monedas < articulo.precio) break;
      pagar(comprar(p, articulo.id));
      ritmo.primeraCompraMin ??= Math.round(minutos * 10) / 10;
      if (p.catalogo.comprados.length === aLaVenta.length) ritmo.catalogoCompletoDia = n;
      if (TEMAS_V5.every((id) => p.catalogo.comprados.includes(id))) ritmo.temasV5Dia ??= n;
    }
  };
  /** Juega y cobra como la página: la partida y, en el mismo cambio, misiones, cofre y logros. */
  const jugar = (dia: number, medida: PartidaMuestra, cobrar: (antes: Progreso, partida: PartidaAcabada) => Progreso, nivelGanado = false) => {
    minutos += medida.segundos / 60;
    const partida: PartidaAcabada = { ...medida, id: String(++partidas), comboMax: medida.comboMax ?? 0 };
    p = premiarPartida(p, cobrar(p, partida), dia, { ...partida, nivelGanado }).progreso;
    gastar(dia - (plan.antes ?? 0));
    return medida.segundos;
  };
  for (let n = 1; n <= dias; n++) {
    // `n` cuenta desde que se empieza a jugar; `dia`, el del juego.
    const dia = n + (plan.antes ?? 0);
    if (temporadaDe(dia)) deTemporada++;
    let restante = minutosAlDia * 60;
    objetosHoy = 0;
    restante -= jugar(dia, muestra[siguiente++ % muestra.length]!, (q, partida) => registrarOficial(q, dia, dia, { ...partida, altura: partida.alturaMax, indices: [] }).progreso);
    // Los vídeos del día, de 4 h en 4 h: aquí se cobran juntos tras el reto.
    if (plan.videosAlDia) {
      p = { ...p, monedas: p.monedas + plan.videosAlDia * MONEDAS_VIDEO };
      gastar(n);
    }
    // La última partida del día se cobra entera aunque pase un poco de los minutos.
    if (jugadas && restante > 0 && funcionAbierta(p, "experto")) {
      restante -= jugar(dia, jugadas.experto(dia), (q, partida) => registrarExperto(q, dia, dia, { ...partida, altura: partida.alturaMax }).progreso);
    }
    const semana = estadoSemana(p, dia);
    if (jugadas?.semana && restante > 0 && !semana.premiada) {
      restante -= jugar(dia, jugadas.semana(semana.semana, ++deSemana), (q, partida) => cobrarSemana(q, dia, dia, partida).progreso);
      if (estadoSemana(p, dia).premiada) ritmo.semanas++;
    }
    for (let i = 0; jugadas && i < NIVELES_AL_DIA && restante > 0; i++) {
      const nivel = nivelQueToca(p, intentos);
      if (!nivel) break;
      const intento = (intentos.get(nivel.numero) ?? 0) + 1;
      intentos.set(nivel.numero, intento);
      const medida = jugadas.nivel(nivel.numero, intento, derrotasSeguidas(p, nivel.numero));
      restante -= jugar(dia, medida, (q, partida) => sumarEstadisticas(contarDerrota(registrarNivel(q, nivel.numero, estrellasDe(nivel, medida), medida.victoria).progreso, nivel.numero, medida.victoria), partida), medida.victoria);
      if (ritmo.diaExperto === null && funcionAbierta(p, "experto")) ritmo.diaExperto = n;
    }
    while (restante > 0) restante -= jugar(dia, muestra[siguiente++ % muestra.length]!, (q, partida) => cobrarLibre(q, partida).progreso);
    if (ADORNOS.every((a) => p.v6.adornos.includes(a.id))) ritmo.adornosDias ??= deTemporada;
    if (n === 7) ritmo.articulosDia7 = p.catalogo.comprados.length;
  }
  ritmo.monedasAlDia = Math.round((p.monedas + gastadas) / dias);
  ritmo.niveles = NIVELES.filter((n) => nivelPasado(p, n.numero)).length;
  ritmo.cofres = p.v5.cofres;
  return { ...ritmo, final: p };
}

/** Lo que cobra al actualizar quien ya jugó `dias` días sin las novedades (F1): los logros atrasados, de golpe. */
export function logrosAtrasados(muestra: readonly PartidaMuestra[], minutosAlDia: number, dias: number): { logros: number; monedas: number } {
  const { final } = simular(muestra, minutosAlDia, dias);
  const { nuevos, monedas } = cobrarLogros({ ...final, v5: v5Vacio() });
  return { logros: nuevos.length, monedas };
}

/** Tope de los logros atrasados: todos a la vez. */
export const TOPE_LOGROS = LOGROS.reduce((suma, l) => suma + l.monedas, 0);

/** Lo equipado al jugar: sus ventajas cuentan en las libres y en los niveles (D3, sexta versión). */
export type Equipo = { tema: string; escenario: string };
/** Lo que lleva todo el mundo al empezar: el Puerto ya da sus monedas. */
export const EQUIPO_INICIAL: Equipo = { tema: "riso", escenario: "puerto" };

/** Opciones con las ventajas del equipo, como las pone la página. */
export function conEquipo(opciones: OpcionesPartida, { tema, escenario }: Equipo): OpcionesPartida {
  const ventajas = ventajasDe(tema, escenario);
  return ventajas ? { ...opciones, ventajas } : opciones;
}

/** La partida libre con las monedas de más del equipo. */
export function conExtra<T extends PartidaMuestra>(medida: T, { tema, escenario }: Equipo): T & { extra: number } {
  return { ...medida, extra: monedasDeVentaja(ventajaMonedasDe(tema, escenario), medida) };
}

/** Muestra de partidas libres del perfil, siempre la misma con el mismo equipo. */
export function muestraDe(perfil: Perfil, n: number = MUESTRA, equipo: Equipo = EQUIPO_INICIAL): PartidaMuestra[] {
  return Array.from({ length: n }, (_, i) => conExtra(jugarConPerfil(`economia-${i + 1}`, perfil, conEquipo({ bichos: BICHOS_LIBRE }, equipo)), equipo));
}

/** Piezas con las que se prueba a perder adrede: pocas, algo más y justo las del premio del Puerto. */
export const CORTES: readonly number[] = [10, 15, 25, PIEZAS_PREMIO];
/** Partidas de cada corte, y de la normal con la que se comparan. */
export const PARTIDAS_CORTAS = 30;

/** Partidas en que el perfil coloca `piezas` y se deja caer para repetir (J12), o normales con `Infinity`, para `jugarRepartido`. */
export function tareasLibres(perfil: Perfil, piezas: number): Tarea[] {
  return Array.from({ length: PARTIDAS_CORTAS }, (_, i) => ({ semilla: `economia-${i + 1}`, perfil: perfil.nombre, opciones: conEquipo({ bichos: BICHOS_LIBRE }, EQUIPO_INICIAL), hastaPiezas: piezas }));
}

/** Monedas por minuto de juego al repetir estas partidas, con o sin las de más del equipo y sin contar lo que se tarda en volver a empezar. */
export function monedasPorMinuto(partidas: readonly PartidaMuestra[], conEquipado = true): number {
  const monedas = partidas.reduce((suma, p) => suma + monedasDePartida({ ...p, hitos: hitosDeAltura(p.alturaMax) }) + (conEquipado ? (p.extra ?? 0) : 0), 0);
  const minutos = partidas.reduce((suma, p) => suma + p.segundos, 0) / 60;
  return Math.round((monedas / minutos) * 10) / 10;
}

/** Niveles y reto experto jugados por el perfil; cada partida se juega una vez y se guarda para los demás planes. */
export function jugadasDe(perfil: Perfil, equipo: Equipo = EQUIPO_INICIAL): Jugadas {
  const guardadas = new Map<string, Medida>();
  const recordar = (clave: string, jugar: () => Medida): Medida => {
    const medida = guardadas.get(clave) ?? jugar();
    guardadas.set(clave, medida);
    return medida;
  };
  return {
    nivel(numero, intento, derrotas) {
      const nivel = nivelPorNumero(numero)!;
      const i = ((intento - 1) % INTENTOS_NIVEL) + 1;
      const opciones = conEquipo(opcionesDeNivel(nivel, derrotas), equipo);
      return recordar(`${numero}|${i}|${JSON.stringify(opciones)}`, () => jugarConPerfil(nivel.semilla, perfil, opciones, i));
    },
    experto(dia) {
      const d = ((dia - 1) % DIAS_EXPERTO) + 1;
      return recordar(`experto|${d}`, () => jugarConPerfil(semillaExperto(d), perfil, opcionesExperto(d)));
    },
    semana(semana, intento) {
      // Cada regla con sus intentos: las semanas de la misma regla se repiten.
      const s = semana % REGLAS_SEMANA.length;
      const i = ((intento - 1) % INTENTOS_NIVEL) + 1;
      return recordar(`semana|${s}|${i}`, () => jugarConPerfil(semillaSemana(s), perfil, opcionesSemana(s), i));
    },
  };
}

/**
 * Requisitos de 3.2 (sexta versión) que no cumple un perfil: `todo` compra el
 * álbum entero y `temas`, solo temas.
 */
export function fallosEconomia(perfil: string, todo: Pick<Ritmo, "primeraCompraMin" | "articulosDia7" | "catalogoCompletoDia">, temas: Pick<Ritmo, "temasV5Dia">): string[] {
  const fallos: string[] = [];
  const { primeraCompraMin, articulosDia7, catalogoCompletoDia } = todo;
  const fuera = (dia: number | null, desde: number, hasta: number) => dia === null || dia < desde || dia > hasta;
  if (perfil === "novato" && (primeraCompraMin === null || primeraCompraMin > 12)) fallos.push(`primera compra a los ${primeraCompraMin} min, más de 12`);
  if (perfil === "medio" && (articulosDia7 < 4 || articulosDia7 > 8)) fallos.push(`${articulosDia7} artículos el día 7, no de 4 a 8`);
  if (perfil === "medio" && fuera(temas.temasV5Dia, 10, 30)) fallos.push(`temas de la v5 el día ${temas.temasV5Dia}, no del 10 al 30`);
  if (perfil === "medio" && fuera(catalogoCompletoDia, 45, 90)) fallos.push(`catálogo el día ${catalogoCompletoDia}, no del 45 al 90`);
  if (perfil === "experto" && catalogoCompletoDia !== null && catalogoCompletoDia < 21) fallos.push(`catálogo el día ${catalogoCompletoDia}, antes del 21`);
  return fallos;
}

/** La temporada (5.2, sexta versión): el medio gana los 8 adornos en 10 a 30 días. */
export function fallosTemporada(perfil: string, { adornosDias }: Pick<Ritmo, "adornosDias">): string[] {
  return perfil === "medio" && (adornosDias === null || adornosDias < 10 || adornosDias > 30) ? [`los 8 adornos en ${adornosDias} días, no de 10 a 30`] : [];
}
