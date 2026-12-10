-- Pipeline interactivo de contactos, hallazgos diarios y ganchos para envío/respuestas automáticas.

-- Etapa del contacto en el pipeline (independiente de la etapa de la cuenta)
ALTER TABLE contactos ADD COLUMN pipeline TEXT NOT NULL DEFAULT 'investigar'
  CHECK (pipeline IN ('investigar','por_contactar','enviado','respondio','seguimiento','reunion','ganado','descartado','rebote','baja'));
ALTER TABLE contactos ADD COLUMN siguiente_fecha TEXT;
ALTER TABLE contactos ADD COLUMN prioridad INTEGER;      -- 0–100, calculada y editable
ALTER TABLE contactos ADD COLUMN ultima_interaccion TEXT;

-- Ganchos de correo (sin reconstruir tablas, para no tocar datos existentes).
-- El ciclo de envío va en envio_estado; mensajes.estado sigue describiendo el resultado comercial.
ALTER TABLE mensajes ADD COLUMN envio_estado TEXT NOT NULL DEFAULT 'pendiente'
  CHECK (envio_estado IN ('pendiente','aprobado','programado','enviando','enviado','error','cancelado'));
ALTER TABLE mensajes ADD COLUMN canal TEXT NOT NULL DEFAULT 'manual' CHECK (canal IN ('manual','gmail','outlook','apollo','otro'));
ALTER TABLE mensajes ADD COLUMN direccion TEXT NOT NULL DEFAULT 'saliente' CHECK (direccion IN ('saliente','entrante'));
ALTER TABLE mensajes ADD COLUMN gmail_message_id TEXT;
ALTER TABLE mensajes ADD COLUMN gmail_thread_id TEXT;
ALTER TABLE mensajes ADD COLUMN paso_secuencia INTEGER NOT NULL DEFAULT 0;  -- 0 = primer correo, 1..n = seguimientos
ALTER TABLE mensajes ADD COLUMN aprobado_en TEXT;                           -- solo se envía si Alex aprobó
ALTER TABLE mensajes ADD COLUMN aprobado_por TEXT;
ALTER TABLE mensajes ADD COLUMN programado_para TEXT;
ALTER TABLE mensajes ADD COLUMN error_envio TEXT;
CREATE INDEX IF NOT EXISTS idx_mensajes_gmail_thread ON mensajes(gmail_thread_id);
CREATE INDEX IF NOT EXISTS idx_mensajes_gmail_msg ON mensajes(gmail_message_id);
-- Subtipo de fuente (p. ej. 'apollo_csv') sin cambiar la restricción de fuentes.tipo
ALTER TABLE fuentes ADD COLUMN subtipo TEXT;

-- Eventos crudos del buzón o de Apollo (entregado, abierto, respuesta, rebote, baja) antes de clasificarlos
CREATE TABLE IF NOT EXISTS eventos_correo (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  proveedor   TEXT NOT NULL,
  tipo        TEXT NOT NULL CHECK (tipo IN ('enviado','entregado','abierto','respuesta','respuesta_automatica','rebote','baja','error')),
  mensaje_id  INTEGER REFERENCES mensajes(id) ON DELETE SET NULL,
  gmail_message_id TEXT,
  gmail_thread_id  TEXT,
  remitente   TEXT,
  asunto      TEXT,
  extracto    TEXT,
  clasificado INTEGER NOT NULL DEFAULT 0,
  payload     TEXT,
  fecha       TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Hallazgos diarios de los agentes: clientes nuevos y clientes de la competencia
CREATE TABLE IF NOT EXISTS hallazgos (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha       TEXT NOT NULL,
  tipo        TEXT NOT NULL CHECK (tipo IN ('cliente_nuevo','competencia')),
  empresa     TEXT NOT NULL,
  empresa_id  INTEGER REFERENCES empresas(id) ON DELETE SET NULL,
  titulo      TEXT NOT NULL,
  detalle     TEXT,
  sector      TEXT,
  competidor  TEXT,
  evidencia   TEXT CHECK (evidencia IN ('alta','media','indicio','historico')),
  fuente_url  TEXT,
  fuente      TEXT,
  agente      TEXT,
  estado      TEXT NOT NULL DEFAULT 'nuevo' CHECK (estado IN ('nuevo','revisado','convertido','descartado')),
  creado      TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_hallazgos_fecha ON hallazgos(fecha, tipo);

-- Pipeline inicial a partir de lo existente
UPDATE contactos SET pipeline = 'por_contactar'
 WHERE id IN (SELECT contacto_id FROM v_listos);
UPDATE contactos SET pipeline = 'rebote' WHERE email_estado = 'rebote';
UPDATE contactos SET pipeline = 'por_contactar'
 WHERE pipeline = 'investigar' AND rol = 'canalizacion' AND email IS NOT NULL AND email_estado IN ('apollo_verificado','publicado_empresa');

-- Prioridad inicial: correo confiable, área objetivo, rol y señal de competencia
UPDATE contactos SET prioridad = MIN(100,
    CASE email_estado WHEN 'apollo_verificado' THEN 35 WHEN 'publicado_empresa' THEN 30 WHEN 'sin_verificar' THEN 10 ELSE 0 END
  + CASE area WHEN 'travel_expense' THEN 30 WHEN 'tesoreria' THEN 25 WHEN 'compras_indirectas' THEN 25 WHEN 'finanzas' THEN 22 WHEN 'contraloria' THEN 22 WHEN 'servicios_compartidos' THEN 20 WHEN 'compras' THEN 15 ELSE 5 END
  + CASE rol WHEN 'principal' THEN 15 WHEN 'canalizacion' THEN 5 ELSE 0 END
  + CASE WHEN relacion_mexico IS NOT NULL THEN 10 ELSE 0 END
  + CASE WHEN EXISTS (SELECT 1 FROM empresas e WHERE e.id = contactos.empresa_id AND e.senal IS NOT NULL) THEN 10 ELSE 0 END);

-- Hallazgos del 10 dic 2026: radar de competencia
INSERT INTO hallazgos (fecha, tipo, empresa, empresa_id, titulo, detalle, competidor, evidencia, fuente_url, fuente, agente)
SELECT c.fecha, 'competencia',
       substr(c.hallazgo, 1, instr(c.hallazgo, ':') - 1),
       (SELECT e.id FROM empresas e WHERE e.nombre = substr(c.hallazgo, 1, instr(c.hallazgo, ':') - 1)),
       'Usa ' || c.competidor,
       substr(c.hallazgo, instr(c.hallazgo, ':') + 2),
       c.competidor,
       CASE WHEN c.hallazgo LIKE '%Evidencia: Alta / Histórico%' THEN 'historico' WHEN c.hallazgo LIKE '%Evidencia: Alta%' THEN 'alta'
            WHEN c.hallazgo LIKE '%Evidencia: Media%' THEN 'media' WHEN c.hallazgo LIKE '%Histórico%' THEN 'historico' ELSE 'indicio' END,
       c.url, 'Sitio del proveedor', 'radar_competencia'
FROM competencia c;

-- Hallazgos del 10 dic 2026: clientes nuevos (lote BMV)
INSERT INTO hallazgos (fecha, tipo, empresa, empresa_id, titulo, detalle, sector, evidencia, fuente_url, fuente, agente, estado)
SELECT '2026-12-10', 'cliente_nuevo', e.nombre, e.id,
       CASE WHEN e.etapa = 'listo' THEN 'Contacto de Finanzas con correo publicado' ELSE 'Emisora BMV: contacto de canalización' END,
       COALESCE(e.notas || ' ', '') || CASE WHEN e.siguiente_accion IS NOT NULL THEN 'Siguiente acción: ' || e.siguiente_accion ELSE '' END,
       e.sector, 'alta',
       (SELECT f.url FROM contactos c JOIN fuentes f ON f.id = c.fuente_id WHERE c.empresa_id = e.id LIMIT 1),
       'Ficha de emisora BMV', 'prospeccion_diaria', CASE WHEN e.etapa = 'pausa' THEN 'descartado' ELSE 'convertido' END
FROM empresas e WHERE e.lote = 'Leads BMV 2026-12-10';
