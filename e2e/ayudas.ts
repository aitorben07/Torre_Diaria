import { NOVEDADES } from "../src/logica/avisos.ts";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import type { Progreso, ProgresoV5, ProgresoV6, ProgresoV7 } from "../src/logica/progreso.ts";
import type { Ayuda, OpcionesPartida } from "../src/logica/simulacion.ts";

/** Fecha fijada en las pruebas: el día 16 (`2026-11-20`). */
export const FECHA = "2026-11-20T12:00:00Z";
export const DIA = 16;
export const SEMILLA = "2026-11-20";

export type Vigilancia = { errores: string[]; ajenas: string[] };

/** Lo que cuenta el `AudioContext` falso (`audioFalso`), en `window.__audioFalso`. */
export type CuentaAudio = {
  contextos: number;
  /** Nodos creados de cualquier tipo. */
  nodos: number;
  /** Osciladores y fuentes de ruido arrancados que acaban en la salida de música o en la de efectos. */
  musica: number;
  efectos: number;
};

/**
 * Fija la fecha (sin falsear los temporizadores, para que la animación siga) y
 * recoge errores de consola, excepciones y peticiones a otros orígenes.
 *
 * Salvo con `audioReal` o `audioFalso`, cambia `AudioContext` por uno mudo que
 * nunca llega a sonar: abrir el dispositivo de audio de verdad tarda de 0,4 a
 * 6 s en algunos equipos Windows y bloquea la página, y estas pruebas no
 * prueban el sonido (las de A4, en `arte.spec.ts`, usan el real).
 *
 * Con `audioFalso`, uno que pasa a `running` al reanudarlo, con un reloj que
 * avanza solo mientras suena, y que cuenta los nodos por salida (C2, D1).
 */
export async function preparar(
  page: Page,
  fecha: string = FECHA,
  { audioReal = false, audioFalso = false, introduccion = false }: { audioReal?: boolean; audioFalso?: boolean; introduccion?: boolean } = {},
): Promise<Vigilancia> {
  await page.clock.setFixedTime(new Date(fecha));
  // Sin progreso guardado (ni v1 ni v3), el tutorial y las novedades se dan por vistos (C24, I2), salvo
  // con `introduccion`. Solo si no hay nada: la migración de la v1 y las pruebas que borran siguen igual.
  if (!introduccion) {
    await page.addInitScript(
      ([clave, vistos]) => {
        // Con el almacenamiento bloqueado (limites.spec) no se siembra nada, sin errores en la consola.
        try {
          if (["torre-diaria:progreso", "torre-diaria:resultado", "torre-diaria:libre"].some((c) => localStorage.getItem(c) !== null)) return;
          localStorage.setItem(clave as string, JSON.stringify({ version: 3, vistos }));
        } catch {
          return;
        }
      },
      [CLAVE_PROGRESO, VISTOS_DE_PRUEBA] as const,
    );
  }
  // La historia se da por vista, salvo que la prueba siembre la suya con `sembrarV7`.
  await page.addInitScript(
    ([clave, valor]) => {
      try {
        if (localStorage.getItem(clave) === null) localStorage.setItem(clave, valor);
      } catch {
        return;
      }
    },
    [CLAVE_V7, JSON.stringify({ escenas: ["puerto", "ciudad", "nubes", "glaciar", "final"], rescatadas: [], avisos: NOVEDADES })] as const,
  );
  if (audioFalso) {
    await page.addInitScript(() => {
      const cuenta = { contextos: 0, nodos: 0, musica: 0, efectos: 0 };
      (window as unknown as { __audioFalso: typeof cuenta }).__audioFalso = cuenta;
      class Parametro {
        constructor(public value: number) {}
        setValueAtTime(v: number) {
          this.value = v;
          return this;
        }
        linearRampToValueAtTime() {
          return this;
        }
        exponentialRampToValueAtTime() {
          return this;
        }
        setTargetAtTime() {
          return this;
        }
        cancelScheduledValues() {
          return this;
        }
      }
      class Nodo {
        salidas: Nodo[] = [];
        constructor(
          readonly tipo: string,
          readonly ctx: { destination: Nodo } | null,
        ) {
          if (ctx) cuenta.nodos++;
        }
        connect(destino: Nodo) {
          this.salidas.push(destino);
          return destino;
        }
        disconnect() {
          this.salidas = [];
        }
      }
      /**
       * La salida general es la que va al destino. La música llega a ella por
       * su filtro de caída (un BiquadFilter); los efectos, por su ganancia.
       */
      function salidaDe(nodo: Nodo, destino: Nodo, vistos = new Set<Nodo>()): "musica" | "efectos" | null {
        if (vistos.has(nodo)) return null;
        vistos.add(nodo);
        for (const siguiente of nodo.salidas) {
          if (siguiente.salidas.includes(destino)) return nodo.tipo === "filtro" ? "musica" : "efectos";
          const encontrada = salidaDe(siguiente, destino, vistos);
          if (encontrada) return encontrada;
        }
        return null;
      }
      class Fuente extends Nodo {
        type = "sine";
        buffer: unknown = null;
        frequency = new Parametro(440);
        detune = new Parametro(0);
        setPeriodicWave() {}
        loop = false;
        loopStart = 0;
        loopEnd = 0;
        start() {
          const salida = salidaDe(this, this.ctx!.destination);
          if (salida) cuenta[salida]++;
        }
        stop() {}
      }
      class AudioContextFalso {
        state: "suspended" | "running" = "suspended";
        sampleRate = 44100;
        destination = new Nodo("destino", null);
        private base = 0;
        private desde = 0;
        constructor() {
          cuenta.contextos++;
        }
        get currentTime() {
          return this.state === "running" ? this.base + (performance.now() - this.desde) / 1000 : this.base;
        }
        resume() {
          if (this.state !== "running") {
            this.desde = performance.now();
            this.state = "running";
          }
          return Promise.resolve();
        }
        suspend() {
          this.base = this.currentTime;
          this.state = "suspended";
          return Promise.resolve();
        }
        close = () => Promise.resolve();
        createGain() {
          return Object.assign(new Nodo("ganancia", this), { gain: new Parametro(1) });
        }
        createBiquadFilter() {
          return Object.assign(new Nodo("filtro", this), { type: "lowpass", frequency: new Parametro(350), Q: new Parametro(1) });
        }
        createOscillator() {
          return new Fuente("oscilador", this);
        }
        createBufferSource() {
          return new Fuente("ruido", this);
        }
        decodeAudioData() {
          return Promise.resolve({ duration: 60 });
        }
        createPeriodicWave() {
          return {};
        }
        createBuffer(_canales: number, largo: number, sampleRate: number) {
          cuenta.nodos++;
          return { sampleRate, getChannelData: () => new Float32Array(largo) };
        }
      }
      (window as unknown as { AudioContext: unknown }).AudioContext = AudioContextFalso;
    });
  } else if (!audioReal) {
    await page.addInitScript(() => {
      const nodo = () => ({ gain: { value: 1 }, connect: () => nodo() });
      class AudioContextMudo {
        state = "suspended";
        currentTime = 0;
        sampleRate = 44100;
        destination = {};
        createGain = nodo;
        resume = () => Promise.resolve();
        suspend = () => Promise.resolve();
        close = () => Promise.resolve();
      }
      (window as unknown as { AudioContext: unknown }).AudioContext = AudioContextMudo;
    });
  }
  const vigilancia: Vigilancia = { errores: [], ajenas: [] };
  page.on("console", (mensaje) => {
    if (mensaje.type() === "error") vigilancia.errores.push(mensaje.text());
  });
  page.on("pageerror", (error) => vigilancia.errores.push(error.message));
  const propio = new URL(test.info().project.use.baseURL!).origin;
  page.on("request", (peticion) => {
    const url = new URL(peticion.url());
    if (url.protocol !== "data:" && url.origin !== propio) vigilancia.ajenas.push(peticion.url());
  });
  return vigilancia;
}

/**
 * Para las pruebas que solo miran lo que se guarda al acabar: cada fotograma
 * adelanta los 5 pasos que admite el bucle (`MAX_PASOS_POR_FOTOGRAMA`), así que
 * la partida dura lo mismo en fotogramas, y no en segundos, aunque el equipo
 * vaya cargado. La simulación es la misma, a paso fijo. Llamar tras `preparar`.
 */
export async function acelerar(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const pedir = window.requestAnimationFrame.bind(window);
    let falso = 0;
    let real = -1;
    window.requestAnimationFrame = (hacer) =>
      pedir((ahora) => {
        // Las funciones de un mismo fotograma ven la misma hora.
        if (ahora !== real) falso += 5 * (1000 / 60) + 0.01;
        real = ahora;
        hacer(falso);
      });
  });
}

/** Lo contado por el `AudioContext` falso de `preparar(…, { audioFalso: true })`. */
export function cuentaAudio(page: Page): Promise<CuentaAudio> {
  return page.evaluate(() => ({ ...(window as unknown as { __audioFalso: CuentaAudio }).__audioFalso }));
}

export function conTactil(testInfo: TestInfo): boolean {
  return testInfo.project.use.hasTouch === true;
}

/** Un toque sobre el lienzo (pantalla táctil) o un clic (escritorio). */
export async function tocar(page: Page, tactil: boolean): Promise<void> {
  const lienzo = page.locator("#lienzo");
  // Sin esperar a que sea «estable»: la partida puede acabar justo antes del toque.
  if (tactil) await lienzo.tap({ force: true });
  else await lienzo.click({ force: true });
}

export const juego = (page: Page) => page.locator("#juego");

/**
 * Pulsa un botón de «¿Seguir?» (I3). Durante sus primeros 700 ms no acepta
 * nada (impacto, 2.5): se pulsa otra vez hasta que la partida deja «seguir»
 * o, con `hecho`, hasta que se ve (el vídeo, que se abre encima).
 */
export async function pulsarEnSeguir(page: Page, boton: Locator, hecho?: Locator): Promise<void> {
  const listo = async () => (hecho ? hecho.isVisible() : (await juego(page).getAttribute("data-estado")) !== "seguir");
  await expect(async () => {
    if (!(await listo())) await boton.click({ timeout: 2000 });
    await expect.poll(listo, { timeout: 1000 }).toBe(true);
  }).toPass({ intervals: [100] });
}

/** La partida libre está en marcha (tras «Jugar», «Otra vez» o el enlace de un amigo). */
export async function esperarLibre(page: Page): Promise<void> {
  await expect(juego(page)).toHaveAttribute("data-estado", "jugando");
  await expect(juego(page)).toHaveAttribute("data-modo", "libre");
}

/** Espera la pantalla de inicio, que se ve siempre al abrir `/` sin enlaces (E2). */
export async function esperarInicio(page: Page): Promise<void> {
  await expect(juego(page)).toHaveAttribute("data-estado", "inicio");
}

/** Desde el inicio, «Jugar» y la partida libre en marcha (E4). */
export async function jugarLibre(page: Page): Promise<void> {
  await esperarInicio(page);
  await page.locator("#inicio-jugar").click();
  await esperarLibre(page);
}

/**
 * Desde el fin (pasados los 700 ms) o la pausa, «Inicio» y la pantalla de
 * inicio (E3). El fin de un nivel ya no tiene «Inicio» (C12): «Mapa» y «Volver».
 */
export async function irAlInicio(page: Page): Promise<void> {
  const estado = await juego(page).getAttribute("data-estado");
  if (estado === "fin") await esperarFinListo(page);
  if (estado === "fin" && (await juego(page).getAttribute("data-modo")) === "nivel") {
    await page.locator("#boton-mapa").click();
    await expect(juego(page)).toHaveAttribute("data-estado", "niveles");
    await page.locator("#cerrar-niveles").click();
  } else {
    await page.locator(estado === "pausa" ? "#pausa-inicio" : "#boton-inicio").click();
  }
  await esperarInicio(page);
}

/** Pausa la partida con su botón del HUD (E3). */
export async function pausar(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Pausa", exact: true }).click();
  await expect(juego(page)).toHaveAttribute("data-estado", "pausa");
}

/** Abre Misiones desde su tarjeta del inicio. */
export async function abrirMisiones(page: Page): Promise<void> {
  await esperarInicio(page);
  await page.locator("#tarjeta-misiones").click();
  await expect(juego(page)).toHaveAttribute("data-estado", "misiones");
}

/** Abre Retos desde su tarjeta del inicio (E4). */
export async function abrirRetos(page: Page): Promise<void> {
  await esperarInicio(page);
  await page.getByRole("button", { name: /^Retos/ }).click();
  await expect(juego(page)).toHaveAttribute("data-estado", "retos");
}

/** Retos en la pestaña Racha, la del calendario: se abre en Hoy. */
export async function abrirCalendario(page: Page): Promise<void> {
  await abrirRetos(page);
  await page.getByRole("button", { name: "Calendario" }).click();
  await expect(page.locator("#calendario")).toBeVisible();
}

/** Abre Niveles desde su tarjeta del inicio (E4). */
export async function abrirNiveles(page: Page): Promise<void> {
  await esperarInicio(page);
  await page.getByRole("button", { name: /^Niveles/ }).click();
  await expect(juego(page)).toHaveAttribute("data-estado", "niveles");
}

/** Con el mapa abierto, empieza el nivel `n` desde su círculo y «Jugar» en su ventana (C13: no hay «Jugar nivel N»). */
export async function jugarNivel(page: Page, n: number): Promise<void> {
  await page.locator(`#nivel-${n}`).click();
  await expect(page.locator("#ventana-nivel")).toBeVisible();
  await page.locator("#ficha-nivel-jugar").click();
  await expect(juego(page)).toHaveAttribute("data-modo", "nivel");
  await expect(juego(page)).toHaveAttribute("data-nivel", String(n));
}

/** Abre Tienda desde su tarjeta del inicio (E4). */
export async function abrirTienda(page: Page): Promise<void> {
  await esperarInicio(page);
  await page.locator("#inicio-monedas").click();
  await expect(juego(page)).toHaveAttribute("data-estado", "tienda");
}

/** Abre Ajustes con la rueda del inicio (C2). */
export async function abrirAjustes(page: Page): Promise<void> {
  await esperarInicio(page);
  await page.getByRole("button", { name: "Ajustes" }).click();
  await expect(juego(page)).toHaveAttribute("data-estado", "ajustes");
}

/** Empieza el reto de hoy: la tarjeta «Retos» del inicio y «Jugar el reto de hoy» en la ficha de hoy. */
export async function empezarHoy(page: Page): Promise<void> {
  await abrirRetos(page);
  await page.getByRole("button", { name: "Jugar el reto de hoy" }).click();
  await expect(juego(page)).toHaveAttribute("data-modo", "oficial");
  await expect(juego(page)).toHaveAttribute("data-estado", "jugando");
}

export const CLAVE_PROGRESO = "torre-diaria:progreso";

/**
 * Avisos que las pruebas dan por vistos (I2): el tutorial, los objetos, las
 * secciones y lo de la quinta versión. Las especiales no, porque `especiales.spec.ts` prueba sus avisos.
 */
export const VISTOS_DE_PRUEBA = ["tutorial", "objeto-reloj", "objeto-cemento", "objeto-corazon", "seccion-retos", "seccion-niveles", "seccion-tienda", "viento", "plataforma", "hielo", "guardar", "misiones", "experto"];

/** Progreso guardado (C1) tal como está en `localStorage`, o `null`. */
export async function leerProgreso(page: Page): Promise<Progreso | null> {
  const texto = await page.evaluate((clave) => localStorage.getItem(clave), CLAVE_PROGRESO);
  return texto ? (JSON.parse(texto) as Progreso) : null;
}

/** Siembra el progreso antes de cargar la página (en cada carga, salvo `soloUnaVez`); sin `vistos`, lleva `VISTOS_DE_PRUEBA` (I2). */
export async function sembrarProgreso(page: Page, progreso: Record<string, unknown>, soloUnaVez = true): Promise<void> {
  await page.addInitScript(
    ([clave, valor, unaVez]) => {
      if (unaVez && sessionStorage.getItem("sembrado")) return;
      sessionStorage.setItem("sembrado", "1");
      localStorage.setItem(clave as string, valor as string);
    },
    [CLAVE_PROGRESO, JSON.stringify({ version: 2, vistos: VISTOS_DE_PRUEBA, ...progreso }), soloUnaVez] as const,
  );
}

/** Lo nuevo de la quinta versión, en su propia clave (impacto, punto 1). */
export const CLAVE_V5 = "torre-diaria:v5";
/** Lo de la sexta. */
export const CLAVE_V6 = "torre-diaria:v6";
/** Lo de la séptima: escenas vistas y cajas rescatadas. */
export const CLAVE_V7 = "torre-diaria:v7";

export async function leerV7(page: Page): Promise<ProgresoV7 | null> {
  const texto = await page.evaluate((clave) => localStorage.getItem(clave), CLAVE_V7);
  return texto ? (JSON.parse(texto) as ProgresoV7) : null;
}

/** Lo de la séptima versión, una sola vez. Va antes de `preparar`. */
export async function sembrarV7(page: Page, v7: Partial<ProgresoV7>): Promise<void> {
  await page.addInitScript(
    ([clave, valor]) => {
      if (sessionStorage.getItem("sembrado-v7")) return;
      sessionStorage.setItem("sembrado-v7", "1");
      localStorage.setItem(clave as string, valor as string);
    },
    [CLAVE_V7, JSON.stringify(v7)] as const,
  );
}

export async function leerV6(page: Page): Promise<ProgresoV6 | null> {
  const texto = await page.evaluate((clave) => localStorage.getItem(clave), CLAVE_V6);
  return texto ? (JSON.parse(texto) as ProgresoV6) : null;
}

/** Lo de la sexta versión, una sola vez; con `{}` basta para que un mundo sin estrellas quede cerrado. */
export async function sembrarV6(page: Page, v6: Partial<ProgresoV6>): Promise<void> {
  await page.addInitScript(
    ([clave, valor]) => {
      if (sessionStorage.getItem("sembrado-v6")) return;
      sessionStorage.setItem("sembrado-v6", "1");
      localStorage.setItem(clave as string, valor as string);
    },
    [CLAVE_V6, JSON.stringify(v6)] as const,
  );
}

export async function leerV5(page: Page): Promise<ProgresoV5 | null> {
  const texto = await page.evaluate((clave) => localStorage.getItem(clave), CLAVE_V5);
  return texto ? (JSON.parse(texto) as ProgresoV5) : null;
}

/** Siembra la clave de la quinta versión una vez, antes de cargar la página. */
export async function sembrarV5(page: Page, v5: Partial<ProgresoV5>): Promise<void> {
  await page.addInitScript(
    ([clave, valor]) => {
      if (sessionStorage.getItem("sembrado-v5")) return;
      sessionStorage.setItem("sembrado-v5", "1");
      localStorage.setItem(clave as string, valor as string);
    },
    [CLAVE_V5, JSON.stringify(v5)] as const,
  );
}

/** Niveles 1 a `n` completados con una estrella, para sembrar. */
export const nivelesHasta = (n: number): Record<number, number> => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, 1]));

/** Espera a que pasen los 700 ms en que la pantalla de fin ignora toques y teclas. */
export async function esperarFinListo(page: Page): Promise<void> {
  await expect(juego(page)).toHaveAttribute("data-estado", "fin");
  await page.waitForTimeout(800);
}

/**
 * Toca cada pieza hasta que acaba la partida. Las `centradas` primeras se
 * tocan cuando pasan por donde hay que soltarlas (`data-x` y `data-punteria`: el objetivo menos lo que se irá por el camino); las
 * `conRetraso` siguientes, `retrasoMs` después de aparecer; las demás, en el
 * extremo (caen y cuestan una vida). Esas últimas se sueltan dentro de la
 * página, salvo con `real`, que usa un toque o clic de Playwright: con carga,
 * ese toque puede llegar tarde, la pieza ya no cae y la partida se alarga.
 * Si aparece «¿Seguir?» (I3), pulsa «No, ver resultado»; con `sinSeguir`, falla.
 */
export async function jugarHastaElFin(
  page: Page,
  tactil: boolean,
  {
    centradas = 0,
    conRetraso = 0,
    retrasoMs = 0,
    real = false,
    sinSeguir = false,
  }: { centradas?: number; conRetraso?: number; retrasoMs?: number; real?: boolean; sinSeguir?: boolean } = {},
): Promise<void> {
  const contenedor = juego(page);
  for (let pieza = 0; pieza < 200; pieza++) {
    await page.waitForFunction(() => {
      const el = document.getElementById("juego")!;
      return el.dataset.estado === "fin" || el.dataset.estado === "seguir" || el.dataset.fase === "apuntando";
    });
    const estado = await contenedor.getAttribute("data-estado");
    if (estado === "seguir") {
      if (sinSeguir) throw new Error("Se ha ofrecido «¿Seguir?»");
      await pulsarEnSeguir(page, page.locator("#seguir-no"));
      await expect(contenedor).toHaveAttribute("data-estado", "fin");
      return;
    }
    if (estado === "fin") return;
    const antes = await soltadas(page);
    if (pieza < centradas) {
      // Dentro de la página, en el mismo fotograma en que la pieza pasa por el
      // centro: un toque desde Playwright llega cientos de ms tarde con carga.
      await page.evaluate(
        () =>
          new Promise<void>((listo) => {
            const mirar = () => {
              const el = document.getElementById("juego")!;
              if (el.dataset.estado === "fin") return listo();
              if (Math.abs(Number(el.dataset.x || "9") - Number(el.dataset.punteria || "0")) <= 0.06) {
                document.getElementById("zona")!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
                return listo();
              }
              requestAnimationFrame(mirar);
            };
            mirar();
          }),
      );
    } else if (pieza < centradas + conRetraso) {
      await page.waitForTimeout(retrasoMs);
      await tocar(page, tactil);
    } else if (real) {
      await tocar(page, tactil);
    } else {
      await soltarEnExtremo(page);
    }
    // Se espera a que la pieza cuente como soltada (contador de efectos), no a ver la
    // fase cambiar: con carga, la caída entera puede pasar antes de que Playwright mire.
    await page.waitForFunction(
      (n) => {
        const el = document.getElementById("juego")!;
        return el.dataset.estado === "fin" || el.dataset.estado === "seguir" || ((JSON.parse(el.dataset.efectos ?? "{}") as { soltada?: number }).soltada ?? 0) > n;
      },
      antes,
    );
  }
  throw new Error("La partida no ha terminado en 200 piezas");
}

export type DatosFin = {
  toques: number[];
  puntos: number;
  altura: number;
  semilla: string;
  /** Opciones de la partida (`data-opciones`), para repetirla con `jugar` (G3). */
  opciones: OpcionesPartida;
  /** Objetos usados y «seguir», con su paso (`data-ayudas`, I1 y R3). */
  ayudas: Ayuda[];
};

export async function datosFin(page: Page): Promise<DatosFin> {
  const contenedor = juego(page);
  await expect(contenedor).toHaveAttribute("data-estado", "fin");
  return {
    toques: JSON.parse((await contenedor.getAttribute("data-toques")) ?? "null") as number[],
    puntos: Number(await contenedor.getAttribute("data-puntos")),
    altura: Number(await contenedor.getAttribute("data-altura")),
    semilla: (await contenedor.getAttribute("data-semilla")) ?? "",
    opciones: JSON.parse((await contenedor.getAttribute("data-opciones")) ?? "{}") as OpcionesPartida,
    ayudas: JSON.parse((await contenedor.getAttribute("data-ayudas")) ?? "null") as Ayuda[],
  };
}

/** Piezas soltadas en la partida en pantalla (contador de efectos de `data-efectos`). */
async function soltadas(page: Page): Promise<number> {
  return page.evaluate(() => (JSON.parse(document.getElementById("juego")!.dataset.efectos ?? "{}") as { soltada?: number }).soltada ?? 0);
}

/**
 * Suelta la pieza dentro de la página cuando iría a parar al borde de la base
 * (con el centro a 1,97 m o más, así que cae: 97 de cada 100 con las reglas 5).
 * Un toque desde Playwright puede llegar cientos de ms tarde con carga, y para
 * entonces la pieza ya está sobre la torre. En los extremos la carga va
 * despacio, y deja unos 0,5 s por lado. Espera a que la pieza deje de colgar.
 * Cuenta dónde va a caer (`data-punteria`), no dónde se suelta.
 */
export async function soltarEnExtremo(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const el = document.getElementById("juego")!;
    return el.dataset.estado === "fin" || el.dataset.fase === "apuntando";
  });
  await page.evaluate(
    () =>
      new Promise<void>((listo) => {
        const mirar = () => {
          const el = document.getElementById("juego")!;
          if (el.dataset.estado === "fin") return listo();
          if (soltadaEn !== null && el.dataset.fase !== "apuntando") return listo();
          // Por si el toque se perdiera: si 4 s después la pieza sigue colgando, se
          // vuelve a soltar cuando está lejos de la plataforma.
          const tocaSoltar = soltadaEn === null || performance.now() - soltadaEn > 4000;
          if (tocaSoltar && el.dataset.fase === "apuntando" && Math.abs(Number(el.dataset.x || "0") - Number(el.dataset.punteria || "0") + Number(el.dataset.objetivo || "0")) >= 1.97) {
            document.getElementById("zona")!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
            soltadaEn = performance.now();
          }
          requestAnimationFrame(mirar);
        };
        let soltadaEn: number | null = null;
        mirar();
      }),
  );
}

/**
 * Suelta la pieza dentro de la página en el fotograma en que pasa sobre el
 * objetivo (perfecto) y espera a que el contador de soltadas suba. Como la de
 * `especiales.spec.ts`, para las pruebas de la barra (C10, C11). Con `desvio`,
 * a esos metros del objetivo.
 */
export async function soltarSobreObjetivo(page: Page, desvio = 0): Promise<void> {
  await page.waitForFunction(() => {
    const el = document.getElementById("juego")!;
    return el.dataset.estado !== "jugando" || el.dataset.fase === "apuntando";
  });
  const soltadas = () => page.evaluate(() => (JSON.parse(document.getElementById("juego")!.dataset.efectos ?? "{}") as { soltada?: number }).soltada ?? 0);
  const antes = await soltadas();
  await page.evaluate(
    (metros) =>
      new Promise<void>((listo) => {
        const mirar = () => {
          const el = document.getElementById("juego")!;
          if (el.dataset.estado !== "jugando") return listo();
          if (el.dataset.fase === "apuntando" && Math.abs(Number(el.dataset.x || "9") - Number(el.dataset.punteria || "0") - metros) <= 0.05) {
            document.getElementById("zona")!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
            return listo();
          }
          requestAnimationFrame(mirar);
        };
        mirar();
      }),
    desvio,
  );
  await page.waitForFunction(
    (n) =>
      document.getElementById("juego")!.dataset.estado !== "jugando" ||
      ((JSON.parse(document.getElementById("juego")!.dataset.efectos ?? "{}") as { soltada?: number }).soltada ?? 0) > n,
    antes,
    { polling: "raf" },
  );
}
