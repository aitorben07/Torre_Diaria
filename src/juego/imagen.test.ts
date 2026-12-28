import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { etiquetaModo, filaDatos, formasParaImagen, MAX_PIEZAS_IMAGEN, textosImagen } from "./imagen.ts";

describe("imagen para compartir (F1)", () => {
  it("la etiqueta dice el modo, con la fecha corta en el reto diario", () => {
    expect(etiquetaModo({ modo: "libre" })).toBe("PARTIDA LIBRE");
    expect(etiquetaModo({ modo: "diario", dia: 16 })).toBe("RETO #16 · 20 NOV");
    expect(etiquetaModo({ modo: "diario", dia: 2 })).toBe("RETO #2 · 6 NOV");
    expect(etiquetaModo({ modo: "nivel", nivel: 3 })).toBe("NIVEL 3");
    expect(etiquetaModo({ modo: "experto", dia: 16 })).toBe("RETO EXPERTO #16 · 20 NOV");
    expect(etiquetaModo({ modo: "semana", dia: 16 })).toBe("SEMANA · PLATAFORMA MÓVIL");
  });

  it("la fila de datos lleva altura, perfectos, mejor combo y racha, los que haya", () => {
    expect(filaDatos({ altura: 18.42, perfectos: 6, comboMax: 5, racha: 5 })).toBe("18,4 m · 6 perfectos · combo ×5 · racha de 5");
    expect(filaDatos({ altura: 3, perfectos: 1, comboMax: 0 })).toBe("3,0 m · 1 perfecto");
    expect(filaDatos({ altura: 4.1, perfectos: null, comboMax: null, racha: 0 })).toBe("4,1 m");
  });

  it("en inglés, todos los textos que dibuja salen en inglés, con coma de miles y punto decimal (C30)", () => {
    const casos = [
      textosImagen({ modo: "libre", puntos: 2310, altura: 27.14, perfectos: 6, comboMax: 5 }, "en"),
      textosImagen({ modo: "diario", dia: 16, puntos: 1, altura: 3, perfectos: 1, comboMax: 0, racha: 5 }, "en"),
      textosImagen({ modo: "nivel", nivel: 3, estrellas: 2, puntos: 1240, altura: 12.5, perfectos: null }, "en"),
      textosImagen({ modo: "diario", dia: 2, puntos: 14, enPiezas: true, altura: 4.1 }, "en"),
      textosImagen({ modo: "experto", dia: 16, puntos: 5400, altura: 40 }, "en"),
    ];
    expect(casos[0]).toEqual({ etiqueta: "FREE PLAY", numero: "2,310", unidad: "points", fila: "27.1 m · 6 perfects · combo ×5", pie: "Can you beat me?" });
    expect(casos[1]).toEqual({ etiqueta: "CHALLENGE #16 · NOV 20", numero: "1", unidad: "point", fila: "3.0 m · 1 perfect · 5-day streak", pie: "Can you beat me?" });
    expect(casos[2]!.etiqueta).toBe("LEVEL 3");
    expect(casos[2]!.numero).toBe("1,240");
    expect(casos[3]!.unidad).toBe("pieces");
    expect(casos[4]!.etiqueta).toBe("EXPERT CHALLENGE #16 · NOV 20");
    for (const textos of casos) {
      for (const texto of Object.values(textos)) {
        expect(texto).not.toMatch(/[ñ¿¡áéíóú]/i);
        expect(texto).not.toMatch(/\b(puntos?|piezas?|perfectos?|racha|partida|nivel|reto|superas)\b/i);
      }
    }
    // En español, como antes.
    expect(textosImagen({ modo: "libre", puntos: 2310, altura: 27.14 }, "es")).toMatchObject({ etiqueta: "PARTIDA LIBRE", numero: "2.310", unidad: "puntos", pie: "¿Me superas?" });
  });

  it("pinta las piezas especiales solo en resultados con reglas 3 o más (H3)", () => {
    const formas: Array<{ forma: "bloque"; ancho: number; alto: number; color: number; especial?: "dorada" }> = [
      { forma: "bloque", ancho: 1, alto: 0.8, color: 0 },
      { forma: "bloque", ancho: 1, alto: 0.8, color: 1, especial: "dorada" },
    ];
    expect(formasParaImagen(formas, 3)).toEqual(formas);
    expect(formasParaImagen(formas, 2)).toEqual([formas[0], { forma: "bloque", ancho: 1, alto: 0.8, color: 1 }]);
    expect(formasParaImagen(formas, 1)[1]).not.toHaveProperty("especial");
  });

  it("dibuja 40 piezas como mucho; el resto se cuenta en «+N»", () => {
    expect(MAX_PIEZAS_IMAGEN).toBe(40);
    const codigo = readFileSync(new URL("./imagen.ts", import.meta.url), "utf8");
    expect(codigo).toContain("datos.formas.slice(0, MAX_PIEZAS_IMAGEN)");
    expect(codigo).toContain("`+${formatearNumero(resto)}`");
  });

  it("no escribe emojis ni iconos como caracteres (S18, G11) ni texto de la URL salvo el dominio", () => {
    const codigo = readFileSync(new URL("./imagen.ts", import.meta.url), "utf8");
    expect(codigo).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(codigo).not.toMatch(/[★☆♥→]/);
    expect(codigo).not.toMatch(/location\.(search|href|hash)/);
  });
});
