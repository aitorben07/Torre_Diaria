// Música: un tema para los menús, otro por escenario y otro por escena de la
// historia, en `src/musica/` (los compone `scripts/musica/`). Cada tema de
// escenario son dos pistas a la vez, en bucle: la base y la que entra con la
// altura, el combo o la velocidad. El ambiente de cada lugar (`ambiente-…`) va
// en otra `Musica`, a la vez. Se descarga solo lo que hace falta, y nunca con la
// música apagada; mientras llega, sigue bajo lo que sonaba.
//
// Los MP3 llevan un trozo de más en cada punta: el bucle es de exactamente lo
// que dura el tema, empezando dentro del archivo, así que da igual el silencio
// que añada cada navegador al leerlo.
//
// No hay temporizador propio: la página llama a `programar()` en cada fotograma.

/** Volumen de la música: los archivos van a -18 LUFS y así suenan a -24, por debajo de los efectos. */
export const VOLUMEN_MUSICA = 0.5;
/** Con la partida acabada, el tema sigue de fondo. */
export const VOLUMEN_TENUE = 0.35;
/** El tema de todas las pantallas fuera de la partida. Es el único que, al volver, sigue por donde iba. */
export const TEMA_MENU = "menu";
/** Lo que tarda en irse un tema cuando llega otro. */
const RELEVO_S = 0.3;
/** Tras una caída, el filtro de la música baja a esta frecuencia y vuelve en `CAIDA_S` segundos. */
export const FILTRO_CAIDA_HZ = 600;
export const CAIDA_S = 4;
const FILTRO_ABIERTO_HZ = 16000;
/** Altura y combo desde los que entra cada capa (D3 con R-2: capas 0 a 2). */
export const ALTURA_CAPA_1 = 5;
export const COMBO_CAPA_1 = 2;
export const COMBO_CAPA_2 = 4;
export const VELOCIDAD_CAPA_2 = 2.6;
/** Volumen de la segunda pista en cada capa. */
const VOLUMEN_EXTRA = [0, 0.65, 1.1] as const;
/** Dónde empieza el bucle dentro del archivo, en segundos. */
const ENTRADA_S = 0.15;
/** Lo que se espera para volver a pedir un archivo que ha fallado. */
const REINTENTO_S = 15;

/** Segundos de cada tema en bucle: pulsos y pulsos por minuto de `scripts/musica/generar.py`. */
export const DURACION: Readonly<Record<string, number>> = {
  menu: (96 * 60) / 92,
  puerto: (96 * 60) / 108,
  ciudad: (96 * 60) / 116,
  nubes: (72 * 60) / 100,
  glaciar: (96 * 60) / 84,
  "ambiente-puerto": 47,
  "ambiente-ciudad": 43,
  "ambiente-nubes": 45,
  "ambiente-glaciar": 49,
};

const ARCHIVOS = import.meta.glob<string>("../musica/*.mp3", { eager: true, query: "?url", import: "default" });

/** La dirección de un archivo de `src/musica/`, sin su extensión; `undefined` si no existe. */
export function direccion(nombre: string): string | undefined {
  return ARCHIVOS[`../musica/${nombre}.mp3`];
}

/**
 * Capa de la música en la partida (D3): 0, la base; 1, la segunda pista
 * asoma, desde 5 m o combo 2; 2, entera, con combo 4 o velocidad de 2,6 m/s.
 * Tras una caída, una menos.
 */
export function capaMusical({ combo, altura, velocidad, caidaReciente }: { combo: number; altura: number; velocidad: number; caidaReciente: boolean }): number {
  let capa = 0;
  if (altura >= ALTURA_CAPA_1 || combo >= COMBO_CAPA_1) capa = 1;
  if (combo >= COMBO_CAPA_2 || velocidad >= VELOCIDAD_CAPA_2) capa = 2;
  return caidaReciente ? Math.max(0, capa - 1) : capa;
}

/** Contexto y nodo al que se conecta la música (la salida general de `Sonido`). */
export type SalidaAudio = { ctx: BaseAudioContext; destino: AudioNode };

type Sesion = {
  tema: string;
  salida: GainNode;
  filtro: BiquadFilterNode;
  /** Volumen de la segunda pista, cuando ya ha llegado. */
  extra: GainNode | null;
  fuentes: AudioBufferSourceNode[];
  /** Hora del contexto en la que habría empezado el tema por el principio. */
  origen: number;
  /** Hora del último fotograma: si el contexto se para, por ahí iba. */
  vista: number;
  /** Lo último pedido, para mover los volúmenes solo cuando cambian. */
  capa: number;
  volumen: number;
  /** Cuándo soltarla, ya cortada. */
  hasta: number;
};

/** Un archivo: sus bytes de camino, su sonido ya leído o el momento en que falló. */
type Archivo = { bytes?: Promise<ArrayBuffer>; sonido?: AudioBuffer; leyendo?: boolean; fallo?: number };

export class Musica {
  private encendida = true;
  private tema = "";
  private enBucle = true;
  private segundo: (() => number) | null = null;
  private tenue = false;
  private pausada = false;
  private oculta = false;
  private capaPedida = 0;
  private sesion: Sesion | null = null;
  private cortadas: Sesion[] = [];
  /** Por dónde iba cada tema al cortarlo, para seguir por ahí. */
  private posiciones = new Map<string, number>();
  private archivos = new Map<string, Archivo>();
  private caidaHasta = -1;
  private readonly salida: () => SalidaAudio | null;
  private readonly traer: (direccion: string) => Promise<ArrayBuffer>;

  constructor(salida: () => SalidaAudio | null, traer: (direccion: string) => Promise<ArrayBuffer> = descargar) {
    this.salida = salida;
    this.traer = traer;
  }

  get activa(): boolean {
    return this.encendida;
  }

  /**
   * Enciende o apaga. Al apagarla se corta ya, con su caída corta, mientras aún
   * hay salida: justo después `Sonido` deja de darla y soltarla de golpe chascaría.
   */
  cambiar(activa: boolean): void {
    this.encendida = activa;
    if (activa) return;
    const s = this.salida();
    if (s) this.cortar(s.ctx.currentTime, 0.06);
  }

  /**
   * Un tema en bucle. Si ya suena, sigue por donde va; si no, empieza por su
   * principio, salvo el del menú o al volver de una escena vista a media partida. `tenue`: de fondo, con la partida acabada.
   */
  poner(escenario: string, tenue = false): void {
    this.tenue = tenue;
    if (this.tema === escenario) return;
    this.tema = escenario;
    if (escenario !== TEMA_MENU && this.enBucle) this.posiciones.delete(escenario);
    this.enBucle = true;
    this.segundo = null;
    this.capaPedida = 0;
  }

  /** La música de una escena, una vez; `segundo` dice por dónde va la escena, y suena desde ahí. */
  ponerEscena(nombre: string, segundo: () => number): void {
    this.tema = nombre;
    this.tenue = false;
    this.enBucle = false;
    this.segundo = segundo;
    this.capaPedida = 0;
  }

  /** ¿Se puede empezar ya la escena puesta? Sí si su música ha llegado, si no va a sonar o si ha fallado. */
  get lista(): boolean {
    const archivo = this.archivos.get(this.tema);
    return !this.encendida || archivo?.sonido !== undefined || archivo?.fallo !== undefined;
  }

  /** En la pausa de la partida (o con un panel encima) la música se para; al seguir, retoma por donde iba. */
  pausar(pausada: boolean): void {
    this.pausada = pausada;
  }

  /** Con la pestaña oculta, como en la pausa. */
  ocultar(oculta: boolean): void {
    this.oculta = oculta;
  }

  /** Capa de la segunda pista (D3): la de la partida en este fotograma; 0 fuera de ella. */
  pedirCapa(estado: { combo: number; altura: number; velocidad: number } | null): void {
    const ahora = this.salida()?.ctx.currentTime ?? 0;
    this.capaPedida = estado ? capaMusical({ ...estado, caidaReciente: ahora < this.caidaHasta }) : 0;
  }

  /** Una pieza al mar: la música «se hunde» con la torre unos segundos y la capa baja una. */
  caida(): void {
    const s = this.salida();
    if (!s || !this.sesion) return;
    const t = s.ctx.currentTime;
    this.caidaHasta = t + CAIDA_S;
    const f = this.sesion.filtro.frequency;
    f.cancelScheduledValues(t);
    f.setValueAtTime(f.value, t);
    f.exponentialRampToValueAtTime(FILTRO_CAIDA_HZ, t + 0.15);
    f.exponentialRampToValueAtTime(FILTRO_ABIERTO_HZ, t + CAIDA_S);
  }

  /** «tema:capa» para `data-musica`: lo que toca, aunque aún no suene. */
  get etiqueta(): string {
    return `${this.tema}${this.tenue ? "~" : ""}:${this.capaPedida}`;
  }

  /** El tema que suena de verdad ahora, o nada (`data-suena`). */
  get suena(): string {
    return this.sesion?.tema ?? "";
  }

  /** Descarga ya un tema que va a hacer falta, sin leerlo. Con la música apagada, nada. */
  precargar(nombre: string): void {
    if (this.encendida) this.pedir(nombre);
  }

  /** En cada fotograma: arranca, corta o cambia lo que toque. */
  programar(): void {
    const s = this.salida();
    if (!s) {
      // Contexto apagado o suspendido: su reloj no corre. La sesión se suelta y al volver sigue por su sitio.
      if (this.sesion) {
        this.apuntar(this.sesion, this.sesion.vista - this.sesion.origen);
        this.soltar(this.sesion);
        this.sesion = null;
      }
      // Las ya cortadas llevan su hora de parar y se sueltan solas.
      this.cortadas = [];
      return;
    }
    const { ctx } = s;
    const ahora = ctx.currentTime;
    this.soltarCortadas(ahora);
    const suena = this.encendida && !this.pausada && !this.oculta && this.tema !== "";
    if (this.sesion && !suena) this.cortar(ahora, 0.06);
    if (!suena) return;
    if (this.sesion?.tema !== this.tema) {
      const nombre = this.enBucle ? `${this.tema}-base` : this.tema;
      const base = this.leer(ctx, nombre);
      if (!base) {
        // El tema que sonaba sigue, bajo, hasta que llegue lo nuevo, aunque falle la red. Al salir de una escena, se va:
        // sus voces no pintan nada fuera. Y el ambiente de otro lugar no se queda si el suyo no llega.
        const sobra = this.tema.startsWith("ambiente-") && this.archivos.get(nombre)?.fallo !== undefined;
        if (this.sesion && DURACION[this.sesion.tema] !== undefined && !sobra) this.volumen(this.sesion, VOLUMEN_MUSICA * VOLUMEN_TENUE, ahora);
        else this.cortar(ahora, RELEVO_S);
        return;
      }
      this.cortar(ahora, RELEVO_S);
      this.sesion = this.abrir(s, base, ahora);
    }
    const sesion = this.sesion;
    sesion.vista = ahora;
    if (this.enBucle && !sesion.extra) {
      const sonido = this.leer(ctx, `${this.tema}-extra`);
      if (sonido) {
        sesion.extra = ctx.createGain();
        sesion.extra.gain.value = 0;
        sesion.extra.connect(sesion.salida);
        sesion.capa = 0;
        this.arrancar(ctx, sesion, sonido, sesion.extra, ahora);
      }
    }
    if (sesion.extra && sesion.capa !== this.capaPedida) {
      sesion.capa = this.capaPedida;
      mover(sesion.extra.gain, VOLUMEN_EXTRA[this.capaPedida] ?? 0, ahora, 0.5);
    }
    this.volumen(sesion, VOLUMEN_MUSICA * (this.tenue ? VOLUMEN_TENUE : 1), ahora);
  }

  /** Un tema que empieza por su principio entra casi de golpe, para que se oiga su primera nota; lo demás, poco a poco. */
  private volumen(sesion: Sesion, volumen: number, ahora: number): void {
    if (sesion.volumen === volumen) return;
    const entra = sesion.volumen === 0 && ahora - sesion.origen < 0.1;
    sesion.volumen = volumen;
    mover(sesion.salida.gain, volumen, ahora, entra ? 0.04 : 0.35);
  }

  private abrir(s: SalidaAudio, base: AudioBuffer, ahora: number): Sesion {
    const { ctx } = s;
    const salida = ctx.createGain();
    salida.gain.value = 0;
    const filtro = ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = FILTRO_ABIERTO_HZ;
    salida.connect(filtro).connect(s.destino);
    const desde = this.segundo ? this.segundo() : (this.posiciones.get(this.tema) ?? 0);
    const sesion: Sesion = { tema: this.tema, salida, filtro, extra: null, fuentes: [], origen: ahora - desde, vista: ahora, capa: 0, volumen: 0, hasta: Infinity };
    this.arrancar(ctx, sesion, base, salida, ahora);
    // En memoria, solo lo que suena: un tema leído ocupa unos 30 MB.
    for (const [nombre, archivo] of this.archivos) if (archivo.sonido && !nombre.startsWith(this.tema)) this.archivos.delete(nombre);
    return sesion;
  }

  /** Pone una pista por el sitio que le toca ahora, para que las dos vayan a la vez. */
  private arrancar(ctx: BaseAudioContext, sesion: Sesion, sonido: AudioBuffer, destino: AudioNode, ahora: number): void {
    const fuente = ctx.createBufferSource();
    fuente.buffer = sonido;
    fuente.connect(destino);
    const desde = Math.max(0, ahora - sesion.origen);
    const dura = DURACION[sesion.tema];
    if (dura) {
      fuente.loop = true;
      fuente.loopStart = ENTRADA_S;
      fuente.loopEnd = ENTRADA_S + dura;
      fuente.start(ahora, ENTRADA_S + (desde % dura));
    } else if (desde < sonido.duration) {
      fuente.start(ahora, desde);
    } else {
      // La escena ya va por detrás de su música: sin empezar, tampoco se puede parar.
      fuente.disconnect();
      return;
    }
    sesion.fuentes.push(fuente);
  }

  /** Apaga la sesión con una caída corta (sin chasquido) y la deja para soltarla cuando calle. */
  private cortar(ahora: number, caida: number): void {
    const { sesion } = this;
    if (!sesion) return;
    this.sesion = null;
    this.apuntar(sesion, ahora - sesion.origen);
    mover(sesion.salida.gain, 0, ahora, caida);
    sesion.hasta = ahora + caida * 8;
    // Una pista en bucle sin parar sigue ocupando su memoria aunque no se oiga.
    for (const fuente of sesion.fuentes) {
      fuente.onended = () => fuente.disconnect();
      fuente.stop(sesion.hasta);
    }
    this.cortadas.push(sesion);
  }

  private apuntar(sesion: Sesion, segundos: number): void {
    const dura = DURACION[sesion.tema];
    if (dura) this.posiciones.set(sesion.tema, Math.max(0, segundos) % dura);
  }

  private soltarCortadas(ahora: number): void {
    if (this.cortadas.length === 0) return;
    this.cortadas = this.cortadas.filter((sesion) => {
      if (ahora < sesion.hasta) return true;
      this.soltar(sesion);
      return false;
    });
  }

  private soltar(sesion: Sesion): void {
    for (const fuente of sesion.fuentes) {
      fuente.stop();
      fuente.disconnect();
      fuente.buffer = null;
    }
    sesion.filtro.disconnect();
  }

  private pedir(nombre: string): Archivo {
    const guardado = this.archivos.get(nombre);
    if (guardado && !(guardado.fallo !== undefined && performance.now() / 1000 - guardado.fallo > REINTENTO_S)) return guardado;
    const archivo: Archivo = {};
    this.archivos.set(nombre, archivo);
    const url = direccion(nombre);
    if (!url) {
      archivo.fallo = Infinity;
      return archivo;
    }
    archivo.bytes = this.traer(url);
    archivo.bytes.catch(() => void (archivo.fallo = performance.now() / 1000));
    return archivo;
  }

  /** El sonido de un archivo si ya está; si no, lo pide o lo lee, y `null`. */
  private leer(ctx: BaseAudioContext, nombre: string): AudioBuffer | null {
    const archivo = this.pedir(nombre);
    if (archivo.sonido) return archivo.sonido;
    if (archivo.leyendo || archivo.fallo !== undefined || !archivo.bytes) return null;
    archivo.leyendo = true;
    void archivo.bytes
      .then((bytes) => ctx.decodeAudioData(bytes))
      .then((sonido) => {
        archivo.sonido = sonido;
        delete archivo.bytes;
      })
      .catch(() => void (archivo.fallo = performance.now() / 1000));
    return null;
  }
}

function mover(parametro: AudioParam, valor: number, ahora: number, tiempo: number): void {
  parametro.cancelScheduledValues(ahora);
  parametro.setValueAtTime(parametro.value, ahora);
  parametro.setTargetAtTime(valor, ahora, tiempo);
}

/** La caché de la música en `scripts/sw.js`. */
const CACHE_MUSICA = "musica-torre-diaria";

/**
 * Baja un tema. En la primera visita el service worker aún no atiende a la
 * página: se guarda aquí la copia, para que la siguiente suene sin conexión.
 */
async function descargar(url: string): Promise<ArrayBuffer> {
  const respuesta = await fetch(url);
  if (!respuesta.ok || !(respuesta.headers.get("content-type") ?? "").startsWith("audio")) throw new Error(url);
  if (import.meta.env.PROD && "caches" in window && navigator.serviceWorker && !navigator.serviceWorker.controller) {
    const copia = respuesta.clone();
    void caches.open(CACHE_MUSICA).then((cache) => cache.put(url, copia)).catch(() => undefined);
  }
  return respuesta.arrayBuffer();
}
