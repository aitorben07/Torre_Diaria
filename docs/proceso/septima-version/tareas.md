# Séptima versión: tareas

Respuesta del usuario al [estudio](estudio.md): «La música me gusta, pero adaptada a cada escenario lo máximo posible; si los sonidos pueden recordar a él, mejor. La historia me gusta: aunque se base en una caja, que haya otras que sean sus amigas; con dibujos y también con música. Hay que hacerlo bien. El resto, como está, y empezar».

## Requisitos

### A. Música
- A1. Un tema por escenario (Puerto, Ciudad, Nubes, Glaciar), con el motivo del juego, instrumentos propios y sonidos del lugar afinados con la música.
- A2. Dos pistas por tema: la de base y la que entra con la altura, el combo o la velocidad.
- A3. Suena el escenario que se ve: el equipado o el del mundo del nivel. En el mapa, el del mundo que se mira.
- A4. Cada tema se descarga solo al hacer falta, nunca con la música apagada, y se juega sin esperarlo. Lo descargado suena sin conexión.
- A5. El bucle no se corta; pausa, pestaña oculta, caída y apagado se comportan como antes.
- A6. Créditos de los sonidos en Ajustes.

### B. Historia
- B1. Cinco escenas dibujadas, sin texto: presentación, Ciudad, Nubes, Glaciar y final abierto. La protagonista y sus amigas están en todas.
- B2. Cada escena con su música, medida para ella.
- B3. Se saltan con un toque o Escape. Se vuelven a ver desde el mapa. Con movimiento reducido, viñetas quietas.
- B4. El JavaScript total sigue por debajo de 150 KB comprimido.

### C. Apertura de un mundo
- C1. Subida al candado, estrellas, candado, nubes, escena y bajada por los niveles nuevos. Un toque lo salta; una sola vez.
- C2. El mundo se enseña cuando se puede entrar; si las estrellas llegan antes, la puerta se marca como completa.
- C3. Tras «Siguiente nivel», acaba con la ventana del nivel abierta.
- C4. Encima del último mundo, «Continuará».

### D. Cajas perdidas
- D1. Ocho niveles sueltos, dos por mundo, a un lado del camino, que se abren con estrellas.
- D2. Una vida, sin objetos ni ventajas, sin estrellas ni monedas; se repiten siempre.
- D3. Premio: un aspecto de pieza que no se vende. Con los ocho, el dorado.
- D4. Medidos con el simulador.

### E. Retos, Misiones y Tienda
- E1. Inicio: Retos, Misiones y Niveles; la Tienda, por las monedas.
- E2. Retos sin pestañas: reto, racha con su calendario, semana y experto.
- E3. Misiones: las de hoy con su cofre, adornos de invierno explicados y logros plegados.

## Impacto y riesgos
- **Guardado:** lo nuevo va en `torre-diaria:v7` (escenas vistas y cajas rescatadas). No se toca nada de lo anterior. La copia pasa a la versión 2 y sigue leyendo las de la 1.
- **Reglas:** `REGLAS = 4` no cambia; las pruebas doradas, tampoco.
- **Sin conexión:** la música no entra en la descarga inicial del service worker; se guarda al sonar.
- **Coste:** 0. Sonidos MuseScore General (MIT).
- **Cambia una regla escrita:** «sin archivos de audio» (G8 de la v2). Es lo que ha pedido el usuario.
