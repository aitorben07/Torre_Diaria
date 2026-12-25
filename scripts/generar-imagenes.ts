// Dibuja las cinco imágenes de `public/` (quinta versión, G1) con el Chromium de
// Playwright, desde la geometría de `src/juego/logo.ts`: los iconos de la
// aplicación instalada (192, 512 y 512 adaptable), el del iPhone (180) y la que
// enseñan los enlaces (`og.png`, 1200×630), solo con el logo para que valga en
// los dos idiomas. Se ejecuta a mano al cambiar el logo; los PNG van en el
// repositorio.
// Uso: node scripts/generar-imagenes.ts
import { readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { ALTO_LOGO, ALTO_MAYUSCULA, ANCHO_LOGO, faviconSvg, iconoSvg, LOGO, MUELLE, type LetraLogo, type PiezaLogo } from "../src/juego/logo.ts";
import { COLORES as C } from "../src/juego/temas.ts";

const RAIZ = new URL("../", import.meta.url);
const FUENTE = "node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2";

/** El logo del inicio quieto, con los colores de `estilos.css` escritos en el SVG. */
function logoSvg(): string {
  const giroLetra = (l: LetraLogo) => `rotate(${l.giro} ${l.x} ${l.base - (l.tamano * ALTO_MAYUSCULA) / 2})`;
  const giroPieza = (p: PiezaLogo) => `rotate(${p.giro} ${p.x + p.ancho / 2} ${p.y + p.alto / 2})`;
  const capa = (atributos: string) =>
    `<g font-family="Logo" font-weight="800" ${atributos}>${LOGO.letras
      .map((l) => `<text x="${l.x}" y="${l.base}" font-size="${l.tamano}" text-anchor="middle" transform="${giroLetra(l)}">${l.letra}</text>`)
      .join("")}</g>`;
  const pieza = (p: PiezaLogo, i: number) => {
    const caja = (desvio: number) => `x="${p.x + desvio}" y="${p.y + desvio}" width="${p.ancho}" height="${p.alto}" rx="${i === 0 ? 6 : 3}"`;
    const [x1, x2, y, r] = i === 0 ? [0.34, 0.66, 0.42, 5] : [0.32, 0.68, 0.45, 2.6];
    const ojo = (x: number) => `<circle cx="${p.x + p.ancho * x}" cy="${p.y + p.alto * y}" r="${r}" fill="${C.tinta}"/>`;
    return (
      `<g transform="${giroPieza(p)}"><rect ${caja(0)} fill="${C.papel}" stroke="${C.papel}" stroke-width="7"/>` +
      `<rect ${caja(i === 0 ? 3.5 : 2.5)} fill="${p.color === "amarillo" ? C.azul : C.rosa}"/>` +
      `<rect ${caja(0)} fill="${C[p.color]}" stroke="${C.tinta}" stroke-width="3"/>${p.ojos ? ojo(x1) + ojo(x2) : ""}</g>`
    );
  };
  const { tablero, pilotes, agua } = MUELLE;
  const [colgada, ...apiladas] = LOGO.piezas as [PiezaLogo, ...PiezaLogo[]];
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ANCHO_LOGO} ${ALTO_LOGO}">` +
    `<path d="${agua}" fill="none" stroke="${C.azul}" stroke-width="3" stroke-linecap="round"/>` +
    `<path d="${pilotes.map((x) => `M${x} ${tablero.y + tablero.alto}v14`).join("")}" stroke="${C.tinta}" stroke-width="4" stroke-linecap="round"/>` +
    `<rect x="${tablero.x}" y="${tablero.y}" width="${tablero.ancho}" height="${tablero.alto}" rx="2" fill="${C.naranja}" stroke="${C.tinta}" stroke-width="3"/>` +
    capa(`fill="${C.papel}" stroke="${C.papel}" stroke-width="11" stroke-linejoin="round"`) +
    capa(`fill="${C.rosa}" transform="translate(3 3)"`) +
    capa(`fill="${C.azul}" opacity="0.85" transform="translate(-1.5 -1.5)"`) +
    capa(`fill="${C.tinta}"`) +
    apiladas.map((p, i) => pieza(p, i + 1)).join("") +
    // El cable sube hasta el borde de la imagen, más arriba que el logo.
    `<path d="M${LOGO.gancho.x} -200V${colgada.y}" stroke="${C.tinta}" stroke-width="3"/>` +
    `<rect x="${LOGO.gancho.x - 9}" y="${LOGO.gancho.y}" width="18" height="7" rx="1.5" fill="${C.amarillo}" stroke="${C.tinta}" stroke-width="2.5"/>` +
    `${pieza(colgada, 0)}</svg>`
  );
}

const cuadrado = (svg: string) => `<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`;
const deEnlace = () =>
  `<style>@font-face{font-family:Logo;src:url(data:font/woff2;base64,${readFileSync(new URL(FUENTE, RAIZ)).toString("base64")});font-weight:200 800}` +
  `*{margin:0}body{height:630px;background:linear-gradient(${C.papel},${C.amanecer});display:grid;place-items:center;overflow:hidden}` +
  `svg{height:530px;overflow:visible}</style>${logoSvg()}`;

const IMAGENES = [
  { nombre: "icono-192.png", ancho: 192, alto: 192, html: cuadrado(faviconSvg()) },
  { nombre: "icono-512.png", ancho: 512, alto: 512, html: cuadrado(faviconSvg()) },
  { nombre: "icono-adaptable-512.png", ancho: 512, alto: 512, html: cuadrado(iconoSvg()) },
  { nombre: "apple-touch-icon.png", ancho: 180, alto: 180, html: cuadrado(iconoSvg()) },
  { nombre: "og.png", ancho: 1200, alto: 630, html: deEnlace() },
];

const navegador = await chromium.launch();
try {
  const pagina = await navegador.newPage();
  for (const { nombre, ancho, alto, html } of IMAGENES) {
    await pagina.setViewportSize({ width: ancho, height: alto });
    await pagina.setContent(`<!doctype html>${html}`);
    // La fuente del logo se pide y se espera: sin ella, el navegador pinta otra sin avisar.
    const cargada = await pagina.evaluate(async () => (await Promise.all([...document.fonts].map((f) => f.load()))).every((f) => f.status === "loaded"));
    if (!cargada) throw new Error(`${nombre}: no se ha cargado la fuente`);
    const ruta = fileURLToPath(new URL(`public/${nombre}`, RAIZ));
    // Sin fondo, para que las esquinas del icono redondeado queden transparentes.
    await pagina.screenshot({ path: ruta, omitBackground: true });
    console.log(`${nombre}: ${ancho}x${alto}, ${(statSync(ruta).size / 1024).toFixed(1)} KB`);
  }
} finally {
  await navegador.close();
}
