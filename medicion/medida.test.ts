// Servidor de la medición (quinta versión, H2) con su SQL de verdad sobre
// `node:sqlite`, que hace de D1.
import { existsSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FALLOS_MAX, VIDA_MAX } from "../src/logica/medida.ts";
import { NIVELES } from "../src/logica/niveles.ts";
import { onRequest, TOPES, type Base } from "./functions/api/medida.ts";

const leer = (ruta: string) => readFileSync(new URL(ruta, import.meta.url), "utf8");
const ORIGEN = "https://torre-diaria.pages.dev";
const BUENA = { v: 1, vida: 3, nivel: 12, fallos: 2 };

let sqlite: DatabaseSync;
let base: Base;

/** D1 sobre SQLite: `batch` es una transacción, como en Cloudflare. */
function comoD1(db: DatabaseSync): Base {
  type Preparada = { sql: string; valores: Array<string | number>; bind: (...valores: Array<string | number>) => Preparada };
  const preparar = (sql: string, valores: Array<string | number> = []): Preparada => ({ sql, valores, bind: (...v) => preparar(sql, v) });
  return {
    prepare: (sql) => preparar(sql),
    batch: async (sentencias) => {
      db.exec("BEGIN");
      try {
        for (const { sql, valores } of sentencias as unknown as Preparada[]) db.prepare(sql).run(...valores);
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

function pedir(cuerpo: unknown, { metodo = "POST", origen = ORIGEN as string | null, env = { MEDIDAS: base } as { MEDIDAS?: Base } } = {}): Promise<Response> {
  const texto = typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo);
  const headers: Record<string, string> = origen === null ? {} : { origin: origen };
  return onRequest({ request: new Request(`${ORIGEN}/api/medida`, { method: metodo, headers, body: metodo === "GET" ? null : texto }), env });
}

/** Las filas, como objetos normales: `node:sqlite` los da sin prototipo. */
const filas = (sql: string) => sqlite.prepare(sql).all().map((fila) => ({ ...fila }));
const vacias = () => filas("SELECT fecha FROM retencion").length + filas("SELECT fecha FROM niveles").length === 0;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-26T23:59:00Z") });
  sqlite = new DatabaseSync(":memory:");
  sqlite.exec(leer("migraciones/0001.sql"));
  base = comoD1(sqlite);
});
afterEach(() => {
  vi.useRealTimers();
  sqlite.close();
});

describe("POST /api/medida", () => {
  it("suma cada medida en su día, que pone el servidor, y responde 204 sin cuerpo", async () => {
    for (const medida of [BUENA, { ...BUENA, fallos: 5 }, { v: 1, vida: 0, nivel: 1, fallos: 0 }]) {
      const respuesta = await pedir(medida);
      expect(respuesta.status).toBe(204);
      expect(await respuesta.text()).toBe("");
    }
    vi.setSystemTime(new Date("2026-12-27T00:01:00Z"));
    await pedir(BUENA);
    expect(filas("SELECT * FROM retencion ORDER BY fecha, vida")).toEqual([
      { fecha: "2026-12-26", vida: 0, personas: 1 },
      { fecha: "2026-12-26", vida: 3, personas: 2 },
      { fecha: "2026-12-27", vida: 3, personas: 1 },
    ]);
    expect(filas("SELECT * FROM niveles ORDER BY fecha, nivel")).toEqual([
      { fecha: "2026-12-26", nivel: 1, personas: 1, fallos: 0 },
      { fecha: "2026-12-26", nivel: 12, personas: 2, fallos: 7 },
      { fecha: "2026-12-27", nivel: 12, personas: 1, fallos: 2 },
    ]);
  });

  it("acepta los extremos de cada rango", async () => {
    for (const medida of [{ v: 1, vida: 400, nivel: 56, fallos: 50 }, { v: 1, vida: 0, nivel: 1, fallos: 0 }]) expect((await pedir(medida)).status).toBe(204);
    expect(filas("SELECT vida FROM retencion ORDER BY vida")).toEqual([{ vida: 0 }, { vida: 400 }]);
  });

  it("rechaza el método, el origen y el tamaño incorrectos sin escribir nada", async () => {
    for (const metodo of ["GET", "PUT", "DELETE", "OPTIONS"]) expect((await pedir(BUENA, { metodo })).status, metodo).toBe(405);
    for (const origen of [null, "null", "https://otra.example", `${ORIGEN}.example`, "http://torre-diaria.pages.dev"]) expect((await pedir(BUENA, { origen })).status, String(origen)).toBe(403);
    expect((await pedir(JSON.stringify(BUENA) + " ".repeat(256))).status).toBe(413);
    expect((await pedir(`${JSON.stringify(BUENA)}${"ñ".repeat(120)}`)).status).toBe(413);
    expect(vacias()).toBe(true);
  });

  it("rechaza lo que no sean los cuatro campos en su rango, sin escribir nada", async () => {
    const malas: unknown[] = [
      "", "{", "null", "[]", "3",
      { ...BUENA, v: 2 }, { ...BUENA, vida: -1 }, { ...BUENA, vida: 401 }, { ...BUENA, vida: 1.5 }, { ...BUENA, vida: "3" },
      { ...BUENA, nivel: 0 }, { ...BUENA, nivel: 57 }, { ...BUENA, fallos: -1 }, { ...BUENA, fallos: 51 }, { ...BUENA, fallos: null },
      { v: 1, vida: 3, nivel: 12 }, { ...BUENA, id: "abc" },
    ];
    for (const mala of malas) expect((await pedir(mala)).status, JSON.stringify(mala)).toBe(400);
    expect(vacias()).toBe(true);
  });

  it("sin base o si D1 falla, 204, y una tabla que falla no deja la otra a medias", async () => {
    expect((await pedir(BUENA, { env: {} })).status).toBe(204);
    const rota: Base = { ...base, batch: () => Promise.reject(new Error("D1_ERROR")) };
    expect((await pedir(BUENA, { env: { MEDIDAS: rota } })).status).toBe(204);
    sqlite.exec("DROP TABLE niveles");
    expect((await pedir(BUENA)).status).toBe(204);
    expect(filas("SELECT * FROM retencion")).toEqual([]);
  });

  it("sus topes son los del juego", () => {
    expect(TOPES).toMatchObject({ vida: VIDA_MAX, fallos: FALLOS_MAX });
    // Con sitio para los 55 niveles de la sexta versión.
    expect(TOPES.nivel).toBe(56);
    expect(NIVELES.length + 1).toBeLessThanOrEqual(TOPES.nivel);
  });
});

describe("consulta de retención (H5)", () => {
  it("da la vuelta a 1, 7 y 30 días de cada llegada y los fallos por nivel", () => {
    const meter = sqlite.prepare("INSERT INTO retencion VALUES (?, ?, ?)");
    // Llegan 10 el día 1; vuelven 4 al día siguiente, 2 a los 7 y 1 a los 30. El día 2 hay gente de antes (vida 90), sin llegada.
    for (const fila of [["2026-12-01", 0, 10], ["2026-12-02", 1, 4], ["2026-12-02", 90, 5], ["2026-12-08", 7, 2], ["2026-12-31", 30, 1], ["2026-12-31", 0, 3]] as const) meter.run(...fila);
    sqlite.exec("INSERT INTO niveles VALUES ('2026-12-01', 7, 4, 6), ('2026-12-02', 7, 2, 3), ('2026-12-02', 41, 1, 0)");
    const [vuelta, niveles] = leer("../scripts/retencion.sql").split(";").map((sql) => sql.trim()).filter(Boolean) as [string, string];
    expect(filas(vuelta)).toEqual([
      { llegada: "2026-12-01", llegaron: 10, vuelta_1: 40, vuelta_7: 20, vuelta_30: 10 },
      { llegada: "2026-12-31", llegaron: 3, vuelta_1: null, vuelta_7: null, vuelta_30: null },
    ]);
    expect(filas(niveles)).toEqual([
      { nivel: 7, personas_dia: 6, fallos: 9, fallos_por_persona_dia: 1.5 },
      { nivel: 41, personas_dia: 1, fallos: 0, fallos_por_persona_dia: 0 },
    ]);
  });
});

describe("no se publica con la quinta versión (impacto, 9)", () => {
  it("la raíz y public/ no llevan functions/, _routes.json ni wrangler, y las rutas solo cubren /api/", () => {
    for (const ruta of ["functions", "_routes.json", "wrangler.jsonc", "wrangler.json", "wrangler.toml", "public/_routes.json", "public/functions"]) {
      expect(existsSync(new URL(`../${ruta}`, import.meta.url)), ruta).toBe(false);
    }
    expect(JSON.parse(leer("_routes.json"))).toEqual({ version: 1, include: ["/api/*"], exclude: [] });
    // Sin un identificador inventado que parezca bueno.
    expect(leer("wrangler.jsonc")).toContain('"database_id": "POR-RELLENAR"');
  });
});
