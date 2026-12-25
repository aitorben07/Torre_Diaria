import { defineConfig } from "astro/config";
import { serviceWorker } from "./scripts/service-worker.ts";

// Sitio estático de una página para Cloudflare Pages. Sin `site`: el enlace de
// la tarjeta usa `location.origin` al ejecutarse (D10).
export default defineConfig({
  output: "static",
  // `dist/sw.js`, para jugar sin conexión (quinta versión, G3).
  integrations: [serviceWorker()],
  build: {
    // Hojas de estilo siempre en archivo aparte, para que la CSP de
    // `public/_headers` no necesite 'unsafe-inline' (T11).
    inlineStylesheets: "never",
  },
});
