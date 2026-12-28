import { existsSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ESCENARIOS } from "../logica/catalogo.ts";
import { CAIDA_S, capaMusical, DURACION, Musica, VOLUMEN_MUSICA, VOLUMEN_TENUE, type SalidaAudio } from "./musica.ts";

const carpeta = new URL("../musica/", import.meta.url);

/** `AudioContext` falso con reloj a mano: apunta cada fuente que arranca, los volúmenes pedidos y lo que se suelta. */
function contextoFalso() {
  const arranques: Array<{ t: number; desde: number; loop: boolean; largo: number }> = [];
  const paradas: Array<number | undefined> = [];
  const cuenta = { sueltos: 0, metas: [] as number[], nodos: 0 };
  const parametro = (valor = 1) => {
    const p = {
      value: valor,
      setValueAtTime: () => p,
      exponentialRampToValueAtTime: () => p,
      setTargetAtTime: (v: number) => (cuenta.metas.push(v), p),
      cancelScheduledValues: () => p,
    };
    return p;
  };
  const nodo = (extra: object = {}) => (cuenta.nodos++, { ...extra, connect: (d: unknown) => d, disconnect: () => void cuenta.sueltos++ });
  const ctx = {
    currentTime: 0,
    createGain: () => nodo({ gain: parametro() }),
    createBiquadFilter: () => nodo({ type: "", frequency: parametro(350) }),
    createBufferSource: () => {
      const f = nodo({ loop: false, loopStart: 0, loopEnd: 0, start: (t: number, desde: number) => void arranques.push({ t, desde, loop: f.loop, largo: f.loopEnd - f.loopStart }), stop: (t?: number) => void paradas.push(t) }) as unknown as { loop: boolean; loopStart: number; loopEnd: number };
      return f;
    },
    decodeAudioData: async () => ({ duration: 23 }),
  };
  return { ctx, arranques, paradas, cuenta, salida: { ctx, destino: {} } as unknown as SalidaAudio };
}

/** Deja pasar las promesas de la descarga y la lectura. */
const llegar = () => new Promise((listo) => setTimeout(listo, 0));

function montar({ falla = false as boolean | string } = {}) {
  const falso = contextoFalso();
  const estado = { salida: falso.salida as SalidaAudio | null };
  const pedidos: string[] = [];
  const musica = new Musica(
    () => estado.salida,
    async (url) => {
      pedidos.push(url.replace(/.*\//, "").replace(/\.mp3.*/, ""));
      if (falla === true || (falla && url.includes(falla))) throw new Error("sin red");
      return new ArrayBuffer(8);
    },
  );
  /** Fotogramas hasta que suenan las dos pistas. */
  const arrancar = async () => {
    for (let i = 0; i < 4; i++) {
      musica.programar();
      await llegar();
    }
    musica.programar();
  };
  return { ...falso, estado, pedidos, musica, arrancar };
}

describe("capa de la música (D3, Anexo F con R-2)", () => {
  it("da la tabla: 0 al empezar; 1 desde 5 m o combo 2; 2 con combo 4 o 2,6 m/s; y una menos tras una caída", () => {
    const capa = (combo: number, altura: number, velocidad: number, caidaReciente = false) => capaMusical({ combo, altura, velocidad, caidaReciente });
    expect(capa(0, 0, 1.3)).toBe(0);
    expect(capa(1, 4.9, 2.59)).toBe(0);
    expect(capa(0, 5, 1.3)).toBe(1);
    expect(capa(2, 0, 1.3)).toBe(1);
    expect(capa(4, 0, 1.3)).toBe(2);
    expect(capa(0, 0, 2.6)).toBe(2);
    expect(capa(4, 0, 1.3, true)).toBe(1);
    expect(capa(0, 0, 1.3, true)).toBe(0);
  });
});

describe("archivos (séptima y octava versión, A1)", () => {
  it("cada escenario tiene su base, su segunda pista y su ambiente; el menú, su base; y cada archivo da para el bucle entero", () => {
    expect(Object.keys(DURACION).sort()).toEqual(["menu", ...ESCENARIOS.flatMap((e) => [e.id, `ambiente-${e.id}`])].sort());
    for (const [id, dura] of Object.entries(DURACION)) {
      for (const [capa, kbps] of [["base", 80], ["extra", 56]] as const) {
        if (capa === "extra" && !ESCENARIOS.some((e) => e.id === id)) continue;
        const archivo = new URL(`${id}-${capa}.mp3`, carpeta);
        expect(existsSync(archivo), `${id}-${capa}`).toBe(true);
        const segundos = (statSync(archivo).size * 8) / (kbps * 1000);
        expect(segundos).toBeGreaterThan(dura + 0.2);
        expect(segundos).toBeLessThan(dura + 0.6);
      }
    }
  });

  it("las duraciones son las de las partituras de scripts/musica/generar.py", () => {
    const leer = (nombre: string) => readFileSync(new URL(`../../scripts/musica/${nombre}.py`, import.meta.url), "utf8");
    const [partituras, lugares] = [leer("generar"), leer("ambientes")];
    for (const [id, dura] of Object.entries(DURACION)) {
      if (id.startsWith("ambiente-")) {
        expect(Number(lugares.match(new RegExp(`Lugar\\("${id}-base", (\\d+)\\)`))![1])).toBe(dura);
        continue;
      }
      const [, bpm, compases, pulsos] = partituras.match(new RegExp(`Pieza\\("${id}(?:-base)?", (\\d+), (\\d+)(?:, pulsos=(\\d))?`))!;
      expect((Number(compases) * Number(pulsos ?? 4) * 60) / Number(bpm)).toBeCloseTo(dura, 9);
    }
  });
});

describe("reproductor (séptima versión, A2 a A5)", () => {
  it("sin contexto no pide nada, pero dice qué toca", () => {
    const { musica, estado, pedidos } = montar();
    estado.salida = null;
    musica.poner("puerto");
    musica.programar();
    expect(pedidos).toEqual([]);
    expect(musica.etiqueta).toBe("puerto:0");
    expect(musica.suena).toBe("");
  });

  it("apagada no descarga ni crea nodos, tampoco al precargar", async () => {
    const { musica, cuenta, pedidos, arrancar } = montar();
    musica.cambiar(false);
    musica.poner("puerto");
    musica.precargar("historia-puerto");
    await arrancar();
    expect(pedidos).toEqual([]);
    expect(cuenta.nodos).toBe(0);
  });

  it("descarga solo su tema y pone las dos pistas a la vez y en bucle exacto", async () => {
    const { musica, ctx, arranques, pedidos, arrancar } = montar();
    musica.poner("ciudad");
    await arrancar();
    expect(pedidos).toEqual(["ciudad-base", "ciudad-extra"]);
    expect(musica.suena).toBe("ciudad");
    expect(arranques).toHaveLength(2);
    for (const a of arranques) {
      expect(a.loop).toBe(true);
      expect(a.largo).toBeCloseTo(DURACION.ciudad!, 9);
      expect(a.desde - a.t).toBeCloseTo(arranques[0]!.desde - arranques[0]!.t, 9);
    }
    ctx.currentTime = 3;
    musica.programar();
    expect(arranques).toHaveLength(2);
  });

  it("si la segunda pista llega tarde, entra por el sitio de la primera", async () => {
    const { musica, ctx, arranques } = montar();
    musica.poner("puerto");
    musica.programar();
    await llegar();
    musica.programar();
    ctx.currentTime = 60;
    await llegar();
    musica.programar();
    expect(arranques[1]!.desde - arranques[0]!.desde).toBeCloseTo(60 % DURACION.puerto!, 6);
  });

  it("en la pausa y con la pestaña oculta calla, y vuelve por donde iba", async () => {
    const { musica, ctx, arranques, arrancar } = montar();
    musica.poner("puerto");
    await arrancar();
    ctx.currentTime = 10;
    musica.pausar(true);
    musica.programar();
    expect(musica.suena).toBe("");
    ctx.currentTime = 30;
    musica.pausar(false);
    musica.programar();
    expect(arranques.at(-1)!.desde - arranques[0]!.desde).toBeCloseTo(10, 6);
    musica.ocultar(true);
    musica.programar();
    expect(musica.suena).toBe("");
  });

  it("si el contexto se suspende, al volver sigue por su sitio", async () => {
    const { musica, ctx, salida, estado, arranques, arrancar } = montar();
    musica.poner("puerto");
    await arrancar();
    ctx.currentTime = 12;
    musica.programar();
    estado.salida = null;
    musica.programar();
    expect(musica.suena).toBe("");
    estado.salida = salida;
    musica.programar();
    expect(arranques.at(-1)!.desde - arranques[0]!.desde).toBeCloseTo(12, 6);
  });

  it("al cambiar de escenario cruza los dos y suelta el viejo; el mismo escenario no se corta", async () => {
    const { musica, ctx, arranques, cuenta, arrancar } = montar();
    musica.poner("puerto");
    await arrancar();
    musica.poner("puerto");
    musica.programar();
    expect(arranques).toHaveLength(2);
    musica.poner("nubes");
    musica.programar();
    // Mientras llega el nuevo, el viejo sigue bajo: nunca hay un hueco.
    expect(musica.suena).toBe("puerto");
    expect(cuenta.metas.at(-1)).toBeCloseTo(VOLUMEN_MUSICA * VOLUMEN_TENUE, 9);
    await arrancar();
    expect(musica.suena).toBe("nubes");
    expect(cuenta.metas).toContain(0);
    expect(cuenta.sueltos).toBe(0);
    ctx.currentTime = 5;
    musica.programar();
    // Dos fuentes y el filtro del Puerto.
    expect(cuenta.sueltos).toBe(3);
  });

  it("la partida empieza su tema por el principio cada vez, y el menú sigue por donde iba (octava versión)", async () => {
    const { musica, ctx, arranques, pedidos, arrancar } = montar();
    const base = () => arranques.at(-2)!.desde - arranques.at(-2)!.t;
    musica.poner("menu");
    await arrancar();
    expect(pedidos).toEqual(["menu-base"]);
    const entrada = arranques[0]!.desde;
    ctx.currentTime = 7;
    musica.poner("puerto");
    await arrancar();
    expect(arranques.at(-1)!.desde).toBeCloseTo(entrada, 6);
    ctx.currentTime = 20;
    musica.poner("menu");
    await arrancar();
    expect(arranques.at(-1)!.desde).toBeCloseTo(entrada + 7, 6);
    ctx.currentTime = 30;
    musica.poner("puerto");
    await arrancar();
    expect(arranques.at(-1)!.desde).toBeCloseTo(entrada, 6);
    expect(base()).toBeCloseTo(entrada - 30, 6);
  });

  it("al saltar una escena su música se va en el acto; y una escena vista en la pausa no reinicia el tema de la partida", async () => {
    const { musica, ctx, arranques, arrancar } = montar();
    musica.poner("puerto");
    await arrancar();
    const entrada = arranques[0]!.desde;
    ctx.currentTime = 9;
    musica.ponerEscena("historia-puerto", () => 0);
    await arrancar();
    expect(musica.suena).toBe("historia-puerto");
    ctx.currentTime = 12;
    musica.poner("puerto");
    musica.programar();
    expect(musica.suena).toBe("");
    await arrancar();
    expect(arranques.at(-1)!.desde).toBeCloseTo(entrada + 9, 6);
  });

  it("mientras llega la música de una escena, el menú sigue bajo; si falla la red, también, pero no el ambiente de otro lugar", async () => {
    const { musica, cuenta, arrancar } = montar({ falla: "puerto" });
    musica.poner("menu");
    await arrancar();
    musica.ponerEscena("historia-puerto", () => 0);
    musica.programar();
    expect(musica.suena).toBe("menu");
    expect(cuenta.metas.at(-1)).toBeCloseTo(VOLUMEN_MUSICA * VOLUMEN_TENUE, 9);
    musica.poner("puerto");
    await arrancar();
    expect(musica.suena).toBe("menu");
    musica.poner("ambiente-ciudad");
    await arrancar();
    expect(musica.suena).toBe("ambiente-ciudad");
    musica.poner("ambiente-puerto");
    await arrancar();
    expect(musica.suena).toBe("");
  });

  it("la capa mueve la segunda pista; tras una caída baja una y luego vuelve", async () => {
    const { musica, ctx, cuenta, arrancar } = montar();
    musica.poner("puerto");
    await arrancar();
    const partida = { combo: 4, altura: 10, velocidad: 1.5 };
    musica.pedirCapa(partida);
    musica.programar();
    expect(musica.etiqueta).toBe("puerto:2");
    expect(cuenta.metas.at(-1)).toBeGreaterThan(1);
    musica.caida();
    musica.pedirCapa(partida);
    expect(musica.etiqueta).toBe("puerto:1");
    ctx.currentTime += CAIDA_S + 0.1;
    musica.pedirCapa(partida);
    expect(musica.etiqueta).toBe("puerto:2");
    musica.pedirCapa(null);
    expect(musica.etiqueta).toBe("puerto:0");
  });

  it("con la partida acabada sigue de fondo, más baja", async () => {
    const { musica, cuenta, arranques, arrancar } = montar();
    musica.poner("puerto");
    await arrancar();
    expect(cuenta.metas).toContain(VOLUMEN_MUSICA);
    musica.poner("puerto", true);
    musica.programar();
    expect(cuenta.metas.at(-1)).toBeCloseTo(VOLUMEN_MUSICA * VOLUMEN_TENUE, 9);
    expect(arranques).toHaveLength(2);
  });

  it("al apagarla con el contexto en marcha se corta con su caída y se suelta después", async () => {
    const { musica, ctx, cuenta, arrancar } = montar();
    musica.poner("puerto");
    await arrancar();
    musica.cambiar(false);
    expect(cuenta.metas.at(-1)).toBe(0);
    expect(cuenta.sueltos).toBe(0);
    ctx.currentTime = 2;
    musica.programar();
    expect(cuenta.sueltos).toBe(3);
  });

  it("cada pista cortada se para de verdad, también si justo después no hay salida: en bucle retendría su memoria", async () => {
    const { musica, estado, paradas, arrancar } = montar();
    musica.poner("puerto");
    await arrancar();
    musica.cambiar(false);
    // La base y la segunda, cuando acaba su caída.
    expect(paradas).toHaveLength(2);
    expect(paradas.every((t) => t! > 0 && t! < 1)).toBe(true);
    estado.salida = null;
    musica.programar();
    expect(paradas).toHaveLength(2);
    // Y con el contexto suspendido a media pista, en el acto.
    const otra = montar();
    otra.musica.poner("puerto");
    await otra.arrancar();
    otra.estado.salida = null;
    otra.musica.programar();
    expect(otra.paradas).toEqual([undefined, undefined]);
  });

  it("si la escena ya va por detrás de su música, no la arranca ni intenta pararla", async () => {
    const { musica, arranques, paradas, arrancar } = montar();
    musica.ponerEscena("historia-puerto", () => 30);
    await arrancar();
    musica.poner("puerto");
    await arrancar();
    expect(arranques.map((a) => a.loop)).toEqual([true, true]);
    expect(paradas).toEqual([]);
  });

  it("la música de una escena suena una vez y por donde va la escena", async () => {
    const { musica, arranques, pedidos, arrancar } = montar();
    musica.ponerEscena("historia-puerto", () => 1.5);
    expect(musica.lista).toBe(false);
    await arrancar();
    expect(musica.lista).toBe(true);
    expect(pedidos).toEqual(["historia-puerto"]);
    expect(arranques).toEqual([{ t: 0, desde: 1.5, loop: false, largo: 0 }]);
  });

  it("sin red, la escena no espera y no se repite la petición en cada fotograma", async () => {
    const { musica, pedidos, arrancar } = montar({ falla: true });
    musica.ponerEscena("historia-puerto", () => 0);
    await arrancar();
    await arrancar();
    expect(musica.lista).toBe(true);
    expect(musica.suena).toBe("");
    expect(pedidos).toHaveLength(1);
  });
});
