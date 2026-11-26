// Pantalla Retos (D2): racha, mejor racha y congeladores arriba, con el botón
// de comprar congelador y el siguiente desbloqueo por racha; el calendario del
// mes (lunes primero) con el estado de cada día; y la ficha del día elegido,
// que prepara la imagen del día al pintarse para compartirla sin esperas (F3).
// Desde la cuarta versión (C21) solo se juega el de hoy: los días pasados sin
// jugar no se pueden elegir y los jugados solo se ven y se comparten. La ficha
// de hoy lleva la cuenta atrás hasta el reto siguiente, al minuto.
// Todo el DOM se crea con `createElement` y `textContent`.
import { CONGELADOR, desbloqueoPorRacha } from "../logica/catalogo.ts";
import { cuadriculaMes, estadoDia, MAX_CONGELADORES, medallaDe, mesVisible, rachaDeHoy, textoCuentaAtras } from "../logica/diarios.ts";
import type { Progreso } from "../logica/progreso.ts";
import { fechaDeDia } from "../logica/semilla.ts";
import { formatearAltura, formatearNumero, formatearPiezas, formatearPuntos, idiomaActual, tx } from "./idioma.ts";
import { iconoMoneda } from "./tienda.ts";
import { puedeCompartirArchivos } from "./compartir.ts";
import { nombreMedalla, pintarDesbloqueo, pintarMedalla } from "./pantallas.ts";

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
  compartir(dia: number): Promise<string>;
  /** Prepara la imagen del día jugado (al pintar su ficha). */
  preparar(dia: number): void;
  descargar(dia: number): Promise<string>;
  comprarCongelador(): void;
  /** Mira si ha cambiado el día (medianoche UTC) y lo actualiza; `true` si ha cambiado (C21). */
  revisarDia(): boolean;
};

const porId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export class PanelRetos {
  /** 0: el mes de hoy; -1: el anterior. */
  private desplazamiento = 0;
  private elegido = 0;
  /** Temporizador de la cuenta atrás, mientras el panel está abierto (C21). */
  private reloj: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly acciones: AccionesRetos,
    private readonly ultimo: () => { progreso: Progreso; hoy: number },
  ) {
    porId("mes-anterior").addEventListener("click", () => this.moverMes(-1));
    porId("mes-siguiente").addEventListener("click", () => this.moverMes(1));
    porId("ficha-jugar").addEventListener("click", () => this.jugarElegido());
    porId("ficha-repetir").addEventListener("click", () => this.repetirElegido());
    porId("ficha-compartir").addEventListener("click", async () => {
      porId("ficha-mensaje").textContent = await this.acciones.compartir(this.elegido);
    });
    porId("ficha-descargar").addEventListener("click", async () => {
      porId("ficha-mensaje").textContent = await this.acciones.descargar(this.elegido);
    });
    porId("comprar-congelador").addEventListener("click", () => this.acciones.comprarCongelador());
  }

  /** Al abrir: el mes de hoy con hoy elegido, y la cuenta atrás al minuto mientras siga abierto. */
  abrir(): void {
    this.desplazamiento = 0;
    this.elegido = this.ultimo().hoy;
    this.pintar();
    if (this.reloj === null) this.reloj = setInterval(() => this.alMinuto(), 60_000);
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
    if (this.acciones.revisarDia()) this.abrir();
    else this.pintarCuenta(this.ultimo().hoy);
  }

  /** «Jugar» de la ficha: si el día cambió con la ficha pintada, se repinta con hoy en lugar de jugar el de ayer (C21). */
  private jugarElegido(): void {
    if (this.acciones.revisarDia()) {
      this.abrir();
      return;
    }
    this.acciones.jugar(this.elegido);
  }

  /** «Jugar otra vez (no cuenta)»: con la misma guarda que «Jugar», para no pedir tras medianoche la repetición de ayer. */
  private repetirElegido(): void {
    if (this.acciones.revisarDia()) {
      this.abrir();
      return;
    }
    this.acciones.repetir(this.elegido);
  }

  private moverMes(paso: number): void {
    this.desplazamiento = Math.min(0, this.desplazamiento + paso);
    this.pintar();
  }

  pintar(): void {
    const { progreso: p, hoy } = this.ultimo();
    this.pintarRacha(p, hoy);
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
