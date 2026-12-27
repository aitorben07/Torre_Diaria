Estado: terminado
Actualizado: 2026-12-27T19:47:28+01:00
Rama: preparar-nube
Paso actual: ninguno; fusionada en main (7b7e860) el 2026-12-27, y el hook de inicio salta al abrir una sesión nueva en la nube
Siguiente paso: ninguno en este cambio; el CI de 7b7e860 en main acabó en verde, con las e2e completas
Decisiones tomadas:
- Petición del usuario: «Sí, prepara Torre Diaria para la nube»
- Vía corta: solo configuración y textos; sin analista-impacto, porque no cambia datos, juego ni servicios
- El repositorio es público: la estrategia general se queda en local y aquí solo va lo de este proyecto
- mejorador-agentes no va a la nube: modifica los agentes del equipo
- Publicar en Cloudflare sigue haciéndose desde el equipo y con aprobación
- Primer intento (2026-12-27): sin repositorio. Sí funcionan Node 22.24.0 (24.24.0 en /opt/node24), Chrome 159 con Playwright y npm; 4 núcleos y 15 GB. navigator.share no existe allí
- `--ignore-lock` en el primer servidor de `playwright.config.ts`: sin él, las pruebas de navegador no arrancan en la nube
