-- Consulta de la medición anónima (quinta versión, H5), cuando esté activada:
--   npx wrangler d1 execute torre-diaria-medidas --remote --command "$(grep -v '^--' scripts/retencion.sql | tr -d '\r' | tr '\n' ' ')"
-- Desde Git Bash. Con `--remote --file`, wrangler solo devuelve un resumen, sin
-- las filas, y en Windows `npx` corta el texto en el primer salto de línea: por
-- eso va sin comentarios y en una sola. Comprobado con una base local (`--local`).
-- Falta hacerlo con la remota, al activar la medición.
-- Las cifras son orientativas: solo cuentan a quien ha dado permiso y no se
-- pueden evitar los envíos inventados.

-- Vuelta a 1, 7 y 30 días de quien llegó cada día. Solo salen los días con
-- alguna llegada medida: quien ya jugaba antes no tiene la suya y no cuenta.
-- Quien da permiso días después de llegar suma en la vuelta y no en la llegada,
-- así que un porcentaje puede salir algo alto. Vacío: ese día aún no ha llegado
-- o no volvió nadie.
SELECT
  l.fecha AS llegada,
  l.personas AS llegaron,
  round(100.0 * d1.personas / l.personas, 1) AS vuelta_1,
  round(100.0 * d7.personas / l.personas, 1) AS vuelta_7,
  round(100.0 * d30.personas / l.personas, 1) AS vuelta_30
FROM retencion AS l
LEFT JOIN retencion AS d1 ON d1.fecha = date(l.fecha, '+1 day') AND d1.vida = 1
LEFT JOIN retencion AS d7 ON d7.fecha = date(l.fecha, '+7 days') AND d7.vida = 7
LEFT JOIN retencion AS d30 ON d30.fecha = date(l.fecha, '+30 days') AND d30.vida = 30
WHERE l.vida = 0
ORDER BY l.fecha;

-- Dónde se atascan: personas y día con cada nivel pendiente (56, todos hechos) y sus derrotas.
SELECT
  nivel,
  sum(personas) AS personas_dia,
  sum(fallos) AS fallos,
  round(1.0 * sum(fallos) / sum(personas), 2) AS fallos_por_persona_dia
FROM niveles
GROUP BY nivel
ORDER BY nivel;
