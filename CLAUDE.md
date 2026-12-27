# Torre Diaria

Juego web de apilar piezas (Astro y TypeScript, sin servidor), publicado en Cloudflare Pages. Todo lo demás está en el [README](README.md).

- Responde en español claro y sencillo.
- El repositorio es público: nada personal (nombres, cuentas, correos, rutas del equipo, otros proyectos) ni secretos.
- Los agentes de `.claude/agents/` son copias: no se editan aquí, se regeneran con `npm run copiar:agentes` en el equipo del usuario.

## En la nube

En la nube (`CLAUDE_CODE_REMOTE=true`), lee y sigue `docs/proceso/PROCESO.md` y `docs/estrategia.md` antes de empezar. En el equipo del usuario ya se carga la versión general, que manda si difieren.

- Trabaja en una rama y súbela a menudo: lo que no se sube se pierde con la sesión.
- No fusiones en `main` ni despliegues en Cloudflare: se hace en el equipo del usuario, tras su aprobación.
- Lanza una sola batería de pruebas a la vez.
- Las medidas de fotogramas y de tiempo no son comparables con las del equipo del usuario: anótalas aparte.
