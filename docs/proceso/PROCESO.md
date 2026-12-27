# Proceso para cada cambio

Es la versión para la nube del proceso general del usuario. En su equipo ya se carga la general, que manda si difieren.

Antes de empezar un cambio o elegir una herramienta, lee [`docs/estrategia.md`](../estrategia.md): gratis por defecto y siempre las mismas herramientas.

Coordina desde la conversación principal y hazlo todo sin pedir nada al usuario hasta el final, en este orden (los agentes están en `.claude/agents/`):

1. `planificador`: plan breve, con una sección corta de impacto y riesgos. Pásale en el encargo lo que ya sepas (petición, restricciones, decisiones), para que no tenga que investigarlo.
2. `analista-impacto`: solo si el cambio toca datos existentes o migraciones, servicios externos o límites gratuitos, seguridad, o tareas programadas. Si no, sáltalo y anota en `estado.md` por qué. Incorpora sus cambios al plan.
3. `desarrollador`
4. `probador`: si falla, vuelve a `desarrollador`.
5. `revisor`: puede empezar en paralelo con `probador` cuando `desarrollador` haya terminado y el código esté estable. Si falla, o si falla `probador`, junta los hallazgos de ambos y envíalos a `desarrollador` en una sola vuelta. Un hallazgo opcional o menor no obliga a repetir `probador` ni `revisor` completos. Al recibir el veredicto de `revisor`, anota en `estado.md` el veredicto, el commit revisado y los hallazgos abiertos.
6. `documentador`
7. Pide al usuario la revisión final, con lo hecho, las decisiones tomadas y lo que no se pudo comprobar. No fusiones, despliegues ni publiques hasta que la apruebe. En la nube tampoco después: se hace en su equipo.
8. `mejorador-agentes`: tras la respuesta del usuario a la revisión final, y también al terminar un cambio de la vía corta si dejó alguna lección. Solo existe en el equipo del usuario: en la nube, anota en `estado.md` las lecciones y las decisiones del usuario, para pasárselas allí.

**Límite de vueltas:** tras dos vueltas `desarrollador`-`probador`/`revisor`, solo se vuelve a repetir por fallos que incumplan un requisito o bloqueen la publicación; los menores se anotan para la revisión final. Tras la aprobación de la revisión final, un cambio pequeño pedido por el usuario (un valor, un precio, un texto) se comprueba solo con las pruebas afectadas y las unitarias, sin repetir `probador` ni `revisor` completos.

**CI:** si el CI del proyecto pasa la suite completa antes de desplegar y en el equipo donde se trabaja tarda más de 10 minutos, en las vueltas de corrección bastan las pruebas afectadas y las unitarias, y no hace falta repetirla allí. Si el CI falla, no se despliega, y la revisión final dice que la suite completa queda pendiente del CI. Aquí el CI (`.github/workflows/pruebas.yml`) corre en cada pull request y al subir a `main`, no al subir una rama.

**Dudas:** no detienen el trabajo. Elige la opción recomendada, que sea fácil de deshacer, y anótala para la revisión final.

**Cuándo parar:** para y avisa al usuario antes del final solo si el siguiente paso exige pagar, tiene efectos irreversibles o fuera de la rama, necesita algo que solo él puede dar (credenciales, cuentas, asesoría legal o fiscal), o tras dos vueltas sin arreglar el mismo fallo.

**Pruebas:** no lances a la vez varias baterías (unitarias, comprobación de tipos o e2e) en el mismo equipo: la carga provoca fallos falsos.

**Vía corta:** en erratas, textos o arreglos de pocas líneas sin cambio de datos, seguridad ni coste, usa solo `desarrollador` y `probador`, y añade `documentador` si cambia algo que la documentación describa. Los cambios de solo valores, textos o constantes sin lógica nueva siguen la vía corta aunque toquen varios archivos, con pruebas acotadas.

## Continuar tras una interrupción

Al empezar, crea `docs/proceso/<cambio>/estado.md` y actualízalo antes y después de cada paso:

```
Estado: en curso | esperando revisión | bloqueado | terminado
Actualizado: <fecha y hora ISO con zona>
Rama: <rama>
Paso actual: <agente o tarea>
Siguiente paso: <lo que hay que hacer, sin depender de esta conversación>
Decisiones tomadas:
- <una línea por decisión vigente>
```

En «Decisiones tomadas» deja solo las vigentes y enlaza a `tareas.md` o `impacto.md` en vez de copiar su contenido.

Si dos sesiones pueden coincidir, antes de lanzar un agente comprueba `estado.md` y `git log`. No lances un agente sobre un paso que `estado.md` marque en marcha.

Actualiza `estado.md` también cuando un agente haga commits, y pon en «Paso actual» qué agente está en marcha. Al fusionar, deja `estado.md` en «terminado» en el mismo paso, antes de la fusión.

Haz commit del trabajo terminado en la rama con frecuencia, y en la nube súbela también, para que otra sesión pueda continuar. En el equipo del usuario, la tarea programada `reanudar-proyectos` retoma los cambios que queden «en curso», salvo si su `estado.md` o el último commit de su rama tienen menos de 2 horas: entonces otra sesión sigue trabajando y no los toca. Esa tarea no existe en la nube: allí lo retoma el usuario, así que «Siguiente paso» tiene que bastar para seguir.

## Preparación de la nube

- Al abrir la sesión, `scripts/preparar-nube.sh` instala las dependencias y escribe las versiones de Node y de Chrome. Si algo falla, empieza la línea con «FALLO».
- **Node:** hace falta 22.23.4 o posterior, el mínimo de Astro 7.4.5 (comprobado el 2026-12-27). Los scripts `.ts` que se lanzan con `node` necesitan 22.18.0: con 22.17.1 fallan. El CI usa Node 24, y `planck` declara 24 como mínimo: con 22, `npm ci` solo avisa. Si puedes elegir, usa 24.
- **Chrome:** Playwright usa el Chrome instalado (`CHROME_PATH`, o `/usr/bin/google-chrome` si no está) en los proyectos de Chromium, si el archivo existe; si no, su Chromium. Firefox y WebKit no se prueban ahí.
