// Pantalla Retos (D2), sin pestañas (séptima versión): lo que se juega cada día
// (la racha, el reto de hoy, la regla de la semana y el reto experto) y, con el
// botón de la racha, sus congeladores, el camino de los hitos y el calendario
// del mes (lunes primero). Las misiones, los adornos y los logros, en Misiones. Al
// tocar un día jugado sale su ficha, que prepara la imagen al pintarse para
// compartirla sin esperas (F3), como la de hoy en su pestaña. Desde la cuarta
// versión (C21) solo se juega el de hoy: los pasados se ven y se comparten.
// El reto de hoy lleva la cuenta atrás hasta el siguiente, al minuto.
// Todo el DOM se crea con `createElement` y `textContent`.
import { CONGELADOR, HITOS_RACHA, nombreDe } from "../logica/catalogo.ts";
import { cuadriculaMes, estadoDia, MAX_CONGELADORES, medallaDe, mesVisible, rachaDeHoy, textoCuentaAtras } from "../logica/diarios.ts";
import { mecanicaDe, medallaExperto } from "../logica/experto.ts";
import type { Progreso } from "../logica/progreso.ts";
import { estadoSemana, NOMBRE_REGLA, PREMIO_SEMANA, type ReglaSemana } from "../logica/semana.ts";
import { fechaDeDia } from "../logica/semilla.ts";
import { formatearAltura, formatearNumero, formatearPiezas, formatearPuntos, idiomaActual, tx } from "./idioma.ts";
import { barra, nodo, pintarBloqueo } from "./filas.ts";
import { repintarConFoco } from "./foco.ts";
import { iconoMoneda } from "./tienda.ts";
import { puedeCompartirArchivos } from "./compartir.ts";
import { iconoSimbolo, iconoVentaja, nombreMedalla, pintarMedalla } from "./pantallas.ts";
import { COLORES, temaPorId } from "./temas.ts";

/** Los doce meses en el idioma de la página («enero»… o «January»…). */
export function meses(): string[] {
  return tx("meses").split(",");
}

/** «20 de noviembre» (o «November 20») del día `dia` del reto. */
export function nombreDia(dia: number): string {
  const fecha = fechaDeDia(dia);
  return tx("fechaDia", { dia: String(Number(fecha.slice(8, 10))), mes: meses()[Number(fecha.slice(5, 7)) - 1] ?? "" });
}

export type AccionesRetos = {
  jugar(dia: number): void;
  repetir(dia: number): void;
  /** El reto experto de hoy y su repetición (E3, quinta versión). */
  jugarExperto(dia: number): void;
  repetirExperto(dia: number): void;
  /** La regla de la semana (sexta versión): siempre abierta. */
  jugarSemana(): void;
  compartir(dia: number): Promise<string>;
  /** Prepara la imagen del día jugado (al pintarlo). */
  preparar(dia: number): void;
  descargar(dia: number): Promise<string>;
  comprarCongelador(): void;
  /** Mira si ha cambiado el día (medianoche UTC) y lo actualiza; `true` si ha cambiado (C21). */
  revisarDia(): boolean;
};

const porId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const SVG = "http://www.w3.org/2000/svg";

/** Los símbolos de cada regla de la semana. */
const SIMBOLO_REGLA: Readonly<Record<ReglaSemana, () => SVGSVGElement[]>> = {
  viento: () => [iconoSimbolo("viento")],
  hielo: () => [iconoSimbolo("hielo")],
  plataforma: () => [iconoSimbolo("plataforma")],
  deprisa: () => [iconoVentaja("velocidad")],
  vientoHielo: () => [iconoSimbolo("viento"), iconoSimbolo("hielo")],
  vida: () => [iconoVentaja("vida")],
};

/** Dibujo de lo que da un hito de la racha: el escenario, o una torre pequeña con los colores del tema. */
function dibujoHito(id: string): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 48 48");
  svg.setAttribute("aria-hidden", "true");
  const formas: ReadonlyArray<readonly [string, string]> =
    id === "ciudad"
      ? [
          [COLORES.naranja, "M4 44V22h11v22z"],
          [COLORES.violeta, "M15 44V9h16v35z"],
          [COLORES.turquesa, "M31 44V18h13v26z"],
          [COLORES.estrella, "M19.5 14.5h7v5h-7zM19.5 24.5h7v5h-7zM34.5 23.5h6v5h-6zM7 27h5v5H7z"],
        ]
      : id === "nubes"
        ? [
            [COLORES.amarillo, "M30 5a10 10 0 1 0 .01 0z"],
            [COLORES.papel, "M13 41a8.5 8.5 0 0 1-1-16.9A12.5 12.5 0 0 1 35 21a10 10 0 0 1 1 20z"],
          ]
        : id === "glaciar"
          ? [
              [COLORES.tarde, "M20 44 33 16l12 28z"],
              [COLORES.tarde, "M3 44 18 5l16 39z"],
              [COLORES.papel, "M18 5l7 17-4-3-3 5-3-5-4 4z"],
            ]
          : [
              [temaPorId(id).piezas[0]!, "M5 31h38v13H5z"],
              [temaPorId(id).piezas[3]!, "M10 18h25v13H10z"],
              [temaPorId(id).piezas[2]!, "M17 5h19v13H17z"],
            ];
  for (const [color, d] of formas) {
    const ruta = document.createElementNS(SVG, "path");
    ruta.setAttribute("d", d);
    ruta.setAttribute("fill", color);
    svg.append(ruta);
  }
  return svg;
}

export class PanelRetos {
  /** Lo de hoy, o la racha con sus hitos y el calendario. */
  private vista: "hoy" | "racha" = "hoy";
  /** 0: el mes de hoy; -1: el anterior. */
  private desplazamiento = 0;
  /** El día jugado que se ha tocado en el calendario; 0, ninguno. */
  private elegido = 0;
  /** Temporizador de la cuenta atrás, mientras el panel está abierto (C21). */
  private reloj: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly acciones: AccionesRetos,
    private readonly ultimo: () => { progreso: Progreso; hoy: number },
  ) {
    porId("ver-racha").addEventListener("click", () => this.ver(this.vista === "hoy" ? "racha" : "hoy"));
    porId("experto-jugar").addEventListener("click", () => this.conDiaAlDia(() => this.acciones.jugarExperto(this.ultimo().hoy)));
    porId("experto-repetir").addEventListener("click", () => this.conDiaAlDia(() => this.acciones.repetirExperto(this.ultimo().hoy)));
    porId("semana-jugar").addEventListener("click", () => this.conDiaAlDia(() => this.acciones.jugarSemana()));
    porId("mes-anterior").addEventListener("click", () => this.moverMes(-1));
    porId("mes-siguiente").addEventListener("click", () => this.moverMes(1));
    porId("hoy-jugar").addEventListener("click", () => this.conDiaAlDia(() => this.acciones.jugar(this.ultimo().hoy)));
    porId("hoy-repetir").addEventListener("click", () => this.conDiaAlDia(() => this.acciones.repetir(this.ultimo().hoy)));
    for (const [caja, dia] of [["hoy", () => this.ultimo().hoy], ["ficha", () => this.elegido]] as const) {
      porId(`${caja}-compartir`).addEventListener("click", async () => {
        porId(`${caja}-mensaje`).textContent = await this.acciones.compartir(dia());
      });
      porId(`${caja}-descargar`).addEventListener("click", async () => {
        porId(`${caja}-mensaje`).textContent = await this.acciones.descargar(dia());
      });
    }
    porId("comprar-congelador").addEventListener("click", () => this.acciones.comprarCongelador());
  }

  /** Al abrir: lo de hoy, el mes de hoy sin ningún día elegido, y la cuenta atrás al minuto mientras siga abierto. */
  abrir(): void {
    this.vista = "hoy";
    this.volverAHoy();
    if (this.reloj === null) this.reloj = setInterval(() => this.alMinuto(), 60_000);
  }

  /** Al mes de hoy, sin ningún día elegido ni cambiar de vista. */
  private volverAHoy(): void {
    this.desplazamiento = 0;
    this.elegido = 0;
    porId("hoy-mensaje").textContent = "";
    porId("ficha-mensaje").textContent = "";
    this.pintar();
  }

  private ver(vista: "hoy" | "racha"): void {
    this.vista = vista;
    this.volverAHoy();
    porId("retos").scrollTop = 0;
  }

  /**
   * Cada minuto con Retos abierto: si ha cambiado el día, se repinta con el
   * de hoy; si no, solo la cuenta atrás. Al cerrarse el panel, se para.
   */
  private alMinuto(): void {
    if (porId("retos").hidden) {
      clearInterval(this.reloj!);
      this.reloj = null;
      return;
    }
    if (this.acciones.revisarDia()) this.volverAHoy();
    else this.pintarCuenta();
  }

  /** Los botones de jugar: si el día cambió con el panel pintado, se repinta con hoy en lugar de jugar el de ayer (C21). */
  private conDiaAlDia(jugar: () => void): void {
    if (this.acciones.revisarDia()) this.volverAHoy();
    else jugar();
  }

  private moverMes(paso: number): void {
    this.desplazamiento = Math.min(0, this.desplazamiento + paso);
    this.elegido = 0;
    this.pintar();
  }

  pintar(): void {
    const { progreso: p, hoy } = this.ultimo();
    porId("retos-panel").dataset.vista = this.vista;
    const ver = porId("ver-racha");
    ver.textContent = tx(this.vista === "racha" ? "volver" : "calendario");
    ver.setAttribute("aria-expanded", String(this.vista === "racha"));
    for (const parte of document.querySelectorAll<HTMLElement>("#retos-panel > [data-de]")) parte.hidden = !parte.dataset.de!.split(" ").includes(this.vista);
    this.pintarRacha(p, hoy);
    this.pintarHitos(p);
    this.pintarHoy(p, hoy);
    this.pintarSemana(p, hoy);
    this.pintarExperto(p, hoy);
    const mes = mesVisible(hoy, this.desplazamiento);
    this.desplazamiento = Math.min(0, this.desplazamiento);
    porId("mes-nombre").textContent = `${meses()[mes.mes - 1]} ${mes.anio}`;
    // La cabecera de la semana, lunes primero: «L M X J V S D» o «M T W T F S S».
    const letras = tx("semana").split(",");
    for (const [i, letra] of [...document.querySelectorAll("#retos .semana span")].entries()) letra.textContent = letras[i] ?? "";
    porId<HTMLButtonElement>("mes-anterior").disabled = mes.primero;
    porId<HTMLButtonElement>("mes-siguiente").disabled = mes.ultimo;
    const calendario = porId("calendario");
    repintarConFoco(
      calendario,
      cuadriculaMes(mes.anio, mes.mes).map((casilla) => {
        if (!casilla || casilla.dia < 1) {
          const hueco = document.createElement("span");
          hueco.className = "hueco";
          if (casilla) hueco.textContent = String(casilla.diaDelMes);
          return hueco;
        }
        const { dia } = casilla;
        const estado = estadoDia(p, dia, hoy);
        const boton = document.createElement("button");
        boton.type = "button";
        boton.id = `dia-${dia}`;
        boton.className = `dia ${estado}${dia === hoy ? " hoy" : ""}${dia === this.elegido ? " elegido" : ""}`;
        boton.dataset.estadoDia = estado;
        // Solo se eligen los días ya jugados (C21): el de hoy se juega en su ficha y los pasados, ya no.
        boton.disabled = !p.diarios[dia];
        const numero = document.createElement("span");
        numero.textContent = String(casilla.diaDelMes);
        boton.append(numero);
        const jugado = p.diarios[dia];
        let etiqueta = tx("etiquetaDia", { fecha: nombreDia(dia), dia: String(dia) });
        if (jugado) {
          const medalla = medallaDe(jugado);
          const icono = document.createElement("span");
          pintarMedalla(icono, medalla);
          icono.setAttribute("aria-hidden", "true");
          boton.append(icono);
          etiqueta += `: ${medalla ? nombreMedalla(medalla).toLowerCase() : tx("jugado")}${jugado.enSuDia ? "" : `, ${tx("atrasado")}`}`;
        } else if (estado === "sinJugar") {
          etiqueta += `: ${tx(dia === hoy ? "sinJugar" : "diaNoJugado")}`;
        }
        boton.setAttribute("aria-label", etiqueta);
        boton.setAttribute("aria-pressed", String(dia === this.elegido));
        boton.addEventListener("click", () => {
          this.elegido = dia;
          porId("ficha-mensaje").textContent = "";
          this.pintar();
          // La ficha va debajo del calendario: que se vea.
          porId("ficha").scrollIntoView({ block: "nearest" });
        });
        return boton;
      }),
    );
    this.pintarFicha(p);
  }

  /** La regla de la semana: sus símbolos, la barra hasta la meta con su premio y, ya cobrado, la mejor marca. */
  private pintarSemana(p: Progreso, hoy: number): void {
    const { regla, meta, marca, premiada } = estadoSemana(p, hoy);
    porId("semana-regla").replaceChildren(...SIMBOLO_REGLA[regla](), nodo("span", "solo-lectores", tx(NOMBRE_REGLA[regla])));
    const progreso = porId("semana-progreso");
    progreso.classList.toggle("hecha", premiada);
    const [relleno, lleva] = barra(premiada ? meta : Math.min(marca, meta), meta);
    if (premiada) lleva.textContent = formatearNumero(marca);
    const visible = nodo("span", "meta-visible", relleno, lleva);
    visible.setAttribute("aria-hidden", "true");
    porId("semana-premio").replaceChildren(iconoMoneda(), formatearNumero(PREMIO_SEMANA));
    porId("semana-premio").hidden = premiada;
    const mejor = tx("marcaSemana", { puntos: formatearPuntos(marca) });
    const falta = tx("metaSemana", { puntos: formatearPuntos(meta), monedas: tx("monedas", { n: PREMIO_SEMANA }) });
    progreso.replaceChildren(nodo("span", "solo-lectores", premiada ? `${mejor}. ${tx("conseguido")}` : `${mejor}. ${falta}`), visible);
  }

  /** Reto experto de hoy (E3): los símbolos de su mecánica o, ya jugado, su medalla. */
  private pintarExperto(p: Progreso, hoy: number): void {
    const abierto = pintarBloqueo(porId("experto-bloqueo"), p, "experto");
    const jugado = p.v5.experto[hoy];
    porId("experto").classList.toggle("cerrado", !abierto);
    porId("experto-estado").hidden = !abierto || !jugado;
    porId("experto-mecanica").hidden = !abierto || !!jugado;
    porId("experto-jugar").hidden = !abierto || !!jugado;
    porId("experto-repetir").hidden = !abierto || !jugado;
    if (!abierto) return;
    if (jugado) {
      pintarMedalla(porId("experto-medalla"), medallaExperto(hoy, jugado));
      porId("experto-texto").textContent = formatearNumero(jugado.puntos);
    }
    const mecanica = mecanicaDe(hoy);
    porId("experto-mecanica").replaceChildren(
      ...(mecanica === "plataforma" ? [] : [iconoSimbolo("viento"), nodo("span", "solo-lectores", tx("conViento"))]),
      ...(mecanica === "viento" ? [] : [iconoSimbolo("plataforma"), nodo("span", "solo-lectores", tx("plataformaMovil"))]),
    );
  }

  /** El camino de la racha: lo que da cada hito, los conseguidos con la mejor racha y el siguiente. */
  private pintarHitos(p: Progreso): void {
    const siguiente = HITOS_RACHA.find((h) => p.racha.mejor < h.dias);
    porId("hitos").replaceChildren(
      ...HITOS_RACHA.map((hito) => {
        const conseguido = p.racha.mejor >= hito.dias;
        const nombre = nombreDe(hito.articulo, idiomaActual());
        const visible = nodo("span", "hito-dibujo", dibujoHito(hito.articulo.id), nodo("span", "dias", String(hito.dias)), nodo("span", "nombre", nombre));
        visible.setAttribute("aria-hidden", "true");
        const fila = nodo("li", `hito${conseguido ? " conseguido" : hito === siguiente ? " siguiente" : ""}`, nodo("span", "solo-lectores", tx(conseguido ? "hitoConseguido" : "hitoRacha", { nombre, n: hito.dias })), visible);
        fila.dataset.hito = String(hito.dias);
        return fila;
      }),
    );
  }

  private pintarRacha(p: Progreso, hoy: number): void {
    const racha = rachaDeHoy(p, hoy);
    porId("racha-actual").textContent = String(racha);
    porId("racha-unidad").textContent = tx("diasDeRacha", { n: racha });
    const congeladores = p.racha.congeladores;
    const caja = porId("congeladores");
    caja.setAttribute("aria-label", tx("congeladores", { n: congeladores }));
    [...caja.children].forEach((hueco, i) => hueco.classList.toggle("lleno", i < congeladores));
    const comprar = porId<HTMLButtonElement>("comprar-congelador");
    comprar.replaceChildren(document.createTextNode(`${tx("congeladorCorto")} `), iconoMoneda(), document.createTextNode(formatearNumero(CONGELADOR.precio)));
    comprar.setAttribute("aria-label", tx("comprarCongelador", { n: CONGELADOR.precio }));
    comprar.disabled = congeladores >= MAX_CONGELADORES || p.monedas < CONGELADOR.precio;
  }

  /** El reto de hoy: «Jugar» o, ya jugado, su medalla y sus puntos, para repetirlo y compartirlo. */
  private pintarHoy(p: Progreso, hoy: number): void {
    const jugado = p.diarios[hoy];
    porId("hoy-titulo").textContent = tx("retoHoyN", { dia: String(hoy) });
    porId("hoy-resultado").hidden = !jugado;
    porId("hoy-jugar").hidden = !!jugado;
    porId("hoy-repetir").hidden = !jugado;
    porId("hoy-compartir").hidden = !jugado;
    // Con archivos en `share`, «Compartir» ya lleva la imagen; si no, se ofrece descargarla.
    porId("hoy-descargar").hidden = !jugado || puedeCompartirArchivos();
    this.pintarCuenta();
    if (!jugado) return;
    pintarMedalla(porId("hoy-medalla"), medallaDe(jugado));
    porId("hoy-texto").textContent = jugado.reglas === 1 ? formatearPiezas(jugado.piezas) : formatearPuntos(jugado.puntos);
    if (this.vista === "hoy") this.acciones.preparar(hoy);
  }

  /** La ficha del día elegido en el calendario: solo sale al tocar uno. */
  private pintarFicha(p: Progreso): void {
    const dia = this.elegido;
    const jugado = p.diarios[dia];
    const visible = this.vista === "racha" && !!jugado;
    porId("ficha").hidden = !visible;
    if (!visible) return;
    porId("ficha-titulo").textContent = tx("retoN", { dia: String(dia), fecha: nombreDia(dia) });
    const metal = medallaDe(jugado);
    pintarMedalla(porId("ficha-medalla"), metal);
    const marca = jugado.reglas === 1 ? formatearPiezas(jugado.piezas) : formatearPuntos(jugado.puntos);
    porId("ficha-texto").textContent = `${metal ? `${nombreMedalla(metal)} · ` : ""}${marca} · ${formatearAltura(jugado.altura)}${jugado.enSuDia ? "" : ` · ${tx("atrasado")}`}`;
    porId("ficha-descargar").hidden = puedeCompartirArchivos();
    this.acciones.preparar(dia);
  }

  /** Cuenta atrás hasta el reto siguiente (C21): el reloj dibujado y el tiempo. */
  private pintarCuenta(): void {
    const tiempo = textoCuentaAtras(Date.now(), idiomaActual());
    const visible = nodo("span", "", tiempo);
    visible.setAttribute("aria-hidden", "true");
    porId("hoy-cuenta").replaceChildren(nodo("span", "solo-lectores", tx("nuevoRetoEn", { tiempo })), visible);
  }
}
