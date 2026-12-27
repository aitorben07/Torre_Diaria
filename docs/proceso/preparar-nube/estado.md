Estado: esperando revisión
Actualizado: 2026-12-27T19:27:23+01:00
Rama: preparar-nube
Paso actual: prueba en la nube terminada; resultados en `pruebas.md`
Siguiente paso: pedir permiso al usuario para fusionar en main; después, abrir una sesión nueva en la nube y comprobar que salta el hook de inicio
Decisiones tomadas:
- Petición del usuario: «Sí, prepara Torre Diaria para la nube»
- Vía corta: solo configuración y textos; sin analista-impacto, porque no cambia datos, juego ni servicios
- El repositorio es público: la estrategia general se queda en local y aquí solo va lo de este proyecto
- mejorador-agentes no va a la nube: modifica los agentes del equipo
- Publicar en Cloudflare sigue haciéndose desde el equipo y con aprobación
- Primer intento (2026-12-27): sin repositorio. Sí funcionan Node 22.24.0 (24.24.0 en /opt/node24), Chrome 159 con Playwright y npm; 4 núcleos y 15 GB. navigator.share no existe allí
- `--ignore-lock` en el primer servidor de `playwright.config.ts`: sin él, las pruebas de navegador no arrancan en la nube
