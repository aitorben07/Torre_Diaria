// Pantalla Misiones (séptima versión): las tres de hoy con su cofre, los
// adornos de invierno (en temporada, o si ya se tiene alguno) y los logros,
// plegados. Todo el DOM se crea con `createElement` y `textContent`.
import { LOGROS, logroConseguido, textoLogro } from "../logica/logros.ts";
import { cofreCobrado, cofreDe, estadoMisiones, textoCofre, textoMision, type TipoMision } from "../logica/misiones.ts";
import type { Progreso } from "../logica/progreso.ts";
import { adornoEquipado, condicionAdorno, estadoAdornos, finTemporada, nombreAdorno, temporadaDe } from "../logica/temporada.ts";
import type { Clave } from "../logica/textos/es.ts";
import { dibujoAdorno } from "./adornos.ts";
import { barra, filaMeta, nodo, pintarBloqueo } from "./filas.ts";
import type { IconoMeta } from "./iconos.ts";
import { formatearNumero, idiomaActual, tx } from "./idioma.ts";
import { iconoMeta } from "./pantallas.ts";
import { nombreDia } from "./retos.ts";
import { iconoMoneda, iconoObjeto } from "./tienda.ts";

export type AccionesMisiones = {
  /** Pone un adorno ganado de la temporada, o ninguno con "". */
  ponerAdorno(id: string): void;
};

const porId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

/** Icono y nombre corto de cada misión. */
const MISION: Readonly<Record<TipoMision, Clave>> = {
  piezas: "misionCortaPiezas",
  perfectos: "misionCortaPerfectos",
  partidas: "misionCortaPartidas",
  combo: "misionCortaCombo",
  altura: "misionCortaAltura",
  nivel: "misionCortaNivel",
  reto: "misionCortaReto",
};

/** El icono de cada logro sale del principio de su identificador («piezas-1000»). */
const ICONO_LOGRO: Readonly<Record<string, IconoMeta>> = {
  piezas: "piezas",
  perfectos: "perfectos",
  altura: "altura",
  combo: "combo",
  racha: "racha",
  cofres: "cofre",
  retos: "reto",
  oros: "medalla",
  niveles: "nivel",
  estrellas: "estrella",
};

export class PanelMisiones {
  /** El adorno que se ha tocado; "", el que se lleva o el primero que falta. */
  private adorno = "";

  constructor(
    private readonly acciones: AccionesMisiones,
    private readonly ultimo: () => { progreso: Progreso; hoy: number },
  ) {
    porId("adorno-usar").addEventListener("click", () => {
      const id = porId("adorno-usar").dataset.adorno!;
      this.acciones.ponerAdorno(adornoEquipado(this.ultimo().progreso) === id ? "" : id);
    });
    porId("ver-logros").addEventListener("click", () => {
      this.verLogros(porId("ver-logros").getAttribute("aria-expanded") !== "true");
      porId("ver-logros").scrollIntoView({ block: "nearest" });
    });
  }

  abrir(): void {
    this.adorno = "";
    this.verLogros(false);
    this.pintar();
    porId("misiones").scrollTop = 0;
  }

  private verLogros(abiertos: boolean): void {
    porId("logros").hidden = !abiertos;
    porId("ver-logros").setAttribute("aria-expanded", String(abiertos));
  }

  pintar(): void {
    const { progreso: p, hoy } = this.ultimo();
    this.pintarMisiones(p, hoy);
    this.pintarTemporada(p, hoy);
    this.pintarLogros(p);
  }

  /** Misiones de hoy (E2): lo que se lleva de cada una y, al final, el cofre. */
  private pintarMisiones(p: Progreso, hoy: number): void {
    const abiertas = pintarBloqueo(porId("misiones-bloqueo"), p, "misiones");
    const lista = porId("misiones-lista");
    const cofre = porId("misiones-cofre");
    lista.hidden = !abiertas;
    cofre.hidden = !abiertas;
    if (!abiertas) return;
    lista.replaceChildren(
      ...estadoMisiones(p, hoy).map(({ tipo, meta, hecho, completa }) =>
        filaMeta(
          `${textoMision({ tipo, meta }, idiomaActual())}: ${tx("progresoDe", { n: hecho, total: meta })}`,
          completa,
          iconoMeta(tipo),
          nodo("span", "nombre", tx(MISION[tipo])),
          ...barra(hecho, meta),
        ),
      ),
    );
    const cobrado = cofreCobrado(p, hoy);
    const premio = cofreDe(p, hoy);
    cofre.classList.toggle("cobrado", cobrado);
    const dibujo = nodo("span", "premio-cofre", ...(cobrado ? [] : [iconoMoneda(), formatearNumero(premio.monedas), ...(premio.objeto ? [iconoObjeto(premio.objeto)] : [])]));
    dibujo.setAttribute("aria-hidden", "true");
    cofre.replaceChildren(
      iconoMeta("cofre"),
      nodo("span", "solo-lectores", cobrado ? tx("cofreConseguido") : tx("cofrePremio", { cofre: textoCofre(premio, idiomaActual()) })),
      dibujo,
    );
  }

  /** La temporada (5.2): los ocho adornos y, del elegido, cómo se gana con lo que se lleva o el botón para ponerlo. */
  private pintarTemporada(p: Progreso, hoy: number): void {
    const activa = temporadaDe(hoy) !== null;
    const estados = estadoAdornos(p, hoy);
    // Fuera de temporada, solo si hay alguno que poner o quitar.
    porId("temporada").hidden = !activa && !estados.some((a) => a.ganado);
    porId("temporada-texto").textContent = activa ? tx("adornosHasta", { fecha: nombreDia(finTemporada(hoy)) }) : tx("vuelveEnDiciembre");
    const puesto = adornoEquipado(p);
    const elegido = estados.find((a) => a.id === (this.adorno || puesto)) ?? estados.find((a) => !a.ganado) ?? estados[0]!;
    porId("temporada-cuenta").textContent = `${estados.filter((a) => a.ganado).length}/${estados.length}`;
    const lista = porId("adornos");
    // Los botones se crean una vez, para no perder el foco al tocarlos.
    if (lista.childElementCount === 0) {
      lista.append(
        ...estados.map(({ id }) => {
          const boton = nodo("button", "adorno", dibujoAdorno(id));
          boton.type = "button";
          boton.dataset.adorno = id;
          boton.addEventListener("click", () => {
            this.adorno = id;
            this.pintar();
          });
          return nodo("li", "", boton);
        }),
      );
    }
    for (const [i, boton] of [...lista.querySelectorAll<HTMLButtonElement>(".adorno")].entries()) {
      const a = estados[i]!;
      boton.classList.toggle("ganado", a.ganado);
      boton.classList.toggle("puesto", a.id === puesto);
      boton.setAttribute("aria-pressed", String(a.id === elegido.id));
      const estado = a.id === puesto ? tx("enUso") : a.ganado ? tx("conseguido") : tx("progresoDe", { n: a.lleva, total: a.meta });
      boton.setAttribute("aria-label", `${nombreAdorno(a, idiomaActual())}: ${condicionAdorno(a, idiomaActual())}. ${estado}`);
    }
    const nombre = nombreAdorno(elegido, idiomaActual());
    porId("adorno-texto").textContent = elegido.ganado ? nombre : condicionAdorno(elegido, idiomaActual());
    const progreso = porId("adorno-progreso");
    progreso.hidden = elegido.ganado || !activa;
    progreso.replaceChildren(...barra(elegido.lleva, elegido.meta));
    const usar = porId("adorno-usar");
    usar.hidden = !elegido.ganado;
    usar.dataset.adorno = elegido.id;
    usar.textContent = tx(elegido.id === puesto ? "quitar" : "usar");
    usar.setAttribute("aria-label", tx(elegido.id === puesto ? "quitarNombre" : "usarNombre", { nombre }));
  }

  /** Logros (E4): icono, barra y premio; los conseguidos, marcados. */
  private pintarLogros(p: Progreso): void {
    porId("logros-cuenta").textContent = `${LOGROS.filter((logro) => logroConseguido(p, logro)).length}/${LOGROS.length}`;
    porId("logros").replaceChildren(
      ...LOGROS.map((logro) => {
        const conseguido = logroConseguido(p, logro);
        const texto = textoLogro(logro, idiomaActual());
        const lleva = Math.min(logro.meta, logro.valor(p));
        const premio = logro.monedas > 0 ? tx("masMonedas", { n: logro.monedas }) : tx("logroInsignia");
        const fila = filaMeta(
          `${texto}: ${conseguido ? tx("conseguido") : tx("progresoDe", { n: lleva, total: logro.meta })}. ${premio}`,
          conseguido,
          iconoMeta(ICONO_LOGRO[logro.id.split("-")[0]!]!),
          nodo("span", "nombre", texto),
          ...(conseguido ? [] : barra(lleva, logro.meta)),
          logro.monedas > 0 ? nodo("span", "premio-logro", iconoMoneda(), formatearNumero(logro.monedas)) : nodo("span", "premio-logro", iconoMeta("medalla")),
        );
        fila.dataset.logro = logro.id;
        return fila;
      }),
    );
  }
}
