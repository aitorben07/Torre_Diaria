import { describe, expect, it } from "vitest";
import { conCopia, leerCopia, MAX_COPIA, nombreCopia, sumaDe, textoCopia } from "./copia.ts";
import { GUARDADO_V5 } from "./progreso-v5.muestra.ts";
import { CLAVE_PROGRESO, CLAVE_V5, CLAVE_V6, Guardado, leerProgreso, progresoVacio, type Progreso } from "./progreso.ts";
import { numeroDia } from "./semilla.ts";

const DIA = numeroDia("2026-12-28");

class Memoria {
  datos = new Map<string, string>();
  /** Clave en la que falla la escritura. */
  falla: string | null = null;
  getItem(clave: string): string | null {
    return this.datos.get(clave) ?? null;
  }
  setItem(clave: string, valor: string): void {
    if (clave === this.falla) throw new Error("cuota");
    this.datos.set(clave, valor);
  }
  removeItem(clave: string): void {
    this.datos.delete(clave);
  }
}

/** Un progreso con algo en cada parte. */
function jugado(): Progreso {
  const p: Progreso = { ...progresoVacio(), monedas: 4321, niveles: { 1: 3, 2: 2, 5: 1 }, racha: { actual: 6, mejor: 9, ultimoDia: DIA, congeladores: 1 } };
  p.v5 = { ...p.v5, primerDia: 3, medida: { ultimoDia: 40, fallos: 7 }, ajustes: { ...p.v5.ajustes, medicion: true } };
  p.v6 = { ...p.v6, mundos: ["ciudad"], adornos: ["adorno-copo"], semana: { numero: 7, marca: 900, ultima: "x", premiadas: [6, 7] } };
  p.v7 = { escenas: ["puerto"], rescatadas: ["faro"], avisos: ["grua"] };
  return p;
}

/** La copia con cambios y la suma bien hecha, como la haría alguien a propósito. */
function retocada(cambio: (datos: Record<string, any>) => void): string {
  const { suma: _suma, ...datos } = JSON.parse(textoCopia(jugado(), DIA));
  cambio(datos);
  const { formato, version, fecha, progreso, v5, v6, v7 } = datos;
  return JSON.stringify({ ...datos, suma: sumaDe(JSON.stringify({ formato, version, fecha, progreso, v5, v6, v7 })) });
}

describe("copia del progreso (5.3, sexta versión)", () => {
  it("lo que se guarda se recupera igual, salvo la medición, que no viaja", () => {
    const p = jugado();
    const texto = textoCopia(p, DIA);
    expect(nombreCopia(DIA)).toBe("torre-diaria-2026-12-28.json");
    expect(texto).not.toMatch(/medicion|medida/);
    const leida = leerCopia(texto) as Progreso;
    const vacio = progresoVacio().v5;
    expect({ ...leida, vistos: [] }).toEqual({ ...p, vistos: [], v5: { ...p.v5, medida: vacio.medida, ajustes: { ...p.v5.ajustes, medicion: false } } });
    // También con espacios o saltos de línea de más, que no cambian los datos.
    expect(leerCopia(JSON.stringify(JSON.parse(texto), null, 2))).toEqual(leida);
  });

  it("al recuperar se queda el permiso de medición de este navegador, no el de la copia (J14)", () => {
    const deFuera = leerCopia(retocada((d) => (d.v5.ajustes = { medicion: true }))) as Progreso;
    const actual = progresoVacio();
    actual.v5.medida = { ultimoDia: 12, fallos: 1 };
    const queda = conCopia(actual, deFuera);
    expect(queda.v5.ajustes.medicion).toBe(false);
    expect(queda.v5.medida).toEqual({ ultimoDia: 12, fallos: 1 });
    expect(queda.monedas).toBe(4321);
    expect(conCopia(jugado(), leerCopia(textoCopia(progresoVacio(), DIA)) as Progreso).v5.ajustes.medicion).toBe(true);
  });

  it("la suma es el CRC-32 de siempre", () => {
    expect(sumaDe("123456789")).toBe("cbf43926");
  });

  it("rechaza lo que no es una copia, lo dañado y lo de una versión más nueva", () => {
    const bien = textoCopia(jugado(), DIA);
    for (const texto of ["", "hola", "null", "[]", "7", "{}", '{"formato":"otro","version":1}', '{"formato":"torre-diaria"}', '{"formato":"torre-diaria","version":"1"}', '{"formato":"torre-diaria","version":0}', bien.slice(0, -20), " ".repeat(MAX_COPIA + 1)]) {
      expect(leerCopia(texto), texto.slice(0, 40)).toBe("noEsCopia");
    }
    expect(leerCopia(bien.replace('"monedas":4321', '"monedas":9321'))).toBe("danada");
    expect(leerCopia(bien.replace(/"suma":"[0-9a-f]+"/, '"suma":7'))).toBe("danada");
    expect(leerCopia(retocada((d) => (d.version = 3)))).toBe("masNueva");
    expect(leerCopia(retocada((d) => (d.progreso.version = 4)))).toBe("masNueva");
  });

  it("una copia de la versión 1, sin v7, se sigue leyendo", () => {
    const leida = leerCopia(
      retocada((d) => {
        d.version = 1;
        delete d.v7;
      }),
    ) as Progreso;
    expect(leida).toMatchObject({ monedas: 4321, v7: { escenas: [], rescatadas: [] } });
  });

  it("sin v5, v6 o v7, o si no son objetos, no vale aunque la suma cuadre (J14)", () => {
    for (const clave of ["progreso", "v5", "v6", "v7"]) {
      for (const valor of [undefined, null, [], "x", 3]) expect(leerCopia(retocada((d) => (d[clave] = valor))), `${clave} ${String(valor)}`).toBe("danada");
    }
    expect(leerCopia(retocada((d) => (d.progreso = {})))).toBe("danada");
  });

  it("los valores raros pasan por los normalizadores", () => {
    const leida = leerCopia(
      retocada((d) => {
        d.progreso.monedas = "<img src=x onerror=alert(1)>";
        d.progreso.niveles = { 1: 99, "<b>": 3, constructor: 3 };
        d.progreso.catalogo = { comprados: ["<script>"], equipado: { tema: "<b>", escenario: 4 } };
        d.progreso.racha = { actual: -5, mejor: 1e400, ultimoDia: "hoy", congeladores: 900 };
        d.progreso.extra = "algo";
        d.v6.adornos = ["<i>", "adorno-copo"];
        d.v6.equipado = { adorno: "<svg onload=alert(1)>" };
      }),
    ) as Progreso;
    expect(leida.monedas).toBe(0);
    expect(leida.v6.adornos).toEqual(["adorno-copo"]);
    expect(JSON.stringify(leida)).not.toMatch(/[<>]|algo|constructor/);
    const contaminada = leerCopia(retocada((d) => Object.defineProperty(d.progreso, "__proto__", { value: { trampa: 1 }, enumerable: true })));
    expect((contaminada as unknown as Record<string, unknown>).trampa).toBeUndefined();
    expect(({} as Record<string, unknown>).trampa).toBeUndefined();
  });

  it("un guardado de la v5 se copia y se recupera, y un año de juego cabe de sobra", () => {
    const almacen = new Memoria();
    almacen.setItem(CLAVE_PROGRESO, GUARDADO_V5.principal);
    almacen.setItem(CLAVE_V5, GUARDADO_V5.v5);
    const p = leerProgreso(almacen);
    expect(leerCopia(textoCopia(p, DIA))).toMatchObject({ monedas: 2310, v5: { primerDia: 21, logros: p.v5.logros, ajustes: { medicion: false } }, v6: { mundos: p.v6.mundos, cofres: [49] } });
    const dia = { puntos: 12_345, piezas: 80, altura: 42.123, perfectos: 40, colocadas: "a".repeat(160), enSuDia: true, reglas: 4 };
    const largo = { ...p, diarios: Object.fromEntries(Array.from({ length: 1000 }, (_, i) => [i + 1, dia])) } as Progreso;
    expect(textoCopia(largo, DIA).length).toBeLessThan(MAX_COPIA / 2);
  });
});

describe("sustituir todo el progreso (J1, J14)", () => {
  it("escribe las tres claves y se lee igual al abrir", () => {
    const almacen = new Memoria();
    const guardado = new Guardado(almacen);
    guardado.cambiar((p) => ({ ...p, monedas: 10 }));
    const copia = leerCopia(textoCopia(jugado(), DIA)) as Progreso;
    expect(guardado.sustituir((p) => conCopia(p, copia))).toBe(true);
    expect(leerProgreso(almacen)).toEqual(guardado.actual);
    expect(guardado.actual).toMatchObject({ monedas: 4321, v6: { adornos: ["adorno-copo"] } });
  });

  it("si falla cualquiera de las tres, ni lo guardado ni lo que hay en memoria cambian", () => {
    for (const clave of [CLAVE_V6, CLAVE_V5, CLAVE_PROGRESO]) {
      const almacen = new Memoria();
      const guardado = new Guardado(almacen);
      guardado.cambiar((p) => ({ ...p, monedas: 10 }));
      const antes = new Map(almacen.datos);
      almacen.falla = clave;
      expect(guardado.sustituir((p) => conCopia(p, jugado())), clave).toBe(false);
      expect(almacen.datos, clave).toEqual(antes);
      expect(guardado.actual.monedas).toBe(10);
    }
    expect(new Guardado(null).sustituir(() => jugado())).toBe(false);
  });
});
