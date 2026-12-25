import { defineConfig } from "vitest/config";

// Las pruebas de la lógica, del bucle, de los jugadores simulados de scripts/ y del servidor de medicion/;
// las de navegador van con Playwright.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts", "scripts/**/*.test.ts", "medicion/**/*.test.ts"],
    environment: "node",
  },
});
