-- Medición anónima (quinta versión, H2): solo sumas por día, sin nada de cada
-- persona. Sin índices extra y `WITHOUT ROWID`: cada envío escribe 2 filas.
CREATE TABLE retencion (
  fecha TEXT NOT NULL,
  vida INTEGER NOT NULL,
  personas INTEGER NOT NULL,
  PRIMARY KEY (fecha, vida)
) WITHOUT ROWID;

CREATE TABLE niveles (
  fecha TEXT NOT NULL,
  nivel INTEGER NOT NULL,
  personas INTEGER NOT NULL,
  fallos INTEGER NOT NULL,
  PRIMARY KEY (fecha, nivel)
) WITHOUT ROWID;
