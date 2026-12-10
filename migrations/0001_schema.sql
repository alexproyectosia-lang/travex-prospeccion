-- Travex · esquema D1 (SQLite). Todo el texto se guarda en UTF-8 sin escapar.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS empresas (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre        TEXT NOT NULL UNIQUE,
  sector        TEXT,
  tamano        TEXT,
  sitio_web     TEXT,
  etapa         TEXT NOT NULL DEFAULT 'investigacion'
                CHECK (etapa IN ('investigacion','listo','contactado','respondio','reunion','propuesta','ganado','perdido','pausa')),
  senal         TEXT,            -- señal comercial que justifica la cuenta
  lote          TEXT,            -- p. ej. 'Lote 1'
  siguiente_accion TEXT,
  siguiente_fecha  TEXT,         -- ISO 8601
  notas         TEXT,
  creado        TEXT NOT NULL DEFAULT (datetime('now')),
  actualizado   TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Plantas, razones sociales u operaciones locales de una empresa
CREATE TABLE IF NOT EXISTS sedes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  empresa_id  INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  tipo        TEXT NOT NULL DEFAULT 'planta' CHECK (tipo IN ('planta','razon_social','oficina','centro_distribucion')),
  nombre      TEXT NOT NULL,
  ciudad      TEXT,
  estado      TEXT,
  notas       TEXT
);

CREATE TABLE IF NOT EXISTS fuentes (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  url           TEXT,
  descripcion   TEXT NOT NULL,
  tipo          TEXT CHECK (tipo IN ('apollo','sitio_empresa','linkedin','prensa','registro','otro')),
  consultado    TEXT NOT NULL      -- fecha de consulta (ISO)
);

CREATE TABLE IF NOT EXISTS contactos (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  empresa_id     INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  sede_id        INTEGER REFERENCES sedes(id) ON DELETE SET NULL,
  nombre         TEXT,
  cargo          TEXT,
  area           TEXT CHECK (area IN ('finanzas','tesoreria','contraloria','compras_indirectas','servicios_compartidos','travel_expense','compras','rh','direccion','otra')),
  relacion_mexico TEXT,           -- cómo se confirmó la responsabilidad sobre México
  email          TEXT,
  email_estado   TEXT NOT NULL DEFAULT 'sin_correo'
                 CHECK (email_estado IN ('apollo_verificado','publicado_empresa','sin_verificar','rebote','buzon_generico','formulario','sin_correo')),
  telefono       TEXT,
  perfil_url     TEXT,
  fuente_id      INTEGER REFERENCES fuentes(id),
  rol            TEXT NOT NULL DEFAULT 'principal' CHECK (rol IN ('principal','canalizacion','referencia')),
  siguiente_accion TEXT,
  creditos_apollo INTEGER NOT NULL DEFAULT 0,
  baja           INTEGER NOT NULL DEFAULT 0,   -- 1 = pidió no ser contactado
  notas          TEXT,
  creado         TEXT NOT NULL DEFAULT (datetime('now')),
  actualizado    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_contactos_empresa ON contactos(empresa_id);

-- Borradores y mensajes. Un mensaje recibido también se registra aquí.
CREATE TABLE IF NOT EXISTS mensajes (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  empresa_id   INTEGER NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  contacto_id  INTEGER REFERENCES contactos(id) ON DELETE SET NULL,
  destinatario TEXT,
  asunto       TEXT NOT NULL,
  cuerpo       TEXT NOT NULL,
  estado       TEXT NOT NULL DEFAULT 'borrador'
               CHECK (estado IN ('borrador','enviado','respuesta_humana','respuesta_automatica','rebote','reunion','baja')),
  positiva     INTEGER,            -- 1 si una respuesta humana es positiva
  requiere_revision INTEGER NOT NULL DEFAULT 0,
  fecha        TEXT,               -- envío o recepción
  proximo_seguimiento TEXT,
  creado       TEXT NOT NULL DEFAULT (datetime('now')),
  actualizado  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_mensajes_empresa ON mensajes(empresa_id);

-- Historial de todo lo que pasa en una cuenta
CREATE TABLE IF NOT EXISTS actividades (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  empresa_id  INTEGER REFERENCES empresas(id) ON DELETE CASCADE,
  contacto_id INTEGER REFERENCES contactos(id) ON DELETE SET NULL,
  mensaje_id  INTEGER REFERENCES mensajes(id) ON DELETE SET NULL,
  tipo        TEXT NOT NULL,       -- nota, cambio_etapa, envio_manual, apollo, importacion, agente...
  detalle     TEXT,
  autor       TEXT,
  fecha       TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Ejecuciones reales de agentes y comprobaciones de integraciones
CREATE TABLE IF NOT EXISTS ejecuciones (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  agente      TEXT NOT NULL,       -- prospeccion_diaria, radar_competencia, apollo_check, buzon_check
  inicio      TEXT NOT NULL,
  fin         TEXT,
  estado      TEXT NOT NULL CHECK (estado IN ('ok','error','parcial','en_curso')),
  modo        TEXT,                -- plataforma, respaldo_json, manual
  resultados  INTEGER DEFAULT 0,
  resumen     TEXT,
  incidencias TEXT,
  payload     TEXT                 -- JSON original recibido
);

-- Radar de competencia
CREATE TABLE IF NOT EXISTS competencia (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  competidor  TEXT NOT NULL,
  hallazgo    TEXT NOT NULL,
  url         TEXT,
  fecha       TEXT NOT NULL,
  relevancia  TEXT CHECK (relevancia IN ('alta','media','baja')),
  creado      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Un prospecto está LISTO PARA CONTACTAR cuando cumple los 5 criterios:
-- 1) empresa con relación México, 2) nombre y cargo, 3) correo directo con fuente y estado verificado/publicado,
-- 4) borrador personalizado para esa persona, 5) próxima acción concreta. Y no pidió baja ni rebotó.
CREATE VIEW IF NOT EXISTS v_listos AS
SELECT c.id AS contacto_id, c.empresa_id, e.nombre AS empresa, c.nombre, c.cargo, c.email, c.email_estado,
       c.siguiente_accion, m.id AS mensaje_id, m.asunto
FROM contactos c
JOIN empresas e ON e.id = c.empresa_id
JOIN mensajes m ON m.contacto_id = c.id AND m.estado = 'borrador'
WHERE c.rol = 'principal' AND c.baja = 0
  AND c.nombre IS NOT NULL AND c.nombre <> '' AND c.cargo IS NOT NULL AND c.cargo <> ''
  AND c.email IS NOT NULL AND c.email_estado IN ('apollo_verificado','publicado_empresa')
  AND c.fuente_id IS NOT NULL
  AND c.relacion_mexico IS NOT NULL AND c.relacion_mexico <> ''
  AND COALESCE(c.siguiente_accion, e.siguiente_accion) IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.estado <> 'borrador');

CREATE TABLE IF NOT EXISTS ajustes (
  clave TEXT PRIMARY KEY,
  valor TEXT
);
