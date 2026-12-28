// Escribe `dist/sw.js` al compilar (quinta versión, G3), sin dependencias: la
// plantilla `sw.js` con la lista de archivos que hacen falta para jugar (la
// página y lo de `_astro/`) y una versión sacada de su contenido. La misma
// versión va en la página, en `<meta name="version-web">`, para que sepa si el
// service worker que se activa es el suyo. En la demostración y en la
// compilación de prueba de la medición no hay service worker.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import type { AstroIntegration } from "astro";

const META = /<meta name="version-web" content="[^"]*">/;

/** Escribe `sw.js` y la versión de la página en `carpeta`, que acaba en `/`. Devuelve la versión. */
export function escribirServiceWorker(carpeta: URL): string {
  const pagina = new URL("index.html", carpeta);
  const html = readFileSync(pagina, "utf8").replace(META, "");
  const plantilla = readFileSync(new URL("sw.js", import.meta.url), "utf8");
  const recursos = (readdirSync(new URL("_astro/", carpeta)) as string[]).sort();
  const resumen = createHash("sha256").update(plantilla).update(html);
  for (const nombre of recursos) resumen.update(nombre).update(readFileSync(new URL(`_astro/${nombre}`, carpeta)));
  const version = resumen.digest("hex").slice(0, 12);
  writeFileSync(pagina, html.replace("</head>", `<meta name="version-web" content="${version}"></head>`));
  // La música va aparte: se guarda al sonar, no al instalar (séptima versión).
  const esMusica = (nombre: string) => nombre.endsWith(".mp3");
  const rutas = ["/", ...recursos.filter((nombre) => !esMusica(nombre)).map((nombre) => `/_astro/${nombre}`)];
  const musica = recursos.filter(esMusica).map((nombre) => `/_astro/${nombre}`);
  writeFileSync(
    new URL("sw.js", carpeta),
    plantilla.replace('"__VERSION__"', JSON.stringify(version)).replace('["__ARCHIVOS__"]', JSON.stringify(rutas)).replace('["__MUSICA__"]', JSON.stringify(musica)),
  );
  return version;
}

export function serviceWorker(): AstroIntegration {
  let modo = "";
  return {
    name: "torre-diaria:service-worker",
    hooks: {
      // El modo de la compilación (`--mode demo`) solo lo sabe Vite.
      "astro:config:setup": ({ updateConfig }) => {
        updateConfig({ vite: { plugins: [{ name: "torre-diaria:modo", configResolved: (config) => void (modo = config.mode) }] } });
      },
      "astro:build:done": ({ dir, logger }) => {
        if (modo === "production") logger.info(`sw.js, versión ${escribirServiceWorker(dir)}`);
      },
    },
  };
}
