-- Índices para búsqueda de texto libre (ILIKE '%…%') en materia, sumilla y nombres de partes.
-- Aplicar como migración manual: `prisma migrate dev --create-only` y pegar este contenido.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_expedientes_materia_trgm
  ON expedientes USING gin (materia gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_expedientes_codigo_trgm
  ON expedientes USING gin (codigo gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_partes_nombre_trgm
  ON partes_procesales USING gin (nombre_completo gin_trgm_ops);
