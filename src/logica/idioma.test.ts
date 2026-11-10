import { describe, expect, it } from "vitest";
import { elegirIdioma, formatearAltura, formatearNumero, t } from "./idioma.ts";
import { EN } from "./textos/en.ts";
import { ES } from "./textos/es.ts";

describe("formatearNumero por idioma (C1)", () => {
  it("separa los miles con punto en español y con coma en inglés, desde 4 cifras", () => {
    const casos: [number, string, string][] = [
      [999, "999", "999"],
      [1240, "1.240", "1,240"],
      [123456, "123.456", "123,456"],
      [999999, "999.999", "999,999"],
      [-1240, "-1.240", "-1,240"],
    ];
    for (const [n, es, en] of casos) {
      expect(formatearNumero(n, "es")).toBe(es);
      expect(formatearNumero(n, "en")).toBe(en);
    }
    expect(formatearNumero(1240)).toBe("1.240");
  });
});

describe("formatearAltura por idioma (C1)", () => {
  it("una cifra decimal, con coma en español y punto en inglés; 0 o NaN dan 0", () => {
    expect(formatearAltura(3.44, "es")).toBe("3,4 m");
    expect(formatearAltura(3.44, "en")).toBe("3.4 m");
    expect(formatearAltura(0, "es")).toBe("0,0 m");
    expect(formatearAltura(Number.NaN, "en")).toBe("0.0 m");
  });
});

describe("t (C1)", () => {
  it("elige el plural con n y escribe el número en el formato del idioma", () => {
    expect(t("es", "puntos", { n: 1 })).toBe("1 punto");
    expect(t("es", "puntos", { n: 2 })).toBe("2 puntos");
    expect(t("en", "puntos", { n: 1 })).toBe("1 point");
    expect(t("en", "puntos", { n: 2 })).toBe("2 points");
    expect(t("es", "puntos", { n: 1240 })).toBe("1.240 puntos");
    expect(t("en", "puntos", { n: 1240 })).toBe("1,240 points");
  });

  it("deja tal cual un hueco sin valor", () => {
    expect(t("es", "piezas")).toBe("{n} piezas");
  });
});

describe("diccionarios (C1, R16)", () => {
  it("el español y el inglés tienen exactamente las mismas claves", () => {
    expect(Object.keys(EN).sort()).toEqual(Object.keys(ES).sort());
  });

  it("cada texto tiene la misma forma (con plural o sin él) y los mismos huecos en los dos idiomas", () => {
    const huecos = (texto: string) => [...texto.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const clave of Object.keys(ES) as (keyof typeof ES)[]) {
      const es = ES[clave];
      const en = EN[clave];
      expect(typeof en, clave).toBe(typeof es);
      const todosEs = typeof es === "string" ? [es] : [es.uno, es.otros];
      const todosEn = typeof en === "string" ? [en] : [en.uno, en.otros];
      expect(huecos(todosEn.join(" ")), clave).toEqual(huecos(todosEs.join(" ")));
    }
  });
});

describe("elegirIdioma (C29)", () => {
  it("la familia del español da es, el inglés en, y si no hay ninguna, en", () => {
    expect(elegirIdioma(["es-MX"])).toBe("es");
    expect(elegirIdioma(["ca-ES", "en"])).toBe("es");
    expect(elegirIdioma(["de-DE", "es"])).toBe("es");
    expect(elegirIdioma(["en-US"])).toBe("en");
    expect(elegirIdioma(["fr-FR"])).toBe("en");
    expect(elegirIdioma([])).toBe("en");
    expect(elegirIdioma(["gl", "en"])).toBe("es");
    expect(elegirIdioma(["en-GB", "es"])).toBe("en");
  });
});

