import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

const PUERTO = 4329;
/** Compilación de demostración (K3), con pagos y vídeos simulados: otro servidor. */
const PUERTO_DEMO = 4330;
/** Compilación con la medición encendida (H, quinta versión), solo para `medicion.spec.ts`: no se publica. */
const PUERTO_MEDICION = 4331;
/**
 * En la nube de Claude Code, el Chrome instalado: puede que no se pueda descargar
 * el Chromium de Playwright. En local y en el CI, nada.
 */
const CHROME = process.env.CHROME_PATH || "/usr/bin/google-chrome";
const NUBE =
  process.env.CLAUDE_CODE_REMOTE === "true" && existsSync(CHROME) ? { launchOptions: { executablePath: CHROME } } : {};
const ESCRITORIO = { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 }, ...NUBE };
const MOVIL = { ...devices["Pixel 7"], ...NUBE };

// Dos proyectos de Chromium para `npm run e2e` (D12), uno de la demostración
// (K3, solo escritorio y con su propio servidor), dos de rendimiento que
// corren después y de uno en uno (miden tiempos: con otras pruebas a la vez, la
// carga del equipo los falsea) y dos de otros motores solo para la prueba
// informativa de `npm run e2e:motores` (T10). Dos hilos: cada prueba juega una
// partida en tiempo real y con más a la vez se retrasan los fotogramas.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 2,
  // Cada prueba juega partidas en tiempo real: si el equipo va cargado, el
  // juego va más lento (como mucho 5 pasos por fotograma) y 30 s no bastan.
  timeout: 60_000,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PUERTO}`,
    // Español en todos los proyectos (R17, I1): sin esto, Chromium toma el
    // idioma del sistema, y en el CI (Ubuntu en inglés) el juego saldría en
    // inglés. `e2e/idioma.spec.ts` lo cambia a `en-US` con `test.use`.
    locale: "es-ES",
    // Sin service worker (G3, quinta versión): respondería él en lugar de las rutas que
    // interceptan las pruebas. `e2e/instalable.spec.ts` lo permite con `test.use`.
    serviceWorkers: "block",
  },
  // Las tres compilaciones van una tras otra, cada una en su carpeta: Playwright
  // arranca cada `webServer` cuando el anterior ya responde, así que no se
  // pisan `.astro/`. Con `--ignore-lock`, ningún `astro preview` mira el cerrojo
  // de otro ni pasa a segundo plano cuando lo lanza un agente de IA: Playwright
  // lo tomaría por un servidor que se ha cerrado.
  webServer: [
    {
      command: `npm run build && npx astro preview --port ${PUERTO} --ignore-lock`,
      url: `http://localhost:${PUERTO}`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `npm run build:demo && npx astro preview --port ${PUERTO_DEMO} --outDir dist-demo --ignore-lock`,
      url: `http://localhost:${PUERTO_DEMO}`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `npx astro build --mode medicion --outDir dist-medicion && npx astro preview --port ${PUERTO_MEDICION} --outDir dist-medicion --ignore-lock`,
      url: `http://localhost:${PUERTO_MEDICION}`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
  projects: [
    {
      name: "escritorio",
      testIgnore: /motores\.spec\.ts|rendimiento\.spec\.ts|demo\.spec\.ts/,
      use: ESCRITORIO,
    },
    {
      name: "movil",
      testIgnore: /motores\.spec\.ts|rendimiento\.spec\.ts|demo\.spec\.ts/,
      use: MOVIL,
    },
    {
      name: "demo",
      testMatch: /demo\.spec\.ts/,
      use: { ...ESCRITORIO, baseURL: `http://localhost:${PUERTO_DEMO}` },
    },
    {
      name: "rendimiento-escritorio",
      testMatch: /rendimiento\.spec\.ts/,
      dependencies: ["escritorio", "movil", "demo"],
      use: ESCRITORIO,
    },
    {
      name: "rendimiento-movil",
      testMatch: /rendimiento\.spec\.ts/,
      dependencies: ["rendimiento-escritorio"],
      use: MOVIL,
    },
    {
      name: "firefox",
      testMatch: /motores\.spec\.ts/,
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit",
      testMatch: /motores\.spec\.ts/,
      use: { ...devices["Desktop Safari"] },
    },
  ],
});
