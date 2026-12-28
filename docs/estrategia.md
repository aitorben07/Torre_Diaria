# Estrategia de este proyecto

## Reglas

1. **Gratis por defecto.** Nada de pago sin la aprobación del usuario. Si algo no cabe gratis, se dice antes de construirlo.
2. **Las mismas herramientas siempre.** Salirse de la tabla exige un motivo escrito en el proyecto.
3. **Presupuesto antes de automatizar.** Toda tarea programada calcula antes cuánto gasta al mes.

## Herramientas

| Necesidad | Herramienta |
|---|---|
| Código, copia y CI | GitHub y GitHub Actions |
| Lenguaje | TypeScript |
| Web | Astro |
| Alojamiento | Cloudflare Pages |
| Base de datos, si hace falta | Cloudflare D1 con Workers |
| Pruebas | Vitest y Playwright |

## Límites gratuitos

Los planes cambian: revísalos antes de apoyarte en una cifra ajustada.

| Servicio | Límite | Comprobado |
|---|---|---|
| GitHub Actions | Sin gasto de cuota mientras el repositorio sea público; el CI no corre si pasa a privado | 2026-11-09 |
| [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/) | 500 compilaciones/mes, 20.000 archivos por sitio, 25 MiB por archivo | 2026-10-31 |
| [Cloudflare Workers](https://developers.cloudflare.com/workers/platform/limits/) | 100.000 peticiones/día, compartidas con los demás proyectos de la cuenta | 2026-10-31 |
| [Cloudflare D1](https://developers.cloudflare.com/d1/platform/pricing/) | 5 M de lecturas y 100.000 escrituras/día | 2026-10-31 |

**Sin dominio propio:** el registro es de pago. Se usa `torre-diaria.pages.dev`.

## Sexta versión (2026-12-28)

**Hecho:** programada y revisada en la rama `claude/fervent-bohr-zr2aa2`; sin servicios, costes ni tareas programadas nuevas.

**Queda:**

- Terminar la pasada completa de pruebas (la revisión ya está corregida).
- Publicar en Cloudflare Pages (autorizado; la red de la nube lo bloqueaba y el permiso se pide al final).
- Comprobar en el equipo del usuario la fluidez del nivel 40, y en un móvil real la copia del progreso.

El detalle y los límites conocidos, en [`estado.md`](proceso/sexta-version/estado.md).
