// HUD, pantalla de inicio, aviso del reto de un amigo, pantalla de fin y copiar
// (compartir y descargar la imagen, en `compartir.ts`). Todo texto que viene del enlace o del almacenamiento se escribe
// con `textContent`, nunca como HTML.
import { verticesPieza, type Pieza } from "../logica/piezas.ts";
import type { Medalla } from "../logica/economia.ts";
import { nombreObjeto } from "../logica/objetos.ts";
import type { Clave } from "../logica/idioma.ts";
import { formatearAltura, formatearNumero, formatearPiezas, formatearPuntos, idiomaActual, mayuscula, tx } from "./idioma.ts";
import { RUTA_CANDADO, RUTA_CORAZON, ICONOS_META, ICONOS_VENTAJA, SIMBOLOS, type IconoMeta, type Simbolo } from "./iconos.ts";
import type { IconoVentaja } from "../logica/ventajas.ts";
import type { Reto } from "../logica/reto.ts";
import type { Pantalla } from "./flujo.ts";
import { pintarRequisitos, type RequisitosEstrellas } from "./mapa.ts";

function elemento<T extends HTMLElement = HTMLElement>(id: string): T {
  const encontrado = document.getElementById(id);
  if (!encontrado) throw new Error(`Falta #${id} en la página`);
  return encontrado as T;
}

export const ui = {
  juego: () => elemento("juego"),
  zona: () => elemento("zona"),
  lienzo: () => elemento<HTMLCanvasElement>("lienzo"),
  grano: () => elemento("grano"),
  contador: () => elemento("contador"),
  hud: () => elemento("hud"),
  hudPuntos: () => elemento("hud-puntos"),
  vidas: () => elemento("vidas"),
  combo: () => elemento("combo"),
  record: () => elemento("record"),
  meta: () => elemento("hud-meta"),
  botonPausa: () => elemento<HTMLButtonElement>("boton-pausa"),
  inicio: () => elemento("inicio"),
  inicioMonedas: () => elemento<HTMLButtonElement>("inicio-monedas"),
  inicioMonedasNumero: () => elemento("inicio-monedas-numero"),
  inicioAjustes: () => elemento<HTMLButtonElement>("inicio-ajustes"),
  logo: () => document.querySelector<HTMLElement>("#inicio .logo")!,
  botonJugar: () => elemento<HTMLButtonElement>("inicio-jugar"),
  tarjetaReto: () => elemento<HTMLButtonElement>("tarjeta-reto"),
  tarjetaRacha: () => elemento("tarjeta-racha"),
  tarjetaRetoMarca: () => elemento("tarjeta-reto-marca"),
  tarjetaNiveles: () => elemento<HTMLButtonElement>("tarjeta-niveles"),
  tarjetaEstrellas: () => elemento("tarjeta-estrellas"),
  tarjetaMisiones: () => elemento<HTMLButtonElement>("tarjeta-misiones"),
  tarjetaMisionesMarca: () => elemento("tarjeta-misiones-marca"),
  inicioTiendaMarca: () => elemento("inicio-tienda-marca"),
  pausa: () => elemento("pausa"),
  pausaTexto: () => elemento("pausa-texto"),
  pausaObjetivo: () => elemento("pausa-objetivo"),
  tutorial: () => elemento("tutorial"),
  historia: () => elemento("historia"),
  seguirNovedad: () => elemento("seguir-novedad"),
  ajustesInstalar: () => elemento<HTMLButtonElement>("ajustes-instalar"),
  instalarIphone: () => elemento("instalar-iphone"),
  ajustesHistoria: () => elemento<HTMLButtonElement>("ajustes-historia"),
  ajustesTutorial: () => elemento<HTMLButtonElement>("ajustes-tutorial"),
  ajustesAvisos: () => elemento<HTMLButtonElement>("ajustes-avisos"),
  ajustesAvisosMensaje: () => elemento("ajustes-avisos-mensaje"),
  botonSeguir: () => elemento<HTMLButtonElement>("boton-seguir"),
  pausaAjustes: () => elemento<HTMLButtonElement>("pausa-ajustes"),
  pausaInicio: () => elemento<HTMLButtonElement>("pausa-inicio"),
  barraObjetos: () => elemento("barra-objetos"),
  objetoReloj: () => elemento<HTMLButtonElement>("objeto-reloj"),
  objetoCemento: () => elemento<HTMLButtonElement>("objeto-cemento"),
  /** Guardar pieza (D2, quinta versión). */
  objetoGuardar: () => elemento<HTMLButtonElement>("objeto-guardar"),
  seguir: () => elemento("seguir"),
  seguirTitulo: () => elemento("seguir-titulo"),
  seguirTexto: () => elemento("seguir-texto"),
  seguirCorazon: () => elemento<HTMLButtonElement>("seguir-corazon"),
  seguirMonedas: () => elemento<HTMLButtonElement>("seguir-monedas"),
  seguirVideo: () => elemento<HTMLButtonElement>("seguir-video"),
  seguirNo: () => elemento<HTMLButtonElement>("seguir-no"),
  finObjeto: () => elemento("fin-objeto"),
  /** Cofre y logros de la partida (E2 y E4, quinta versión). */
  finCofre: () => elemento("fin-cofre"),
  finLogros: () => elemento("fin-logros"),
  ajustes: () => elemento("ajustes"),
  ajusteMusica: () => elemento<HTMLButtonElement>("ajuste-musica"),
  ajusteSonidos: () => elemento<HTMLButtonElement>("ajuste-sonidos"),
  ajusteVibracion: () => elemento<HTMLButtonElement>("ajuste-vibracion"),
  /** Solo en las compilaciones con medición (H4, quinta versión). */
  ajusteMedicion: () => elemento<HTMLButtonElement>("ajuste-medicion"),
  /** Los tres botones del idioma (C29): `data-ajuste-idioma` es `auto`, `es` o `en`. */
  botonesIdioma: () => [...document.querySelectorAll<HTMLButtonElement>("#ajustes [data-ajuste-idioma]")],
  botonCreditos: () => elemento<HTMLButtonElement>("boton-creditos"),
  creditos: () => elemento("creditos"),
  ajustesVersion: () => elemento("ajustes-version"),
  botonCerrarAjustes: () => elemento<HTMLButtonElement>("cerrar-ajustes"),
  avisoToque: () => elemento("aviso-toque"),
  avisoEspecial: () => elemento("aviso-especial"),
  finMascota: () => elemento<HTMLCanvasElement>("fin-mascota"),
  reto: () => elemento("reto"),
  avisoReto: () => elemento("aviso-reto"),
  comparacion: () => elemento("comparacion"),
  botonReto: () => elemento<HTMLButtonElement>("boton-reto"),
  botonRepetirReto: () => elemento<HTMLButtonElement>("boton-repetir-reto"),
  botonLibreReto: () => elemento<HTMLButtonElement>("boton-libre-reto"),
  fin: () => elemento("fin"),
  finTitulo: () => elemento("fin-titulo"),
  finPuntos: () => elemento("fin-puntos"),
  finNumero: () => elemento("fin-numero"),
  finUnidad: () => elemento("fin-unidad"),
  finAltura: () => elemento("fin-altura"),
  finRecord: () => elemento("fin-record"),
  finReto: () => elemento("fin-reto"),
  finNuevoRecord: () => elemento("fin-nuevo-record"),
  finMedalla: () => elemento("fin-medalla"),
  finMedallaIcono: () => elemento("fin-medalla-icono"),
  finMedallaTexto: () => elemento("fin-medalla-texto"),
  finMonedas: () => elemento("fin-monedas"),
  finMonedasNumero: () => elemento("fin-monedas-numero"),
  finMonedasTexto: () => elemento("fin-monedas-texto"),
  finDesbloqueo: () => elemento("fin-desbloqueo"),
  finDesbloqueoTexto: () => elemento("fin-desbloqueo-texto"),
  botonEquiparNuevo: () => elemento<HTMLButtonElement>("boton-equipar-nuevo"),
  finLogro: () => elemento("fin-logro"),
  finNivel: () => elemento("fin-nivel"),
  finObjetivo: () => elemento("fin-objetivo"),
  finEstrellas: () => elemento("fin-estrellas"),
  botonMapa: () => elemento<HTMLButtonElement>("boton-mapa"),
  tarjeta: () => elemento("tarjeta"),
  botonCompartir: () => elemento<HTMLButtonElement>("boton-compartir"),
  botonDescargar: () => elemento<HTMLButtonElement>("boton-descargar"),
  fichaDescargar: () => elemento<HTMLButtonElement>("ficha-descargar"),
  mensaje: () => elemento("mensaje"),
  botonOtraVez: () => elemento<HTMLButtonElement>("boton-otra-vez"),
  botonInicio: () => elemento<HTMLButtonElement>("boton-inicio"),
  retos: () => elemento("retos"),
  misiones: () => elemento("misiones"),
  niveles: () => elemento("niveles"),
  tienda: () => elemento("tienda"),
  botonCerrarMisiones: () => elemento<HTMLButtonElement>("cerrar-misiones"),
  botonCerrarRetos: () => elemento<HTMLButtonElement>("cerrar-retos"),
  botonCerrarNiveles: () => elemento<HTMLButtonElement>("cerrar-niveles"),
  botonCerrarTienda: () => elemento<HTMLButtonElement>("cerrar-tienda"),
  mensajeTienda: () => elemento("tienda-mensaje"),
};

/**
 * Muestra la pantalla `estado`. `debajo` es la pantalla sobre la que se abre
 * un panel: si es el inicio, el HUD sigue oculto (lo oculta el CSS con
 * `data-debajo`).
 */
export function cambiarEstado(estado: Pantalla, debajo: Pantalla | null = null): void {
  const juego = ui.juego();
  juego.dataset.estado = estado;
  if (debajo) juego.dataset.debajo = debajo;
  else delete juego.dataset.debajo;
  ui.inicio().hidden = estado !== "inicio";
  ui.pausa().hidden = estado !== "pausa";
  ui.seguir().hidden = estado !== "seguir";
  ui.ajustes().hidden = estado !== "ajustes";
  ui.reto().hidden = estado !== "reto";
  ui.fin().hidden = estado !== "fin";
  ui.retos().hidden = estado !== "retos";
  ui.misiones().hidden = estado !== "misiones";
  ui.niveles().hidden = estado !== "niveles";
  ui.tienda().hidden = estado !== "tienda";
  ui.tutorial().hidden = estado !== "tutorial";
  ui.historia().hidden = estado !== "historia";
}

export function mostrarTexto(nodo: HTMLElement, texto: string | null): void {
  nodo.textContent = texto ?? "";
  nodo.hidden = texto === null;
}

/** Vuelve a lanzar una animación CSS de `clase` en `nodo`, aunque ya la tuviera. */
function reanimar(nodo: Element, clase: string): void {
  nodo.classList.remove("rompe", "vuelve", "late");
  void (nodo as HTMLElement).offsetWidth;
  nodo.classList.add(clase);
}

const ESCALONES = ["cifras-5", "cifras-6", "cifras-7"] as const;

/**
 * Escalón de letra de unos puntos ya formateados (A1): desde «1.000» el número
 * no cabía en la pegatina. 5, 6 y 7 o más caracteres; con menos, `null`.
 */
export function escalonCifras(texto: string): (typeof ESCALONES)[number] | null {
  if (texto.length >= 7) return "cifras-7";
  if (texto.length === 6) return "cifras-6";
  if (texto.length === 5) return "cifras-5";
  return null;
}

/** Pone en `nodo` la clase del escalón de `texto` y quita las demás (sin `style="`, CSP). */
function ponerEscalon(nodo: HTMLElement, texto: string): void {
  const escalon = escalonCifras(texto);
  for (const clase of ESCALONES) nodo.classList.toggle(clase, clase === escalon);
}

export type DatosHud = {
  puntos: number;
  vidas: number;
  /** Vidas que caben en el HUD (iconos). */
  vidasMax: number;
  combo: number;
  /** Récord de la partida libre, o `null` fuera de ella. */
  record: number | null;
  /** Objetivo del nivel en marcha («Nivel 3 · Coloca 5 piezas»), o `null` fuera de los niveles (E3). */
  meta?: string | null;
};

const SVG = "http://www.w3.org/2000/svg";

/** Una vida: un corazón en SVG con su sombra desplazada (C5), como los de `index.astro`. */
function iconoVida(): HTMLSpanElement {
  const icono = document.createElement("span");
  icono.className = "vida";
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  for (const clase of ["sombra", ""]) {
    const ruta = document.createElementNS(SVG, "path");
    ruta.setAttribute("d", RUTA_CORAZON);
    if (clase) ruta.classList.add(clase);
    svg.append(ruta);
  }
  icono.append(svg);
  return icono;
}

/** HUD de la partida: puntos, vidas como iconos (no caracteres, G11), combo si es 2 o más y récord. */
export function pintarHud({ puntos, vidas, vidasMax, combo, record, meta = null }: DatosHud): void {
  ui.contador().textContent = formatearPuntos(puntos);
  const texto = formatearNumero(puntos);
  ui.hudPuntos().textContent = texto;
  ponerEscalon(ui.hudPuntos(), texto);
  const iconos = ui.vidas();
  iconos.setAttribute("aria-label", tx("vidas", { n: vidas }));
  ui.juego().dataset.vidas = String(vidas);
  const lista = [...iconos.children];
  for (const [i, icono] of lista.entries()) {
    const perdida = i >= vidas;
    // La vida que se pierde se rompe y la que vuelve salta (A3).
    if (perdida !== icono.classList.contains("perdida")) reanimar(icono, perdida ? "rompe" : "vuelve");
    icono.classList.toggle("perdida", perdida);
  }
  for (let i = lista.length; i < vidasMax; i++) {
    const icono = iconoVida();
    icono.classList.toggle("perdida", i >= vidas);
    iconos.append(icono);
  }
  const comboAntes = ui.combo().hidden ? 0 : Number(ui.combo().dataset.combo ?? 0);
  mostrarTexto(ui.combo(), combo >= 2 ? tx("combo", { n: combo }) : null);
  ui.combo().dataset.combo = String(combo);
  if (combo >= 2 && combo > comboAntes) reanimar(ui.combo(), "late");
  // Con récord 0 (la primera partida) no hay nada que batir: no se muestra.
  mostrarTexto(ui.record(), record === null || record <= 0 ? null : tx("record", { n: record }));
  mostrarTexto(ui.meta(), meta);
}

export type DatosInicio = {
  monedas: number;
  racha: number;
  /** Día de hoy y, si ya se jugó su oficial, su medalla y sus puntos. */
  hoy: number;
  jugadoHoy: { medalla: Medalla | null; puntos: number } | null;
  /** ¿Quedan misiones o el reto experto de hoy? Con las funciones cerradas, no (E1, quinta versión). */
  quedan: { misiones: boolean; experto: boolean };
  /** Siguiente nivel disponible y estrellas totales. */
  nivel: number;
  estrellas: number;
  /** ¿Hay algo nuevo que se pueda comprar? Un punto junto a las monedas. */
  enTienda: boolean;
};

/**
 * Pantalla de inicio (E2, Anexo B): monedas, reto de hoy (sin jugar con un
 * punto rosa, o su medalla y puntos; la racha sobre la llama), misiones y
 * niveles (siguiente nivel y estrellas); por las monedas, la Tienda. También para lectores.
 */
export function pintarInicio({ monedas, racha, hoy, jugadoHoy, quedan, nivel, estrellas, enTienda }: DatosInicio): void {
  const textoMonedas = formatearNumero(monedas);
  ui.inicioMonedasNumero().textContent = textoMonedas;
  ui.inicioMonedas().setAttribute("aria-label", tx("tiendaMonedas", { monedas: tx("monedas", { n: monedas }) }) + (enTienda ? tx("tiendaNovedades") : ""));
  ui.inicioTiendaMarca().hidden = !enTienda;
  // Tarjetas sencillas (C8): la racha como insignia si es mayor que 0, y el punto rosa si queda algo por hacer hoy.
  ui.tarjetaRacha().textContent = String(racha);
  ui.tarjetaRacha().hidden = racha <= 0;
  ui.tarjetaRetoMarca().hidden = jugadoHoy !== null && !quedan.experto;
  const estadoReto = jugadoHoy ? `${jugadoHoy.medalla ? nombreMedalla(jugadoHoy.medalla) : tx("sinMedalla").toLowerCase()}, ${formatearPuntos(jugadoHoy.puntos)}` : tx("sinJugar");
  const textoRacha = racha > 0 ? `. ${mayuscula(tx("rachaDias", { n: racha }))}` : "";
  ui.tarjetaReto().setAttribute("aria-label", tx("inicioReto", { dia: String(hoy), estado: estadoReto, racha: textoRacha }) + (quedan.experto ? tx("inicioQuedaExperto") : ""));
  ui.tarjetaMisionesMarca().hidden = !quedan.misiones;
  ui.tarjetaMisiones().setAttribute("aria-label", tx(quedan.misiones ? "inicioMisiones" : "misiones"));
  ui.tarjetaEstrellas().textContent = String(estrellas);
  ui.tarjetaNiveles().setAttribute("aria-label", tx("inicioNiveles", { nivel: String(nivel), n: estrellas }));
  ui.juego().dataset.monedas = String(monedas);
  ui.juego().dataset.racha = String(racha);
}

function iconoTrazo(clase: string, trazado: string): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add(clase);
  const ruta = document.createElementNS(SVG, "path");
  ruta.setAttribute("d", trazado);
  svg.append(ruta);
  return svg;
}

/** Candado de lo que aún no se ha abierto. */
export function iconoCandado(): SVGSVGElement {
  return iconoTrazo("candado", RUTA_CANDADO);
}

/** Símbolo de lo que cambia la partida (viento, plataforma, hielo o guardar); su nombre lo pone quien lo usa. */
export function iconoSimbolo(id: Simbolo): SVGSVGElement {
  return iconoCompuesto(["simbolo", id], SIMBOLOS[id]);
}

/** Icono de una misión, de un logro o del cofre, sobre su color. */
export function iconoMeta(id: IconoMeta): SVGSVGElement {
  return iconoCompuesto(["icono-meta", `meta-${id}`], ICONOS_META[id]);
}

/** Icono de la ventaja de un tema o de un lugar (Tienda). */
export function iconoVentaja(id: IconoVentaja): SVGSVGElement {
  return iconoCompuesto(["simbolo", `ventaja-${id}`], ICONOS_VENTAJA[id]);
}

/** Icono de 24 × 24 con varios trazados, cada uno con su clase. */
function iconoCompuesto(clases: string[], trazados: ReadonlyArray<readonly [string, string]>): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add(...clases);
  for (const [clase, d] of trazados) {
    const ruta = document.createElementNS(SVG, "path");
    ruta.setAttribute("d", d);
    ruta.classList.add(clase);
    svg.append(ruta);
  }
  return svg;
}

/** Pausa (E3): en el reto diario no hay «Inicio» (R-3) y se recuerda que cuenta al acabar. */
/** Pausa: el modo, sin «Inicio» en el reto diario; en un nivel, también su objetivo (C15). */
export function pintarPausa({ titulo, sinSalida, objetivo = null }: { titulo: string; sinSalida: boolean; objetivo?: string | null }): void {
  ui.pausaTexto().textContent = sinSalida ? tx("pausaCuenta", { titulo }) : titulo;
  mostrarTexto(ui.pausaObjetivo(), objetivo);
  ui.pausaInicio().hidden = sinSalida;
}

/** Cómo se ve un objeto en la barra: oculto si aún está bloqueado; con 0, «+». */
export type ObjetoEnBarra = { desbloqueado: boolean; cuantos: number; activo: boolean };

/** El botón de guardar (D2): activo si guardar haría algo ahora, y la pieza guardada, con su color. */
export type GuardarEnBarra = { activo: boolean; guardada: { pieza: Pieza; relleno: string } | null };

/** Botón de guardar (D2): vacío, su icono; con una pieza dentro, la pieza a escala. `null`: esta partida no tiene. */
function pintarGuardar(guardar: GuardarEnBarra | null): void {
  const boton = ui.objetoGuardar();
  boton.hidden = !guardar;
  if (!guardar) return;
  const { activo, guardada } = guardar;
  boton.disabled = !activo;
  boton.setAttribute("aria-label", tx(guardada ? "cambiarPorGuardada" : "guardarPieza"));
  boton.dataset.guardada = guardada?.pieza.forma ?? "";
  const dibujo = boton.querySelector<SVGPolygonElement>(".guardada polygon")!;
  if (!guardada) return;
  const { pieza, relleno } = guardada;
  // Cuadro de 24 con 2 de margen; la y del mundo va hacia arriba y la del SVG, hacia abajo.
  const escala = 20 / Math.max(pieza.ancho, pieza.alto);
  dibujo.setAttribute("points", verticesPieza(pieza).map(({ x, y }) => `${(12 + x * escala).toFixed(1)},${(12 - y * escala).toFixed(1)}`).join(" "));
  dibujo.setAttribute("fill", relleno);
}

/**
 * Barra de objetos (I3): solo con algún objeto desbloqueado, y solo los
 * desbloqueados; debajo, guardar la pieza en las partidas que lo tienen (D2).
 * Con unidades, el número y activo solo si usarlo hace algo;
 * con 0, «+» (abre la Tienda encima de la partida).
 */
export function pintarBarraObjetos(objetos: { reloj: ObjetoEnBarra; cemento: ObjetoEnBarra }, guardar: GuardarEnBarra | null, reloj: { quedan: number; total: number; acabando?: boolean } = { quedan: 0, total: 1 }): void {
  pintarAnillo(reloj);
  ui.barraObjetos().hidden = !objetos.reloj.desbloqueado && !objetos.cemento.desbloqueado && !guardar;
  pintarGuardar(guardar);
  for (const [boton, { desbloqueado, cuantos, activo }, nombre] of [
    [ui.objetoReloj(), objetos.reloj, nombreObjeto("reloj", idiomaActual())],
    [ui.objetoCemento(), objetos.cemento, nombreObjeto("cemento", idiomaActual())],
  ] as const) {
    boton.hidden = !desbloqueado;
    boton.dataset.cuantos = String(cuantos);
    boton.querySelector(".cuenta")!.textContent = cuantos > 0 ? String(cuantos) : "+";
    boton.setAttribute("aria-label", cuantos > 0 ? tx("objetoQuedan", { nombre, n: cuantos }) : tx("objetoConseguir", { nombre }));
    boton.disabled = cuantos > 0 && !activo;
  }
}

/**
 * Anillo del reloj de arena (C11): con el reloj activo, `data-anillo` dice
 * cuántas de sus piezas ya han pasado (0 a `total`); el CSS dibuja el arco y
 * lo hace avanzar con una transición. Mientras cae la última (`acabando`), el
 * anillo está lleno; sin reloj, no se ve.
 */
export function pintarAnillo({ quedan, total, acabando = false }: { quedan: number; total: number; acabando?: boolean }): void {
  const boton = ui.objetoReloj();
  ui.juego().dataset.reloj = String(quedan);
  if (quedan > 0) boton.dataset.anillo = String(Math.round(((total - quedan) / total) * 100));
  else if (acabando) boton.dataset.anillo = "100";
  else delete boton.dataset.anillo;
}

/** «¿Seguir?» (I3): un botón por cada forma de pagar que haya; «No, ver resultado» siempre. */
export function pintarSeguir({ puntos, corazones, precio, pagos }: { puntos: number; corazones: number; precio: number; pagos: readonly string[] }): void {
  ui.seguirTexto().textContent = tx("seguirTexto", { puntos: formatearPuntos(puntos) });
  ui.seguirCorazon().hidden = !pagos.includes("corazon");
  ui.seguirCorazon().textContent = tx("usarCorazon", { n: corazones });
  ui.seguirMonedas().hidden = !pagos.includes("monedas");
  ui.seguirMonedas().textContent = tx("monedas", { n: precio });
  ui.seguirVideo().hidden = !pagos.includes("video");
}

/** Interruptor de Ajustes (C2): `aria-checked` dice si está encendido. */
export function pintarInterruptor(boton: HTMLButtonElement, encendido: boolean): void {
  boton.setAttribute("aria-checked", String(encendido));
}

export type DatosReto = {
  hoy: number;
  reto: Reto;
  /** ¿Ya hay oficial del día del reto? */
  jugado: boolean;
  /** ¿Ya hay oficial de hoy? Solo cuenta si el reto es de un día pasado (C21). */
  jugadoHoy: boolean;
  /** Sus puntos (`null` si no se ha jugado o es de la v1, que no tiene puntos comparables). */
  puntosDia: number | null;
};

/**
 * Aviso del enlace de un amigo (D3): su marca y el botón para jugar el reto.
 * Si es de hoy y ya se jugó: los dos resultados, «Ver mi resultado de hoy» y
 * «Jugar otra vez (no cuenta)». Si su día ya pasó (C21), solo se compara si
 * se jugó, y el botón lleva al reto de hoy: el del enlace ya no se juega.
 */
export function pintarReto({ hoy, reto, jugado, jugadoHoy, puntosDia }: DatosReto): void {
  ui.avisoReto().textContent = tx("amigoDia", { puntos: formatearPuntos(reto.puntos), dia: String(reto.dia) });
  mostrarTexto(ui.comparacion(), jugado && puntosDia !== null ? tx("comparacion", { tu: puntosDia, amigo: reto.puntos }) : null);
  const deHoy = reto.dia === hoy;
  const hoyJugado = deHoy ? jugado : jugadoHoy;
  ui.botonReto().textContent = hoyJugado ? tx("verResultadoHoy") : tx("jugarRetoHoyN", { dia: String(hoy) });
  ui.botonRepetirReto().hidden = !(deHoy && jugado);
}

/** Aviso del enlace de una partida libre de un amigo (F2): su marca y «Jugar esta partida». */
export function pintarLibreAmigo(puntos: number): void {
  ui.avisoReto().textContent = tx("amigoLibre", { puntos: formatearPuntos(puntos) });
  mostrarTexto(ui.comparacion(), null);
  ui.botonReto().textContent = tx("jugarEstaPartida");
  ui.botonRepetirReto().hidden = true;
}

const CLAVE_MEDALLA = { bronce: "medallaBronce", plata: "medallaPlata", oro: "medallaOro" } as const satisfies Record<Medalla, Clave>;

/** «Bronce», «Plata» u «Oro» en el idioma de la página. */
export function nombreMedalla(medalla: Medalla): string {
  return tx(CLAVE_MEDALLA[medalla]);
}

/** Icono de medalla dibujado con CSS (G11): el metal, o «ninguna» (marca de jugado sin medalla). */
export function pintarMedalla(nodo: HTMLElement, medalla: Medalla | null): void {
  nodo.className = `medalla ${medalla ?? "ninguna"}`;
}

export type DatosFin = {
  titulo: string;
  puntos: number;
  altura: number;
  tarjeta: string;
  /** Récord de la partida libre (ya actualizado), o `null` en el reto diario. */
  record: number | null;
  /** Puntos del amigo si esta partida responde a su reto. */
  puntosAmigo: number | null;
  /** Texto del botón principal: «Otra vez» en la libre, «Partida libre» en el reto. */
  principal: string;
  /** El principal ya es «Mapa» (la puerta del mundo siguiente, cerrada): el de volver sobra. */
  principalMapa?: boolean;
  /** Un día jugado con la v1 se cuenta en piezas, no en puntos (C1). */
  enPiezas?: boolean;
  /** Récord libre superado en esta partida (C2). */
  nuevoRecord?: boolean;
  /** Reto diario: medalla y su texto («Plata · racha de 3 días», D1). */
  diario?: { medalla: Medalla | null; texto: string } | null;
  /** Monedas ganadas; `null` si no se gana nada (resultado guardado, repetición). */
  monedas?: number | null;
  /** Escenario o tema de racha recién desbloqueado (C3; E4, quinta versión). */
  desbloqueo?: { id: string; texto: string } | null;
  /** Logro de la partida, solo si lo hay («Puerto completado con 3 estrellas en todo»). */
  logro?: string | null;
  /** Cofre de las misiones, objeto desbloqueado y logros de esta partida (E2 y E4, quinta versión). */
  cofre?: string | null;
  objeto?: string | null;
  logros?: string | null;
  /** Fin de un nivel (E3): objetivo, estrellas de esta partida con lo que pide cada una y botones de nivel. */
  nivel?: { objetivo: string; estrellas: number; victoria: boolean; haySiguiente: boolean; /** Sin ellos, no hay estrellas (Cajas perdidas). */ requisitos: RequisitosEstrellas | null } | null;
};

export function textoComparacion(puntos: number, amigo: number): string {
  const valores = { puntos: formatearPuntos(amigo) };
  if (puntos > amigo) return tx("amigoBatido", valores);
  if (puntos === amigo) return tx("amigoEmpate", valores);
  return tx("amigoDelante", valores);
}

/** En el fin, «Descargar imagen» ocupa el sitio de «Compartir» (y su foco) cuando compartir no tiene permiso. */
export function ofrecerDescarga(descarga: boolean): void {
  const conFoco = document.activeElement === ui.botonCompartir();
  ui.botonDescargar().hidden = !descarga;
  ui.botonCompartir().hidden = descarga;
  if (descarga && conFoco) ui.botonDescargar().focus();
}

/** Líneas de novedades en el fin: una, para que se lea (sexta versión). */
export const MAX_NOVEDADES = 1;
type Novedades = Pick<DatosFin, "desbloqueo" | "logro" | "cofre" | "objeto" | "logros">;

/** La novedad que más importa: lo que abre o completa el nivel, escenario o tema nuevo (lleva «Usar», y la racha de 7 trae también un logro), logros, cofre y objeto. Las demás se ven en Retos o en la Tienda. */
export function elegirNovedades(datos: Novedades): Novedades {
  const orden = ["logro", "desbloqueo", "logros", "cofre", "objeto"] as const;
  return Object.fromEntries(orden.filter((id) => datos[id]).slice(0, MAX_NOVEDADES).map((id) => [id, datos[id]]));
}

export function pintarFin(datos: DatosFin): void {
  ui.finTitulo().textContent = datos.titulo;
  ui.finPuntos().textContent = datos.enPiezas ? formatearPiezas(datos.puntos) : formatearPuntos(datos.puntos);
  ui.finUnidad().textContent = tx(datos.enPiezas ? "unidadPiezas" : "unidadPuntos", { n: datos.puntos });
  // El escalón va por la cifra final, no por la del recuento.
  ponerEscalon(ui.finNumero(), formatearNumero(datos.puntos));
  contar(ui.finNumero(), datos.puntos);
  ui.finAltura().textContent = formatearAltura(datos.altura);
  // Con récord nuevo, el sello va en lugar de la línea del récord (C12).
  mostrarTexto(ui.finRecord(), datos.record === null || datos.nuevoRecord ? null : tx("record", { n: datos.record }));
  mostrarTexto(ui.finReto(), datos.puntosAmigo === null ? null : textoComparacion(datos.puntos, datos.puntosAmigo));
  ui.finNuevoRecord().hidden = !datos.nuevoRecord;
  ui.finMedalla().hidden = !datos.diario;
  if (datos.diario) {
    pintarMedalla(ui.finMedallaIcono(), datos.diario.medalla);
    ui.finMedallaTexto().textContent = datos.diario.texto;
  }
  const monedas = datos.monedas ?? null;
  ui.finMonedas().hidden = monedas === null;
  ui.juego().dataset.ganadas = String(monedas ?? 0);
  if (monedas !== null) {
    ui.finMonedasTexto().textContent = tx("monedas", { n: monedas });
    contar(ui.finMonedasNumero(), monedas, "+");
  }
  const novedades = elegirNovedades(datos);
  ui.finDesbloqueo().hidden = !novedades.desbloqueo;
  if (novedades.desbloqueo) {
    ui.finDesbloqueoTexto().textContent = novedades.desbloqueo.texto;
    ui.botonEquiparNuevo().dataset.articulo = novedades.desbloqueo.id;
    // «Usar» se oculta al pulsarlo: con otro escenario nuevo en la misma sesión vuelve a salir.
    ui.botonEquiparNuevo().hidden = false;
  }
  mostrarTexto(ui.finLogro(), novedades.logro ?? null);
  mostrarTexto(ui.finCofre(), novedades.cofre ?? null);
  mostrarTexto(ui.finObjeto(), novedades.objeto ?? null);
  mostrarTexto(ui.finLogros(), novedades.logros ?? null);
  const nivel = datos.nivel ?? null;
  ui.finNivel().hidden = !nivel;
  // Para volver: en los niveles, el mapa; en lo demás, el inicio (C12, C13).
  ui.botonMapa().hidden = !nivel || datos.principalMapa === true;
  ui.botonInicio().hidden = !!nivel;
  if (nivel) {
    ui.finObjetivo().textContent = tx(nivel.victoria ? "nivelSuperado" : "nivelSinSuperar", { objetivo: nivel.objetivo });
    // Sin pasar el nivel no se dice lo que pide cada estrella (sexta versión).
    ui.finEstrellas().hidden = !nivel.victoria || !nivel.requisitos;
    if (nivel.requisitos) pintarRequisitos(ui.finEstrellas(), nivel.requisitos, nivel.estrellas);
    // Las estrellas aparecen una a una (con movimiento reducido, todas a la vez).
    ui.finEstrellas().classList.remove("aparecen");
    void ui.finEstrellas().offsetWidth;
    ui.finEstrellas().classList.add("aparecen");
  }
  ui.tarjeta().textContent = datos.tarjeta;
  ui.mensaje().textContent = "";
  // F3, C12: «Compartir» siempre (sin `share`, copia el texto). Nunca a la vez que «Descargar imagen».
  ofrecerDescarga(false);
  ui.botonOtraVez().textContent = datos.principal;
}

/** Duración del recuento de puntos en el fin (Anexo 1, 1.5). */
export const RECUENTO_MS = 800;
const recuentos = new WeakMap<HTMLElement, number>();

/**
 * Recuento de 0 a `puntos` en `RECUENTO_MS`, solo visual (el número exacto
 * está en un texto para lectores y en `data-*` para las pruebas). Con
 * movimiento reducido, directo. Puntos y monedas cuentan a la vez (C2).
 */
function contar(nodo: HTMLElement, puntos: number, prefijo = ""): void {
  const vez = (recuentos.get(nodo) ?? 0) + 1;
  recuentos.set(nodo, vez);
  const directo = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || puntos <= 0;
  if (directo) {
    nodo.textContent = prefijo + formatearNumero(puntos);
    return;
  }
  const desde = performance.now();
  const paso = (ahora: number) => {
    if (vez !== recuentos.get(nodo)) return;
    const t = Math.min(1, (ahora - desde) / RECUENTO_MS);
    nodo.textContent = prefijo + formatearNumero(Math.round(puntos * (1 - (1 - t) ** 3)));
    if (t < 1) requestAnimationFrame(paso);
  };
  nodo.textContent = `${prefijo}0`;
  requestAnimationFrame(paso);
}

/** Copia con el portapapeles y, si no está, con un `textarea` seleccionado. */
export async function copiar(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
  } catch {
    // Sigue con la alternativa.
  }
  const area = document.createElement("textarea");
  area.value = texto;
  area.setAttribute("readonly", "");
  area.className = "fuera-de-vista";
  document.body.append(area);
  area.select();
  let copiado = false;
  try {
    copiado = document.execCommand("copy");
  } catch {
    copiado = false;
  }
  area.remove();
  return copiado;
}
