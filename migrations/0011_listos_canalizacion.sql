-- Decisión de Alex (2026-12-12): los contactos de canalización con correo validado también cuentan como listos.
DROP VIEW IF EXISTS v_listos;
CREATE VIEW v_listos AS
SELECT c.id AS contacto_id, c.empresa_id, e.nombre AS empresa, c.nombre, c.cargo, c.email, c.email_estado,
       c.siguiente_accion, m.id AS mensaje_id, m.asunto, c.producto, c.rol
FROM contactos c
JOIN empresas e ON e.id = c.empresa_id
JOIN mensajes m ON m.contacto_id = c.id AND m.estado IN ('borrador','aprobado')
WHERE c.rol IN ('principal','canalizacion') AND c.baja = 0
  AND c.nombre IS NOT NULL AND c.nombre <> '' AND c.cargo IS NOT NULL AND c.cargo <> ''
  AND c.email IS NOT NULL AND c.email_estado IN ('apollo_verificado','publicado_empresa')
  AND c.fuente_id IS NOT NULL
  AND c.relacion_mexico IS NOT NULL AND c.relacion_mexico <> ''
  AND COALESCE(c.siguiente_accion, e.siguiente_accion) IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.estado NOT IN ('borrador','aprobado','programado'));
