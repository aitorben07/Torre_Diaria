// Tienda (J1, Anexo I con impacto §5; antes Colección, C3): pestañas Objetos
// (la que se ve al abrir), Piezas, Escenarios, Grúa (ganchos y estelas, sexta
// versión) y Monedas, que solo aparece con
// un proveedor de pagos o de vídeos (R12, K1, K2); en la web no se ve. Con
// pagos, cada precio en monedas lleva su «≈ X,XX €» y, con vídeos, cada objeto
// su «Gratis con vídeo» (uno al día). Cada
// objeto con su dibujo, qué hace, «Tienes N», precio y botón; cada tema o
// escenario, con su muestra dibujada, su ventaja (icono y pocas palabras), su
// estado y un botón. Comprar un tema
// lo pone en uso al momento. Los escenarios no se compran: se desbloquean por
// altura o racha, como algunos temas de piezas (E4, quinta versión). Las
// pestañas responden a Tab y a las flechas (`pestanas.ts`).
// Todo el DOM se crea con `createElement` y `textContent`.
import { CONGELADOR, desbloqueado, ESCENARIOS, equipado, ESTELAS, GANCHOS, loTiene, nombreDe, TEMAS, type Articulo } from "../logica/catalogo.ts";
import { CATALOGO_OBJETOS, estaDesbloqueado, MAX_OBJETO, nombreObjeto, sePuedeComprar, textoObjeto, type Objeto } from "../logica/objetos.ts";
import type { Progreso } from "../logica/progreso.ts";
import { esperaVideoMonedas, HORAS_VIDEO, MONEDAS_VIDEO, objetoVideoDisponible, textoEspera } from "../logica/recompensas.ts";
import { ventajaVisible } from "../logica/ventajas.ts";
import { centimosPorMoneda, productoDisponible, textoEuros, UNIDADES_PACK } from "../logica/tienda.ts";
import type { ProductoPago } from "./pagos.ts";
import { formatearNumero, idiomaActual, tx } from "./idioma.ts";
import { RUTA_CORAZON } from "./iconos.ts";
import { pintarMuestra, pintarMuestraGrua } from "./muestras.ts";
import { iconoVentaja } from "./pantallas.ts";
import { repintarConFoco } from "./foco.ts";
import { conectarPestanas, marcarPestana, type Pestanas } from "./pestanas.ts";
import { escenarioPorId, temaPorId } from "./temas.ts";

export type EstadoArticulo = "equipado" | "tuyo" | "precio" | "bloqueado";

/** Estado de un artículo y, si está bloqueado, cómo se consigue. Lo demás ya lo dice su botón. */
export function estadoArticulo(p: Progreso, a: Articulo): { estado: EstadoArticulo; texto: string } {
  const puesto = equipado(p);
  if (a.tipo !== "escenario" && a.tipo !== "consumible") {
    if (puesto[a.tipo] === a.id) return { estado: "equipado", texto: "" };
    if (loTiene(p, a.id)) return { estado: "tuyo", texto: "" };
    // Los de racha no se compran (E4, quinta versión).
    if (a.tipo === "tema" && a.racha) return { estado: "bloqueado", texto: tx("condicionTemaRacha", { n: a.racha }) };
    if (a.tipo === "tema" && a.caja) return { estado: "bloqueado", texto: tx(a.caja === "todas" ? "condicionTesoro" : "condicionCaja") };
    return { estado: "precio", texto: "" };
  }
  if (a.tipo === "escenario") {
    if (puesto.escenario === a.id) return { estado: "equipado", texto: "" };
    if (desbloqueado(p, a)) return { estado: "tuyo", texto: "" };
    return { estado: "bloqueado", texto: tx("condicionEscenario", { altura: String(a.altura), racha: String(a.racha) }) };
  }
  return { estado: "precio", texto: "" };
}

const SVG = "http://www.w3.org/2000/svg";

/** Moneda dibujada (G11): dos círculos en SVG. */
export function iconoMoneda(): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("moneda");
  for (const [r, clase] of [
    ["9", ""],
    ["5.5", "canto"],
  ] as const) {
    const circulo = document.createElementNS(SVG, "circle");
    circulo.setAttribute("cx", "12");
    circulo.setAttribute("cy", "12");
    circulo.setAttribute("r", r);
    if (clase) circulo.classList.add(clase);
    svg.append(circulo);
  }
  return svg;
}

/** Trazados de cada objeto, con su clase (los colores, en estilos.css). Reloj y cemento, como en la barra. */
const DIBUJOS: Record<Objeto | "congelador", ReadonlyArray<[string, string]>> = {
  reloj: [
    ["marco", "M6 3h12M6 21h12"],
    ["vidrio", "M7.5 3.5c0 4.5 4.5 6 4.5 8.5s-4.5 4-4.5 8.5h9c0-4.5-4.5-6-4.5-8.5s4.5-4 4.5-8.5z"],
    ["arena", "M9.5 19.5c.5-2 2.5-3 2.5-4.5 0 1.5 2 2.5 2.5 4.5z"],
  ],
  cemento: [
    ["saco", "M5 7.5 7 4h10l2 3.5-1 12.5H6z"],
    ["cinta", "M6.2 9h11.6M6.6 16h10.8"],
  ],
  corazon: [["corazon", RUTA_CORAZON]],
  congelador: [
    ["hielo", "M5 5h14v14H5z"],
    ["copo", "M12 7.5v9M8.1 9.75l7.8 4.5M8.1 14.25l7.8-4.5"],
  ],
};

/** Dibujo de un objeto de la tienda, en SVG (sin imágenes, R11). */
export function iconoObjeto(id: Objeto | "congelador"): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  // `objeto-<id>` y no `<id>`: `.congelador` es la casilla de Retos, con su alto y su borde (C3).
  svg.classList.add("muestra", "objeto-dibujo", `objeto-${id}`);
  for (const [clase, d] of DIBUJOS[id]) {
    const ruta = document.createElementNS(SVG, "path");
    ruta.setAttribute("d", d);
    ruta.classList.add(clase);
    svg.append(ruta);
  }
  return svg;
}

function nodo<K extends keyof HTMLElementTagNameMap>(etiqueta: K, clase: string, texto?: string): HTMLElementTagNameMap[K] {
  const el = document.createElement(etiqueta);
  el.className = clase;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

export type AccionesTienda = {
  comprar(id: string): void;
  equipar(id: string): void;
  comprarObjeto(id: Objeto): void;
  /** Vídeo con premio de monedas (K2). */
  verVideoMonedas(): void;
  /** Vídeo con premio de un objeto (K2). */
  verVideoObjeto(id: Objeto): void;
  /** Compra con dinero (K1). */
  pagar(id: ProductoPago["id"]): void;
};

/**
 * Lo que ofrecen los proveedores en este momento: productos de dinero (vacío
 * sin pagos), si hay vídeo con premio y la hora para su política (K2).
 */
export type Ofertas = { productos: readonly ProductoPago[]; video: boolean; ahora: number };

export type Pestana = "objeto" | "tema" | "escenario" | "grua" | "moneda";

/** Pestañas en orden, con el id de su botón. */
const PESTANAS: Pestanas<Pestana> = [
  ["objeto", "pestana-objetos"],
  ["tema", "pestana-piezas"],
  ["escenario", "pestana-escenarios"],
  ["grua", "pestana-grua"],
  ["moneda", "pestana-monedas"],
];

/** ¿Hay algo que enseñar en Monedas? Sin proveedor, la pestaña no existe (R12). */
export function hayMonedas(ofertas: Ofertas): boolean {
  return ofertas.productos.length > 0 || ofertas.video;
}

/** «≈ X,XX €» bajo un precio en monedas, solo con pagos (impacto, J1); sin ellos, nada. */
function equivalente(precio: number, ofertas: Ofertas): HTMLParagraphElement[] {
  const porMoneda = centimosPorMoneda(ofertas.productos);
  return porMoneda === null ? [] : [nodo("p", "equivalente", `≈ ${textoEuros(precio * porMoneda)}`)];
}

/** Botón de comprar con la moneda dibujada y el precio. */
function botonPrecio(nombre: string, precio: number, puede: boolean): HTMLButtonElement {
  const boton = nodo("button", puede ? "principal" : "");
  boton.type = "button";
  boton.append(iconoMoneda(), document.createTextNode(formatearNumero(precio)));
  boton.setAttribute("aria-label", tx("comprarPor", { nombre, n: precio }));
  boton.disabled = !puede;
  return boton;
}

/** Al cambiar de pestaña y al abrir o cerrar, el mensaje de la tienda se borra: no sigue en otra pestaña (C2). */
export function vaciarMensaje(): void {
  const mensaje = document.getElementById("tienda-mensaje")!;
  mensaje.textContent = "";
  mensaje.classList.add("solo-lectores");
}

export class PanelTienda {
  private pestana: Pestana = "objeto";

  constructor(
    private readonly acciones: AccionesTienda,
    private readonly ultimo: () => Progreso,
    private readonly ofertas: () => Ofertas,
  ) {
    conectarPestanas(PESTANAS, (pestana) => this.elegir(pestana));
  }

  /** Al abrir, la pestaña Objetos (impacto, J1: nunca Monedas). */
  abrir(p: Progreso): void {
    this.pestana = "objeto";
    vaciarMensaje();
    this.pintar(p);
  }

  /**
   * ¿Se ve la pestaña Monedas? Solo sus mensajes (vídeo cancelado, pago
   * pendiente) se ven; los de comprar y equipar son solo para lectores de
   * pantalla, porque la tarjeta ya dice «Tienes N» y late (C2).
   */
  get enMonedas(): boolean {
    return this.pestana === "moneda";
  }

  /** La tarjeta del artículo `id` late una vez, como respuesta a la compra (C2). */
  latir(id: string): void {
    const item = document.querySelector<HTMLElement>(`#articulos [data-articulo="${id}"]`);
    if (!item) return;
    item.classList.remove("late");
    // Releer la caja reinicia la animación si ya latía.
    void item.offsetWidth;
    item.classList.add("late");
    item.addEventListener("animationend", () => item.classList.remove("late"), { once: true });
  }

  private elegir(pestana: Pestana): void {
    this.pestana = pestana;
    vaciarMensaje();
    this.pintar(this.ultimo());
  }

  /** Pinta la pestaña elegida con el progreso `p`. El panel tiene que estar visible (las muestras miden su caja). */
  pintar(p: Progreso): void {
    const ofertas = this.ofertas();
    const conMonedas = hayMonedas(ofertas);
    document.getElementById("pestana-monedas")!.hidden = !conMonedas;
    if (this.pestana === "moneda" && !conMonedas) this.pestana = "objeto";
    document.getElementById("tienda-monedas")!.textContent = formatearNumero(p.monedas);
    marcarPestana(PESTANAS, this.pestana);
    const lista = document.getElementById("articulos")!;
    lista.dataset.pestana = this.pestana;
    if (this.pestana === "objeto") {
      repintarConFoco(lista, this.objetos(p, ofertas));
      return;
    }
    if (this.pestana === "moneda") {
      repintarConFoco(lista, this.monedas(p, ofertas));
      return;
    }
    const articulos: readonly Articulo[] = this.pestana === "tema" ? TEMAS : this.pestana === "escenario" ? ESCENARIOS : [...GANCHOS, ...ESTELAS];
    const puesto = equipado(p);
    const muestras: Array<() => void> = [];
    repintarConFoco(
      lista,
      articulos.flatMap((a) => {
        const { estado, texto } = estadoArticulo(p, a);
        const item = nodo("li", `articulo ${estado}`);
        item.dataset.articulo = a.id;
        item.dataset.estadoArticulo = estado;
        const muestra = nodo("canvas", "muestra");
        muestra.setAttribute("aria-hidden", "true");
        const tema = temaPorId(a.tipo === "tema" ? a.id : puesto.tema);
        const escenario = escenarioPorId(a.tipo === "escenario" ? a.id : puesto.escenario);
        muestras.push(() => (a.tipo === "gancho" || a.tipo === "estela" ? pintarMuestraGrua(muestra, a.tipo, a.id, tema, escenario) : pintarMuestra(muestra, tema, escenario)));
        let boton: HTMLButtonElement;
        if (estado === "precio" && "precio" in a) {
          boton = botonPrecio(nombreDe(a, idiomaActual()), a.precio, p.monedas >= a.precio);
          boton.addEventListener("click", () => this.acciones.comprar(a.id));
        } else {
          boton = nodo("button", estado === "equipado" ? "puesto" : "");
          boton.type = "button";
          if (estado === "equipado") {
            boton.textContent = tx("enUso");
            boton.disabled = true;
          } else if (estado === "tuyo") {
            boton.textContent = tx("usar");
            boton.setAttribute("aria-label", tx("usarNombre", { nombre: nombreDe(a, idiomaActual()) }));
            boton.addEventListener("click", () => this.acciones.equipar(a.id));
          } else {
            boton.textContent = tx("bloqueado");
            boton.disabled = true;
          }
        }
        boton.id = `articulo-${a.id}`;
        const euros = estado === "precio" && "precio" in a ? equivalente(a.precio, ofertas) : [];
        const ventaja = ventajaVisible(a.id, idiomaActual());
        const lineaVentaja = nodo("p", "ventaja");
        if (ventaja) lineaVentaja.append(iconoVentaja(ventaja.icono), nodo("span", "", ventaja.texto));
        item.append(muestra, nodo("p", "nombre", nombreDe(a, idiomaActual())), ...(ventaja ? [lineaVentaja] : []), ...(texto ? [nodo("p", "estado", texto)] : []), ...euros, boton);
        // Ganchos y estelas van en la misma pestaña, cada grupo con su título.
        const titulo = a === GANCHOS[0] ? "ganchos" : a === ESTELAS[0] ? "estelas" : null;
        return titulo ? [nodo("li", "grupo", tx(titulo)), item] : [item];
      }),
    );
    for (const pintar of muestras) pintar();
  }

  /** Pestaña Objetos: reloj, cemento y corazón (los bloqueados dicen cuándo llegan) y el congelador de racha. */
  private objetos(p: Progreso, ofertas: Ofertas): HTMLLIElement[] {
    const filas = CATALOGO_OBJETOS.map((o) => {
      const nombre = nombreObjeto(o.id, idiomaActual());
      const abierto = estaDesbloqueado(p, o.id);
      const lleno = p.objetos[o.id] >= MAX_OBJETO;
      const estado = !abierto ? tx("trasPartidas", { n: o.partidas }) : lleno ? tx("tienesMaximo", { n: MAX_OBJETO }) : tx("tienes", { n: p.objetos[o.id] });
      const boton = botonPrecio(nombre, o.precio, sePuedeComprar(p, o.id));
      boton.id = `objeto-comprar-${o.id}`;
      boton.addEventListener("click", () => this.acciones.comprarObjeto(o.id));
      let video: HTMLButtonElement | null = null;
      // Con vídeo: uno gratis al día (K2). Se ofrece en cada objeto que aún cabe.
      if (ofertas.video && objetoVideoDisponible(p, ofertas.ahora, o.id)) {
        video = nodo("button", "video", tx("gratisConVideo"));
        video.type = "button";
        video.id = `objeto-video-${o.id}`;
        video.setAttribute("aria-label", tx("nombreGratisConVideo", { nombre }));
        video.addEventListener("click", () => this.acciones.verVideoObjeto(o.id));
      }
      return this.filaObjeto(o.id, nombre, textoObjeto(o.id, idiomaActual()), estado, p.objetos[o.id], abierto, boton, equivalente(o.precio, ofertas), video);
    });
    const congeladores = p.racha.congeladores;
    const lleno = congeladores >= CONGELADOR.maximo;
    const nombre = nombreDe(CONGELADOR, idiomaActual());
    const boton = botonPrecio(nombre, CONGELADOR.precio, !lleno && p.monedas >= CONGELADOR.precio);
    boton.id = "objeto-comprar-congelador";
    boton.addEventListener("click", () => this.acciones.comprar(CONGELADOR.id));
    const texto = tx("congeladorTexto");
    const estado = lleno ? tx("tienesMaximo", { n: CONGELADOR.maximo }) : tx("tienes", { n: congeladores });
    return [...filas, this.filaObjeto("congelador", nombre, texto, estado, congeladores, true, boton, equivalente(CONGELADOR.precio, ofertas), null)];
  }

  private filaObjeto(
    id: Objeto | "congelador",
    nombre: string,
    texto: string,
    estado: string,
    tienes: number,
    abierto: boolean,
    boton: HTMLButtonElement,
    euros: HTMLParagraphElement[],
    video: HTMLButtonElement | null,
  ): HTMLLIElement {
    const item = nodo("li", `articulo objeto-tienda${abierto ? "" : " bloqueado"}`);
    item.dataset.articulo = id;
    item.dataset.tienes = String(tienes);
    item.append(iconoObjeto(id), nodo("p", "nombre", nombre), nodo("p", "que-hace", texto), nodo("p", "estado", estado), ...euros, boton);
    if (video) item.append(video);
    return item;
  }

  /**
   * Pestaña Monedas (K1, K2): el vídeo de monedas, con su espera si aún no
   * toca, y los productos del proveedor con su precio en euros. El pack solo
   * se ofrece si con él ningún objeto pasa del máximo. Sin imperativos ni
   * ofertas que caducan (impacto, J1 y K1).
   */
  private monedas(p: Progreso, ofertas: Ofertas): HTMLLIElement[] {
    const filas: HTMLLIElement[] = [];
    if (ofertas.video) {
      const espera = esperaVideoMonedas(p, ofertas.ahora);
      const boton = nodo("button", espera === 0 ? "principal" : "", tx("verVideo"));
      boton.type = "button";
      boton.id = "video-monedas";
      boton.disabled = espera > 0;
      boton.setAttribute("aria-label", tx("verVideoPor", { n: MONEDAS_VIDEO }));
      boton.addEventListener("click", () => this.acciones.verVideoMonedas());
      const item = nodo("li", "articulo producto");
      item.dataset.articulo = "video-monedas";
      item.append(nodo("p", "nombre", tx("monedasConVideo", { n: MONEDAS_VIDEO })), nodo("p", "estado", espera === 0 ? tx("unoCada", { horas: String(HORAS_VIDEO) }) : textoEspera(espera, idiomaActual())), boton);
      filas.push(item);
    }
    for (const producto of ofertas.productos) {
      const cabe = productoDisponible(p, producto.id);
      const precio = textoEuros(producto.centimos);
      const boton = nodo("button", "", precio);
      boton.type = "button";
      boton.id = `producto-${producto.id}`;
      boton.disabled = !cabe;
      boton.setAttribute("aria-label", tx("comprarProducto", { nombre: producto.texto, precio }));
      boton.addEventListener("click", () => this.acciones.pagar(producto.id));
      const item = nodo("li", "articulo producto");
      item.dataset.articulo = producto.id;
      const estado = cabe ? "" : tx("packPasaria", { maximo: String(MAX_OBJETO), n: String(UNIDADES_PACK) });
      item.append(nodo("p", "nombre", producto.texto), nodo("p", "estado", estado), boton);
      filas.push(item);
    }
    return filas;
  }
}
