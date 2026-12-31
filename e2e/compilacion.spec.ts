// T8 y T11: comprobaciones sobre dist/ (el servidor de pruebas compila antes).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { expect, test } from "@playwright/test";
import { COLORES } from "../src/juego/temas.ts";

const DIST = new URL("../dist/", import.meta.url);
const archivos = () => (readdirSync(DIST, { recursive: true }) as string[]).map((ruta) => ruta.replaceAll("\\", "/"));
const html = () => readFileSync(new URL("index.html", DIST), "utf8");

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== "escritorio", "Basta con un proyecto: no depende del navegador");
});

/** Las cinco imágenes de `scripts/generar-imagenes.ts` con su lado en píxeles (G1, quinta versión): ninguna más. */
const IMAGENES: Readonly<Record<string, [number, number]>> = {
  "apple-touch-icon.png": [180, 180],
  "icono-192.png": [192, 192],
  "icono-512.png": [512, 512],
  "icono-adaptable-512.png": [512, 512],
  "og.png": [1200, 630],
};

test("dist/ no contiene más imágenes que las cinco de la web instalable, ni más audio que la música de src/musica/, y las únicas fuentes son .woff2 de _astro/ (G6, G8, A4)", () => {
  const prohibidos = /\.(png|jpe?g|gif|webp|avif|ico|bmp|mp3|ogg|wav|m4a|aac|flac|woff|ttf|otf|eot)$/i;
  const musica = archivos().filter((ruta) => /^_astro\/[a-z-]+\.[\w-]+\.mp3$/.test(ruta));
  expect(musica).toHaveLength(readdirSync(new URL("../src/musica/", import.meta.url)).filter((nombre) => nombre.endsWith(".mp3")).length);
  expect(archivos().filter((ruta) => prohibidos.test(ruta) && !musica.includes(ruta)).sort()).toEqual(Object.keys(IMAGENES));
  expect(archivos().filter((ruta) => ruta.endsWith(".woff2") && !ruta.startsWith("_astro/"))).toEqual([]);
  expect(html()).toMatch(/<link rel="icon" type="image\/svg\+xml" href="data:image\/svg\+xml,/);
});

test("las cinco imágenes son PNG de su tamaño y og.png ocupa como mucho 300 KB (G1, quinta versión)", () => {
  for (const [ruta, lados] of Object.entries(IMAGENES)) {
    const png = readFileSync(new URL(ruta, DIST));
    expect(png.subarray(1, 4).toString("latin1"), ruta).toBe("PNG");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)], ruta).toEqual(lados);
  }
  expect(statSync(new URL("og.png", DIST)).size).toBeLessThanOrEqual(300 * 1024);
});

test("las fuentes de dist/ suman como mucho 80 KB y va la licencia OFL (A1, G8)", () => {
  const fuentes = archivos().filter((ruta) => ruta.endsWith(".woff2"));
  expect(fuentes.length).toBeGreaterThan(0);
  const bytes = fuentes.reduce((total, ruta) => total + statSync(new URL(ruta, DIST)).size, 0);
  test.info().annotations.push({ type: "fuentes", description: `${bytes} B en ${fuentes.length} archivo(s)` });
  expect(bytes).toBeLessThanOrEqual(80 * 1024);
  // La descarga en español es solo el subconjunto latino (impacto, G8).
  const latino = fuentes.find((ruta) => /latin-wght/.test(ruta));
  expect(latino && statSync(new URL(latino, DIST)).size).toBeLessThanOrEqual(45 * 1024);
  expect(readFileSync(new URL("fuentes/OFL.txt", DIST), "utf8")).toContain("SIL Open Font License");
});

test("la licencia de los instrumentos de la música va en dist/", () => {
  expect(readFileSync(new URL("musica/LICENCIA.txt", DIST), "utf8")).toContain("Permission is hereby granted, free of charge");
});

test("dist/_headers existe y lleva la CSP", () => {
  const cabeceras = readFileSync(new URL("_headers", DIST), "utf8");
  expect(cabeceras).toContain("Content-Security-Policy:");
  expect(cabeceras).toContain("X-Content-Type-Options: nosniff");
  expect(cabeceras).toContain("Referrer-Policy:");
  expect(cabeceras).not.toContain("unsafe-inline");
  expect(cabeceras).not.toMatch(/https?:\/\//);
  // Único cambio de la CSP en la v2: las fuentes propias (A1).
  expect(cabeceras).toContain("font-src 'self'");
});

test("dist/index.html no tiene <style> ni <script> con código en línea", () => {
  const pagina = html();
  expect(pagina).not.toMatch(/<style[\s>]/i);
  for (const etiqueta of pagina.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) ?? []) {
    expect(etiqueta).toMatch(/^<script\b[^>]*\bsrc="[^"]+"[^>]*><\/script>$/i);
  }
  expect(pagina).not.toMatch(/\son[a-z]+="/i);
  expect(pagina).not.toMatch(/\sstyle="/i);
});

test("dist/index.html sigue en español, con «Jugar» y los aria-label de siempre, y cada texto fijo con su clave (C28, I12)", () => {
  const pagina = html();
  expect(pagina).toMatch(/<html lang="es">/);
  expect(pagina).toMatch(/<button id="inicio-jugar"[^>]*data-t="jugar"[^>]*>Jugar<\/button>/);
  expect(pagina).toContain('aria-label="Zona de juego: toca o pulsa Espacio para soltar la pieza"');
  expect(pagina).toContain('aria-label="Ajustes"');
  expect(pagina).toContain('aria-label="Tienda: 0 monedas"');
  expect(pagina.match(/data-t="/g)?.length ?? 0).toBeGreaterThan(40);
});

test("el HTML tiene og:title, og:description y viewport con width=device-width", () => {
  const pagina = html();
  expect(pagina).toMatch(/<meta property="og:title" content="Torre Diaria">/);
  expect(pagina).toMatch(/<meta property="og:description" content="[^"]+">/);
  expect(pagina).toMatch(/<meta name="viewport" content="width=device-width[^"]*">/);
  expect(pagina).toMatch(/<meta name="description" content="[^"]+">/);
  expect(pagina).toMatch(/<meta name="theme-color" content="[^"]+">/);
});

test("el manifiesto es válido, con los colores del juego y sus tres iconos en dist/ (G2, quinta versión)", () => {
  const manifiesto = JSON.parse(readFileSync(new URL("manifest.webmanifest", DIST), "utf8")) as Record<string, unknown> & { icons: Array<{ src: string; sizes: string; type: string; purpose: string }> };
  expect(manifiesto).toMatchObject({ name: "Torre Diaria", start_url: "/", scope: "/", display: "standalone", background_color: COLORES.papel, theme_color: COLORES.papel });
  expect(manifiesto.icons.map((i) => `${i.sizes} ${i.purpose}`)).toEqual(["192x192 any", "512x512 any", "512x512 maskable"]);
  for (const { src, sizes, type } of manifiesto.icons) {
    expect(type).toBe("image/png");
    expect(IMAGENES[src.slice(1)]?.join("x"), src).toBe(sizes);
  }
  const pagina = html();
  expect(pagina).toContain('<link rel="manifest" href="/manifest.webmanifest">');
  expect(pagina).toContain('<link rel="apple-touch-icon" href="/apple-touch-icon.png">');
  // Con la dirección completa: WhatsApp no acepta rutas relativas.
  expect(pagina).toContain('<meta property="og:image" content="https://torre-diaria.pages.dev/og.png">');
});

test("dist/ no lleva nada de la medición: ni servidor, ni rutas, ni petición, ni interruptor (H, quinta versión)", () => {
  expect(archivos().filter((ruta) => /^functions(\/|$)|_routes\.json$|_worker\.js|wrangler|\.sql$/.test(ruta))).toEqual([]);
  // La búsqueda vale: en la compilación con la medición encendida sí están.
  const conMedicion = new URL("../dist-medicion/", import.meta.url);
  const textos = (carpeta: URL) =>
    (readdirSync(carpeta, { recursive: true }) as string[])
      .filter((ruta) => /\.(html|js)$/.test(ruta) && ruta !== "sw.js")
      .map((ruta) => readFileSync(new URL(ruta.replaceAll("\\", "/"), carpeta), "utf8"))
      .join("\n");
  for (const texto of ["/api/medida", 'id="ajuste-medicion"']) {
    expect(textos(DIST), texto).not.toContain(texto);
    expect(textos(conMedicion), texto).toContain(texto);
  }
  expect(html()).toContain("Todo se guarda solo en este navegador. No hay cuentas, ni cookies de terceros, ni anuncios.");
});

test("dist/sw.js lista la página y todo _astro/, con la versión de la página, y la demostración no lo lleva (G3, quinta versión)", () => {
  const sw = readFileSync(new URL("sw.js", DIST), "utf8");
  expect(sw).not.toContain("__");
  const lista = JSON.parse(/^const ARCHIVOS = (\[.*\]);$/m.exec(sw)![1]!) as string[];
  // La música, aparte: se guarda al sonar y no al instalar.
  const musica = JSON.parse(/^const TEMAS = (\[.*\]);$/m.exec(sw)![1]!) as string[];
  expect(musica.length).toBeGreaterThan(0);
  expect(musica.every((ruta) => ruta.endsWith(".mp3"))).toBe(true);
  expect(lista.some((ruta) => ruta.endsWith(".mp3"))).toBe(false);
  expect(["/", ...[...lista.slice(1), ...musica].sort()]).toEqual(["/", ...archivos().filter((ruta) => ruta.startsWith("_astro/")).map((ruta) => `/${ruta}`).sort()]);
  const version = /^const VERSION = "([0-9a-f]{12})";$/m.exec(sw)![1]!;
  expect(html()).toContain(`<meta name="version-web" content="${version}">`);
  const bytes = lista.reduce((total, ruta) => total + statSync(new URL(ruta === "/" ? "index.html" : ruta.slice(1), DIST)).size, 0);
  test.info().annotations.push({ type: "sin conexión", description: `${bytes} B en ${lista.length} archivos` });
  expect(existsSync(new URL("../dist-demo/sw.js", import.meta.url))).toBe(false);
});

test("el JavaScript con que se abre el juego ocupa menos de 150 KB con gzip, y la historia va aparte (novena versión)", () => {
  const js = archivos().filter((ruta) => ruta.endsWith(".js"));
  const leer = (ruta: string) => readFileSync(new URL(ruta, DIST), "utf8");
  const pesa = (rutas: string[]) => rutas.reduce((total, ruta) => total + gzipSync(leer(ruta), { level: 9 }).length, 0);
  // Lo que pide la página y lo que eso importa sin `import()`.
  const alAbrir = ["sw.js", ...[...html().matchAll(/src="\/(_astro\/[^"]+\.js)"/g)].map((m) => m[1]!)];
  for (const ruta of alAbrir) {
    for (const [, otra] of leer(ruta).matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)) if (!alAbrir.includes(`_astro/${otra}`)) alAbrir.push(`_astro/${otra}`);
  }
  expect(alAbrir.length).toBeGreaterThan(1);
  expect(js.length).toBeGreaterThan(alAbrir.length);
  test.info().annotations.push({ type: "gzip", description: `${pesa(alAbrir)} B al abrir y ${pesa(js)} B en total` });
  expect(pesa(alAbrir)).toBeLessThan(150 * 1024);
  expect(pesa(js)).toBeLessThan(180 * 1024);
});

test("dist/ ya no lleva «Copiar texto»: «Compartir» copia el texto sin compartir del sistema (C12)", () => {
  const textos = archivos().filter((ruta) => /\.(html|js)$/.test(ruta));
  for (const ruta of textos) expect(readFileSync(new URL(ruta, DIST), "utf8"), ruta).not.toContain("Copiar texto");
});

test("dist/ no lleva direcciones de SDK de anuncios (G1)", () => {
  const textos = archivos().filter((ruta) => /\.(html|js|css|txt)$|_headers$/.test(ruta));
  expect(textos.length).toBeGreaterThan(0);
  for (const ruta of textos) {
    expect(readFileSync(new URL(ruta, DIST), "utf8"), ruta).not.toMatch(/crazygames|poki|googlesyndication|adsbygoogle/i);
  }
});

test("el favicon es un SVG en línea (data:image/svg+xml) sin texto, y no hay otro icono (G1, R11)", () => {
  const iconos = html().match(/<link rel="icon"[^>]*>/g) ?? [];
  expect(iconos).toHaveLength(1);
  const href = /href="([^"]+)"/.exec(iconos[0]!)?.[1] ?? "";
  expect(href.startsWith("data:image/svg+xml,")).toBe(true);
  const svg = decodeURIComponent(href.slice("data:image/svg+xml,".length).replace(/&amp;/g, "&").replace(/&#39;/g, "'"));
  expect(svg).toMatch(/^<svg xmlns='http:\/\/www\.w3\.org\/2000\/svg' viewBox='0 0 32 32'>/);
  expect(svg).not.toMatch(/<text|<image|href=/);
});

test("dist/ no lleva el código de la demostración y dist-demo/ sí (R14, K3)", () => {
  const textos = (carpeta: URL) =>
    (readdirSync(carpeta, { recursive: true }) as string[])
      .filter((ruta) => /\.(html|js|css)$/.test(ruta))
      .map((ruta) => readFileSync(new URL(ruta.replaceAll("\\", "/"), carpeta), "utf8"))
      .join("\n");
  const DEMO = /Demostración|Vídeo de prueba|Pago simulado/;
  expect(textos(DIST)).not.toMatch(DEMO);
  // El servidor del proyecto `demo` compila dist-demo/ a la vez: ahí sí están, así que la búsqueda no da un falso «limpio».
  const demo = textos(new URL("../dist-demo/", import.meta.url));
  for (const texto of ["Demostración", "Vídeo de prueba", "Pago simulado"]) expect(demo).toContain(texto);
  // Tampoco sus estilos: `demo.css` solo se carga en la demostración.
  const CLASES = /\.(banda|capa|panel)-demo\b/;
  expect(textos(DIST)).not.toMatch(CLASES);
  expect(demo).toMatch(CLASES);
});
