import { describe, expect, it } from "vitest";
import { AVISOS, avisosHeredados, marcar, olvidarNovedades, visto } from "./avisos.ts";
import { DICCIONARIOS } from "./idioma.ts";
import { CLAVE_PROGRESO, leerProgreso, progresoVacio, type Progreso } from "./progreso.ts";
import type { Texto } from "./textos/es.ts";
import type { Almacen } from "./registro.ts";

function almacenCon(valor: unknown): Almacen {
  const datos = new Map<string, string>([[CLAVE_PROGRESO, JSON.stringify(valor)]]);
  return {
    getItem: (clave) => datos.get(clave) ?? null,
    setItem: (clave, texto) => void datos.set(clave, texto),
    removeItem: (clave) => void datos.delete(clave),
  };
}

describe("textos de la introducción (C24, C25)", () => {
  const palabras = (texto: Texto) => (typeof texto === "string" ? texto : texto.otros).split(/\s+/).filter(Boolean).length;

  it("los avisos de partida tienen 15 palabras como mucho, y cada pantalla del tutorial 20, en los dos idiomas", () => {
    for (const idioma of ["es", "en"] as const) {
      const d = DICCIONARIOS[idioma];
      for (const clave of ["avisoObjetoReloj", "avisoObjetoCemento", "avisoCorazon"] as const) expect(palabras(d[clave]), `${idioma} ${clave}`).toBeLessThanOrEqual(15);
      // Las mecánicas llevan su símbolo: tres palabras bastan (sexta versión).
      for (const clave of ["avisoViento", "avisoPlataforma", "avisoHielo", "avisoGuardar"] as const) expect(palabras(d[clave]), `${idioma} ${clave}`).toBeLessThanOrEqual(3);
      for (const clave of ["tutorial1", "tutorial2", "tutorial3"] as const) expect(palabras(d[clave]), `${idioma} ${clave}`).toBeLessThanOrEqual(20);
    }
  });
});

describe("avisos vistos (C23)", () => {
  it("son 16, con los identificadores de las especiales de la v3, y caben en el tope de 16, que es el de la v4", () => {
    expect(AVISOS).toHaveLength(16);
    expect(AVISOS.slice(10)).toEqual(["viento", "plataforma", "guardar", "misiones", "experto", "hielo"]);
    expect(AVISOS).toEqual(expect.arrayContaining(["tutorial", "dorada", "pegajosa", "cemento"]));
    expect(AVISOS.length).toBeLessThanOrEqual(16);
  });

  it("marcar dos veces deja un solo identificador", () => {
    const una = marcar(progresoVacio(), "seccion-tienda");
    const dos = marcar(una, "seccion-tienda");
    expect(dos).toBe(una);
    expect(dos.vistos).toEqual(["seccion-tienda"]);
    expect(visto(dos, "seccion-tienda")).toBe(true);
    expect(visto(dos, "seccion-retos")).toBe(false);
  });

  it("con los 15 vistos, leer no pierde ninguno", () => {
    const leido = leerProgreso(almacenCon({ version: 3, vistos: [...AVISOS] }));
    expect(leido.vistos).toEqual([...AVISOS]);
  });

  it("olvidarNovedades deja solo «tutorial», si estaba", () => {
    const p: Progreso = { ...progresoVacio(), vistos: ["dorada", "tutorial", "objeto-reloj", "seccion-retos"] };
    expect(olvidarNovedades(p).vistos).toEqual(["tutorial"]);
    expect(olvidarNovedades({ ...p, vistos: ["dorada", "seccion-retos"] }).vistos).toEqual([]);
  });

  it("un guardado v3 con tutorialVisto y avisos de especiales se lee con «tutorial» visto y sus especiales", () => {
    const leido = leerProgreso(almacenCon({ version: 3, ajustes: { tutorialVisto: true }, vistos: ["dorada", "pegajosa"] }));
    expect(visto(leido, "tutorial")).toBe(true);
    expect(visto(leido, "dorada")).toBe(true);
    expect(visto(leido, "pegajosa")).toBe(true);
    // Las notas de las secciones no se marcan (I17).
    expect(visto(leido, "seccion-retos")).toBe(false);
  });

  it("con partidas jugadas también, y los objetos ya desbloqueados tienen su aviso visto (I16)", () => {
    const leido = leerProgreso(almacenCon({ version: 3, estadisticas: { partidas: 5 }, objetos: { reloj: 1, cemento: 0, corazon: 0, desbloqueados: ["reloj", "cemento"] } }));
    expect(visto(leido, "tutorial")).toBe(true);
    expect(visto(leido, "objeto-reloj")).toBe(true);
    expect(visto(leido, "objeto-cemento")).toBe(true);
    expect(visto(leido, "objeto-corazon")).toBe(false);
  });

  it("sin haber jugado no hay tutorial visto; y tras «Volver a ver los avisos» los objetos no vuelven a marcarse al releer", () => {
    expect(visto(leerProgreso(almacenCon({ version: 3 })), "tutorial")).toBe(false);
    const jugado: Progreso = { ...progresoVacio(), ajustes: { ...progresoVacio().ajustes, tutorialVisto: true }, objetos: { reloj: 0, cemento: 0, corazon: 0, desbloqueados: ["reloj"] } };
    expect(avisosHeredados(jugado)).toEqual(["tutorial", "objeto-reloj"]);
    const olvidado = olvidarNovedades({ ...jugado, vistos: ["tutorial", "objeto-reloj"] });
    const releido = leerProgreso(almacenCon(olvidado));
    expect(releido.vistos).toEqual(["tutorial"]);
  });

  it("con vistos de 40 elementos o de tipos raros no salta ninguna excepción y quedan 16 como mucho (R10)", () => {
    const muchos = Array.from({ length: 40 }, (_, i) => `aviso-${i}`);
    const leido = leerProgreso(almacenCon({ version: 3, ajustes: { tutorialVisto: true }, vistos: [...muchos, 7, null, { a: 1 }, "MAL ID", "x".repeat(80)] }));
    expect(leido.vistos.length).toBeLessThanOrEqual(16);
    // El heredado va delante: el tope no lo quita.
    expect(visto(leido, "tutorial")).toBe(true);
    expect(() => leerProgreso(almacenCon({ version: 3, vistos: "dorada" }))).not.toThrow();
  });
});
