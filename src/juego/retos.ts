// Pantalla Retos (D2), con tres pestañas desde la quinta versión (E1): Hoy (racha,
// reto, misiones y reto experto), Calendario y Logros. Racha, mejor racha y congeladores arriba, con el botón
// de comprar congelador y el siguiente desbloqueo por racha; el calendario del
// mes (lunes primero) con el estado de cada día; y la ficha del día elegido,
// que prepara la imagen del día al pintarse para compartirla sin esperas (F3).
// Desde la cuarta versión (C21) solo se juega el de hoy: los días pasados sin
// jugar no se pueden elegir y los jugados solo se ven y se comparten. La ficha
// de hoy lleva la cuenta atrás hasta el reto siguiente, al minuto.
// Todo el DOM se crea con `createElement` y `textContent`.
import { CONGELADOR, desbloqueoPorRacha } from "../logica/catalogo.ts";
import { cuadriculaMes, estadoDia, MAX_CONGELADORES, medallaDe, mesVisible, rachaDeHoy, textoCuentaAtras } from "../logica/diarios.ts";
import { mecanicaDe, medallaExperto } from "../logica/experto.ts";
import { condicionFuncion, funcionAbierta, nombreFuncion, type Funcion } from "../logica/funciones.ts";
import { LOGROS, logroConseguido, textoLogro } from "../logica/logros.ts";
import { cofreDe, contadoresDe, estadoMisiones, textoCofre, textoMision } from "../logica/misiones.ts";
import type { Progreso } from "../logica/progreso.ts";
import { fechaDeDia } from "../logica/semilla.ts";
import { formatearAltura, formatearNumero, formatearPiezas, formatearPuntos, idiomaActual, mayuscula, tx } from "./idioma.ts";
import { iconoMoneda } from "./tienda.ts";
import { puedeCompartirArchivos } from "./compartir.ts";
import { iconoCandado, nombreMedalla, pintarDesbloqueo, pintarMedalla } from "./pantallas.ts";
import { conectarPestanas, marcarPestana, type Pestanas } from "./pestanas.ts";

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
  compartir(dia: number): Promise<string>;
  /** Prepara la imagen del día jugado (al pintar su ficha). */
  preparar(dia: number): void;
  descargar(dia: number): Promise<string>;
  comprarCongelador(): void;
  /** Mira si ha cambiado el día (medianoche UTC) y lo actualiza; `true` si ha cambiado (C21). */
  revisarDia(): boolean;
};

const porId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

/** Fila de una misión o de un logro: casilla, texto (con su premio debajo) y lo que se lleva. */
function filaMeta(texto: string, cuanto: string, hecha: boolean, premio: string | null = null): HTMLLIElement {
  const fila = document.createElement("li");
  fila.className = `meta-fila${hecha ? " hecha" : ""}`;
  const casilla = document.createElement("span");
  casilla.className = "casilla";
  casilla.setAttribute("aria-hidden", "true");
  const nombre = document.createElement("span");
  nombre.className = "nombre";
  nombre.textContent = texto;
  if (premio !== null) {
    const debajo = document.createElement("span");
    debajo.className = "suave";
    debajo.textContent = premio;
    nombre.append(document.createElement("br"), debajo);
  }
  const lleva = document.createElement("span");
  lleva.className = "lleva";
  lleva.textContent = cuanto;
  fila.append(casilla, nombre, lleva);
  return fila;
}

export type PestanaRetos = "hoy" | "calendario" | "logros";
const PESTANAS: Pestanas<PestanaRetos> = [
  ["hoy", "pestana-hoy"],
  ["calendario", "pestana-calendario"],
  ["logros", "pestana-logros"],
];

export class PanelRetos {
  private pestana: PestanaRetos = "hoy";
  /** 0: el mes de hoy; -1: el anterior. */
  private desplazamiento = 0;
  private elegido = 0;
  /** Temporizador de la cuenta atrás, mientras el panel está abierto (C21). */
  private reloj: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly acciones: AccionesRetos,
    private readonly ultimo: () => { progreso: Progreso; hoy: number },
  ) {
    conectarPestanas(PESTANAS, (pestana) => this.elegirPestana(pestana));
    porId("experto-jugar").addEventListener("click", () => this.conDiaAlDia(() => this.acciones.jugarExperto(this.ultimo().hoy)));
    porId("experto-repetir").addEventListener("click", () => this.conDiaAlDia(() => this.acciones.repetirExperto(this.ultimo().hoy)));
    porId("mes-anterior").addEventListener("click", () => this.moverMes(-1));
    porId("mes-siguiente").addEventListener("click", () => this.moverMes(1));
    porId("ficha-jugar").addEventListener("click", () => this.conDiaAlDia(() => this.acciones.jugar(this.elegido)));
    porId("ficha-repetir").addEventListener("click", () => this.conDiaAlDia(() => this.acciones.repetir(this.elegido)));
    porId("ficha-compartir").addEventListener("click", async () => {
      porId("ficha-mensaje").textContent = await this.acciones.compartir(this.elegido);
    });
    porId("ficha-descargar").addEventListener("click", async () => {
      porId("ficha-mensaje").textContent = await this.acciones.descargar(this.elegido);
    });
    porId("comprar-congelador").addEventListener("click", () => this.acciones.comprarCongelador());
  }

  /** Al abrir: la pestaña Hoy, el mes de hoy con hoy elegido, y la cuenta atrás al minuto mientras siga abierto. */
  abrir(): void {
    this.pestana = "hoy";
    this.volverAHoy();
    if (this.reloj === null) this.reloj = setInterval(() => this.alMinuto(), 60_000);
  }

  /** Hoy elegido y su mes, sin cambiar de pestaña. */
  private volverAHoy(): void {
    this.desplazamiento = 0;
    this.elegido = this.ultimo().hoy;
    porId("ficha-mensaje").textContent = "";
    this.pintar();
  }

  private elegirPestana(pestana: PestanaRetos): void {
    this.pestana = pestana;
    // Hoy siempre enseña el de hoy, aunque en el calendario se mirase otro día.
    if (pestana === "hoy") this.volverAHoy();
    else this.pintar();
    porId("retos").scrollTop = 0;
  }

  /**
   * Cada minuto con Retos abierto: si ha cambiado el día, se repinta con hoy
   * elegido; si no, solo la cuenta atrás. Al cerrarse el panel, se para.
   */
  private alMinuto(): void {
    if (porId("retos").hidden) {
      clearInterval(this.reloj!);
      this.reloj = null;
      return;
    }
    if (this.acciones.revisarDia()) this.volverAHoy();
    else this.pintarCuenta(this.ultimo().hoy);
  }

  /** Los botones de jugar: si el día cambió con la ficha pintada, se repinta con hoy en lugar de jugar el de ayer (C21). */
  private conDiaAlDia(jugar: () => void): void {
    if (this.acciones.revisarDia()) this.volverAHoy();
    else jugar();
  }

  private moverMes(paso: number): void {
    this.desplazamiento = Math.min(0, this.desplazamiento + paso);
    this.pintar();
  }

  pintar(): void {
    const { progreso: p, hoy } = this.ultimo();
    // Hoy enseña siempre el de hoy, también si el día ha cambiado con la página oculta.
    if (this.pestana === "hoy") this.elegido = hoy;
    marcarPestana(PESTANAS, this.pestana);
    porId("retos-panel").dataset.pestana = this.pestana;
    for (const parte of document.querySelectorAll<HTMLElement>("#retos-panel > [data-de]")) parte.hidden = !parte.dataset.de!.split(" ").includes(this.pestana);
    this.pintarRacha(p, hoy);
    this.pintarMisiones(p, hoy);
    this.pintarExperto(p, hoy);
    this.pintarLogros(p);
    const mes = mesVisible(hoy, this.desplazamiento);
    this.desplazamiento = Math.min(0, this.desplazamiento);
    porId("mes-nombre").textContent = `${meses()[mes.mes - 1]} ${mes.anio}`;
    // La cabecera de la semana, lunes primero: «L M X J V S D» o «M T W T F S S».
    const letras = tx("semana").split(",");
    for (const [i, letra] of [...document.querySelectorAll("#retos .semana span")].entries()) letra.textContent = letras[i] ?? "";
    porId<HTMLButtonElement>("mes-anterior").disabled = mes.primero;
    porId<HTMLButtonElement>("mes-siguiente").disabled = mes.ultimo;
    const calendario = porId("calendario");
    calendario.replaceChildren(
      ...cuadriculaMes(mes.anio, mes.mes).map((casilla) => {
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
        // Solo se eligen hoy y los días ya jugados (C21): los pasados sin jugar ya no se juegan.
        boton.disabled = estado === "futuro" || (estado === "sinJugar" && dia !== hoy);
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
          // La ficha va encima del calendario: que se vea el día elegido.
          porId("ficha").scrollIntoView({ block: "nearest" });
        });
        return boton;
      }),
    );
    this.pintarFicha(p, hoy);
  }

  /** Lo cerrado, con candado y «Completa el nivel 25» (E1). Devuelve si está abierto. */
  private pintarBloqueo(id: string, p: Progreso, funcion: Funcion): boolean {
    const abierta = funcionAbierta(p, funcion);
    const nodo = porId(id);
    nodo.hidden = abierta;
    nodo.replaceChildren(iconoCandado(), document.createTextNode(mayuscula(condicionFuncion(funcion, idiomaActual()))));
    return abierta;
  }

  /** Misiones de hoy (E2): lo que se lleva de cada una y el cofre. */
  private pintarMisiones(p: Progreso, hoy: number): void {
    const abiertas = this.pintarBloqueo("misiones-bloqueo", p, "misiones");
    const lista = porId("misiones-lista");
    const cofre = porId("misiones-cofre");
    lista.hidden = !abiertas;
    cofre.hidden = !abiertas;
    if (!abiertas) return;
    lista.replaceChildren(
      ...estadoMisiones(p, hoy).map((mision) => {
        const cuanto = mision.completa ? tx("misionHecha") : tx("progresoDe", { n: mision.hecho, total: mision.meta });
        return filaMeta(textoMision(mision, idiomaActual()), cuanto, mision.completa);
      }),
    );
    cofre.textContent = contadoresDe(p, hoy).cofre ? tx("cofreConseguido") : tx("cofrePremio", { cofre: textoCofre(cofreDe(p, hoy), idiomaActual()) });
  }

  /** Reto experto de hoy (E3): su mecánica y, ya jugado, su medalla. */
  private pintarExperto(p: Progreso, hoy: number): void {
    const abierto = this.pintarBloqueo("experto-bloqueo", p, "experto");
    porId("experto-titulo").textContent = abierto ? tx("expertoN", { dia: String(hoy) }) : nombreFuncion("experto", idiomaActual());
    const jugado = p.v5.experto[hoy];
    porId("experto-estado").hidden = !abierto;
    porId("experto-mecanica").hidden = !abierto;
    porId("experto-jugar").hidden = !abierto || !!jugado;
    porId("experto-repetir").hidden = !abierto || !jugado;
    if (!abierto) return;
    const medalla = porId("experto-medalla");
    medalla.hidden = !jugado;
    let texto = tx("expertoSinJugar");
    if (jugado) {
      const metal = medallaExperto(hoy, jugado);
      pintarMedalla(medalla, metal);
      texto = `${metal ? `${nombreMedalla(metal)} · ` : ""}${formatearPuntos(jugado.puntos)} · ${formatearAltura(jugado.altura)}`;
    }
    porId("experto-texto").textContent = texto;
    const mecanica = mecanicaDe(hoy);
    porId("experto-mecanica").textContent = [...(mecanica === "plataforma" ? [] : [tx("conViento")]), ...(mecanica === "viento" ? [] : [tx("plataformaMovil")])].join(" · ");
  }

  /** Logros (E4): los conseguidos y lo que se lleva de los demás, con su premio. */
  private pintarLogros(p: Progreso): void {
    porId("logros").replaceChildren(
      ...LOGROS.map((logro) => {
        const conseguido = logroConseguido(p, logro);
        const premio = logro.monedas > 0 ? tx("masMonedas", { n: logro.monedas }) : tx("logroInsignia");
        const cuanto = conseguido ? tx("conseguido") : tx("progresoDe", { n: Math.min(logro.meta, logro.valor(p)), total: logro.meta });
        const fila = filaMeta(textoLogro(logro, idiomaActual()), cuanto, conseguido, premio);
        fila.dataset.logro = logro.id;
        return fila;
      }),
    );
  }

  private pintarRacha(p: Progreso, hoy: number): void {
    const racha = rachaDeHoy(p, hoy);
    porId("racha-actual").textContent = String(racha);
    porId("racha-unidad").textContent = tx("diasDeRacha", { n: racha });
    porId("racha-mejor").textContent = tx("mejorRacha", { n: p.racha.mejor });
    const congeladores = p.racha.congeladores;
    const caja = porId("congeladores");
    caja.setAttribute("aria-label", tx("congeladores", { n: congeladores }));
    [...caja.children].forEach((hueco, i) => hueco.classList.toggle("lleno", i < congeladores));
    const comprar = porId<HTMLButtonElement>("comprar-congelador");
    comprar.replaceChildren(document.createTextNode(`${tx("congeladorCorto")} `), iconoMoneda(), document.createTextNode(formatearNumero(CONGELADOR.precio)));
    comprar.setAttribute("aria-label", tx("comprarCongelador", { n: CONGELADOR.precio }));
    comprar.disabled = congeladores >= MAX_CONGELADORES || p.monedas < CONGELADOR.precio;
    pintarDesbloqueo(porId("racha-siguiente"), desbloqueoPorRacha(p, idiomaActual()));
  }

  private pintarFicha(p: Progreso, hoy: number): void {
    const dia = this.elegido;
    const jugado = p.diarios[dia];
    porId("ficha-titulo").textContent = dia === hoy ? tx("retoHoyN", { dia: String(dia) }) : tx("retoN", { dia: String(dia), fecha: nombreDia(dia) });
    const medalla = porId("ficha-medalla");
    medalla.hidden = !jugado;
    let texto: string;
    if (jugado) {
      const metal = medallaDe(jugado);
      pintarMedalla(medalla, metal);
      const marca = jugado.reglas === 1 ? formatearPiezas(jugado.piezas) : formatearPuntos(jugado.puntos);
      texto = `${metal ? `${nombreMedalla(metal)} · ` : ""}${marca} · ${formatearAltura(jugado.altura)}${jugado.enSuDia ? "" : ` · ${tx("atrasado")}`}`;
    } else {
      texto = tx(dia === hoy ? "sinJugarSuma" : "diaNoJugado");
    }
    porId("ficha-texto").textContent = texto;
    const jugar = porId<HTMLButtonElement>("ficha-jugar");
    // Solo se juega (y se repite) el de hoy (C20).
    jugar.hidden = !!jugado || dia !== hoy;
    jugar.textContent = tx("jugarRetoHoy");
    porId("ficha-compartir").hidden = !jugado;
    // Con archivos en `share`, «Compartir» ya lleva la imagen; si no, se ofrece descargarla.
    porId("ficha-descargar").hidden = !jugado || puedeCompartirArchivos();
    porId("ficha-repetir").hidden = !jugado || dia !== hoy;
    this.pintarCuenta(hoy);
    if (jugado) this.acciones.preparar(dia);
  }

  /** Cuenta atrás hasta el reto siguiente, solo en la ficha de hoy (C21). */
  private pintarCuenta(hoy: number): void {
    const cuenta = porId("ficha-cuenta");
    const deHoy = this.elegido === hoy;
    cuenta.hidden = !deHoy;
    cuenta.textContent = deHoy ? tx("nuevoRetoEn", { tiempo: textoCuentaAtras(Date.now(), idiomaActual()) }) : "";
  }
}
