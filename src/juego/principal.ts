// Punto de entrada de la página: une la simulación, el dibujo, la entrada de
// un toque y las pantallas. Las transiciones entre pantallas las decide
// `flujo.ts`; aquí solo se conectan con el DOM (B5). El progreso (monedas,
// récord, retos diarios, niveles, colección, C, D y E) se cambia solo con
// funciones puras de `src/logica/` aplicadas por `Guardado.cambiar`.
import { comprar, CONGELADOR, equipado, equipar, hayNovedadEnTienda, nombreDe, nuevosEscenarios, nuevosTemas, TEMAS, verTienda } from "../logica/catalogo.ts";
import { actualizarRacha, medallaDe, medallaDePuntos, rachaDeHoy, registrarOficial, type Oficial } from "../logica/diarios.ts";
import { cobrarLibre, sumarEstadisticas, type LibreCobrada, type Medalla, type PartidaAcabada } from "../logica/economia.ts";
import { opcionesExperto, registrarExperto, semillaExperto, type ExpertoRegistrado } from "../logica/experto.ts";
import { FUNCIONES, funcionAbierta, nombreFuncion } from "../logica/funciones.ts";
import { marcar, olvidarNovedades, visto, type Aviso } from "../logica/avisos.ts";
import { BALCON_X } from "./balcones.ts";
import { masaDe } from "../logica/bultos.ts";
import { BICHOS_LIBRE } from "../logica/bichos.ts";
import { avisoEspecial, especialDe, MONEDAS_DORADA, REGLAS_CON_ESPECIALES, type Especial } from "../logica/especiales.ts";
import { cobrarLogros, textoLogro } from "../logica/logros.ts";
import { corregirDiaMisiones, quedanMisiones, textoCofre, type PartidaContada } from "../logica/misiones.ts";
import { premiarPartida, type PremiosDePartida } from "../logica/premios.ts";
import { cambiarPermiso, contarFallo } from "../logica/medida.ts";
import { contarDerrota, derrotasSeguidas, estrellasDe, mundoDe, nivelDisponible, nivelPorNumero, opcionesDeNivel, registrarNivel, textoMeta, textoObjetivo, totalEstrellas, ultimoDisponible, type NivelRegistrado } from "../logica/niveles.ts";
import { comprarObjeto, gastarObjeto, nombreObjeto, objetoPorId, objetosNuevos, pagarSeguir, pagosSeguir, REGALO_DESBLOQUEO, type PagoSeguir } from "../logica/objetos.ts";
import { cobrarObjetoVideo, cobrarVideoMonedas, corregirReloj, MONEDAS_VIDEO } from "../logica/recompensas.ts";
import { cobrarSemana, estadoSemana, NOMBRE_REGLA, numeroSemana, opcionesSemana, reglaDe, semillaSemana, type SemanaCobrada } from "../logica/semana.ts";
import { conCopia } from "../logica/copia.ts";
import { adornoEquipado, adornoPorId, equiparAdorno, nombreAdorno } from "../logica/temporada.ts";
import { leerLibre, leerReto } from "../logica/reto.ts";
import { almacenDelNavegador } from "../logica/registro.ts";
import { deTramos, Guardado, type DiaJugado, type Progreso } from "../logica/progreso.ts";
import { generarSecuencia } from "../logica/piezas.ts";
import { VIDAS_INICIALES, VIDAS_MAX } from "../logica/puntuacion.ts";
import { codigoDeSemilla, codigoLibre, fechaDeDia, fechaUTC, numeroDia, semillaLibre } from "../logica/semilla.ts";
import type { Pieza } from "../logica/piezas.ts";
import type { Calidad } from "../logica/puntuacion.ts";
import { Partida, REGLAS, type Ayuda, type EstadoPartida, type Evento, type OpcionesPartida } from "../logica/simulacion.ts";
import { monedasDeVentaja, ventajaMonedasDe, ventajasDe, type VentajaMonedas } from "../logica/ventajas.ts";
import { generarTarjeta, type DatosTarjeta } from "../logica/tarjeta.ts";
import type { Clave } from "../logica/textos/es.ts";
import { escribirTextosFijos, formatearAltura, formatearPuntos, idiomaActual, idiomaDeAjuste, lenguasDelNavegador, ponerIdioma, tx } from "./idioma.ts";
import { acreditarCompra, productoDisponible, productoPorId } from "../logica/tienda.ts";
import { Bucle, PASO_MS, VigilanteFotogramas } from "./bucle.ts";
import { PanelTienda, vaciarMensaje } from "./tienda.ts";
import type { NombreEscena } from "./escenas.ts";
import { Historia, NOMBRES_ESCENAS } from "./historia.ts";
import { Tutorial } from "./introduccion.ts";
import { PanelNiveles } from "./mapa.ts";
import { GESTOS, Mascota } from "./mascota.ts";
import { opcionesDePerdida, perdidaAbierta, perdidaPorNumero, rescatar, semillaPerdida } from "../logica/perdidas.ts";
import { enviarMedida, MEDICION_ACTIVA } from "./medicion.ts";
import { bajarRatio, esTactil, Lienzo, NIVEL_AGUA, ratioDePantalla } from "./dibujo.ts";
import { Caidas, Efectos } from "./efectos.ts";
import { Fauna } from "./fauna.ts";
import { Haptica, puedeVibrar } from "./haptica.ts";
import type { Simbolo } from "./iconos.ts";
import { Musica, TEMA_MENU } from "./musica.ts";
import { Sonido } from "./sonido.ts";
import { abrir, aceptaEntrada, sinSalida, transicion, type Accion, type Flujo, type Modo, type Orden, type Panel, type Pantalla } from "./flujo.ts";
import { estadoDeInicio } from "./inicio.ts";
import { prepararInstalar, registrarServiceWorker } from "./instalacion.ts";
import { anunciosDePlataforma, aplicarLlamadas, llamadasAlAbrir, llamadasDeTransicion } from "./anuncios.ts";
import { anunciosDemo, pagosDemo, ponerBandaDemo } from "./demo.ts";
import { pagosDePlataforma } from "./pagos.ts";
import { PanelCopia } from "./copia.ts";
import { compartir, descargar, ImagenCompartida, puedeCompartirArchivos } from "./compartir.ts";
import { formasParaImagen, type DatosImagen } from "./imagen.ts";
import { cambiarEstado, copiar, iconoSimbolo, nombreMedalla, ofrecerDescarga, pintarBarraObjetos, pintarFin, pintarHud, pintarInicio, pintarInterruptor, pintarLibreAmigo, pintarPausa, pintarReto, pintarSeguir, ui, type DatosFin as DatosPantallaFin } from "./pantallas.ts";
import { PanelMisiones } from "./misiones.ts";
import { PanelRetos } from "./retos.ts";
import { ESPECIALES_DIBUJO, escenarioPorId, HIELO_DIBUJO, temaPorId } from "./temas.ts";

/**
 * Opciones de la partida libre y del reto diario; van en `data-opciones` para
 * reproducirla con `jugar` (G3). El modo decide si hay objetos y «seguir» (I1, R13).
 */
const OPCIONES_LIBRE: OpcionesPartida = { vidas: VIDAS_INICIALES, modo: "libre", bichos: BICHOS_LIBRE };
const OPCIONES_RETO: OpcionesPartida = { vidas: VIDAS_INICIALES, modo: "reto" };
/** Pausa entre estrellas al acabar un nivel (E3). */
const ESTRELLA_MS = 380;
/** Lo que dura el aviso de la primera pieza especial de cada tipo (H3). */
const AVISO_ESPECIAL_MS = 2500;
/** Aviso de un objeto nuevo en la barra (C25): algo más largo que el de las especiales. */
const AVISO_NOVEDAD_MS = 3000;
/** El texto del aviso de cada mecánica. */
const AVISO_MECANICA = { viento: "avisoViento", plataforma: "avisoPlataforma", hielo: "avisoHielo", guardar: "avisoGuardar", grua: "avisoGrua", balcones: "avisoBalcones", despistada: "avisoDespistada", pica: "avisoPica", bandada: "avisoBandada", jefe: "avisoJefe", torres: "avisoTorres" } as const satisfies Record<Simbolo, Clave>;

/** Día de hoy en UTC. Se recalcula en cada acción y al volver a la pestaña. */
let hoy = numeroDia(fechaUTC(new Date()));
const almacen = almacenDelNavegador();
/**
 * Compilación de demostración (K3): `astro build --mode demo`. Se decide aquí,
 * en el nivel superior y con `import.meta.env.MODE`, para que la compilación
 * web descarte `demo.ts` entero (R14).
 */
const DEMO = import.meta.env.MODE === "demo";
/** Anuncios de esta compilación (G1, K2): en la web, ninguno (`anunciosNulos`); en la demo, vídeos de prueba. */
const anuncios = DEMO ? anunciosDemo() : anunciosDePlataforma(import.meta.env.PUBLIC_PLATAFORMA);
/** Pagos de esta compilación (K1): en la web, ninguno (`pagosNulos`); en la demo, simulados. */
const pagos = DEMO ? pagosDemo() : pagosDePlataforma(import.meta.env.PUBLIC_PLATAFORMA);
if (DEMO) {
  // Sus estilos, aparte: con un `import` estático irían también en el CSS de `dist/` (R14).
  void import("../demo.css");
  ponerBandaDemo();
}
const reto = leerReto(location.search, hoy);
/** Partida libre del enlace de un amigo (F2); si hay reto, manda el reto. */
const libreAmigo = reto ? null : leerLibre(location.search);
/** Progreso guardado (C1): si el almacenamiento falla, queda en memoria. */
const guardado = new Guardado(almacen);
guardado.fijarV6();
// El idioma (C29): el de Ajustes o, en «auto», el primero del navegador que sea español o inglés.
// Los textos fijos y `<html lang>` se escriben ya; `data-idioma` deja ver la página (I12).
ponerIdioma(idiomaDeAjuste(guardado.actual.ajustes.idioma, lenguasDelNavegador()));
escribirTextosFijos();
// Con el reloj del equipo atrasado, la espera de los vídeos no acabaría nunca (K2).
if (corregirReloj(guardado.actual, Date.now()) !== guardado.actual) guardado.cambiar((p) => corregirReloj(p, Date.now()));
// Lo mismo con las misiones si estaba adelantado (E2, quinta versión).
corregirMisiones();
// Los logros que ya se tenían al llegar la quinta versión se pagan al abrir (E4); se ven en Retos.
if (cobrarLogros(guardado.actual).nuevos.length > 0) guardado.cambiar((p) => cobrarLogros(p).progreso);

const lienzo = new Lienzo(ui.lienzo(), ui.grano());
// Sonido, música y vibración (A4, D1): encendidos por defecto y guardados en `ajustes` (C1).
const sonido = new Sonido();
// La música va por su rama del mismo `AudioContext` (D1): un solo contexto en la página.
const musica = new Musica(() => sonido.paraMusica());
/** Lo que se oye del lugar: olas, coches, viento… */
const ambiente = new Musica(() => sonido.paraMusica());
const haptica = new Haptica();
// Encender el sonido despierta el AudioContext, que no se crea hasta el primer gesto: solo se aplica si está apagado.
if (!guardado.actual.ajustes.sonido) sonido.cambiar(false);
if (!guardado.actual.ajustes.musica) {
  sonido.cambiarMusica(false);
  musica.cambiar(false);
  ambiente.cambiar(false);
}
haptica.cambiar(guardado.actual.ajustes.vibracion);
const movimientoReducido = window.matchMedia?.("(prefers-reduced-motion: reduce)") ?? null;
const efectos = new Efectos({
  reducido: () => movimientoReducido?.matches === true,
  ratio: ratioDePantalla,
  conFuente: () => lienzo.conFuente,
  destinoVida,
  limiteTextos: () => limiteTextos,
});
lienzo.usarEfectos(efectos);
const fauna = new Fauna(() => efectos.reducido());
lienzo.usarFauna(fauna);
const caidas = new Caidas(NIVEL_AGUA, (x, ahora) => efectos.chapuzon(x, NIVEL_AGUA, ahora));
/** Hasta dónde llegan los textos de los efectos por la derecha, en píxeles reales del lienzo; se mide al cambiar la barra. */
let limiteTextos = Infinity;
let ultimoFotograma = performance.now();
let efectosPintados = -1;
/** Lo último escrito en `data-musica` y `data-suena`, para escribirlos solo cuando cambian. */
let musicaPintada = "";
/** Velocidad de la última pieza que colgó, para la capa de la música mientras la siguiente cae (D3). */
let velocidadMusica = 0;
/** Piezas soltadas en esta partida, por índice, para situar sus efectos. */
let soltadas = new Map<number, Pieza>();
/** Pieza recién soltada que aún no ha tocado nada (A3). */
let enCaida: { pieza: Pieza; y: number; bajando: boolean } | null = null;
/** Piezas que ya han caído al mar (un chapuzón cada una). */
let mojadas = new WeakSet<Pieza>();
let recordCelebrado = false;
let partida: Partida | null = null;
/** Partidas empezadas en esta página, para el identificador de cada una. */
let partidasEmpezadas = 0;
/**
 * Identifica la partida en marcha para cobrarla una sola vez (C2): su semilla,
 * el número de partida y un código al azar, porque al recargar o en otra
 * pestaña la cuenta vuelve a empezar y la semilla puede repetirse (`?libre=`).
 */
let idPartida = "";
/** Día (UTC) en que empezó la partida en marcha: el reto oficial que cruza la medianoche cuenta en su día. */
let diaEmpezada = hoy;
/** Partida que se dibuja: sigue en pantalla, quieta, tras acabar. */
let escena: Partida | null = null;
let flujo: Flujo;
let pendiente = false;
let toques: number[] = [];
/** Ayudas usadas en la partida en marcha, con su paso (I1): van en `data-ayudas` para repetirla con `jugar` (R3). */
let ayudas: Ayuda[] = [];
/** ¿La partida en marcha deja guardar una pieza (D2)? */
let conGuardar = false;
/** ¿Se ha ofrecido ya «¿Seguir?» en esta partida? Solo una vez (I3). */
let seguirOfrecido = false;
/** Lo último pintado en la barra de objetos, para repintarla solo cuando cambia. */
let barraPintada = "";
let textoTarjeta = "";
let hudPintado = "";
/** Modo de lo que muestra la pantalla de fin, para el nombre de la imagen. */
let modoFin: Modo = "libre";
/** Fin de un nivel: si se ganó y si ya se puede jugar el siguiente (para el botón principal). */
let finNivel: { victoria: boolean; haySiguiente: boolean } | null = null;
/** Vidas con las que empezó el nivel: la ayuda por derrotas da alguna más que las de la tabla, y el objetivo las dice. */
let vidasNivel = 0;
/** Las monedas de más de la partida en curso (D3): las del tema y el lugar equipados al empezarla. */
let ventajaMonedas: VentajaMonedas = {};
/** Imagen del fin y de la ficha del día en Retos, generadas de antemano (F3). */
const imagenFin = new ImagenCompartida();
const imagenDia = new ImagenCompartida();
/** Día, tema y escenario de la imagen de la ficha: si cambia cualquiera, se vuelve a generar. */
let claveImagenDia = "";
let temporizadoresEstrellas: number[] = [];
let temporizadorAviso = 0;
/** La mascota de los avisos y la del fin (novena versión). */
const mascotaAviso = new Mascota(() => efectos.reducido());
const mascotaFin = new Mascota(() => efectos.reducido(), ui.finMascota());
/** Momento en que se mostró el inicio, para el vaivén de su pieza (E2). */
let inicioDesde = performance.now();
/** Botón que abrió el panel o la pausa: al cerrarlos, el foco vuelve a él. */
let abridor: HTMLElement | null = null;

/**
 * Recalcula `hoy`, por si ha pasado la medianoche UTC o se ha corregido el
 * reloj; si estaba adelantado, las misiones vuelven a hoy sin esperar a recargar.
 * Devuelve si ha cambiado.
 */
function actualizarHoy(): boolean {
  const ahora = numeroDia(fechaUTC(new Date()));
  if (ahora === hoy) return false;
  hoy = ahora;
  corregirMisiones();
  return true;
}

/** Con el reloj adelantado, las misiones y `primerDia` pasan a hoy (E2). Solo guarda si cambia algo. */
function corregirMisiones(): void {
  if (corregirDiaMisiones(guardado.actual, hoy) !== guardado.actual) guardado.cambiar((p) => corregirDiaMisiones(p, hoy));
}

/** La libre, con guardar pieza desde que se abre al completar el nivel 10 (D2). */
function opcionesDeLibre(): OpcionesPartida {
  return funcionAbierta(guardado.actual, "guardar") ? { ...OPCIONES_LIBRE, guardar: true } : OPCIONES_LIBRE;
}

/** Con las ventajas del tema y del lugar equipados (D3): solo la libre y los niveles. Sin ninguna, las opciones quedan como estaban. */
function conVentajas(opciones: OpcionesPartida): OpcionesPartida {
  const { tema, escenario } = equipado(guardado.actual);
  const ventajas = ventajasDe(tema, escenario);
  return ventajas ? { ...opciones, ventajas } : opciones;
}

/** ¿Es el reto experto o su repetición (E3, quinta versión)? */
function esExperto(modo: Modo): boolean {
  return modo === "experto" || modo === "repeticionExperto";
}

/** Escenario que se ve: el equipado (C3) o, en los niveles desde el 11, el de su mundo (D1), sin cambiar el equipado. */
function escenarioALaVista(modo: Modo): string {
  const mundo = modo === "nivel" ? mundoDe(flujo.nivel).id : modo === "perdida" ? perdidaPorNumero(flujo.nivel)!.mundo : "puerto";
  return mundo === "puerto" ? equipado(guardado.actual).escenario : mundo;
}

/** Lo que hay que lograr en un nivel o en una Caja perdida, con sus vidas; `null` en lo demás. */
function objetivoDePartida(): Parameters<typeof textoObjetivo>[0] | null {
  const pide = flujo.modo === "nivel" ? nivelPorNumero(flujo.nivel) : flujo.modo === "perdida" ? perdidaPorNumero(flujo.nivel) : null;
  return pide && { objetivo: pide.objetivo, vidas: vidasNivel };
}

/** Tema y escenario de lo que se ve, en el lienzo: en el inicio, los equipados. */
function aplicarEquipado(): void {
  const { tema, escenario, gancho, estela } = equipado(guardado.actual);
  const aLaVista = escena ? escenarioALaVista(flujo.modo) : escenario;
  lienzo.cambiarTema(temaPorId(tema), escenarioPorId(aLaVista));
  lienzo.ponerGrua(gancho, estela);
  // El adorno, solo en la libre y en el inicio (5.2, sexta versión).
  lienzo.ponerAdorno(!escena || flujo.modo === "libre" ? adornoEquipado(guardado.actual) : "");
  // Para las pruebas (D1).
  ui.juego().dataset.escenario = aLaVista;
}

/** Monedas, reto de hoy, niveles y Tienda de la pantalla de inicio (E2). */
function pintarInicioActual(): void {
  const p = guardado.actual;
  const deHoy = resultadoDe(hoy);
  pintarInicio({
    monedas: p.monedas,
    racha: rachaDeHoy(p, hoy),
    hoy,
    jugadoHoy: deHoy ? { medalla: medallaDe(deHoy), puntos: deHoy.puntos } : null,
    quedan: { misiones: quedanMisiones(p, hoy), experto: funcionAbierta(p, "experto") && !!p.diarios[hoy] && !p.v5.experto[hoy] },
    nivel: ultimoDisponible(p),
    estrellas: totalEstrellas(p),
    enTienda: hayNovedadEnTienda(p),
  });
}

/** Al abrir y al cambiar de día: gasta congeladores o corta la racha (D1). Solo guarda si cambia algo. */
function revisarRacha(): void {
  if (actualizarRacha(guardado.actual, hoy) !== guardado.actual) guardado.cambiar((p) => actualizarRacha(p, hoy));
  pintarInicioActual();
}

/** El día cambió con un reto oficial en marcha: la racha se revisa cuando acabe, ya guardado su día. */
let rachaPendiente = false;

/**
 * Al cambiar de día: revisa la racha, salvo con un reto oficial en marcha, que
 * aún puede alargarla (si se cortara antes, el reto de ayer sumaría desde 0).
 */
function revisarRachaAlCambiarDeDia(): void {
  const base = flujo.debajo ?? flujo.pantalla;
  if ((base === "jugando" || base === "pausa") && flujo.modo === "oficial") {
    rachaPendiente = true;
    return;
  }
  rachaPendiente = false;
  revisarRacha();
}

/** Lo que se muestra en el fin: una partida recién acabada o un día guardado. */
type DatosFin = {
  dia: number;
  puntos: number;
  altura: number;
  piezas: number;
  /** Piezas colocadas, de abajo arriba, para la imagen (F1), con su especial desde las reglas 3 (H3). */
  formas: Array<Pick<Pieza, "forma" | "ancho" | "alto" | "color"> & { especial?: Especial }>;
  reglas: number;
  /** Para la fila de datos de la imagen; `null` si no se guardó. */
  perfectos: number | null;
  comboMax: number | null;
};

function resultadoDe(dia: number): DiaJugado | null {
  return guardado.actual.diarios[dia] ?? null;
}

/** Datos de fin de un día guardado: las piezas se rehacen con la semilla del día y sus índices. */
function datosDeDia(dia: number, jugado: DiaJugado): DatosFin {
  const indices = deTramos(jugado.colocadas) ?? [];
  const semilla = fechaDeDia(dia);
  const secuencia = indices.length > 0 ? generarSecuencia(semilla, indices[indices.length - 1]! + 1) : [];
  // Las especiales salen de la semilla desde las reglas 3 (H3, impacto §5); los días de antes no las tenían.
  const conEspeciales = jugado.reglas >= REGLAS_CON_ESPECIALES;
  const formas = indices
    .filter((i) => secuencia[i])
    .map((i) => {
      const especial = conEspeciales ? especialDe(semilla, i, { reglas: jugado.reglas }) : null;
      return especial ? { ...secuencia[i]!, especial } : secuencia[i]!;
    });
  // Desde la v2 hay perfectos; la v1 no los guardaba (R16: se mira la versión, no las reglas actuales).
  const conPerfectos = jugado.reglas >= 2;
  return { dia, puntos: jugado.puntos, altura: jugado.altura, piezas: jugado.piezas, formas, reglas: jugado.reglas, perfectos: conPerfectos ? jugado.perfectos : null, comboMax: null };
}

/** Aplica una acción de la interfaz: el flujo decide y aquí se ejecuta la orden. */
function actuar(accion: Accion): void {
  if (accion.tipo !== "terminar") {
    guardado.releer();
    if (actualizarHoy()) revisarRachaAlCambiarDeDia();
  }
  const siguiente = transicion(flujo, accion, {
    ahora: performance.now(),
    hoy,
    jugado: (dia) => resultadoDe(dia) !== null,
    nivelDisponible: (nivel) => nivelDisponible(guardado.actual, nivel),
    perdidaAbierta: (caja) => perdidaAbierta(guardado.actual, perdidaPorNumero(caja)!),
    experto: { abierto: funcionAbierta(guardado.actual, "experto"), jugado: (dia) => guardado.actual.v5.experto[dia] !== undefined },
    // Sin el tutorial visto, la primera partida que se pida espera tras él (C24).
    tutorial: !visto(guardado.actual, "tutorial"),
    presentacion: !guardado.actual.v7.escenas.includes("puerto"),
  });
  const antes = flujo;
  flujo = siguiente.flujo;
  // Huecos de anuncios (G1): avisos de partida y el intersticial de «Otra vez» o «Siguiente nivel».
  aplicarLlamadas(anuncios, llamadasDeTransicion(antes, flujo, accion, siguiente.orden), () => ejecutar(siguiente.orden));
}

function ejecutar(orden: Orden): void {
  if (orden.tipo === "jugar") empezar(orden.modo, orden.dia, orden.nivel, orden.codigo);
  else if (orden.tipo === "resultado") verGuardado(orden.dia);
  else if (orden.tipo === "reto") mostrarReto();
  else if (orden.tipo === "inicio") mostrarInicio();
  else if (orden.tipo === "pausa") mostrarPausa();
  else if (orden.tipo === "seguir") mostrarSeguir();
  else if (orden.tipo === "panel") mostrarPanel(orden.panel, orden.nivel);
  else if (orden.tipo === "volver") volver(orden.pantalla);
  else if (orden.tipo === "tutorial") mostrarTutorial();
  else if (orden.tipo === "historia") mostrarHistoria(orden.escena);
  else if (orden.tipo === "mapa") volverAlMapa();
}

/** Lo que falta de la historia entera, si se está viendo seguida desde Ajustes. */
let pelicula: NombreEscena[] = [];

/** Las escenas ya vistas, seguidas (octava versión). */
function verPelicula(): void {
  const [primera, ...resto] = NOMBRES_ESCENAS.filter((e) => guardado.actual.v7.escenas.includes(e));
  pelicula = resto;
  actuar({ tipo: "verHistoria", escena: primera ?? "puerto" });
}

/** Una escena de la historia, con su música: ocupa toda la pantalla y el juego de debajo no se pinta. */
function mostrarHistoria(escena: NombreEscena, seguida = false): void {
  ui.avisoToque().hidden = true;
  ocultarAvisoEspecial();
  musica.precargar(`historia-${escena}`);
  const empieza = () => {
    cambiarEstado("historia");
    historia.abrir(escena);
    musica.ponerEscena(`historia-${escena}`, () => historia.segundo);
    if (pelicula[0]) musica.precargar(`historia-${pelicula[0]}`);
  };
  // Entre dos escenas ya lo une el iris; desde el juego, el telón.
  if (seguida) empieza();
  else historia.entrar(empieza);
}

/** El mapa sigue por donde estaba cuando empezó la escena. */
function volverAlMapa(): void {
  cambiarEstado("niveles", flujo.debajo);
  panelNiveles.seguir();
}

/** Tutorial (C24): la partida pedida espera a que acabe; desde Ajustes (C26), Ajustes queda debajo. */
function mostrarTutorial(): void {
  ui.avisoToque().hidden = true;
  ocultarAvisoEspecial();
  cambiarEstado("tutorial");
  tutorial.abrir();
}

function mostrarReto(): void {
  if (!reto && !libreAmigo) return;
  partida = null;
  escena = null;
  if (reto) {
    const jugado = resultadoDe(reto.dia);
    pintarReto({ hoy, reto, jugado: jugado !== null, jugadoHoy: resultadoDe(hoy) !== null, puntosDia: jugado && jugado.reglas >= 2 ? jugado.puntos : null });
  } else if (libreAmigo) {
    pintarLibreAmigo(libreAmigo.puntos);
  }
  pintarHud({ puntos: 0, vidas: VIDAS_INICIALES, vidasMax: VIDAS_MAX, combo: 0, record: null });
  cambiarEstado("reto");
  lienzo.reservarArriba(0);
  lienzo.ponerRecord(null);
}

/**
 * Pantalla de inicio (E2): se deja la partida que hubiera y se ve el escenario
 * equipado con la pieza meciéndose. El foco va a «Jugar».
 */
function mostrarInicio(): void {
  prepararInicio();
  cambiarEstado("inicio");
  hudPintado = "";
  ui.botonJugar().focus();
}

/** Deja la partida y el fin y pinta el inicio, sin mostrarlo aún (también bajo el mapa abierto desde el fin, C13). */
function prepararInicio(): void {
  partida = null;
  escena = null;
  pendiente = false;
  pararEstrellas();
  ocultarAvisoEspecial();
  ui.avisoToque().hidden = true;
  efectos.reiniciar();
  caidas.reiniciar();
  aplicarEquipado();
  lienzo.ponerSueloMovil(false);
  lienzo.ponerTorres(undefined);
  lienzo.ponerRecord(null);
  densidadBaja(false);
  lienzo.reiniciarCamara();
  lienzo.reservarArriba(0);
  inicioDesde = performance.now();
  pintarInicioActual();
  // La primera partida empieza con la historia: que su música esté ya aquí.
  if (!guardado.actual.v7.escenas.includes("puerto")) musica.precargar("historia-puerto");
  void historia.precargar();
}

/** Pausa (E3): la partida se queda quieta con su panel; en el reto diario, sin «Inicio» (R-3). */
function mostrarPausa(): void {
  // En un nivel, su objetivo bajo el título (C15).
  const objetivo = objetivoDePartida();
  pintarPausa({ titulo: tituloFin(flujo.modo, flujo.dia), sinSalida: sinSalida(flujo.modo), objetivo: objetivo && textoObjetivo(objetivo, idiomaActual()) });
  ui.avisoToque().hidden = true;
  cambiarEstado("pausa");
  ui.botonSeguir().focus();
}

/** Texto de la medalla de un día: el metal (o «Sin medalla») y si sumó racha o fue atrasado. */
function textoDiario(medalla: Medalla | null, cola: string): string {
  return `${medalla ? nombreMedalla(medalla) : tx("sinMedalla")} · ${cola}`;
}

function verGuardado(dia: number): void {
  const jugado = resultadoDe(dia);
  if (!jugado) return;
  partida = null;
  escena = null;
  ui.juego().dataset.modo = "oficial";
  const medalla = medallaDe(jugado);
  const cola = tx(jugado.reglas === 1 ? "versionAnterior" : jugado.enSuDia ? "jugadoEnSuDia" : "atrasado");
  mostrarFin(datosDeDia(dia, jugado), "oficial", { diario: { medalla, texto: textoDiario(medalla, cola) }, monedas: null });
}

function empezar(modo: Modo, dia: number, numeroNivel: number = 0, codigo?: string): void {
  const nivel = modo === "nivel" ? nivelPorNumero(numeroNivel) : null;
  const caja = modo === "perdida" ? perdidaPorNumero(numeroNivel) : null;
  if (!caja) panelNiveles.olvidarCaja();
  const experto = esExperto(modo);
  const semilla = nivel ? nivel.semilla : caja ? semillaPerdida(caja) : modo === "libre" ? semillaLibre(codigo) : experto ? semillaExperto(dia) : modo === "semana" ? semillaSemana(numeroSemana(dia)) : fechaDeDia(dia);
  const opciones = nivel ? conVentajas(opcionesDeNivel(nivel, derrotasSeguidas(guardado.actual, nivel.numero))) : caja ? opcionesDePerdida(caja) : modo === "libre" ? conVentajas(opcionesDeLibre()) : experto ? opcionesExperto(dia) : modo === "semana" ? opcionesSemana(numeroSemana(dia)) : OPCIONES_RETO;
  // Si el reto oficial anterior no llegó a acabar, la racha pendiente se revisa ahora.
  if (rachaPendiente) {
    rachaPendiente = false;
    revisarRacha();
  }
  // Una vez al día y solo con permiso (H1, quinta versión).
  if (MEDICION_ACTIVA) enviarMedida(guardado, hoy);
  partida = new Partida(semilla, opciones);
  const { tema, escenario } = equipado(guardado.actual);
  ventajaMonedas = modo === "libre" ? ventajaMonedasDe(tema, escenario) : {};
  vidasNivel = opciones.vidas ?? nivel?.vidas ?? 0;
  conGuardar = opciones.guardar ?? false;
  partidasEmpezadas++;
  ui.juego().dataset.partidas = String(partidasEmpezadas);
  idPartida = `${semilla}#${partidasEmpezadas}.${codigoLibre()}`;
  diaEmpezada = hoy;
  pararEstrellas();
  escena = partida;
  pendiente = false;
  toques = [];
  ayudas = [];
  seguirOfrecido = false;
  barraPintada = "";
  soltadas = new Map();
  enCaida = null;
  mojadas = new WeakSet();
  recordCelebrado = false;
  efectos.reiniciar();
  caidas.reiniciar();
  velocidadMusica = 0;
  const juego = ui.juego();
  juego.dataset.modo = modo;
  juego.dataset.semilla = semilla;
  juego.dataset.opciones = JSON.stringify(opciones);
  juego.dataset.nivel = String(nivel?.numero ?? 0);
  juego.dataset.fase = partida.fase;
  delete juego.dataset.toques;
  delete juego.dataset.ayudas;
  delete juego.dataset.puntos;
  delete juego.dataset.altura;
  delete juego.dataset.victoria;
  delete juego.dataset.estrellas;
  ui.avisoToque().hidden = guardado.actual.ajustes.tutorialVisto;
  ocultarAvisoEspecial();
  delete juego.dataset.especial;
  delete juego.dataset.hielo;
  aplicarEquipado();
  fauna.reiniciar(juego.dataset.escenario ?? "puerto");
  lienzo.ponerSueloMovil(opciones.plataforma !== undefined);
  lienzo.ponerTorres(opciones.torres);
  ui.juego().toggleAttribute("data-torres", opciones.torres !== undefined);
  lienzo.ponerRecord(modo === "libre" ? guardado.actual.libre.alturaRecord : null);
  densidadBaja(false);
  lienzo.reiniciarCamara();
  lienzo.reservarArriba(0);
  bucle.reiniciar();
  vigilante.reiniciar();
  (document.activeElement as HTMLElement | null)?.blur();
  cambiarEstado("jugando");
  hudPintado = "";
  actualizarHud();
}

/** Puntos del amigo si la partida (o el resultado) responde a su reto o a su partida libre. */
function puntosAmigo(modoPartida: Modo, diaPartida: number): number | null {
  if (modoPartida === "libre") {
    const codigo = codigoDeSemilla(ui.juego().dataset.semilla ?? "");
    return libreAmigo && codigo === libreAmigo.semilla ? libreAmigo.puntos : null;
  }
  // El enlace es del reto clásico: el experto y la semana no se comparan con él.
  if (!reto || modoPartida === "nivel" || modoPartida === "perdida" || modoPartida === "semana" || esExperto(modoPartida) || reto.dia !== diaPartida) return null;
  return reto.puntos;
}

/** Racha que se escribe en la tarjeta y la imagen: solo en el oficial de hoy jugado en su día. */
function rachaDelDia(dia: number): number {
  return dia === hoy && resultadoDe(dia)?.enSuDia ? rachaDeHoy(guardado.actual, hoy) : 0;
}

/** Datos de la imagen (F1) de lo que muestra el fin o la ficha de un día, con el tema y el escenario equipados. */
function datosImagen(datos: DatosFin, modoPartida: Modo, premios: Premios): DatosImagen {
  const { tema } = equipado(guardado.actual);
  const enPiezas = datos.reglas === 1;
  return {
    modo: modoPartida === "nivel" || modoPartida === "libre" || modoPartida === "semana" || modoPartida === "perdida" ? modoPartida : esExperto(modoPartida) ? "experto" : "diario",
    dia: datos.dia,
    nivel: flujo.nivel,
    estrellas: premios.nivel?.estrellas ?? 0,
    puntos: enPiezas ? datos.piezas : datos.puntos,
    enPiezas,
    altura: datos.altura,
    perfectos: datos.perfectos,
    comboMax: datos.comboMax,
    racha: modoPartida === "oficial" ? rachaDelDia(datos.dia) : 0,
    // La imagen pinta las especiales solo con reglas 3 o más (H3, impacto §5).
    formas: formasParaImagen(datos.formas, datos.reglas),
    tema: temaPorId(tema),
    escenario: escenarioPorId(escenarioALaVista(modoPartida)),
    host: location.host,
  };
}

/** Nombre del PNG descargado: `torre-diaria-<modo>.png`. */
function nombreImagen(modoPartida: Modo): string {
  return `torre-diaria-${modoPartida === "nivel" || modoPartida === "libre" || modoPartida === "semana" || modoPartida === "perdida" ? modoPartida : esExperto(modoPartida) ? "experto" : "reto"}.png`;
}

/** Datos de la tarjeta de texto (F2) para lo que muestra el fin. */
function datosTarjeta(datos: DatosFin, modoPartida: Modo, premios: Premios): DatosTarjeta {
  const origen = location.origin;
  if (modoPartida === "nivel") {
    return { modo: "nivel", nivel: flujo.nivel, estrellas: premios.nivel?.estrellas ?? 0, victoria: premios.nivel?.victoria ?? false, origen };
  }
  if (modoPartida === "perdida") return { modo: "perdida", victoria: premios.nivel?.victoria ?? false, origen };
  if (modoPartida === "libre") {
    return { modo: "libre", codigo: codigoDeSemilla(ui.juego().dataset.semilla ?? ""), puntos: datos.puntos, altura: datos.altura, origen };
  }
  if (esExperto(modoPartida)) return { modo: "experto", dia: datos.dia, puntos: datos.puntos, altura: datos.altura, origen };
  if (modoPartida === "semana") return { modo: "semana", regla: nombreRegla(datos.dia), puntos: datos.puntos, altura: datos.altura, origen };
  const enPiezas = datos.reglas === 1;
  // La racha solo se escribe en el oficial de hoy jugado en su día (recién acabado o visto después).
  const racha = modoPartida === "oficial" ? rachaDelDia(datos.dia) : 0;
  const repeticion = modoPartida === "repeticion";
  return { modo: "diario", dia: datos.dia, puntos: enPiezas ? datos.piezas : datos.puntos, altura: datos.altura, enPiezas, repeticion, racha, origen };
}

type Premios = Pick<DatosPantallaFin, "nuevoRecord" | "diario" | "monedas" | "desbloqueo" | "logro" | "nivel" | "cofre" | "objeto" | "logros">;

/** Nombre de la regla de la semana del día `dia`. */
function nombreRegla(dia: number): string {
  return tx(NOMBRE_REGLA[reglaDe(numeroSemana(dia))]);
}

/** Título del fin según el modo. */
function tituloFin(modoPartida: Modo, dia: number): string {
  if (modoPartida === "libre") return tx("partidaLibre");
  if (modoPartida === "nivel") return tx("nivelN", { nivel: String(flujo.nivel) });
  if (modoPartida === "perdida") return tx("cajaPerdida");
  if (modoPartida === "semana") return tx("tituloSemana", { regla: nombreRegla(dia) });
  if (esExperto(modoPartida)) return tx(modoPartida === "experto" ? "expertoN" : "expertoNoCuenta", { dia: String(dia) });
  return tx(modoPartida === "repeticion" ? "retoDelDiaNoCuenta" : "retoDelDia", { dia: String(dia) });
}

/** ¿Nivel pasado con la puerta del mundo siguiente aún cerrada, o caja rescatada? El botón principal del fin lleva al mapa. */
function principalAlMapa(): boolean {
  if (flujo.modo === "perdida") return finNivel?.victoria === true;
  return flujo.modo === "nivel" && finNivel?.victoria === true && !finNivel.haySiguiente && nivelPorNumero(flujo.nivel + 1) !== null;
}

/** Texto del botón principal del fin: en un nivel, «Siguiente nivel» si se ganó y hay otro, o «Mapa» si espera tras su puerta; si no, «Repetir». */
function textoPrincipal(modoPartida: Modo): string {
  if (modoPartida === "libre" || modoPartida === "semana") return tx("otraVez");
  if (modoPartida !== "nivel" && modoPartida !== "perdida") return tx("partidaLibre");
  if (principalAlMapa()) return tx("mapa");
  return tx(finNivel?.victoria && finNivel.haySiguiente ? "siguienteNivel" : "repetir");
}

/** Lo que hace el botón principal del fin (y Espacio o Intro en el fin). */
function accionPrincipal(): Accion {
  if (flujo.modo === "semana") return { tipo: "jugarSemana" };
  if (flujo.modo !== "nivel" && flujo.modo !== "perdida") return { tipo: "libre" };
  if (principalAlMapa()) return { tipo: "abrir", panel: "niveles" };
  if (flujo.modo === "perdida") return { tipo: "jugarPerdida", caja: flujo.nivel };
  return finNivel?.victoria && finNivel.haySiguiente ? { tipo: "siguienteNivel" } : { tipo: "jugarNivel", nivel: flujo.nivel };
}

function pararEstrellas(): void {
  for (const t of temporizadoresEstrellas) clearTimeout(t);
  temporizadoresEstrellas = [];
}

/** Estrellas del fin de un nivel una a una, cada una con su nota y su vibración (E3, Anexo 1, 1.6). */
function celebrarEstrellas(estrellas: number): void {
  pararEstrellas();
  for (let i = 1; i <= estrellas; i++) {
    temporizadoresEstrellas.push(
      window.setTimeout(() => {
        sonido.estrella(i);
        haptica.vibrar("estrella");
      }, ESTRELLA_MS * i),
    );
  }
}

function mostrarFin(datos: DatosFin, modoPartida: Modo, premios: Premios = {}): void {
  const record = modoPartida === "libre" ? guardado.actual.libre.record : modoPartida === "semana" ? estadoSemana(guardado.actual, datos.dia).marca : null;
  const enPiezas = datos.reglas === 1;
  modoFin = modoPartida;
  finNivel = premios.nivel ? { victoria: premios.nivel.victoria, haySiguiente: premios.nivel.haySiguiente } : null;
  textoTarjeta = generarTarjeta(datosTarjeta(datos, modoPartida, premios), idiomaActual());
  pintarFin({
    titulo: tituloFin(modoPartida, datos.dia),
    puntos: enPiezas ? datos.piezas : datos.puntos,
    enPiezas,
    altura: datos.altura,
    tarjeta: textoTarjeta,
    record,
    puntosAmigo: puntosAmigo(modoPartida, datos.dia),
    principal: textoPrincipal(modoPartida),
    principalMapa: principalAlMapa(),
    ...premios,
  });
  const juego = ui.juego();
  juego.dataset.puntos = String(datos.puntos);
  juego.dataset.altura = String(datos.altura);
  cambiarEstado("fin");
  mascotaFin.poner(premios.nivel ? (premios.nivel.victoria ? GESTOS.celebra : GESTOS.anima) : premios.nuevoRecord || premios.diario?.medalla ? GESTOS.celebra : GESTOS.tranquila);
  pintarInicioActual();
  if (premios.nivel) celebrarEstrellas(premios.nivel.estrellas);
  // La imagen se genera ya, con el panel visible, para que «Compartir» no tenga que esperar (impacto, F3).
  // Ya sin miniatura en el fin (C12): la hoja de compartir del sistema la enseña.
  imagenFin.preparar(datosImagen(datos, modoPartida, premios), nombreImagen(modoPartida));
  lienzo.ponerRecord(null);
  reservarTarjeta();
}

/** Lo que tapa la tarjeta de fin por arriba, para que la cámara deje la cima debajo. */
function reservarTarjeta(): void {
  const zona = ui.zona().getBoundingClientRect();
  lienzo.reservarArriba(ui.fin().getBoundingClientRect().bottom - zona.top);
}

/** Lo que gana de más una partida que cuenta (E, quinta versión), o `null` si no se ha cobrado. */
type Extra = PremiosDePartida | null;

/**
 * Misiones, cofre y logros de la partida: va dentro del mismo `cambiar` que la cobra, sobre lo releído `antes`.
 * Si el reloj se ha corregido a media partida, cuenta en hoy y no en un día futuro, que volvería a parar las misiones.
 */
function premiar(antes: Progreso, cobrada: Progreso, partidaContada: PartidaContada): PremiosDePartida {
  return premiarPartida(antes, cobrada, Math.min(diaEmpezada, hoy), partidaContada);
}

/** Las líneas del cofre y de los logros en el fin. Sus monedas no van en las de la partida. */
function textosExtra(extra: Extra): Pick<Premios, "cofre" | "logros"> {
  if (!extra) return {};
  const { cofre, logros, monedasLogros } = extra;
  return {
    cofre: cofre ? tx("finCofre", { cofre: textoCofre(cofre, idiomaActual()) }) : null,
    logros:
      logros.length === 0 ? null
      : logros.length === 1 ? tx("finLogro", { logro: textoLogro(logros[0]!, idiomaActual()), n: monedasLogros })
      : tx("finLogros", { cuantos: logros.length, n: monedasLogros }),
  };
}

/**
 * Cobra la partida acabada (C2, D1): la libre suma monedas y récord; la
 * oficial guarda el día con su medalla, racha y premio; el reto experto, el suyo
 * sin racha (E3, quinta versión); la de la semana, sus monedas y, al llegar a
 * la meta, el premio; las repeticiones, nada.
 * Avisa de los escenarios que se desbloquean.
 */
function cobrar(actual: Partida, modo: Modo, dia: number): Premios {
  const r = actual.resultado();
  const partidaAcabada: PartidaAcabada = {
    id: idPartida,
    puntos: r.puntos,
    piezas: r.piezas,
    perfectos: r.perfectos,
    comboMax: r.comboMax,
    alturaMax: r.alturaMax,
    // Las monedas de las doradas (H2) llegan al saldo por aquí; en los niveles no se cobran.
    doradas: r.doradas,
    // Las de la ventaja (D3), solo en la libre: en los demás modos `ventajaMonedas` va vacía.
    extra: monedasDeVentaja(ventajaMonedas, r),
  };
  const antes = guardado.releer();
  const premios: Premios = {};
  let ganado: Extra = null;
  if (modo === "libre") {
    // Monedas y récord salen de lo que se ha guardado: si la partida ya se cobró, ni lo uno ni lo otro.
    let libre: LibreCobrada | null = null;
    guardado.cambiar((p) => {
      libre = cobrarLibre(p, partidaAcabada);
      if (!libre.nuevo) return libre.progreso;
      ganado = premiar(p, libre.progreso, partidaAcabada);
      return ganado.progreso;
    });
    const hecho = libre as LibreCobrada | null;
    premios.monedas = hecho?.nuevo ? hecho.monedas : null;
    premios.nuevoRecord = hecho?.nuevoRecord ?? false;
  } else if (modo === "oficial") {
    // Con dos pestañas vale la primera oficial que acaba (D4): el cambio se aplica sobre lo releído.
    let oficial: Oficial | null = null;
    guardado.cambiar((p) => {
      oficial = registrarOficial(p, dia, diaEmpezada, { ...partidaAcabada, altura: r.altura, indices: r.indices });
      if (!oficial.nuevo) return oficial.progreso;
      ganado = premiar(p, oficial.progreso, partidaAcabada);
      return ganado.progreso;
    });
    const hecho = oficial as Oficial | null;
    const medalla = medallaDePuntos(r.puntos);
    const racha = rachaDeHoy(guardado.actual, diaEmpezada);
    if (hecho?.nuevo) {
      premios.monedas = hecho.monedas;
      const cola = dia === diaEmpezada ? tx("rachaDias", { n: racha }) : tx("atrasadoNoSuma");
      premios.diario = { medalla, texto: textoDiario(medalla, cola) };
    } else {
      premios.monedas = null;
      premios.diario = { medalla: null, texto: tx("yaJugado") };
    }
  } else if (modo === "experto") {
    // Como el oficial: con dos pestañas vale el primero que acaba.
    let experto: ExpertoRegistrado | null = null;
    guardado.cambiar((p) => {
      experto = registrarExperto(p, dia, diaEmpezada, { ...partidaAcabada, altura: r.altura });
      if (!experto.nuevo) return experto.progreso;
      ganado = premiar(p, experto.progreso, partidaAcabada);
      return ganado.progreso;
    });
    const hecho = experto as ExpertoRegistrado | null;
    premios.monedas = hecho?.nuevo ? hecho.monedas : null;
    premios.diario = hecho?.nuevo ? { medalla: hecho.medalla, texto: hecho.medalla ? nombreMedalla(hecho.medalla) : tx("sinMedalla") } : { medalla: null, texto: tx("yaJugado") };
  } else if (modo === "semana") {
    let semana: SemanaCobrada | null = null;
    guardado.cambiar((p) => {
      semana = cobrarSemana(p, diaEmpezada, hoy, partidaAcabada);
      if (!semana.nuevo) return semana.progreso;
      ganado = premiar(p, semana.progreso, partidaAcabada);
      return ganado.progreso;
    });
    const hecho = semana as SemanaCobrada | null;
    premios.monedas = hecho?.nuevo ? hecho.monedas : null;
    premios.nuevoRecord = hecho?.nuevaMarca ?? false;
    premios.logro = hecho?.premio ? tx("finSemana", { n: hecho.premio }) : null;
  } else {
    premios.monedas = null;
  }
  // Un escenario por altura o racha, o un tema de racha (E4, quinta versión).
  const nuevo = [...nuevosEscenarios(antes, guardado.actual), ...nuevosTemas(antes, guardado.actual)][0];
  premios.desbloqueo = nuevo ? { id: nuevo.id, texto: tx(nuevo.tipo === "tema" ? "nuevoTema" : "nuevoEscenario", { nombre: nombreDe(nuevo, idiomaActual()) }) } : null;
  return { ...premios, ...textosExtra(ganado), desbloqueo: premios.desbloqueo ?? desbloqueoAdorno(ganado) };
}

/** El adorno que se acaba de ganar (5.2, sexta versión), con su «Usar». */
function desbloqueoAdorno(extra: Extra): { id: string; texto: string } | null {
  const adorno = extra?.adornos[0];
  return adorno ? { id: adorno.id, texto: tx("nuevoAdorno", { nombre: nombreAdorno(adorno, idiomaActual()) }) } : null;
}

/**
 * Cobra un nivel acabado (E1): guarda la mejor marca de estrellas y da 20
 * monedas por estrella nueva (y 200 al completar el mundo con 3 en todo).
 */
function cobrarNivel(actual: Partida, numero: number): Premios {
  const nivel = nivelPorNumero(numero);
  if (!nivel) return {};
  const r = actual.resultado();
  const estrellas = estrellasDe(nivel, r);
  let registro: NivelRegistrado | null = null;
  let ganado: Extra = null;
  const antes = guardado.releer();
  guardado.cambiar((p) => {
    registro = registrarNivel(p, numero, estrellas, r.victoria);
    const acabada: PartidaAcabada = {
      id: idPartida,
      puntos: r.puntos,
      piezas: r.piezas,
      perfectos: r.perfectos,
      comboMax: r.comboMax,
      alturaMax: r.alturaMax,
    };
    ganado = premiar(p, sumarEstadisticas(contarDerrota(registro.progreso, numero, r.victoria), acabada), { ...acabada, nivelGanado: r.victoria });
    return MEDICION_ACTIVA ? contarFallo(p, ganado.progreso, numero, r.victoria) : ganado.progreso;
  });
  const hecho = registro as NivelRegistrado | null;
  // Lo que se abre con este nivel (D4); guardar se explica en la primera partida que lo tenga.
  const abiertas = FUNCIONES.map((f) => f.id).filter((id) => !funcionAbierta(antes, id) && funcionAbierta(guardado.actual, id));
  const completado = { puerto: "puertoCompletado", ciudad: "ciudadCompletada", nubes: "nubesCompletadas", glaciar: "glaciarCompletado" } as const;
  const logros = [
    ...abiertas.map((id) => tx("novedadFuncion", { nombre: nombreFuncion(id, idiomaActual()) })),
    ...(hecho?.mundoCompletado ? [tx(completado[nivel.mundo])] : []),
  ];
  const juego = ui.juego();
  juego.dataset.victoria = String(r.victoria);
  juego.dataset.estrellas = String(estrellas);
  return {
    // Las monedas de las estrellas nuevas se cobran (registrarNivel), pero el fin de un nivel no las enseña (C14).
    monedas: null,
    nivel: {
      objetivo: textoObjetivo({ objetivo: nivel.objetivo, vidas: vidasNivel }, idiomaActual()),
      estrellas,
      victoria: r.victoria,
      haySiguiente: nivelDisponible(guardado.actual, numero + 1),
      requisitos: nivel,
    },
    logro: logros.length > 0 ? logros.join(". ") : null,
    desbloqueo: desbloqueoAdorno(ganado),
    ...textosExtra(ganado),
  };
}

/** Una Caja perdida acabada (séptima versión): si se rescata, su dibujo de piezas; sin monedas, estrellas ni misiones. */
function cobrarPerdida(actual: Partida, numero: number): Premios {
  const caja = perdidaPorNumero(numero);
  if (!caja) return {};
  const { victoria } = actual.resultado();
  const antes = guardado.releer();
  if (victoria) guardado.cambiar((p) => rescatar(p, caja.id));
  ui.juego().dataset.victoria = String(victoria);
  // Con la última llega también el Tesoro, que es el que se anuncia.
  const nuevo = nuevosTemas(antes, guardado.actual).at(-1);
  return {
    monedas: null,
    nivel: { objetivo: textoObjetivo({ objetivo: caja.objetivo, vidas: vidasNivel }, idiomaActual()), estrellas: 0, victoria, haySiguiente: false, requisitos: null },
    desbloqueo: nuevo ? { id: nuevo.id, texto: tx("nuevoTema", { nombre: nombreDe(nuevo, idiomaActual()) }) } : null,
  };
}

function terminar(actual: Partida): void {
  const { puntos, altura, formas, piezas, perfectos, comboMax } = actual.resultado();
  const { modo, dia } = flujo;
  const antes = guardado.releer();
  const premios = modo === "nivel" ? cobrarNivel(actual, flujo.nivel) : modo === "perdida" ? cobrarPerdida(actual, flujo.nivel) : cobrar(actual, modo, dia);
  // «Nuevo objeto: Reloj de arena. Te regalamos 2» (I3).
  const nuevos = objetosNuevos(antes, guardado.actual);
  const objeto = nuevos.length > 0 ? nuevos.map((o) => tx("nuevoObjeto", { nombre: nombreObjeto(o.id, idiomaActual()), n: REGALO_DESBLOQUEO })).join(" ") : null;
  // El tema sigue de fondo, más bajo, y encima suena cómo ha ido.
  if (premios.nivel?.victoria) sonido.record();
  else sonido.fin();
  if (rachaPendiente) {
    rachaPendiente = false;
    revisarRacha();
  }
  ui.juego().dataset.toques = JSON.stringify(toques);
  ui.juego().dataset.ayudas = JSON.stringify(ayudas);
  // La última pieza caída sigue cayendo en pantalla aunque la partida ya la haya retirado.
  const final = actual.estado();
  caidas.observar(final.cuerpos, 1, PASO_MS, performance.now(), final.plataforma);
  // En un nivel, la última pieza suma y acaba en el mismo paso: el HUD se pone al día antes de cerrar.
  actualizarHud();
  partida = null;
  actuar({ tipo: "terminar" });
  ui.contador().textContent = `${formatearPuntos(puntos)} · ${formatearAltura(altura)}`;
  hudPintado = "";
  mostrarFin({ dia, puntos, altura, piezas, formas, reglas: REGLAS, perfectos, comboMax }, modo, { ...premios, objeto });
}

/**
 * Al perder la última vida en la libre (I3, impacto R-4): si hay con qué
 * pagar y no se ha ofrecido aún, «¿Seguir?» con la partida quieta. Devuelve
 * si se ha ofrecido; si no, la partida se cierra como siempre.
 */
function ofrecerSeguir(actual: Partida): boolean {
  if (seguirOfrecido || actual.resultado().victoria) return false;
  const pagos = pagosSeguir(guardado.releer(), { modo: flujo.modo, puntos: actual.estado().puntos, video: anuncios.disponible("recompensado") });
  if (pagos.length === 0) return false;
  seguirOfrecido = true;
  actuar({ tipo: "ofrecerSeguir" });
  return flujo.pantalla === "seguir";
}

function mostrarSeguir(): void {
  const actual = partida;
  if (!actual) return;
  const p = guardado.actual;
  const pagos = pagosSeguir(p, { modo: flujo.modo, puntos: actual.estado().puntos, video: anuncios.disponible("recompensado") });
  pintarSeguir({ puntos: actual.estado().puntos, corazones: p.objetos.corazon, precio: objetoPorId("corazon").precio, pagos });
  // La primera vez, una línea explica el corazón (C25).
  ui.seguirNovedad().hidden = visto(p, "objeto-corazon");
  if (!visto(p, "objeto-corazon")) guardado.cambiar((q) => marcar(q, "objeto-corazon"));
  actualizarHud();
  ui.avisoToque().hidden = true;
  cambiarEstado("seguir");
  // El foco va al título, no a un botón de pago: el Espacio o el Intro que el
  // jugador ya traía no gasta nada (y los botones esperan `ESPERA_FIN_MS`).
  ui.seguirTitulo().focus();
}

/** Paga y sigue (I3): la partida pone 1 vida y cuelga la siguiente pieza; el «seguir» va a `data-ayudas` (R3). */
function seguirCon(pago: PagoSeguir): void {
  const actual = partida;
  if (!actual || flujo.pantalla !== "seguir" || !finListo()) return;
  if (pago !== "video" && pagarSeguir(guardado.releer(), pago) === guardado.actual) return;
  const paso = actual.pasos;
  if (!actual.seguir()) return;
  if (pago !== "video") guardado.cambiar((p) => pagarSeguir(p, pago));
  ayudas.push({ paso, tipo: "seguir" });
  hudPintado = "";
  barraPintada = "";
  actuar({ tipo: "seguirTrasPerder" });
}

/** «No, ver resultado»: la partida acaba sin gastar nada. */
function noSeguir(): void {
  if (partida && flujo.pantalla === "seguir" && finListo()) terminar(partida);
}

/**
 * Usa un objeto de la barra con la pieza colgando (I3): lo gasta, lo guarda y
 * lo anota en `data-ayudas` con su paso (R3). Con 0, abre la Tienda (pestaña
 * Objetos) encima de la partida, que queda quieta (impacto R-6).
 */
function usarObjeto(objeto: "reloj" | "cemento"): void {
  const actual = partida;
  if (!actual || flujo.pantalla !== "jugando") return;
  if (guardado.releer().objetos[objeto] <= 0) {
    actuar({ tipo: "abrir", panel: "tienda" });
    return;
  }
  const paso = actual.pasos;
  if (!actual.usar(objeto)) return;
  ayudas.push({ paso, tipo: objeto });
  guardado.cambiar((p) => gastarObjeto(p, objeto));
  sonido.tic();
  // Sin foco en el botón: Espacio vuelve a soltar la pieza.
  (document.activeElement as HTMLElement | null)?.blur();
  actualizarBarra(actual);
}

/** Guarda la pieza que cuelga o la cambia por la guardada (D2); se anota en `data-ayudas` con su paso, como los objetos (R3). */
function guardarPieza(): void {
  const actual = partida;
  if (!actual || flujo.pantalla !== "jugando") return;
  const paso = actual.pasos;
  if (!actual.guardar()) return;
  ayudas.push({ paso, tipo: "guardar" });
  sonido.tic();
  // Sin foco en el botón: Espacio vuelve a soltar la pieza.
  (document.activeElement as HTMLElement | null)?.blur();
  actualizarBarra(actual);
}

/**
 * Barra de objetos (I3): en la libre y en los niveles, y el botón de guardar en
 * las partidas que lo tienen (D2); los botones, activos
 * solo si usarlos haría algo: con la pieza colgando, sin otro reloj activo y,
 * el cemento, sobre una pieza que no es especial.
 */
function actualizarBarra(actual: Partida): void {
  const p = guardado.actual;
  const visible = flujo.modo === "libre" || flujo.modo === "nivel";
  const reloj = actual.puedeUsar("reloj");
  const cemento = actual.puedeUsar("cemento");
  const { reloj: anillo, guardada } = actual.estado();
  const guardar = actual.puedeGuardar();
  if (visible) avisarObjetos(p);
  if (guardar) avisarMecanica("guardar");
  const clave = `${visible}|${conGuardar}|${guardar}|${guardada ? `${guardada.pieza.forma}${guardada.pieza.ancho}${guardada.pieza.alto}${guardada.pieza.color}${guardada.especial}${guardada.hielo}` : ""}|${reloj}|${cemento}|${p.objetos.reloj}|${p.objetos.cemento}|${p.objetos.desbloqueados.join()}|${anillo.quedan}|${anillo.acabando}`;
  if (clave === barraPintada) return;
  barraPintada = clave;
  const de = (objeto: "reloj" | "cemento") => ({ desbloqueado: visible && p.objetos.desbloqueados.includes(objeto), cuantos: p.objetos[objeto], activo: objeto === "reloj" ? reloj : cemento });
  const relleno = guardada && (guardada.especial ? ESPECIALES_DIBUJO[guardada.especial].relleno : guardada.hielo ? HIELO_DIBUJO.relleno : temaPorId(equipado(p).tema).piezas[guardada.pieza.color]!);
  pintarBarraObjetos(
    { reloj: de("reloj"), cemento: de("cemento") },
    conGuardar ? { activo: guardar, guardada: guardada && relleno ? { pieza: guardada.pieza, relleno } : null } : null,
    anillo,
  );
}

/**
 * Abre Retos, Misiones, Niveles, Tienda o Ajustes encima de la pantalla que hubiera (si
 * era una partida, queda en pausa). Con `nivel`, el mapa abre su ventana (C13).
 */
function mostrarPanel(panel: Panel, nivel?: number): void {
  // Tras la historia o el tutorial se vuelve a Ajustes: quien los abrió sigue siendo el mismo y el foco va a su botón.
  const { estado } = ui.juego().dataset;
  const vuelve = estado === "historia" ? ui.ajustesHistoria() : estado === "tutorial" ? ui.ajustesTutorial() : null;
  if (!vuelve) abridor = document.activeElement instanceof HTMLButtonElement ? document.activeElement : null;
  // El mapa abierto desde el fin deja el fin: debajo queda el inicio (C13).
  if (ui.juego().dataset.estado === "fin" && flujo.debajo === "inicio") {
    prepararInicio();
    abridor = null;
  }
  cambiarEstado(panel, flujo.debajo);
  ui.avisoToque().hidden = true;
  // Lo que ya se puede comprar queda visto: el punto de la Tienda se va (sexta versión).
  if (panel === "tienda" && verTienda(guardado.actual) !== guardado.actual) guardado.cambiar(verTienda);
  if (panel === "retos") panelRetos.abrir();
  else if (panel === "misiones") panelMisiones.abrir();
  else if (panel === "niveles") panelNiveles.abrir(nivel);
  else if (panel === "tienda") panelTienda.abrir(guardado.actual);
  else pintarAjustes();
  if (panel === "ajustes") vuelve?.focus();
  pintarInicioActual();
}

/** Cierra el panel o la pausa y vuelve a la pantalla de debajo; la partida en pausa sigue sin saltos. */
function volver(pantalla: Exclude<Pantalla, Panel>): void {
  cambiarEstado(pantalla);
  vaciarMensaje();
  const anterior = abridor;
  abridor = null;
  if (pantalla === "jugando") {
    bucle.reiniciar();
    vigilante.reiniciar();
    ui.avisoToque().hidden = guardado.actual.ajustes.tutorialVisto;
    // Sin foco en ningún botón: Espacio vuelve a soltar la pieza.
    (document.activeElement as HTMLElement | null)?.blur();
    return;
  }
  // El foco vuelve al botón que abrió el panel, si se sigue viendo.
  if (anterior?.isConnected && anterior.checkVisibility()) anterior.focus();
  if (pantalla === "inicio") {
    pintarInicioActual();
    // Desde el mapa abierto en el fin (C13) no hay botón que recuerde: el foco va a «Jugar».
    if (!anterior) ui.botonJugar().focus();
  } else if (pantalla === "fin") {
    reservarTarjeta();
    mascotaFin.seguir();
  }
}

/**
 * Tras comprar o equipar: se guarda, se aplica al lienzo y se repintan barra y
 * panel. El mensaje solo se ve en la pestaña Monedas; en las demás es solo
 * para lectores de pantalla y la tarjeta `latir` late (C2).
 */
function cambiarTienda(cambio: (p: typeof guardado.actual) => typeof guardado.actual, mensaje: string, latir?: string): void {
  guardado.cambiar(cambio);
  aplicarEquipado();
  pintarInicioActual();
  ui.mensajeTienda().textContent = mensaje;
  ui.mensajeTienda().classList.toggle("solo-lectores", !(flujo.pantalla === "tienda" && panelTienda.enMonedas));
  if (flujo.pantalla === "tienda") {
    panelTienda.pintar(guardado.actual);
    if (latir) panelTienda.latir(latir);
  }
  if (flujo.pantalla === "retos") panelRetos.pintar();
  if (flujo.pantalla === "misiones") panelMisiones.pintar();
}

const panelNiveles = new PanelNiveles(
  {
    jugar: (nivel) => actuar({ tipo: "jugarNivel", nivel }),
    jugarPerdida: (caja) => actuar({ tipo: "jugarPerdida", caja }),
    verHistoria: (escena) => actuar({ tipo: "verHistoria", escena }),
    precargarHistoria: (escena) => musica.precargar(`historia-${escena}`),
    verMundos: (mundos) => guardado.cambiar((p) => ({ ...p, v6: { ...p.v6, mundos: [...new Set([...p.v6.mundos, ...mundos])] } })),
  },
  () => guardado.actual,
);

const panelTienda = new PanelTienda(
  {
    // Comprar un tema, un gancho o una estela lo pone al momento: se ve lo que se ha ganado.
    comprar: (id) => {
      const puede = comprar(guardado.releer(), id) !== guardado.actual;
      const mensaje = id === CONGELADOR.id ? tx("tienesN", { nombre: nombreDe(CONGELADOR, idiomaActual()), n: guardado.actual.racha.congeladores + 1 }) : tx(TEMAS.some((t) => t.id === id) ? "temaComprado" : "gruaComprado", { nombre: nombreDe({ id }, idiomaActual()) });
      cambiarTienda(
        (p) => {
          const comprado = comprar(p, id);
          return comprado === p ? p : equipar(comprado, id);
        },
        puede ? mensaje : "",
        puede ? id : undefined,
      );
    },
    equipar: (id) => cambiarTienda((p) => equipar(p, id), ""),
    comprarObjeto: (id) => {
      const puede = comprarObjeto(guardado.releer(), id) !== guardado.actual;
      cambiarTienda((p) => comprarObjeto(p, id), puede ? tx("tienesN", { nombre: nombreObjeto(id, idiomaActual()), n: guardado.actual.objetos[id] + 1 }) : "", puede ? id : undefined);
    },
    // Vídeos (K2): el premio solo con «visto»; con «cancelado» o «error», nada y el botón sigue.
    // El mensaje, solo si de verdad se cobra (otra pestaña puede haberlo cobrado mientras tanto).
    verVideoMonedas: () => {
      void anuncios.recompensado("monedas").then((resultado) => {
        if (resultado !== "visto") return cambiarTienda((p) => p, tx("sinVideo"));
        const da = cobrarVideoMonedas(guardado.releer(), Date.now()) !== guardado.actual;
        cambiarTienda((p) => cobrarVideoMonedas(p, Date.now()), da ? tx("masMonedas", { n: MONEDAS_VIDEO }) : "");
      });
    },
    verVideoObjeto: (id) => {
      void anuncios.recompensado("objeto").then((resultado) => {
        if (resultado !== "visto") return cambiarTienda((p) => p, tx("sinVideo"));
        const da = cobrarObjetoVideo(guardado.releer(), Date.now(), id) !== guardado.actual;
        cambiarTienda((p) => cobrarObjetoVideo(p, Date.now(), id), da ? tx("tienesN", { nombre: nombreObjeto(id, idiomaActual()), n: guardado.actual.objetos[id] + 1 }) : "", da ? id : undefined);
      });
    },
    // Pagos (K1): solo con «pagado» se acredita, una vez por transacción.
    pagar: (id) => {
      if (!productoDisponible(guardado.releer(), id)) return;
      void pagos.comprar(id).then((resultado) => {
        if (resultado.estado === "pagado") {
          const { monedas } = productoPorId(id);
          cambiarTienda((p) => acreditarCompra(p, id, resultado.transaccion, Date.now()), monedas > 0 ? tx("masMonedas", { n: monedas }) : tx("packAnadido"));
        } else {
          cambiarTienda((p) => p, tx(resultado.estado === "pendiente" ? "pagoPendiente" : "sinCobrar"));
        }
      });
    },
  },
  () => guardado.actual,
  () => ({ productos: pagos.disponible() ? pagos.productos() : [], video: anuncios.disponible("recompensado"), ahora: Date.now() }),
);

/** Prepara la imagen de un día jugado al pintar su ficha en Retos (F3). */
function prepararDia(dia: number): void {
  const jugado = resultadoDe(dia);
  const { tema, escenario } = equipado(guardado.actual);
  const clave = `${dia}|${tema}|${escenario}`;
  if (!jugado || (clave === claveImagenDia && imagenDia.archivo)) return;
  claveImagenDia = clave;
  imagenDia.preparar(datosImagen(datosDeDia(dia, jugado), "oficial", {}), nombreImagen("oficial"));
}

/** Descarga la imagen de un día desde su ficha. */
async function descargarDia(dia: number): Promise<string> {
  prepararDia(dia);
  const blob = await imagenDia.blob();
  if (!blob) return tx("errorImagen");
  descargar(blob, nombreImagen("oficial"));
  return "";
}

/** Un día guardado desde su ficha: con `navigator.share` (con la imagen si se admite) o el texto copiado. */
async function compartirDia(dia: number): Promise<string> {
  const jugado = resultadoDe(dia);
  if (!jugado) return "";
  prepararDia(dia);
  const enPiezas = jugado.reglas === 1;
  const texto = generarTarjeta({ modo: "diario", dia, puntos: enPiezas ? jugado.piezas : jugado.puntos, altura: jugado.altura, enPiezas, origen: location.origin }, idiomaActual());
  if (typeof navigator.share === "function") {
    const resultado = await compartir(texto, puedeCompartirArchivos() ? imagenDia.archivo : null);
    if (resultado === "sinPermiso") ui.fichaDescargar().hidden = false;
    return resultado === "error" ? tx("errorCompartir") : "";
  }
  return tx((await copiar(texto)) ? "copiado" : "errorCopiar");
}

const panelRetos = new PanelRetos(
  {
    jugar: (dia) => actuar({ tipo: "jugarDia", dia }),
    repetir: (dia) => actuar({ tipo: "repetirDia", dia }),
    jugarExperto: (dia) => actuar({ tipo: "jugarExperto", dia }),
    repetirExperto: (dia) => actuar({ tipo: "repetirExperto", dia }),
    jugarSemana: () => actuar({ tipo: "jugarSemana" }),
    compartir: compartirDia,
    preparar: prepararDia,
    descargar: descargarDia,
    comprarCongelador: () => cambiarTienda((p) => comprar(p, "congelador"), ""),
    revisarDia: () => {
      guardado.releer();
      if (!actualizarHoy()) return false;
      revisarRachaAlCambiarDeDia();
      return true;
    },
  },
  () => ({ progreso: guardado.actual, hoy }),
);

const panelMisiones = new PanelMisiones(
  { ponerAdorno: (id) => cambiarTienda((p) => equiparAdorno(p, id), "") },
  () => ({ progreso: guardado.actual, hoy }),
);

function actualizarHud(): void {
  if (!partida) return;
  const { puntos, vidas, combo } = partida.estado();
  // En la semana, la meta hasta cobrar su premio y, después, la mejor marca.
  const semana = flujo.modo === "semana" ? estadoSemana(guardado.actual, flujo.dia) : null;
  const record = flujo.modo === "libre" ? guardado.actual.libre.record : semana?.premiada ? semana.marca : null;
  const objetivo = objetivoDePartida();
  const metaSemana = semana && !semana.premiada ? tx("metaPuntos", { n: semana.meta }) : null;
  const clave = `${puntos}|${vidas}|${combo}|${record}|${flujo.nivel}`;
  if (clave === hudPintado) return;
  hudPintado = clave;
  pintarHud({ puntos, vidas, vidasMax: VIDAS_MAX, combo, record, meta: objetivo ? textoMeta(objetivo, idiomaActual()) : metaSemana });
}


/** Aplica los pasos que tocan. Un toque se aplica en el siguiente paso y se anota su número. */
function avanzar(pasos: number): void {
  const actual = partida;
  // En la pausa o con un panel abierto encima, la partida queda quieta.
  if (!actual || flujo.pantalla !== "jugando") return;
  for (let i = 0; i < pasos; i++) {
    if (pendiente) {
      pendiente = false;
      const paso = actual.pasos;
      if (actual.soltar()) toques.push(paso);
    }
    actual.paso();
    const eventos = actual.tomarEventos();
    if (eventos.length > 0) reaccionar(actual, eventos);
    if (actual.terminada) {
      if (!ofrecerSeguir(actual)) terminar(actual);
      return;
    }
  }
  const juego = ui.juego();
  juego.dataset.fase = actual.fase;
  // Posición de la pieza que cuelga y del objetivo, para que las pruebas toquen sobre la torre.
  const estado = actual.estado();
  const { colgada, objetivo } = estado;
  juego.dataset.x = colgada ? colgada.x.toFixed(2) : "";
  juego.dataset.objetivo = objetivo.toFixed(2);
  // Desvío del viento de esta pieza y sitio de la plataforma móvil (D1), en metros.
  juego.dataset.viento = estado.viento.toFixed(2);
  juego.dataset.plataforma = estado.plataforma.toFixed(2);
  // Dónde hay que soltar para que caiga centrada: sin viento, el objetivo.
  juego.dataset.punteria = estado.punteria.toFixed(2);
  // Quién está posado y dónde (novena versión).
  if (estado.bicho) juego.dataset.bicho = `${estado.bicho.tipo},${estado.bicho.x.toFixed(2)}`;
  else delete juego.dataset.bicho;
  if (colgada && estado.viento !== 0) avisarMecanica("viento");
  if (colgada && estado.plataforma !== 0) avisarMecanica("plataforma");
  // La primera pieza de hielo, al colgar (sexta versión).
  if (colgada?.hielo) avisarMecanica("hielo");
  // Lo de la décima y la undécima versión: lo dice la mascota la primera vez.
  if (colgada && estado.balanceo) avisarMecanica("grua");
  if (colgada && estado.balcones) avisarMecanica("balcones");
  if (colgada && estado.bases) avisarMecanica("torres");
  if (colgada && estado.bicho) avisarMecanica(estado.bicho.tipo === "carpintero" ? "pica" : estado.bicho.tipo);
  if (colgada && estado.bandada) avisarMecanica("bandada");
  // Velocidad de la pieza que cuelga (B1, reglas 3): la calcula la partida con el ritmo.
  juego.dataset.velocidad = colgada ? String(colgada.velocidad) : "";
  // La capa de la música sigue al combo, la altura y la velocidad (D3); cambia al empezar el compás.
  if (colgada) velocidadMusica = colgada.velocidad;
  musica.pedirCapa({ combo: estado.combo, altura: estado.altura, velocidad: velocidadMusica });
  juego.dataset.pasos = String(actual.pasos);
  // Especial de la pieza que cuelga (H3), para las pruebas; la primera de cada tipo, con aviso.
  if (colgada?.especial) {
    juego.dataset.especial = colgada.especial;
    avisarEspecial(colgada.especial);
  } else {
    delete juego.dataset.especial;
  }
  if (colgada?.hielo) juego.dataset.hielo = "";
  else delete juego.dataset.hielo;
  if (pasos > 0) observar(estado, pasos);
  actualizarHud();
  actualizarBarra(actual);
  pintarEfectos();
}

/**
 * La primera vez que cuelga cada tipo de especial en este navegador, un aviso
 * de 2,5 s que no para la partida (H3). Se guarda en `vistos`; si el
 * almacenamiento falla, se recuerda solo en memoria.
 */
function avisarEspecial(especial: Especial): void {
  if (guardado.actual.vistos.includes(especial) || avisoVisible()) return;
  guardado.cambiar((p) => (p.vistos.includes(especial) ? p : { ...p, vistos: [...p.vistos, especial] }));
  mostrarAviso(avisoEspecial(especial, idiomaActual()), especial, AVISO_ESPECIAL_MS);
  ui.avisoEspecial().dataset.especial = especial;
}

/**
 * La primera vez que el reloj o el cemento salen en la barra durante una
 * partida, un aviso de 3 s que no la para (C25). Usa el mismo componente que el
 * de las especiales. Con otro aviso a la vista, espera a que se oculte.
 */
function avisarObjetos(p: typeof guardado.actual): void {
  if (avisoVisible()) return;
  for (const objeto of ["reloj", "cemento"] as const) {
    const aviso: Aviso = `objeto-${objeto}`;
    if (!p.objetos.desbloqueados.includes(objeto) || visto(p, aviso)) continue;
    guardado.cambiar((q) => marcar(q, aviso));
    mostrarAviso(tx(objeto === "reloj" ? "avisoObjetoReloj" : "avisoObjetoCemento"), aviso, AVISO_NOVEDAD_MS);
    return;
  }
}

/**
 * La primera vez de cada mecánica (D4): su símbolo y una frase corta
 * (sexta versión). Como los objetos, espera a que no haya otro aviso.
 */
function avisarMecanica(aviso: Simbolo): void {
  if (avisoVisible() || visto(guardado.actual, aviso)) return;
  guardado.cambiar((q) => marcar(q, aviso));
  mostrarAviso(tx(AVISO_MECANICA[aviso]), aviso, AVISO_NOVEDAD_MS, iconoSimbolo(aviso));
}

/**
 * Aviso de novedad en partida (`#aviso-especial`): `aviso` va a `data-aviso`,
 * sin recoger toques. Sale bajo los puntos, en el sitio del combo y la meta.
 */
function mostrarAviso(texto: string, aviso: string, duracion: number, simbolo?: SVGSVGElement): void {
  const nodo = ui.avisoEspecial();
  const dice = document.createElement("span");
  dice.textContent = texto;
  nodo.replaceChildren(mascotaAviso.canvas, ...(simbolo ? [simbolo] : []), dice);
  ui.hud().classList.add("con-aviso");
  delete nodo.dataset.especial;
  nodo.dataset.aviso = aviso;
  nodo.hidden = false;
  clearTimeout(temporizadorAviso);
  temporizadorAviso = window.setTimeout(ocultarAvisoEspecial, duracion);
  mascotaAviso.poner(["hielo", "viento", "pica", "bandada", "jefe"].includes(aviso) ? GESTOS.asustada : GESTOS.explica);
  sonido.habla();
}

/** ¿Hay un aviso en `#aviso-especial` a la vista? Uno nuevo no lo pisa: espera, sin marcarse visto (C25, C26). */
function avisoVisible(): boolean {
  return !ui.avisoEspecial().hidden;
}

function ocultarAvisoEspecial(): void {
  clearTimeout(temporizadorAviso);
  ui.avisoEspecial().hidden = true;
  ui.hud().classList.remove("con-aviso");
}

/** Centro de los iconos de vidas, en píxeles reales del lienzo: ahí vuela el corazón de vida extra. */
function destinoVida(): { x: number; y: number } {
  const vidas = ui.vidas().getBoundingClientRect();
  const lienzoCaja = ui.lienzo().getBoundingClientRect();
  const ratio = ratioDePantalla();
  return { x: (vidas.left + vidas.width / 2 - lienzoCaja.left) * ratio, y: (vidas.top + vidas.height / 2 - lienzoCaja.top) * ratio };
}

function posicion(estado: EstadoPartida, pieza: Pieza | undefined): { x: number; y: number } | null {
  const cuerpo = pieza && estado.cuerpos.find((c) => c.pieza === pieza);
  return cuerpo ? { x: cuerpo.x, y: cuerpo.y + pieza.alto / 2 } : null;
}

/** Efectos de cada evento de la partida (A3). Solo leen el estado: no cambian la física. */
function reaccionar(actual: Partida, eventos: Evento[]): void {
  const ahora = performance.now();
  const estado = actual.estado();
  efectos.ponerPlataforma(estado.plataforma);
  for (const evento of eventos) {
    if (evento.tipo === "soltada") {
      // Lo que se va a desviar esta pieza, para las pruebas (D1).
      ui.juego().dataset.desvio = (evento.destino - evento.x).toFixed(2);
      const pieza = estado.cuerpos.at(-1)?.pieza;
      if (!pieza) continue;
      soltadas.set(evento.indice, pieza);
      efectos.soltada(pieza, ahora);
      sonido.tic();
      enCaida = { pieza, y: estado.cuerpos.at(-1)!.y, bajando: false };
    } else if (evento.tipo === "colocada") {
      // Al tocar, la pieza suele quedarse quieta en el mismo paso y ya cuenta como colocada.
      if (enCaida && enCaida.pieza === soltadas.get(evento.indice)) aterrizar(estado, ahora);
      const cuerpo = estado.cuerpos.find((c) => c.pieza === soltadas.get(evento.indice));
      if (cuerpo) efectos.colocada(cuerpo.pieza, evento.calidad, evento.combo, evento.puntos, cuerpo.x, cuerpo.y, ahora);
      if (cuerpo && evento.calidad === "perfecto") {
        lienzo.vista(cuerpo.pieza, ahora).contentaHasta = ahora + 900;
        sonido.perfecto(evento.combo);
        haptica.vibrar("perfecto");
      }
    } else if (evento.tipo === "caida") {
      efectos.caida(ahora);
      sonido.caida();
      musica.caida();
      haptica.vibrar("caida");
      enCaida = null;
    } else if (evento.tipo === "vidaExtra") {
      const sitio = posicion(estado, estado.cuerpos.at(-1)?.pieza) ?? { x: 0, y: estado.altura };
      efectos.vidaExtra(sitio.x, sitio.y, ahora);
      sonido.vidaExtra();
      haptica.vibrar("vidaExtra");
    } else if (evento.tipo === "hito") {
      efectos.hitoAltura(evento.metros, ahora);
      sonido.hito();
    } else if (evento.tipo === "especial") {
      const pieza = soltadas.get(evento.indice);
      const cuerpo = pieza && estado.cuerpos.find((c) => c.pieza === pieza);
      if (pieza && cuerpo) efectos.especial(evento.especial, pieza, cuerpo.x, cuerpo.y, ahora, MONEDAS_DORADA + (ventajaMonedas.porDorada ?? 0));
    } else if (evento.tipo === "bicho" || evento.tipo === "bandada") {
      fauna.anotar(evento, ahora, estado.plataforma, estado.altura);
      const mosquito = ui.juego().dataset.escenario === "ciudad";
      if (evento.que === "llega" || evento.que === "huye") sonido.graznido(1, mosquito);
      else if (evento.que === "avisa" || evento.que === "espantada") sonido.graznido(3, mosquito);
      else if (evento.que === "pica") sonido.pico();
      else if (evento.que === "empuja") {
        sonido.graznido(2, mosquito);
        efectos.golpe("bandada", ahora);
      } else {
        sonido.chafado();
        haptica.vibrar("perfecto");
      }
      if (evento.puntos > 0) efectos.bicho("x" in evento ? evento.x : estado.objetivo, "y" in evento ? evento.y : estado.altura, evento.puntos, ahora);
    } else if (evento.tipo === "tirada") {
      caidas.lanzar(evento.cuerpo, evento.lado, ahora, estado.plataforma);
      efectos.golpe("bicho-tira", ahora);
      sonido.caida();
      haptica.vibrar("caida");
    } else if (evento.tipo === "aBordo") {
      const balcones = estado.balcones ?? [];
      fauna.subirABordo(evento, ahora, estado);
      efectos.aBordo(evento.x, evento.y, { x: BALCON_X + 0.5 - estado.plataforma, y: balcones[evento.balcon]!.altura - 0.95 }, `${balcones.filter((b) => b.subida).length}/${balcones.length}`, ahora);
      sonido.aBordo();
      haptica.vibrar("perfecto");
    }
  }
}

/**
 * Lo que solo se ve mirando las posiciones: cuándo toca la pieza soltada (para
 * aplastarla, el polvo y el perfecto) y cuándo algo cae al mar.
 */
function observar(estado: EstadoPartida, pasos: number): void {
  const ahora = performance.now();
  caidas.observar(estado.cuerpos, pasos, PASO_MS, ahora, estado.plataforma);
  for (const cuerpo of estado.cuerpos) {
    if (cuerpo.y - cuerpo.pieza.alto / 2 < NIVEL_AGUA && !mojadas.has(cuerpo.pieza)) {
      mojadas.add(cuerpo.pieza);
      efectos.chapuzon(cuerpo.x + estado.plataforma, NIVEL_AGUA, ahora);
    }
  }
  if (enCaida) {
    const seguida = enCaida;
    const cuerpo = estado.cuerpos.find((c) => c.pieza === seguida.pieza);
    if (!cuerpo || cuerpo.y - cuerpo.pieza.alto / 2 < NIVEL_AGUA) {
      enCaida = null;
    } else {
      // Metros por paso: baja deprisa mientras cae y casi se para al tocar.
      const bajada = (seguida.y - cuerpo.y) / pasos;
      if (bajada > 0.02) seguida.bajando = true;
      else if (seguida.bajando && bajada < 0.006) aterrizar(estado, ahora);
      if (enCaida) seguida.y = cuerpo.y;
    }
  }
  // Récord de la partida libre superado durante la partida.
  const record = guardado.actual.libre.record;
  if (!recordCelebrado && flujo.modo === "libre" && record > 0 && estado.puntos > record) {
    recordCelebrado = true;
    efectos.record(estado.objetivo, estado.altura, ahora);
    sonido.record();
    haptica.vibrar("record");
  }
}

/** La pieza seguida toca la torre: se aplasta, levanta polvo y suena según lo que pesa. */
function aterrizar(estado: EstadoPartida, ahora: number): void {
  const seguida = enCaida;
  enCaida = null;
  const cuerpo = seguida && estado.cuerpos.find((c) => c.pieza === seguida.pieza);
  if (!seguida || !cuerpo) return;
  const peso = Math.min(1, masaDe(seguida.pieza) / 1.6);
  efectos.aterrizaje(seguida.pieza, cuerpo.x, cuerpo.y, peso, ahora);
  sonido.toc(peso);
  haptica.vibrar("aterrizar");
}

/** Mundo que se mira en el mapa, desde cuándo, y lo que se espera para poner su música. */
let mundoMirado: string | undefined;
let miradoDesde = 0;
const MIRADA_MS = 400;

/**
 * Música en cada fotograma: en la partida, el tema de su escenario, que al
 * acabarla sigue de fondo; fuera, el del menú. Con ella, el ambiente del lugar:
 * el de la partida, el del inicio o, en el mapa, el del mundo que se mira. Todo
 * se para en la pausa o con un panel sobre la partida. En la primera visita no
 * suena nada hasta el primer toque. `data-musica` (tema y capa), `data-suena`
 * (el que suena de verdad) y `data-ambiente` son para las pruebas. Con `window.__costeMusica`, que solo pone la prueba de
 * rendimiento, se anota lo que tarda cada vuelta (D4).
 */
function sonarMusica(): void {
  const juego = ui.juego();
  const { escenario } = juego.dataset;
  const enMapa = flujo.pantalla === "niveles" || (flujo.pantalla === "historia" && juego.dataset.estado === "niveles");
  const mirado = enMapa ? ui.niveles().dataset.mundo : undefined;
  // La historia pone la suya (`mostrarHistoria`).
  if (!historia.abierta && mirado !== mundoMirado) {
    mundoMirado = mirado;
    miradoDesde = performance.now();
  }
  if (historia.abierta) {
    ambiente.poner("");
    // Con la escena ya sonando, lo que vendrá al acabarla o saltarla: así no queda un hueco.
    if (musica.suena.startsWith("historia-")) musica.precargar(escena ? `${escenario}-base` : `${TEMA_MENU}-base`);
  } else {
    const jugando = escena !== null;
    if (escenario) musica.poner(jugando ? escenario : TEMA_MENU, jugando && !partida);
    // En el mapa, al pasar de largo por un mundo no se cambia (ni se baja) su ambiente.
    if (!mirado || performance.now() - miradoDesde > MIRADA_MS) {
      const lugar = mirado || escenario;
      // En el mapa se oye entero, para que se note el lugar; en los demás menús, de fondo.
      ambiente.poner(lugar ? `ambiente-${lugar}` : "", !partida && !mirado);
      // Los niveles del Puerto se juegan en el escenario equipado.
      const proximo = mirado === "puerto" ? equipado(guardado.actual).escenario : lugar;
      // Con el menú ya sonando, se baja el tema de la partida que puede empezar.
      if (proximo && musica.suena === TEMA_MENU && (!mirado || document.querySelector("#ventana-nivel[open]"))) musica.precargar(`${proximo}-base`);
    }
  }
  if (!partida) musica.pedirCapa(null);
  const parada = partida !== null && flujo.pantalla !== "jugando" && !historia.abierta;
  musica.pausar(parada);
  ambiente.pausar(parada);
  const coste = (window as { __costeMusica?: number[] }).__costeMusica;
  if (coste) {
    const desde = performance.now();
    musica.programar();
    ambiente.programar();
    coste.push(performance.now() - desde);
  } else {
    musica.programar();
    ambiente.programar();
  }
  const pintada = `${musica.etiqueta}|${musica.suena}|${ambiente.suena}`;
  if (pintada === musicaPintada) return;
  musicaPintada = pintada;
  juego.dataset.musica = musica.etiqueta;
  juego.dataset.suena = musica.suena;
  juego.dataset.ambiente = ambiente.suena;
}

/** Contadores de efectos en `data-efectos`, solo para las pruebas; se escriben cuando cambian. */
function pintarEfectos(): void {
  if (efectos.version === efectosPintados) return;
  efectosPintados = efectos.version;
  ui.juego().dataset.efectos = JSON.stringify(efectos.contadores);
}

function pedirSoltar(): void {
  if (flujo.pantalla !== "jugando") return;
  pendiente = true;
  if (!guardado.actual.ajustes.tutorialVisto) {
    guardado.cambiar((p) => ({ ...p, ajustes: { ...p.ajustes, tutorialVisto: true } }));
    ui.avisoToque().hidden = true;
  }
}


/**
 * En el inicio (y con un panel abierto encima), la pieza que se mece; si no,
 * nada. La pieza va en el hueco entre el borde inferior del logo y «Jugar», y
 * su cable sale bajo el logo (C6).
 */
function escenaInicio(ahora: number): EstadoPartida | null {
  // Mientras el telón se cierra sobre el inicio, la pieza sigue ahí.
  if (flujo.pantalla !== "inicio" && flujo.debajo !== "inicio" && ui.juego().dataset.estado !== "inicio") {
    lienzo.ponerCableDesde(null);
    return null;
  }
  const logo = ui.logo().getBoundingClientRect().bottom;
  const debajo = ui.botonJugar().getBoundingClientRect().top;
  const hueco = { arriba: lienzo.metrosDeFila(logo), abajo: lienzo.metrosDeFila(debajo) };
  lienzo.ponerCableDesde(hueco.arriba);
  return estadoDeInicio((ahora - inicioDesde) / 1000, hueco);
}

const vigilante = new VigilanteFotogramas();
const bucle = new Bucle(avanzar, () => {
  const ahora = performance.now();
  if (historia.abierta) {
    ultimoFotograma = ahora;
    historia.dibujar(ahora);
    sonarMusica();
    return;
  }
  // Con el dedo, si el equipo no da abasto, menos píxeles hasta el fin de la partida (4.4 de la sexta versión).
  if (flujo.pantalla === "jugando" && esTactil() && vigilante.anotar(ahora - ultimoFotograma)) densidadBaja(true);
  const sueltas = caidas.avanzar(ahora, ahora - ultimoFotograma);
  ultimoFotograma = ahora;
  const deEscena = escena?.estado() ?? null;
  // Con partida, el cable vuelve a salir de lo alto de la vista (C6).
  if (deEscena) lienzo.ponerCableDesde(null);
  lienzo.dibujar(deEscena ?? escenaInicio(ahora), ahora, sueltas);
  pintarEfectos();
  sonarMusica();
});

/** ¿Tiene el foco un control que ya responde a Espacio e Intro por sí mismo? */
function focoEnControl(): boolean {
  const activo = document.activeElement;
  return activo instanceof HTMLButtonElement || activo instanceof HTMLAnchorElement || activo instanceof HTMLInputElement;
}

// El AudioContext se crea o se reanuda en el primer gesto, nunca antes (A4).
document.addEventListener("pointerdown", () => sonido.despertar(), { capture: true });
document.addEventListener("keydown", () => sonido.despertar(), { capture: true });

/** Guardar y recuperar el progreso (5.3, sexta versión). */
const panelCopia = new PanelCopia({
  releer: () => ({ progreso: guardado.releer(), hoy }),
  puedeRecuperar: () => flujo.pantalla === "ajustes" && flujo.debajo === "inicio",
  sustituir: (copia) => {
    const hecho = guardado.sustituir((p) => conCopia(p, copia));
    // Todo (tema, sonido, idioma, racha) se vuelve a leer al cargar.
    if (hecho) window.location.reload();
    return hecho;
  },
});

/** Ajustes (C2): Música, Sonidos y Vibración (si el navegador vibra), la copia, créditos y la versión de las reglas. */
function pintarAjustes(): void {
  pintarInterruptor(ui.ajusteMusica(), musica.activa);
  pintarInterruptor(ui.ajusteSonidos(), sonido.activo);
  pintarInterruptor(ui.ajusteVibracion(), haptica.activa);
  ui.ajusteVibracion().hidden = !puedeVibrar();
  if (MEDICION_ACTIVA) pintarInterruptor(ui.ajusteMedicion(), guardado.actual.v5.ajustes.medicion);
  ui.ajustesAvisosMensaje().textContent = "";
  ui.ajustesHistoria().hidden = !guardado.actual.v7.escenas.includes("puerto");
  panelCopia.pintar();
  pintarIdiomas();
}
/** El ajuste de idioma elegido (C29): Automático, Español o English. */
function pintarIdiomas(): void {
  for (const boton of ui.botonesIdioma()) boton.setAttribute("aria-pressed", String(boton.dataset.ajusteIdioma === guardado.actual.ajustes.idioma));
}

/**
 * Cambia el idioma de la página sin recargar (C29, I13): los textos fijos, la
 * pantalla de debajo (inicio, aviso del amigo o la partida en pausa con su HUD,
 * su barra y su pausa), el panel abierto y la versión. El lienzo («Récord» y
 * los efectos) ya lee el idioma al dibujar.
 */
function aplicarIdioma(): void {
  ponerIdioma(idiomaDeAjuste(guardado.actual.ajustes.idioma, lenguasDelNavegador()));
  escribirTextosFijos();
  ui.ajustesVersion().textContent = tx("version", { n: String(REGLAS) });
  pintarInicioActual();
  const debajo = esPanel(flujo.pantalla) ? flujo.debajo : flujo.pantalla;
  if (partida) {
    hudPintado = "";
    barraPintada = "";
    actualizarHud();
    actualizarBarra(partida);
    if (debajo === "pausa") {
      const objetivo = objetivoDePartida();
      pintarPausa({ titulo: tituloFin(flujo.modo, flujo.dia), sinSalida: sinSalida(flujo.modo), objetivo: objetivo && textoObjetivo(objetivo, idiomaActual()) });
    }
  }
  if (flujo.pantalla === "retos") panelRetos.pintar();
  if (flujo.pantalla === "misiones") panelMisiones.pintar();
  if (flujo.pantalla === "niveles") panelNiveles.pintar();
  if (flujo.pantalla === "tienda") panelTienda.pintar(guardado.actual);
  if (flujo.pantalla === "ajustes") pintarAjustes();
}
for (const boton of ui.botonesIdioma()) {
  boton.addEventListener("click", () => {
    const idioma = boton.dataset.ajusteIdioma;
    if (idioma !== "auto" && idioma !== "es" && idioma !== "en") return;
    guardado.cambiar((p) => ({ ...p, ajustes: { ...p.ajustes, idioma } }));
    aplicarIdioma();
  });
}
ui.ajustesVersion().textContent = tx("version", { n: String(REGLAS) });
ui.ajusteMusica().addEventListener("click", () => {
  const activa = !musica.activa;
  // Antes que `Sonido`: al apagarla, la música aún tiene salida para cortarse sin chasquido.
  musica.cambiar(activa);
  ambiente.cambiar(activa);
  sonido.cambiarMusica(activa);
  guardado.cambiar((p) => ({ ...p, ajustes: { ...p.ajustes, musica: activa } }));
  pintarAjustes();
});
ui.ajusteSonidos().addEventListener("click", () => {
  sonido.cambiar(!sonido.activo);
  const activo = sonido.activo;
  guardado.cambiar((p) => ({ ...p, ajustes: { ...p.ajustes, sonido: activo } }));
  pintarAjustes();
});
ui.ajusteVibracion().addEventListener("click", () => {
  haptica.cambiar(!haptica.activa);
  const activa = haptica.activa;
  guardado.cambiar((p) => ({ ...p, ajustes: { ...p.ajustes, vibracion: activa } }));
  pintarAjustes();
});
// Estadísticas anónimas (H4, quinta versión): apagadas hasta que se encienden aquí.
if (MEDICION_ACTIVA) {
  ui.ajusteMedicion().addEventListener("click", () => {
    guardado.cambiar((p) => cambiarPermiso(p, !p.v5.ajustes.medicion));
    pintarAjustes();
  });
}
// La historia (séptima versión): la escena vista, terminada o saltada, se apunta.
const historia = new Historia({
  acabar: (escena, saltada, vista) => {
    if (vista && !guardado.actual.v7.escenas.includes(escena)) guardado.cambiar((p) => ({ ...p, v7: { ...p.v7, escenas: [...new Set([...p.v7.escenas, escena])] } }));
    const sigue = saltada ? undefined : pelicula.shift();
    if (sigue) return mostrarHistoria(sigue, true);
    pelicula = [];
    actuar({ tipo: "acabarHistoria" });
  },
  musicaLista: () => musica.lista,
  reducido: () => efectos.reducido(),
});
// Introducción (C24-C26): el tutorial y, en Ajustes, volver a ver los avisos.
const tutorial = new Tutorial({
  reducido: () => efectos.reducido(),
  habla: () => sonido.habla(),
  acabar: () => {
    guardado.cambiar((p) => marcar(p, "tutorial"));
    actuar({ tipo: "acabarTutorial" });
  },
});
prepararInstalar(ui.ajustesInstalar(), ui.instalarIphone());
ui.ajustesHistoria().addEventListener("click", verPelicula);
ui.ajustesTutorial().addEventListener("click", () => actuar({ tipo: "verTutorial" }));
ui.ajustesAvisos().addEventListener("click", () => {
  guardado.cambiar(olvidarNovedades);
  ui.ajustesAvisosMensaje().textContent = tx("avisosOlvidados");
});
ui.botonCreditos().addEventListener("click", () => {
  const abiertos = ui.creditos().hidden;
  ui.creditos().hidden = !abiertos;
  ui.botonCreditos().setAttribute("aria-expanded", String(abiertos));
});

ui.zona().addEventListener("pointerdown", (evento) => {
  if (flujo.pantalla !== "jugando") return;
  // Los botones de la zona (la pausa) no sueltan la pieza.
  if (evento.target instanceof Element && evento.target.closest("button")) return;
  evento.preventDefault();
  pedirSoltar();
});
/** ¿Es un panel que se abre encima de otra pantalla? */
function esPanel(pantalla: Pantalla): pantalla is Panel {
  return pantalla === "retos" || pantalla === "misiones" || pantalla === "niveles" || pantalla === "tienda" || pantalla === "ajustes";
}

document.addEventListener("keydown", (evento) => {
  // Escape cierra los paneles y la pausa; durante la partida, como P, la pausa (E3).
  const pausaConP = (evento.key === "p" || evento.key === "P") && !evento.ctrlKey && !evento.metaKey && !evento.altKey;
  // En la historia, Escape la salta; Espacio e Intro pulsan «Saltar», que tiene el foco.
  if (flujo.pantalla === "historia") {
    if (evento.key === "Escape" && !evento.repeat) historia.acabar();
    return;
  }
  // Mientras se abre un mundo en el mapa, Escape va al final.
  if (evento.key === "Escape" && !evento.repeat && flujo.pantalla === "niveles" && panelNiveles.saltar()) return;
  // En el tutorial (C24), Escape salta y Espacio o Intro pasan a la pantalla siguiente.
  if (flujo.pantalla === "tutorial") {
    if (evento.repeat) return;
    if (evento.key === "Escape") {
      evento.preventDefault();
      tutorial.saltar();
    } else if ((evento.code === "Space" || evento.key === " " || evento.key === "Enter") && !focoEnControl()) {
      evento.preventDefault();
      tutorial.siguiente();
    }
    return;
  }
  if (evento.key === "Escape" || pausaConP) {
    if (evento.repeat) return;
    // Con la ventana de un nivel abierta, Escape la cierra a ella sola y el mapa sigue (F1).
    if (evento.key === "Escape" && panelNiveles.ventanaAbierta()) {
      evento.preventDefault();
      panelNiveles.cerrarVentana();
      return;
    }
    if (evento.key === "Escape" && panelCopia.ventanaAbierta()) {
      evento.preventDefault();
      panelCopia.cerrarVentana();
      return;
    }
    if (evento.key === "Escape" && esPanel(flujo.pantalla)) actuar({ tipo: "cerrar" });
    else if (flujo.pantalla === "pausa") actuar({ tipo: "seguirPartida" });
    else if (flujo.pantalla === "jugando") actuar({ tipo: "pausar" });
    return;
  }
  // G guarda la pieza (D2).
  if ((evento.key === "g" || evento.key === "G") && !evento.repeat && !evento.ctrlKey && !evento.metaKey && !evento.altKey) {
    guardarPieza();
    return;
  }
  if (evento.repeat || !(evento.code === "Space" || evento.key === " " || evento.key === "Enter")) return;
  if (flujo.pantalla === "jugando") {
    // Con el foco en un botón (la pausa, con Tab), la tecla es suya y no suelta la pieza.
    if (focoEnControl()) return;
    evento.preventDefault();
    pedirSoltar();
  } else if (flujo.pantalla === "inicio" && !focoEnControl()) {
    // En el inicio, Espacio o Intro equivalen a «Jugar». Con el foco en «Jugar», lo pulsa el propio botón (E2).
    evento.preventDefault();
    actuar({ tipo: "libre" });
  } else if (flujo.pantalla === "fin" && !focoEnControl()) {
    // En el fin, Espacio o Intro equivalen al botón principal (pasados 700 ms).
    evento.preventDefault();
    actuar(accionPrincipal());
  }
});

ui.botonOtraVez().addEventListener("click", () => actuar(accionPrincipal()));
ui.botonMapa().addEventListener("click", () => actuar({ tipo: "abrir", panel: "niveles" }));
ui.botonLibreReto().addEventListener("click", () => actuar({ tipo: "libre" }));
ui.botonInicio().addEventListener("click", () => actuar({ tipo: "inicio" }));
// Inicio (E2): «Jugar», las tarjetas, la ficha de monedas y la rueda de Ajustes.
ui.botonJugar().addEventListener("click", () => actuar({ tipo: "libre" }));
ui.tarjetaReto().addEventListener("click", () => actuar({ tipo: "abrir", panel: "retos" }));
ui.tarjetaNiveles().addEventListener("click", () => actuar({ tipo: "abrir", panel: "niveles" }));
ui.tarjetaMisiones().addEventListener("click", () => actuar({ tipo: "abrir", panel: "misiones" }));
ui.inicioMonedas().addEventListener("click", () => actuar({ tipo: "abrir", panel: "tienda" }));
ui.inicioAjustes().addEventListener("click", () => actuar({ tipo: "abrir", panel: "ajustes" }));
// Pausa (E3).
ui.botonPausa().addEventListener("click", () => actuar({ tipo: "pausar" }));
ui.botonSeguir().addEventListener("click", () => actuar({ tipo: "seguirPartida" }));
ui.pausaAjustes().addEventListener("click", () => actuar({ tipo: "abrir", panel: "ajustes" }));
ui.pausaInicio().addEventListener("click", () => actuar({ tipo: "inicio" }));
// Objetos (I3): la barra de la partida y «¿Seguir?».
ui.objetoReloj().addEventListener("click", () => usarObjeto("reloj"));
ui.objetoCemento().addEventListener("click", () => usarObjeto("cemento"));
ui.objetoGuardar().addEventListener("click", guardarPieza);
ui.seguirCorazon().addEventListener("click", () => seguirCon("corazon"));
ui.seguirMonedas().addEventListener("click", () => seguirCon("monedas"));
ui.seguirVideo().addEventListener("click", () => {
  if (flujo.pantalla !== "seguir" || !finListo()) return;
  void anuncios.recompensado("seguir").then((resultado) => {
    if (resultado === "visto") seguirCon("video");
  });
});
ui.seguirNo().addEventListener("click", noSeguir);
ui.botonCerrarMisiones().addEventListener("click", () => actuar({ tipo: "cerrar" }));
ui.botonCerrarRetos().addEventListener("click", () => actuar({ tipo: "cerrar" }));
ui.botonCerrarNiveles().addEventListener("click", () => actuar({ tipo: "cerrar" }));
ui.botonCerrarTienda().addEventListener("click", () => actuar({ tipo: "cerrar" }));
ui.botonCerrarAjustes().addEventListener("click", () => actuar({ tipo: "cerrar" }));
ui.botonReto().addEventListener("click", () => {
  if (reto) actuar({ tipo: "jugarReto", reto });
  else if (libreAmigo) actuar({ tipo: "libre", codigo: libreAmigo.semilla });
});
ui.botonRepetirReto().addEventListener("click", () => {
  if (reto) actuar({ tipo: "repetirDia", dia: reto.dia });
});
/** Los botones del fin y de «¿Seguir?» ignoran los toques de los primeros 700 ms, como el principal (impacto, 2.5). */
function finListo(): boolean {
  return aceptaEntrada(flujo, performance.now());
}
ui.botonEquiparNuevo().addEventListener("click", () => {
  if (!finListo()) return;
  const id = ui.botonEquiparNuevo().dataset.articulo ?? "";
  const adorno = adornoPorId(id);
  cambiarTienda((p) => (adorno ? equiparAdorno(p, id) : equipar(p, id)), "");
  ui.finDesbloqueoTexto().textContent = tx("enUsoDe", { nombre: adorno ? nombreAdorno(adorno, idiomaActual()) : nombreDe({ id }, idiomaActual()) });
  ui.botonEquiparNuevo().hidden = true;
});
ui.botonCompartir().addEventListener("click", async () => {
  if (!finListo()) return;
  // Sin compartir del sistema, «Compartir» copia el texto con el enlace (C12: ya no hay «Copiar texto»).
  if (typeof navigator.share !== "function") {
    ui.mensaje().textContent = tx((await copiar(textoTarjeta)) ? "copiado" : "errorCopiar");
    return;
  }
  // Sin esperas: la imagen ya está hecha desde que se mostró el fin (si aún no, se comparte cuando esté).
  let archivo = imagenFin.archivo;
  if (!archivo && puedeCompartirArchivos()) {
    await imagenFin.blob();
    archivo = imagenFin.archivo;
  }
  const resultado = await compartir(textoTarjeta, puedeCompartirArchivos() ? archivo : null);
  // Sin permiso (el toque ya no cuenta, Safari): se ofrece descargar la imagen en su lugar, sin mensaje de error.
  if (resultado === "sinPermiso") {
    ofrecerDescarga(true);
    if (flujo.pantalla === "fin") reservarTarjeta();
  }
  ui.mensaje().textContent = resultado === "error" ? tx("errorCompartir") : "";
});
ui.botonDescargar().addEventListener("click", async () => {
  if (!finListo()) return;
  const blob = await imagenFin.blob();
  if (!blob) {
    ui.mensaje().textContent = tx("errorImagen");
    return;
  }
  descargar(blob, imagenFin.nombre ?? nombreImagen(modoFin));
  ui.mensaje().textContent = "";
  // El foco vuelve al botón principal: Espacio e Intro siguen empezando otra partida, no otra descarga.
  ui.botonOtraVez().focus();
});

document.addEventListener("visibilitychange", () => {
  sonido.visibilidad(document.hidden);
  musica.ocultar(document.hidden);
  ambiente.ocultar(document.hidden);
  // Al ocultar la pestaña, la partida queda en pausa con su panel: al volver no sigue sola (E3, T29).
  if (document.hidden && flujo.pantalla === "jugando") actuar({ tipo: "pausar" });
  if (document.visibilityState !== "visible") return;
  guardado.releer();
  if (!actualizarHoy()) return;
  revisarRachaAlCambiarDeDia();
  if (flujo.pantalla === "reto") mostrarReto();
  if (flujo.pantalla === "retos") panelRetos.pintar();
  if (flujo.pantalla === "misiones") panelMisiones.pintar();
});
// El lienzo cambia de tamaño con la ventana y también con el HUD (combo, récord):
// se reajusta cada vez que cambia su caja, no solo al redimensionar la ventana.
/** El lienzo ocupa toda la pantalla; la vista se encaja en la columna del HUD y por debajo de él (A5). */
function ajustarLienzo(): void {
  const hud = ui.hud().getBoundingClientRect();
  lienzo.ajustar(hud.width, hud.bottom - ui.zona().getBoundingClientRect().top);
}
/**
 * Lo que tapa abajo la barra de objetos, para que el muelle quede encima (I3).
 * Oculta con `hidden`, nada; oculta solo por la pantalla (pausa, «¿Seguir?»,
 * fin), se queda lo de antes y la cámara no se mueve bajo el panel. El fin ya
 * no la cuenta (`Lienzo`) y `reiniciarCamara` la olvida.
 */
function reservarBarra(): void {
  // Desde C10 la barra va al lateral derecho, a media altura: ya no tapa el muelle y no se reserva nada abajo.
  lienzo.reservarAbajo(0);
  // Los textos de los efectos no se meten bajo sus botones.
  const lienzoCaja = ui.lienzo().getBoundingClientRect();
  const barra = ui.barraObjetos().getBoundingClientRect();
  limiteTextos = ((barra.width > 0 ? barra.left : lienzoCaja.right) - lienzoCaja.left) * ratioDePantalla();
}
/** Baja la densidad del lienzo o la devuelve a la suya, y lo rehace si ha cambiado. */
function densidadBaja(baja: boolean): void {
  if (!bajarRatio(baja)) return;
  ajustarLienzo();
  reservarBarra();
}
const observador = new ResizeObserver(() => {
  ajustarLienzo();
  reservarBarra();
  if (flujo.pantalla === "fin") reservarTarjeta();
});
observador.observe(ui.lienzo());
observador.observe(ui.hud());
observador.observe(ui.barraObjetos());
aplicarEquipado();
revisarRacha();
const apertura = abrir(reto, hoy, libreAmigo);
flujo = apertura.flujo;
if (flujo.pantalla === "inicio") mostrarInicio();
aplicarLlamadas(anuncios, llamadasAlAbrir(apertura.orden), () => ejecutar(apertura.orden));
ajustarLienzo();
bucle.iniciar();
// Jugar sin conexión (G3, quinta versión): solo en la web compilada, no en desarrollo ni en la demostración.
if (import.meta.env.MODE === "production") {
  void registrarServiceWorker({ puedeRecargar: () => flujo.pantalla === "inicio", busqueda: location.search });
}
