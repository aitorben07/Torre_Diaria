import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const paquete = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  scripts: Record<string, string>;
};

describe("package.json", () => {
  it("fija planck a una versión exacta, porque una actualización cambia las partidas", () => {
    expect(paquete.dependencies.planck).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("no usa React (D1)", () => {
    const todas = { ...paquete.dependencies, ...paquete.devDependencies };
    expect(Object.keys(todas).filter((nombre) => nombre.includes("react"))).toEqual([]);
  });
});

describe("textos de src/", () => {
  const raiz = new URL("./", import.meta.url);
  const archivos = (readdirSync(raiz, { recursive: true }) as string[])
    .map((ruta) => ruta.replaceAll("\\", "/"))
    .filter((ruta) => /\.(ts|astro|css)$/.test(ruta) && !ruta.endsWith(".test.ts"));

  it("la palabra «Práctica» ya no aparece: el modo se llama partida libre (B5)", () => {
    expect(archivos.length).toBeGreaterThan(5);
    expect(archivos.filter((ruta) => /pr[aá]ctica/i.test(readFileSync(new URL(ruta, raiz), "utf8")))).toEqual([]);
  });

  it("ningún icono es un carácter de texto: sin ★, ☆, ♥ ni → (G11)", () => {
    expect(archivos.filter((ruta) => /[★☆♥→]/.test(readFileSync(new URL(ruta, raiz), "utf8")))).toEqual([]);
  });

  it("ningún texto fija las horas entre vídeos: «Uno cada N h» sale de `HORAS_VIDEO` (K2)", () => {
    expect(archivos.filter((ruta) => /cada \d+ h\b/.test(readFileSync(new URL(ruta, raiz), "utf8")))).toEqual([]);
  });

  it("ningún código compara con las reglas actuales para saber si un día es de la v1 (R16)", () => {
    expect(archivos.filter((ruta) => /[!=]==\s*REGLAS\b/.test(readFileSync(new URL(ruta, raiz), "utf8")))).toEqual([]);
  });
});

describe("idioma (C1)", () => {
  it("idioma.ts y los diccionarios no usan navigator, window, Date ni azar: el idioma llega de fuera", () => {
    for (const archivo of ["logica/idioma.ts", "logica/textos/es.ts", "logica/textos/en.ts"]) {
      const codigo = readFileSync(new URL(archivo, new URL("./", import.meta.url)), "utf8")
        .split("\n")
        .filter((linea) => !/^\s*(\/\/|\/\*\*|\*)/.test(linea))
        .join("\n");
      for (const prohibido of ["navigator", "window", "Date", "Math.random"]) expect(codigo, archivo).not.toContain(prohibido);
    }
  });
});

describe("textos de la pantalla en los diccionarios (C28)", () => {
  const raiz = new URL("./juego/", import.meta.url);
  // `textos-demo.ts` es el diccionario de la demostración, aparte para que no llegue a dist/ (R14).
  const archivos = readdirSync(raiz).filter((nombre) => nombre.endsWith(".ts") && !nombre.endsWith(".test.ts") && nombre !== "textos-demo.ts");
  /**
   * Cadenas con tildes que no se ven en la pantalla: errores internos, los usos
   * de la prueba de contraste de `temas.ts` y los nombres del catálogo, que se
   * traducen con `nombreDe` (C27).
   */
  const EXCEPCIONES: Readonly<Record<string, readonly string[]>> = {
    "pantallas.ts": ["Falta #${id} en la página"],
    "partituras.ts": ["Nota no válida: ${nombre}", "Compás de ${partes.length} corcheas: ${casillas}"],
    "temas.ts": ["botón principal", "récord", "pestaña elegida y congelador", "Neón", "Mármol", "Volcán"],
  };
  /** Las cadenas del código, sin los comentarios: `//` al principio o tras un espacio y los bloques. */
  const cadenas = (codigo: string) =>
    codigo
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/(^|\s)\/\/.*$/gm, "$1")
      .match(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/g)
      ?.map((cadena) => cadena.slice(1, -1)) ?? [];

  it("ninguna cadena de src/juego/*.ts lleva [ñ¿¡áéíóú] fuera de los diccionarios y de las excepciones", () => {
    expect(archivos.length).toBeGreaterThan(10);
    const sueltas = archivos.flatMap((nombre) =>
      cadenas(readFileSync(new URL(nombre, raiz), "utf8"))
        .filter((cadena) => /[ñ¿¡áéíóúÑÁÉÍÓÚ]/.test(cadena) && !(EXCEPCIONES[nombre] ?? []).includes(cadena))
        .map((cadena) => `${nombre}: ${cadena}`),
    );
    expect(sueltas).toEqual([]);
  });

  it("los textos fijos de index.astro llevan su clave y dicen lo mismo que el diccionario en español", async () => {
    const { ES } = await import("./logica/textos/es.ts");
    const { EN } = await import("./logica/textos/en.ts");
    const pagina = readFileSync(new URL("./pages/index.astro", import.meta.url), "utf8");
    const textos = [...pagina.matchAll(/<(\w+)[^>]*\sdata-t="(\w+)"[^>]*>([^<]*)<\/\1>/g)];
    const etiquetas = [...pagina.matchAll(/data-t-aria="(\w+)" aria-label="([^"]*)"/g)];
    expect(textos.length).toBeGreaterThan(40);
    expect(etiquetas.length).toBeGreaterThan(10);
    // Cada `data-t` y cada `data-t-aria` de la página es una clave con su texto en español, el del HTML.
    expect(pagina.match(/data-t="/g)!.length).toBe(textos.length);
    expect(pagina.match(/data-t-aria="/g)!.length).toBe(etiquetas.length);
    for (const [, , clave, texto] of textos) expect(texto, clave).toBe((ES as Record<string, unknown>)[clave!]);
    for (const [, clave, texto] of etiquetas) expect(texto, clave).toBe((ES as Record<string, unknown>)[clave!]);
    for (const [, , clave] of textos) expect(typeof (EN as Record<string, unknown>)[clave!], clave).toBe("string");
  });
});

describe("medidas sin objetos (I4)", () => {
  it("scripts/niveles.ts y scripts/duracion.ts no usan ayudas: los umbrales se miden sin objetos", () => {
    for (const script of ["niveles.ts", "duracion.ts"]) {
      expect(readFileSync(new URL(`../scripts/${script}`, import.meta.url), "utf8"), script).not.toMatch(/ayudas|usar\(|seguir\(|guardar\(/);
    }
  });
});

describe("README y CI (H1, H2)", () => {
  const leer = (ruta: string) => readFileSync(new URL(ruta, new URL("../", import.meta.url)), "utf8");

  it("el README no dice que no haya CI ni repositorio, ni habla de «práctica»", () => {
    const readme = leer("README.md");
    expect(readme).not.toMatch(/sin CI|sin repositorio en GitHub|aún no está en GitHub/i);
    expect(readme).not.toMatch(/pr[aá]ctica/i);
    expect(readme).toContain("docs/diseno/diseno-juego.md");
    // Cada bloque de mediciones lleva fecha.
    for (const titulo of readme.match(/^### .+$/gm)!.filter((t) => /bloque/i.test(t))) expect(titulo).toMatch(/\d{4}-\d{2}-\d{2}/);
  });

  it("el CI corre en pull_request y al subir a main, con concurrency, 30 minutos por trabajo y solo en repositorio público", () => {
    const ci = leer(".github/workflows/pruebas.yml").replaceAll("\r\n", "\n");
    expect(ci).toMatch(/push:\n\s+branches: \[main\]/);
    expect(ci).toMatch(/\n\s+pull_request:/);
    expect(ci).toMatch(/concurrency:[\s\S]*cancel-in-progress: true/);
    // Cada trabajo, con su guarda de repositorio público y su tope de 30 minutos.
    const trabajos = ci.split("\njobs:\n")[1]!.split(/\n(?= {2}[\w-]+:\n)/);
    expect(trabajos.length).toBeGreaterThanOrEqual(2);
    for (const trabajo of trabajos) {
      expect(trabajo).toContain("if: ${{ !github.event.repository.private }}");
      expect(trabajo).toContain("timeout-minutes: 30");
    }
    for (const paso of ["npm ci", "npm run check", "npm test", "npm run build"]) expect(ci).toContain(`run: ${paso}`);
  });

  it("las e2e del CI se reparten en 3 trabajos a la vez con --shard (R17)", () => {
    const ci = leer(".github/workflows/pruebas.yml").replaceAll("\r\n", "\n");
    expect(ci.match(/trozo: \[([\d, ]+)\]/)?.[1]?.split(/,\s*/).map(Number)).toEqual([1, 2, 3]);
    expect(ci).toContain("run: npm run e2e:ci -- --shard=${{ matrix.trozo }}/3");
    // Sin los proyectos de rendimiento, que dependen de los demás: con ellos, cada trozo correría esos enteros.
    expect(paquete.scripts["e2e:ci"]).toBe("playwright test --project=escritorio --project=movil --project=demo");
    expect(ci).toContain("fail-fast: false");
  });
});
