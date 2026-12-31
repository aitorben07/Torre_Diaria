// Pantalla Niveles (F1, Anexo D): el mapa ocupa la columna y se lee de abajo
// arriba: un camino en zigzag con los niveles como pegatinas (número, estrellas
// o candado), en un tramo por mundo (D3, quinta versión). Solo están los mundos
// abiertos; encima, si queda alguno, la puerta del siguiente: un banco de nubes
// con su candado y las estrellas que pide (sexta versión). En los márgenes,
// «Volver», el mundo que se ve y las estrellas (sin monedas, C14). Al abrir
// queda centrado el último disponible.
// Un nivel solo se empieza desde su ventana (C13): tocarlo la abre (objetivo,
// requisitos de las estrellas si ya se pasó, «Jugar» y «Cerrar»). Todo el DOM se crea con
// `createElement` y `textContent`; las posiciones van en clases, no en
// atributos `style` (G6).
import { FUNCIONES, funcionAbierta, nombreFuncion } from "../logica/funciones.ts";
import type { Clave } from "../logica/idioma.ts";
import { derrotasSeguidas, ESTRELLAS_POR_NIVEL, estrellasGuardadas, mundoAbierto, MUNDOS, NIVELES, nivelDisponible, nivelPasado, nivelPorNumero, opcionesDeNivel, textoObjetivo, totalEstrellas, ultimoDisponible, type Mundo, type Nivel } from "../logica/niveles.ts";
import { PERDIDAS, perdidaAbierta, rescatada } from "../logica/perdidas.ts";
import type { Progreso } from "../logica/progreso.ts";
import { nombreDe } from "../logica/catalogo.ts";
import type { NombreEscena } from "./escenas.ts";
import { formatearPuntos, idiomaActual, tx } from "./idioma.ts";
import { iconoSimbolo } from "./pantallas.ts";
import { temaPorId } from "./temas.ts";

const SVG = "http://www.w3.org/2000/svg";
/** Estrella de cinco puntas en un `viewBox` de 24 (G11: nunca un carácter). */
export const RUTA_ESTRELLA = "M12 2.6l2.8 5.9 6.5.8-4.8 4.5 1.2 6.4L12 17l-5.7 3.2 1.2-6.4-4.8-4.5 6.5-.8z";
const RUTA_CANDADO = "M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9.5h-13z";
/** Columna de cada nivel en el zigzag, en % del ancho: centro, derecha, centro, izquierda… */
export const COLUMNAS = [50, 76, 50, 24] as const;
/** Alto de cada fila del mapa en unidades del `viewBox` del sendero. */
const FILA = 10;
/** Alto de cada fila, en rem: el de `.fila` en estilos.css. */
const ALTO_FILA = 6.5;
/** Masas distintas del primer plano que tiene cada mundo. */
const MASAS = 3;

export function iconoEstrella(llena: boolean): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("estrella", llena ? "llena" : "vacia");
  const ruta = document.createElementNS(SVG, "path");
  ruta.setAttribute("d", RUTA_ESTRELLA);
  svg.append(ruta);
  return svg;
}

/** Tres estrellas dibujadas, `estrellas` de ellas llenas, con su texto para lectores. */
export function pintarEstrellas(caja: HTMLElement, estrellas: number): void {
  caja.replaceChildren(...Array.from({ length: ESTRELLAS_POR_NIVEL }, (_, i) => iconoEstrella(i < estrellas)));
  caja.setAttribute("aria-label", tx("estrellasDe3", { n: estrellas }));
  caja.dataset.estrellas = String(estrellas);
}

/** Lo que pide cada estrella y con cuántas se cuenta. */
export type RequisitosEstrellas = Pick<Nivel, "estrellasPor" | "p1" | "p2" | "p3">;

/**
 * Los requisitos de las estrellas de un nivel (sexta versión), una fila por
 * cada una: 1, 2 o 3 estrellas dibujadas, lo que piden («850 puntos» o «En 12
 * piezas») y una marca si ya están. Igual en la ventana del nivel y en el fin.
 */
export function pintarRequisitos(lista: HTMLElement, { estrellasPor, p1, p2, p3 }: RequisitosEstrellas, estrellas: number): void {
  lista.dataset.estrellas = String(estrellas);
  lista.replaceChildren(
    ...[p1, p2, p3].map((umbral, i) => {
      const conseguida = i < estrellas;
      const fila = document.createElement("li");
      fila.className = `requisito${conseguida ? " conseguido" : ""}`;
      const dibujo = document.createElement("span");
      dibujo.className = "estrellas";
      dibujo.append(...Array.from({ length: i + 1 }, () => iconoEstrella(conseguida)));
      const pide = document.createElement("span");
      pide.className = "pide";
      pide.textContent = estrellasPor === "piezas" ? tx("enPiezas", { n: umbral }) : formatearPuntos(umbral);
      const entero = document.createElement("span");
      entero.className = "solo-lectores";
      entero.textContent = `${tx("estrellas", { n: i + 1 })}: ${pide.textContent}${conseguida ? `. ${tx("conseguido")}` : ""}`;
      for (const visible of [dibujo, pide]) visible.setAttribute("aria-hidden", "true");
      fila.append(entero, dibujo, pide);
      return fila;
    }),
  );
}

/**
 * Sendero del mapa: curvas entre los centros de las fichas, de abajo arriba,
 * en un `viewBox` de 100 de ancho y `FILA` de alto por nivel. Con `hasta`, solo
 * el tramo del muelle a la ficha `hasta` (el camino ya abierto). Con `sigue`,
 * pasa de la última y se mete en las nubes de la puerta.
 */
export function rutaSendero(niveles: number, hasta: number = niveles, sigue = false): string {
  const punto = (i: number) => ({ x: COLUMNAS[i % COLUMNAS.length]!, y: (niveles - i - 0.5) * FILA });
  let d = "";
  for (let i = 0; i < Math.min(niveles, hasta) + (sigue ? 1 : 0); i++) {
    const { x, y } = punto(i);
    if (i === 0) {
      d += `M${x} ${y + FILA / 2}L${x} ${y}`;
      continue;
    }
    const antes = punto(i - 1);
    d += `C${antes.x} ${antes.y - FILA / 2} ${x} ${y + FILA / 2} ${x} ${y}`;
  }
  return d;
}

export type AccionesNiveles = {
  jugar(nivel: number): void;
  /** Una Caja perdida, de 1 a 8. */
  jugarPerdida(caja: number): void;
  /** Los mundos abiertos que se acaban de ver: se apuntan para no volver a apartar sus nubes. */
  verMundos(mundos: Mundo[]): void;
  /** Enseña una escena; al acabar, `seguir`. */
  verHistoria(escena: NombreEscena): void;
  precargarHistoria(escena: NombreEscena): void;
};

const porId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

/** Colores de las pegatinas ya superadas, por turno: el camino hecho se ve variado, como una hoja de pegatinas. */
const TINTAS_HECHO = 4;

/**
 * Lo que el mapa sabe de cada mundo: su nombre, el mismo que el de su
 * escenario, y lo que dice su puerta cerrada a los lectores. Un mundo nuevo se
 * añade aquí, con sus dibujos (`DibujosMapa.astro`), su alto y sus colores
 * (`.mapa-tramo` en estilos.css).
 */
const EN_EL_MAPA: Readonly<Record<Mundo, { nombre: Clave; puerta: Clave | null }>> = {
  puerto: { nombre: "escenarioPuerto", puerta: null },
  ciudad: { nombre: "escenarioCiudad", puerta: "puertaCiudad" },
  nubes: { nombre: "escenarioNubes", puerta: "puertaNubes" },
  glaciar: { nombre: "escenarioGlaciar", puerta: "puertaGlaciar" },
};

/** La apertura de un mundo, en ms: la subida al candado, la cuenta de las estrellas, el candado y las nubes que se apartan, y la bajada por sus niveles. */
const SUBIDA_MS = 1200;
const CUENTA_MS = 1000;
const NUBES_MS = 1200;
const BAJADA_MS = 2600;

export class PanelNiveles {
  /** Lo que hace «Jugar» en la ventana abierta (o en la última que se abrió). */
  private alJugar = () => {};
  /** Nivel junto a la Caja perdida recién jugada: al volver, el mapa se abre por ahí. */
  private junto = 0;
  /** Los mundos que están pintados en el fondo, de abajo arriba. */
  private pintados: Mundo[] = [];
  /** Lo que se está moviendo solo (la apertura de un mundo): se corta con un toque. */
  private marcha: { cortada: boolean; despertar: () => void } | null = null;
  /** Cuenta las veces que se abre el mapa: lo que quedara a medias de otra vez no sigue. */
  private turno = 0;
  /** Lo que sigue al volver de una escena. */
  private trasEscena: (() => void) | null = null;

  constructor(
    private readonly acciones: AccionesNiveles,
    private readonly progreso: () => Progreso,
  ) {
    porId("ficha-nivel-jugar").addEventListener("click", () => {
      this.cerrarVentana();
      this.alJugar();
    });
    porId("ventana-nivel-cerrar").addEventListener("click", () => this.cerrarVentana());
    // Tocar fuera del papel (en el fondo oscurecido) también la cierra.
    const ventana = this.ventana();
    ventana.addEventListener("click", (evento) => {
      if (evento.target === ventana) this.cerrarVentana();
    });
    // El camino es una cinta de papel con borde de tinta (su doble impresión azul la pone el CSS); el tramo abierto lleva puntos encima.
    porId("mapa-sendero").replaceChildren(
      ...["borde", "cinta", "hecho"].map((clase) => {
        const ruta = document.createElementNS(SVG, "path");
        ruta.classList.add(clase);
        return ruta;
      }),
    );
    porId("mapa").addEventListener("scroll", () => this.pintarMundo(), { passive: true });
    // Mientras se abre un mundo, el primer toque solo lleva al final; «Volver» vuelve.
    const cortar = (evento: Event) => {
      if ((evento.target as Element).closest("#cerrar-niveles") || !this.saltar()) return;
      evento.preventDefault();
      evento.stopPropagation();
    };
    for (const tipo of ["click", "wheel"]) porId("niveles").addEventListener(tipo, cortar, { capture: true });
    // Arrastrar con el dedo: el mapa se deja llevar.
    porId("mapa").addEventListener("touchmove", () => void this.saltar(), { passive: true });
    porId("mapa-continuara").addEventListener("click", () => {
      this.contar("final", () => {
        porId("mapa").scrollTop = 0;
        porId("mapa-continuara").focus({ preventScroll: true });
      });
    });
  }

  /** El título dice el mundo que ocupa el centro del mapa (D3). Con `data-t`, el cambio de idioma lo traduce solo. */
  private pintarMundo(): void {
    const caja = porId("mapa").getBoundingClientRect();
    const centro = caja.top + caja.height / 2;
    const tramos = this.pintados.map((id) => ({ id, caja: document.querySelector(`.mapa-tramo.${id}`)!.getBoundingClientRect() }));
    // De abajo arriba. Por debajo del Puerto solo está su dibujo: sigue siendo el Puerto; sobre el último, la puerta: sigue siendo ese.
    const { id } = tramos.find((tramo) => tramo.caja.top <= centro) ?? tramos.at(-1)!;
    const titulo = porId("niveles-mundo");
    porId("niveles").dataset.mundo = id;
    if (titulo.dataset.t === EN_EL_MAPA[id].nombre) return;
    titulo.dataset.t = EN_EL_MAPA[id].nombre;
    titulo.textContent = tx(EN_EL_MAPA[id].nombre);
  }

  private ventana(): HTMLDialogElement {
    return porId<HTMLDialogElement>("ventana-nivel");
  }

  ventanaAbierta(): boolean {
    return this.ventana().open;
  }

  /** Cierra la ventana del nivel; el foco vuelve a su pegatina (lo hace el propio `<dialog>`). */
  cerrarVentana(): void {
    if (this.ventanaAbierta()) this.ventana().close();
  }

  /**
   * Al abrir (con el panel ya visible): el último nivel disponible, centrado en
   * el mapa. Con `nivel` («Siguiente nivel» en el fin, C13), ese, con su ventana
   * abierta. Si hay un mundo por estrenar, antes se ve cómo se abre.
   */
  abrir(nivel?: number): void {
    this.cerrarVentana();
    this.trasEscena = null;
    this.turno++;
    this.saltar();
    this.pintar();
    const p = this.progreso();
    const elegido = nivel !== undefined && nivelDisponible(p, nivel) ? nivel : this.junto || ultimoDisponible(p);
    this.junto = 0;
    const acabar = () => {
      this.centrar(elegido);
      if (nivel === elegido) this.abrirVentana(elegido);
    };
    const nuevos = this.pintados.filter((id) => mundoDe(id).estrellas > 0 && !p.v6.mundos.includes(id));
    const ultimo = nuevos.at(-1);
    const estrena = ultimo && !nivelPasado(p, mundoDe(ultimo).desde) ? ultimo : null;
    // El que se estrena se apunta cuando se ha visto entero: si se deja a medias, sale otra vez.
    const vistos = nuevos.filter((id) => id !== estrena);
    if (vistos.length > 0) this.acciones.verMundos(vistos);
    this.centrar(elegido);
    if (estrena) void this.estrenar(estrena, acabar);
    else if (nivelPasado(p, NIVELES.length) && p.v7.escenas.includes("puerto") && !p.v7.escenas.includes("final")) this.contar("final", acabar);
    else acabar();
  }

  /** Vuelve del mapa a la escena y, al acabar, a lo que tocaba. */
  seguir(): void {
    const tras = this.trasEscena;
    this.trasEscena = null;
    this.pintar();
    tras?.();
  }

  private contar(escena: NombreEscena, tras: () => void): void {
    this.trasEscena = tras;
    this.acciones.verHistoria(escena);
  }

  /** Corta lo que se esté moviendo solo y va a su final. `false` si no había nada. */
  saltar(): boolean {
    if (!this.marcha) return false;
    this.marcha.cortada = true;
    this.marcha.despertar();
    return true;
  }

  /** Se ha jugado otra cosa: el mapa se abre por el último nivel, y no por la última caja. */
  olvidarCaja(): void {
    this.junto = 0;
  }

  /** Lo que hay que desplazar el mapa para que el nivel quede en el centro. */
  private sitioDe(numero: number): number {
    const mapa = porId("mapa");
    const caja = mapa.getBoundingClientRect();
    const ficha = porId(`nivel-${numero}`).getBoundingClientRect();
    return Math.min(mapa.scrollHeight - mapa.clientHeight, Math.max(0, mapa.scrollTop + ficha.top + ficha.height / 2 - (caja.top + caja.height / 2)));
  }

  private centrar(numero: number): void {
    porId("mapa").scrollTop = this.sitioDe(numero);
    this.pintarMundo();
  }

  /**
   * Un mundo que se abre (séptima versión), una sola vez: el camino sube hasta
   * su puerta, se cuentan las estrellas, se abre el candado, las nubes se
   * apartan, se ve su escena y el camino baja por sus niveles hasta el primero.
   * Con movimiento reducido, solo la escena.
   */
  private async estrenar(mundo: Mundo, acabar: () => void): Promise<void> {
    const { desde, hasta, estrellas } = mundoDe(mundo);
    const turno = this.turno;
    const sigue = () => turno === this.turno && !porId("niveles").hidden;
    const escena = this.progreso().v7.escenas.includes(mundo) ? null : mundo;
    if (escena) this.acciones.precargarHistoria(escena);
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!quieto) {
      const nubes = document.createElement("div");
      nubes.className = "apertura";
      nubes.setAttribute("aria-hidden", "true");
      const cartel = porId("mapa-puerta").querySelector("p.cartel")!.cloneNode(true) as HTMLElement;
      cartel.hidden = false;
      const cuenta = cartel.querySelector("span")!;
      cuenta.removeAttribute("id");
      cuenta.textContent = `0/${estrellas}`;
      nubes.append(bancoDeNubes(), bancoDeNubes(), cartel);
      porId(`nivel-${desde}`).parentElement!.append(nubes);
      porId("mapa-camino").dataset.estrena = mundo;
      this.centrar(desde - 1);
      await this.mover(async (espera) => {
        await espera(SUBIDA_MS, this.recorrido(this.sitioDe(desde)));
        await espera(CUENTA_MS, (u) => {
          cuenta.textContent = `${Math.round(estrellas * Math.min(1, u * 1.25))}/${estrellas}`;
        });
        nubes.classList.add("abre");
        await espera(NUBES_MS);
      });
      nubes.remove();
      delete porId("mapa-camino").dataset.estrena;
    }
    // Si entretanto se ha cerrado el mapa, nada más.
    if (!sigue()) return;
    const bajar = () => {
      this.acciones.verMundos([mundo]);
      if (quieto) return acabar();
      this.centrar(hasta);
      void this.mover((espera) => espera(BAJADA_MS, this.recorrido(this.sitioDe(desde)))).then(() => {
        if (sigue()) acabar();
      });
    };
    if (escena) this.contar(escena, bajar);
    else bajar();
  }

  /** Mueve el mapa desde donde está hasta `fin`, arrancando y frenando con suavidad. */
  private recorrido(fin: number): (u: number) => void {
    const mapa = porId("mapa");
    const inicio = mapa.scrollTop;
    return (u) => {
      mapa.scrollTop = inicio + (fin - inicio) * u * u * (3 - 2 * u);
    };
  }

  /** Ejecuta `pasos`, que se pueden cortar con `saltar`: cada espera llama a `pinta` con lo avanzado, de 0 a 1. */
  private async mover(pasos: (espera: (ms: number, pinta?: (u: number) => void) => Promise<void>) => Promise<void>): Promise<void> {
    const marcha = { cortada: false, despertar: () => {} };
    this.marcha = marcha;
    porId("niveles").dataset.marcha = "";
    await pasos(
      (ms, pinta) =>
        new Promise((listo) => {
          const desde = performance.now();
          let pedido = 0;
          const fin = () => {
            cancelAnimationFrame(pedido);
            listo();
          };
          marcha.despertar = fin;
          const vuelta = () => {
            const u = Math.min(1, (performance.now() - desde) / ms);
            pinta?.(u);
            if (u >= 1) fin();
            else pedido = requestAnimationFrame(vuelta);
          };
          if (marcha.cortada) listo();
          else vuelta();
        }),
    );
    if (this.marcha !== marcha) return;
    this.marcha = null;
    delete porId("niveles").dataset.marcha;
  }

  /**
   * El fondo, de atrás adelante: un tramo por mundo abierto, de arriba abajo,
   * con su cielo, su silueta lejana y su nombre; y encima las masas del primer
   * plano y las nubes de las fronteras. Solo se rehace si se abre otro mundo.
   */
  private pintarFondo(abiertos: Mundo[]): void {
    if (abiertos.join() !== this.pintados.join()) this.montarFondo(abiertos);
    for (const id of abiertos) document.querySelector(`.mapa-tramo.${id} .nombre-tramo`)!.setAttribute("aria-label", tx("verHistoria", { mundo: tx(EN_EL_MAPA[id].nombre) }));
  }

  private montarFondo(abiertos: Mundo[]): void {
    this.pintados = abiertos;
    porId("mapa-fondo").replaceChildren(
      ...abiertos.map((id) => {
        const tramo = document.createElement("div");
        tramo.className = `mapa-tramo ${id}`;
        tramo.dataset.mundo = id;
        const nombre = this.botonHistoria(id);
        const lejos = document.createElementNS(SVG, "svg");
        lejos.classList.add("lejos");
        lejos.append(nodoSvg("rect", { width: "4000", height: "104rem", fill: `url(#lejos-${id})` }));
        tramo.append(lejos, nombre);
        return tramo;
      }).reverse(),
      primerPlano(abiertos),
    );
  }

  /** El nombre del mundo, donde empieza su tramo: tocarlo vuelve a contar su historia. */
  private botonHistoria(id: Mundo): HTMLButtonElement {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "nombre-tramo";
    const texto = document.createElement("span");
    // Con `data-t`, el cambio de idioma lo traduce solo.
    texto.dataset.t = EN_EL_MAPA[id].nombre;
    texto.textContent = tx(EN_EL_MAPA[id].nombre);
    boton.append(texto);
    boton.addEventListener("click", () => {
      const altura = porId("mapa").scrollTop;
      this.contar(id, () => {
        porId("mapa").scrollTop = altura;
        document.querySelector<HTMLElement>(`.mapa-tramo.${id} .nombre-tramo`)?.focus({ preventScroll: true });
      });
    });
    return boton;
  }

  /** La puerta del primer mundo cerrado, encima de todo. Con todos abiertos, las nubes dicen que la historia sigue. */
  private pintarPuerta(p: Progreso, cerrado: (typeof MUNDOS)[number] | undefined): void {
    const puerta = porId("mapa-puerta");
    const [continuara, cartel] = puerta.querySelectorAll<HTMLElement>(".cartel");
    continuara!.hidden = cerrado !== undefined;
    cartel!.hidden = cerrado === undefined;
    const clave = cerrado && EN_EL_MAPA[cerrado.id].puerta;
    puerta.dataset.mundo = cerrado?.id ?? "";
    if (!cerrado || !clave) {
      // Con el final ya visto, las nubes lo cuentan otra vez.
      const visto = p.v7.escenas.includes("final");
      puerta.classList.remove("completa");
      puerta.removeAttribute("role");
      puerta.removeAttribute("aria-label");
      (continuara as HTMLButtonElement).disabled = !visto;
      if (visto) continuara!.setAttribute("aria-label", tx("verFinal"));
      else continuara!.removeAttribute("aria-label");
      return;
    }
    puerta.setAttribute("role", "img");
    const estrellas = totalEstrellas(p);
    // Con las estrellas ya reunidas, solo falta llegar.
    puerta.classList.toggle("completa", estrellas >= cerrado.estrellas);
    puerta.setAttribute("aria-label", tx(clave, { n: estrellas, total: cerrado.estrellas }));
    porId("mapa-puerta-estrellas").textContent = `${estrellas}/${cerrado.estrellas}`;
  }

  pintar(): void {
    const p = this.progreso();
    // Hasta el primero cerrado: lo que haya detrás de su puerta no se ve.
    const cerrado = MUNDOS.find(({ id, desde }) => !mundoAbierto(p, id) || !(nivelDisponible(p, desde) || p.v6.mundos.includes(id)));
    const abiertos = MUNDOS.slice(0, cerrado ? MUNDOS.indexOf(cerrado) : MUNDOS.length);
    const niveles = NIVELES.slice(0, abiertos.at(-1)!.hasta);
    this.pintarFondo(abiertos.map(({ id }) => id));
    this.pintarPuerta(p, cerrado);
    porId("niveles-estrellas").textContent = String(totalEstrellas(p));
    porId("niveles-estrellas-total").textContent = `/${niveles.length * ESTRELLAS_POR_NIVEL}`;
    const ultimo = ultimoDisponible(p);
    porId("mapa-niveles").replaceChildren(
      ...niveles.map((nivel) => {
        const estrellas = estrellasGuardadas(p, nivel.numero);
        const pasado = nivelPasado(p, nivel.numero);
        const abierto = nivelDisponible(p, nivel.numero);
        const fila = document.createElement("li");
        fila.className = `fila x${(nivel.numero - 1) % COLUMNAS.length}`;
        const boton = document.createElement("button");
        boton.type = "button";
        boton.id = `nivel-${nivel.numero}`;
        const estado = !abierto ? "bloqueado" : pasado ? `hecho t${(nivel.numero - 1) % TINTAS_HECHO}` : "actual";
        boton.className = `nivel-boton ${estado}${nivel.jefe ? " jefe" : ""}`;
        boton.dataset.estrellas = String(estrellas);
        boton.disabled = !abierto;
        if (abierto) boton.setAttribute("aria-haspopup", "dialog");
        const etiqueta = !abierto ? tx("bloqueado").toLowerCase() : pasado ? tx("estrellas", { n: estrellas }) : tx("sinCompletar");
        boton.setAttribute("aria-label", tx(nivel.jefe ? "nivelJefeEtiqueta" : "nivelEtiqueta", { nivel: String(nivel.numero), estado: etiqueta }));
        const numero = document.createElement("span");
        numero.className = "numero";
        numero.textContent = String(nivel.numero);
        boton.append(numero);
        if (!abierto) boton.append(candado());
        if (nivel.jefe) boton.append(corona());
        boton.addEventListener("click", () => this.abrirVentana(nivel.numero));
        fila.append(boton);
        if (abierto) {
          const caja = document.createElement("span");
          caja.className = "estrellas";
          pintarEstrellas(caja, estrellas);
          fila.append(caja);
        }
        // Lo que abre completar este nivel (D3), hasta que se completa.
        const funcion = FUNCIONES.find((f) => f.nivel === nivel.numero);
        if (funcion && !funcionAbierta(p, funcion.id)) {
          const desbloquea = document.createElement("span");
          desbloquea.className = "desbloquea";
          desbloquea.textContent = tx("desbloqueaFuncion", { nombre: nombreFuncion(funcion.id, idiomaActual()) });
          fila.append(desbloquea);
        }
        const caja = PERDIDAS.find((c) => c.junto === nivel.numero);
        if (caja) {
          // El ramal, debajo de la pegatina de la que sale.
          fila.prepend(ramal(perdidaAbierta(p, caja)));
          fila.append(this.perdida(p, caja));
        }
        // «Estás aquí»: la pieza con ojos espera sobre el último nivel disponible.
        if (nivel.numero === ultimo) {
          fila.classList.add("aqui");
          fila.append(avatar());
        }
        return fila;
      }),
    );
    const sendero = porId("mapa-sendero");
    sendero.setAttribute("viewBox", `0 0 100 ${niveles.length * FILA}`);
    sendero.dataset.hasta = String(ultimo);
    const camino = rutaSendero(niveles.length, niveles.length, true);
    for (const ruta of sendero.querySelectorAll("path")) {
      // Hasta dónde se ha completado: el trazo de color llega a la ficha del último disponible.
      ruta.setAttribute("d", ruta.classList.contains("hecho") ? rutaSendero(niveles.length, ultimo) : camino);
    }
  }

  /**
   * Una Caja perdida, de pie en su rincón del paisaje (`masa-<mundo>-caja`), al
   * otro lado del camino: gris con sus estrellas hasta que se abre, dando saltos
   * mientras espera y contenta y con su etiqueta cuando ya se ha rescatado.
   */
  private perdida(p: Progreso, caja: (typeof PERDIDAS)[number]): HTMLElement {
    const abierta = perdidaAbierta(p, caja);
    const salva = rescatada(p, caja.id);
    const boton = document.createElement("button");
    boton.type = "button";
    boton.id = `perdida-${caja.id}`;
    boton.className = `perdida ${salva ? "rescatada" : abierta ? "espera" : "cerrada"}`;
    boton.disabled = !abierta;
    if (abierta) boton.setAttribute("aria-haspopup", "dialog");
    const estado = salva ? tx("cajaRescatada") : abierta ? tx("cajaSinRescatar") : tx("cajaPide", { n: caja.estrellas });
    boton.setAttribute("aria-label", tx("cajaEtiqueta", { nombre: nombreDe(caja, idiomaActual()), estado }));
    boton.append(dibujoCaja(caja.id, salva, abierta));
    if (!abierta) {
      const pide = document.createElement("span");
      pide.className = "pide";
      pide.append(candado(), document.createTextNode(String(caja.estrellas)), iconoEstrella(true));
      boton.append(pide);
    }
    boton.addEventListener("click", () => this.abrirPerdida(caja));
    return boton;
  }

  /**
   * Ventana del nivel (F1): título, objetivo, los símbolos de lo que cambia y
   * «Jugar» o «Repetir». Los requisitos de las estrellas, solo con el nivel ya
   * pasado alguna vez (C14, V12): antes, nada más que leer.
   */
  private abrirVentana(numero: number): void {
    const p = this.progreso();
    if (!nivelDisponible(p, numero)) return;
    const nivel = nivelPorNumero(numero) ?? NIVELES[0]!;
    const pasado = nivelPasado(p, nivel.numero);
    // Con las vidas con las que se va a jugar: la ayuda por derrotas da alguna más.
    const { vidas } = opcionesDeNivel(nivel, derrotasSeguidas(p, nivel.numero));
    const requisitos = porId("ficha-nivel-requisitos");
    requisitos.hidden = !pasado;
    if (pasado) pintarRequisitos(requisitos, nivel, estrellasGuardadas(p, nivel.numero));
    else requisitos.replaceChildren();
    porId("ficha-nivel-premio").hidden = true;
    this.mostrarVentana(tx(nivel.jefe ? "nivelJefe" : "nivelN", { nivel: String(nivel.numero) }), { ...nivel, vidas: vidas ?? nivel.vidas }, pasado, tx(pasado ? "repetirNivel" : "jugarNivel", { nivel: String(nivel.numero) }));
    this.alJugar = () => this.acciones.jugar(numero);
  }

  /** La misma ventana para una Caja perdida: en lugar de estrellas, lo que da. */
  private abrirPerdida(caja: (typeof PERDIDAS)[number]): void {
    const p = this.progreso();
    if (!perdidaAbierta(p, caja)) return;
    const salva = rescatada(p, caja.id);
    porId("ficha-nivel-requisitos").hidden = true;
    const premio = porId("ficha-nivel-premio");
    premio.hidden = salva;
    const texto = document.createElement("span");
    texto.textContent = tx("cajaPremio", { nombre: nombreDe(caja, idiomaActual()) });
    premio.replaceChildren(dibujoCaja(caja.id, true, true), texto);
    this.mostrarVentana(tx("cajaPerdida"), { ...caja, vidas: 1 }, salva, null);
    this.alJugar = () => {
      this.junto = caja.junto;
      this.acciones.jugarPerdida(PERDIDAS.indexOf(caja) + 1);
    };
  }

  private mostrarVentana(titulo: string, nivel: Pick<Nivel, "objetivo" | "vidas" | "viento" | "plataforma" | "hielo" | "grua" | "bichos" | "balcones" | "torres">, repite: boolean, etiqueta: string | null): void {
    porId("ficha-nivel-titulo").textContent = titulo;
    porId("ficha-nivel-objetivo").textContent = textoObjetivo(nivel, idiomaActual());
    const simbolos = porId("ficha-nivel-mecanica");
    simbolos.replaceChildren(
      ...([["viento", nivel.viento, "conViento"], ["plataforma", nivel.plataforma, "plataformaMovil"], ["hielo", nivel.hielo, "conHielo"], ["grua", nivel.grua, "conGrua"], ["balcones", nivel.balcones, "conBalcones"], ["torres", nivel.torres, "conTorres"], ["despistada", nivel.bichos?.despistada, "conDespistada"], ["pica", nivel.bichos?.carpintero, "conPica"], ["bandada", nivel.bichos?.bandada, "conBandada"], ["jefe", nivel.bichos?.jefe, "conJefe"]] as const).filter(([, hay]) => hay).map(([id, , nombre]) => {
        const svg = iconoSimbolo(id);
        svg.removeAttribute("aria-hidden");
        svg.setAttribute("role", "img");
        svg.setAttribute("aria-label", tx(nombre));
        return svg;
      }),
    );
    simbolos.hidden = simbolos.childElementCount === 0;
    const jugar = porId<HTMLButtonElement>("ficha-nivel-jugar");
    jugar.textContent = tx(repite ? "repetir" : "jugar");
    if (etiqueta) jugar.setAttribute("aria-label", etiqueta);
    else jugar.removeAttribute("aria-label");
    this.ventana().showModal();
  }
}

/** Una caja con los colores de su tema: seria mientras espera, con los ojos cerrados de contenta cuando está a salvo. */
function dibujoCaja(id: string, contenta: boolean, color: boolean): SVGSVGElement {
  const tema = temaPorId(id);
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 40 40");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("caja-perdida");
  const trazo = (clase: string, d: string, relleno?: string) => {
    const ruta = document.createElementNS(SVG, "path");
    ruta.classList.add(clase);
    ruta.setAttribute("d", d);
    if (relleno && color) ruta.style.fill = relleno;
    svg.append(ruta);
  };
  trazo("sombra", "M8 9h28v28H8z");
  trazo("cuerpo", "M4 5h28v28H4z", tema.piezas[0]);
  trazo("cinta", "M4 5h28v7H4z", tema.piezas[1]);
  trazo("cara", contenta ? "M10 20q2.5-3.5 5 0M21 20q2.5-3.5 5 0M15 25q3 3 6 0" : "M12.5 18v3M23.5 18v3M15.5 27q2.5-2.5 5 0");
  // Rescatada, ya tiene su etiqueta.
  if (contenta) trazo("etiqueta", "M23 24.5h7v6.5h-7z");
  return svg;
}

/** El camino corto que baja del nivel al rincón de una Caja perdida: como el sendero, y marcado cuando está abierta. */
function ramal(abierto: boolean): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("sendero", "ramal");
  for (const clase of ["borde", "cinta", ...(abierto ? ["hecho"] : [])]) {
    const ruta = document.createElementNS(SVG, "path");
    ruta.classList.add(clase);
    ruta.setAttribute("d", "M100 44C70 44 64 88 36 88H0");
    svg.append(ruta);
  }
  return svg;
}

const mundoDe = (id: Mundo) => MUNDOS.find((m) => m.id === id)!;

function nodoSvg(etiqueta: "rect" | "use", atributos: Record<string, string>): SVGElement {
  const nodo = document.createElementNS(SVG, etiqueta);
  for (const [nombre, valor] of Object.entries(atributos)) nodo.setAttribute(nombre, valor);
  return nodo;
}

/**
 * Las masas que nacen de los bordes y llenan el hueco que deja el camino: desde
 * la izquierda donde el nivel está a la derecha, y al revés. Cada una ocupa su
 * fila y asoma en las de al lado (`DibujosMapa.astro`). Encima, en cada
 * frontera entre mundos, una franja de nubes.
 */
function primerPlano(abiertos: Mundo[]): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.classList.add("masas");
  const filas = mundoDe(abiertos.at(-1)!).hasta;
  /** Alto al que queda la fila del nivel `numero`, contando desde la última. */
  const y = (numero: number) => `${(filas - numero) * ALTO_FILA}rem`;
  for (const id of abiertos) {
    const { desde, hasta } = mundoDe(id);
    let puestas = 0;
    for (let numero = desde; numero <= hasta; numero++) {
      const columna = COLUMNAS[(numero - 1) % COLUMNAS.length]!;
      if (columna === 50) continue;
      // Junto a una Caja perdida, el rincón en el que está.
      const cual = PERDIDAS.some((c) => c.junto === numero) ? "caja" : puestas++ % MASAS;
      const masa = nodoSvg("use", { href: `#masa-${id}-${cual}`, y: y(numero + 1), width: "45%", height: `${ALTO_FILA * 3}rem` });
      masa.classList.add("masa", columna > 50 ? "izquierda" : "derecha");
      svg.append(masa);
    }
  }
  for (const id of abiertos.slice(1)) {
    const { desde } = mundoDe(id);
    const frontera = nodoSvg("rect", { width: "4000", height: "128", fill: "url(#nubes-juntas)" });
    frontera.classList.add("frontera", id);
    // Con `transform` y no con `y`, para que el dibujo no salga cortado.
    frontera.style.transform = `translate(-1900px, calc(${y(desde - 1)} - 64px))`;
    svg.append(frontera);
  }
  return svg;
}

/** El banco de nubes de la puerta (`DibujosMapa.astro`), de lado a lado. */
function bancoDeNubes(): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.classList.add("banco");
  const uso = document.createElementNS(SVG, "use");
  uso.setAttribute("href", "#banco-de-nubes");
  svg.append(uso);
  return svg;
}

/** Pieza turquesa con dos ojos, la del juego: marca en el mapa dónde está el jugador. */
function avatar(): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 32 32");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("avatar");
  for (const [clase, desplazamiento] of [
    ["registro", 6],
    ["cuerpo", 3],
  ] as const) {
    const rect = document.createElementNS(SVG, "rect");
    rect.setAttribute("x", String(desplazamiento));
    rect.setAttribute("y", String(desplazamiento));
    rect.setAttribute("width", "23");
    rect.setAttribute("height", "23");
    rect.setAttribute("rx", "4");
    rect.classList.add(clase);
    svg.append(rect);
  }
  for (const cx of [11, 20]) {
    const ojo = document.createElementNS(SVG, "circle");
    ojo.setAttribute("cx", String(cx));
    ojo.setAttribute("cy", "13");
    ojo.setAttribute("r", "2.6");
    ojo.classList.add("ojo");
    svg.append(ojo);
  }
  return svg;
}

/** Corona del nivel jefe, encima de su pegatina. */
function corona(): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 24 16");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("corona");
  const ruta = document.createElementNS(SVG, "path");
  ruta.setAttribute("d", "M2 14L3.5 3l5 5L12 1.5 15.5 8l5-5L22 14z");
  svg.append(ruta);
  return svg;
}

function candado(): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("candado");
  const ruta = document.createElementNS(SVG, "path");
  ruta.setAttribute("d", RUTA_CANDADO);
  svg.append(ruta);
  return svg;
}
