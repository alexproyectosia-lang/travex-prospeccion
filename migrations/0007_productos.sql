-- Campañas por producto: travex (gastos y viáticos), despensa (Onecard Despensa) y combustible (Onecard Combustible).
-- Lo existente queda como travex. Una ficha por empresa y una oportunidad por empresa y producto.

ALTER TABLE contactos ADD COLUMN producto TEXT NOT NULL DEFAULT 'travex' CHECK (producto IN ('travex','despensa','combustible'));
ALTER TABLE mensajes  ADD COLUMN producto TEXT NOT NULL DEFAULT 'travex' CHECK (producto IN ('travex','despensa','combustible'));
ALTER TABLE hallazgos ADD COLUMN producto TEXT NOT NULL DEFAULT 'travex' CHECK (producto IN ('travex','despensa','combustible'));
CREATE INDEX IF NOT EXISTS idx_contactos_producto ON contactos(producto, pipeline);
CREATE INDEX IF NOT EXISTS idx_hallazgos_producto ON hallazgos(producto, fecha);

CREATE TABLE IF NOT EXISTS oportunidades (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  empresa_id  INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  producto    TEXT NOT NULL CHECK (producto IN ('travex','despensa','combustible')),
  etapa       TEXT NOT NULL DEFAULT 'investigacion'
              CHECK (etapa IN ('investigacion','listo','contactado','respondio','reunion','propuesta','ganado','perdido','pausa')),
  eje         TEXT NOT NULL DEFAULT 'nuevo' CHECK (eje IN ('nuevo','competencia')),
  competidor  TEXT,
  senal       TEXT,
  siguiente_accion TEXT,
  siguiente_fecha  TEXT,
  notas       TEXT,
  creado      TEXT NOT NULL DEFAULT (datetime('now')),
  actualizado TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (empresa_id, producto)
);

-- Oportunidad Travex para cada empresa existente, con su etapa, señal y siguiente acción actuales
INSERT OR IGNORE INTO oportunidades (empresa_id, producto, etapa, eje, competidor, senal, siguiente_accion, siguiente_fecha, notas, creado)
SELECT e.id, 'travex', e.etapa,
       CASE WHEN EXISTS (SELECT 1 FROM hallazgos h WHERE h.empresa_id = e.id AND h.tipo = 'competencia') OR e.senal LIKE 'Usa %' OR e.senal LIKE '%Mendel%' THEN 'competencia' ELSE 'nuevo' END,
       (SELECT h.competidor FROM hallazgos h WHERE h.empresa_id = e.id AND h.tipo = 'competencia' LIMIT 1),
       e.senal, e.siguiente_accion, e.siguiente_fecha, NULL, e.creado
FROM empresas e;

-- Listos para contactar, ahora con producto
DROP VIEW IF EXISTS v_listos;
CREATE VIEW v_listos AS
SELECT c.id AS contacto_id, c.empresa_id, e.nombre AS empresa, c.nombre, c.cargo, c.email, c.email_estado,
       c.siguiente_accion, m.id AS mensaje_id, m.asunto, c.producto
FROM contactos c
JOIN empresas e ON e.id = c.empresa_id
JOIN mensajes m ON m.contacto_id = c.id AND m.estado IN ('borrador','aprobado')
WHERE c.rol = 'principal' AND c.baja = 0
  AND c.nombre IS NOT NULL AND c.nombre <> '' AND c.cargo IS NOT NULL AND c.cargo <> ''
  AND c.email IS NOT NULL AND c.email_estado IN ('apollo_verificado','publicado_empresa')
  AND c.fuente_id IS NOT NULL
  AND c.relacion_mexico IS NOT NULL AND c.relacion_mexico <> ''
  AND COALESCE(c.siguiente_accion, e.siguiente_accion) IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.estado NOT IN ('borrador','aprobado','programado'));
