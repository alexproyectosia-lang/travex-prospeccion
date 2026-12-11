-- Menú Configuración: campañas, plantillas de correo con versiones, agentes y uso de IA.
-- Solo tablas nuevas (no reconstruye tablas existentes).

CREATE TABLE IF NOT EXISTS campanas (
  producto      TEXT PRIMARY KEY,
  nombre        TEXT NOT NULL,
  publico       TEXT,
  mensaje_clave TEXT,
  permitido     TEXT,
  prohibido     TEXT,
  estilo        TEXT,
  firma         TEXT,
  activa        INTEGER NOT NULL DEFAULT 1,
  actualizado   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS plantillas (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  producto    TEXT NOT NULL,
  paso        INTEGER NOT NULL DEFAULT 0,      -- 0 = primer correo; 3, 7, 14 = seguimientos (días)
  eje         TEXT NOT NULL DEFAULT 'nuevo' CHECK (eje IN ('nuevo','competencia')),
  nombre      TEXT NOT NULL,
  asunto      TEXT NOT NULL,
  cuerpo      TEXT NOT NULL,
  version     INTEGER NOT NULL DEFAULT 1,
  activa      INTEGER NOT NULL DEFAULT 1,
  actualizado TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (producto, paso, eje)
);

CREATE TABLE IF NOT EXISTS plantillas_versiones (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  plantilla_id INTEGER NOT NULL REFERENCES plantillas(id),
  version     INTEGER NOT NULL,
  asunto      TEXT NOT NULL,
  cuerpo      TEXT NOT NULL,
  nota        TEXT,
  autor       TEXT,
  creado      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS agentes (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  clave         TEXT NOT NULL UNIQUE,
  nombre        TEXT NOT NULL,
  producto      TEXT NOT NULL DEFAULT 'travex',
  tipo          TEXT NOT NULL DEFAULT 'prospeccion' CHECK (tipo IN ('prospeccion','radar','seguimiento')),
  dias          TEXT NOT NULL DEFAULT 'lun,mar,mie,jue,vie',
  hora          TEXT NOT NULL DEFAULT '08:00',  -- hora del centro de México
  busca         TEXT,
  instrucciones TEXT,
  max_contactos INTEGER NOT NULL DEFAULT 5,
  activo        INTEGER NOT NULL DEFAULT 1,
  actualizado   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ia_uso (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha      TEXT NOT NULL DEFAULT (datetime('now')),
  tipo       TEXT NOT NULL,
  modelo     TEXT,
  entrada    INTEGER,
  salida     INTEGER,
  referencia TEXT
);

INSERT OR IGNORE INTO campanas (producto, nombre, publico, mensaje_clave, permitido, prohibido, estilo, firma) VALUES
('travex', 'Travex · gastos y viáticos',
 'Finanzas, Tesorería, Contraloría y Cuentas por pagar de empresas con personal que viaja o gasta en campo: transportistas, logística, manufactura y construcción, en todo México.',
 'Travex recupera el CFDI desde la foto del ticket y se conecta con su ERP: la comprobación de viáticos se cierra sola y el gasto llega deducible y en el centro de costo correcto.',
 'Recuperación del CFDI desde la foto del ticket. Interfaz con su ERP (decir «su ERP»). Tarjetas corporativas One Card. Cierre de anticipos y comprobación.',
 'No nombrar un ERP específico (SAP, Oracle, etc.). No decir que se integra con Concur ni ofrecer piloto en paralelo sin confirmación. No inventar cifras ni clientes.',
 'Asunto de 2 a 5 palabras, en minúsculas si suena natural. Cuerpo de 50 a 90 palabras, texto plano. La primera línea usa una señal real de la empresa. Una sola idea y una pregunta fácil de contestar al final. No empezar con «Soy Alejandro». No listar funciones. No pedir 20 minutos.',
 'Alejandro Gutiérrez
Director Comercial · One Card / Travex'),
('despensa', 'Onecard Despensa',
 'RH, Compensaciones y Nómina de empresas medianas y grandes en todo México.',
 'Vales de despensa en tarjeta Onecard, administrados desde una plataforma, como prestación para los colaboradores.',
 'Tarjeta de despensa Onecard para colaboradores. Cobertura en todo México.',
 'No afirmar comisión, red de aceptación, tiempos de dispersión ni que está en la lista del SAT hasta que Alex lo confirme. Onecard no participa en licitaciones públicas.',
 'Asunto de 2 a 5 palabras. Cuerpo de 50 a 90 palabras, texto plano. La primera línea usa una señal real (vacante, prestaciones publicadas, crecimiento de plantilla). Una pregunta fácil al final.',
 'Alejandro Gutiérrez
Director Comercial · One Card'),
('combustible', 'Onecard Combustible',
 'Responsables de flotilla, Operaciones y Compras de empresas con vehículos, en todo México.',
 'Monedero de combustible Onecard autorizado por el SAT: complemento de combustible y factura, interfaz con su ERP y tarjeta Visa aceptada en todas las gasolineras. Ángulo: cambios fiscales de 2027 (citar la fuente oficial).',
 'Monedero electrónico autorizado por el SAT. Complemento de combustible y factura. Interfaz con su ERP. Visa aceptada en todas las gasolineras.',
 'No citar la ley 2027 sin la fuente oficial. No nombrar un ERP específico. No inventar cifras.',
 'Asunto de 2 a 5 palabras. Cuerpo de 50 a 90 palabras, texto plano. La primera línea usa una señal real (tamaño de flotilla, rutas, noticias). Una pregunta fácil al final.',
 'Alejandro Gutiérrez
Director Comercial · One Card');

INSERT OR IGNORE INTO plantillas (producto, paso, eje, nombre, asunto, cuerpo) VALUES
('travex', 0, 'nuevo', 'Primer correo · cliente nuevo', 'el ticket en la guantera',
'Hola {nombre}:

{senal}

En {empresa}, ¿cuántos tickets se quedan sin CFDI al cierre? Travex recupera la factura desde la foto del ticket y la manda a su ERP con el centro de costo correcto, sin que nadie la persiga.

¿Le hace sentido que se lo muestre con un caso de su operación?

{firma}'),
('travex', 0, 'competencia', 'Primer correo · cliente de la competencia', '{competidor} ya está, ¿y las facturas?',
'Hola {nombre}:

Vi que en {empresa} usan {competidor}. Normalmente el hueco no está en el reporte, sino en el CFDI que nunca llega.

Travex recupera la factura desde la foto del ticket y la entrega a su ERP ya conciliada.

¿Cuántos gastos se les quedan sin factura al mes?

{firma}'),
('travex', 3, 'nuevo', 'Seguimiento día 3', 'Re: {asunto}',
'{nombre}, una cifra para dimensionarlo: cada ticket sin CFDI es gasto no deducible. Con Travex el colaborador toma la foto y la factura llega sola a su ERP.

¿Lo vemos 15 minutos esta semana?

{firma}'),
('travex', 7, 'nuevo', 'Seguimiento día 7', 'Re: {asunto}',
'{nombre}, ¿quién en {empresa} ve la comprobación de viáticos? Si no es usted, le agradezco si me indica con quién hablar.

{firma}'),
('despensa', 0, 'nuevo', 'Primer correo · cliente nuevo', 'prestaciones en {empresa}',
'Hola {nombre}:

{senal}

Onecard Despensa entrega los vales en tarjeta y RH los administra desde una plataforma, para todas sus sedes en México.

¿Cómo entregan hoy la despensa a su equipo?

{firma}'),
('despensa', 0, 'competencia', 'Primer correo · cliente de la competencia', 'vales en {empresa}',
'Hola {nombre}:

Entiendo que en {empresa} trabajan con {competidor}. No le pido cambiar: me interesa saber qué le gustaría que funcionara mejor.

Onecard Despensa entrega los vales en tarjeta y se administra desde una plataforma.

¿Qué es lo que más le cuesta hoy con su proveedor?

{firma}'),
('combustible', 0, 'nuevo', 'Primer correo · cliente nuevo', 'la carga en efectivo',
'Hola {nombre}:

{senal}

El monedero Onecard Combustible está autorizado por el SAT: cada carga llega con complemento de combustible y factura, y la información pasa a su ERP. La tarjeta es Visa y se acepta en todas las gasolineras.

¿Cómo controlan hoy las cargas de su flotilla?

{firma}'),
('combustible', 0, 'competencia', 'Primer correo · cliente de la competencia', '{competidor} y su flotilla',
'Hola {nombre}:

Vi que en {empresa} usan {competidor}. ¿Les llega cada carga con complemento de combustible y factura, lista para su ERP?

Onecard Combustible es monedero autorizado por el SAT y Visa aceptada en todas las gasolineras.

¿Qué le gustaría mejorar del control actual?

{firma}');

INSERT INTO plantillas_versiones (plantilla_id, version, asunto, cuerpo, nota, autor)
SELECT id, 1, asunto, cuerpo, 'Versión inicial', 'sistema' FROM plantillas;

INSERT OR IGNORE INTO agentes (clave, nombre, producto, tipo, dias, hora, busca, instrucciones, max_contactos) VALUES
('prospeccion_diaria', 'Leads nuevos Travex', 'travex', 'prospeccion', 'lun,mar,mie,jue,vie', '07:52',
 'Transportistas, logística, manufactura y construcción en México con personal que viaja o gasta en campo. Señales: expansión, nuevas plantas, vacantes de Cuentas por pagar o Viáticos, noticias de flotilla.',
 'Busca hasta 5 empresas nuevas con un contacto directo de Finanzas, Tesorería o Contraloría. Solo correos publicados por la empresa o verificados en Apollo; no adivines correos por patrón. No gastes créditos de Apollo sin autorización. Redacta un borrador por contacto con la plantilla de la campaña y una señal real. Envía todo a la plataforma con /api/ingesta.', 5),
('radar_competencia', 'Radar de competencia Travex', 'travex', 'radar', 'lun,mar,mie,jue,vie', '09:00',
 'Clientes de SAP Concur, Clara, Mendel y otras plataformas de gastos en México: casos de éxito, testimonios, vacantes que mencionan la herramienta.',
 'Registra cada hallazgo con competidor, empresa, evidencia (alta, media, indicio, historico) y URL de la fuente. Para las cuentas con mejor evidencia, identifica a la persona responsable de gastos. Envía todo a /api/ingesta en el arreglo competencia y en prospectos.', 5),
('despensa_rh', 'Leads Despensa (RH)', 'despensa', 'prospeccion', 'lun,mar,mie,jue,vie', '10:00',
 'Empresas medianas y grandes en México con vacantes de RH o Compensaciones (Indeed, OCC, LinkedIn), foros de RH y clientes de Edenred, Sí Vale, Pluxee o Toka.',
 'Busca hasta 5 empresas con contacto directo de RH o Compensaciones. Marca eje competencia y competidor cuando haya evidencia de otro proveedor. No afirmes comisión, red ni tiempos. Envía todo a /api/ingesta con producto despensa.', 5),
('combustible_flotillas', 'Leads Combustible (flotillas)', 'combustible', 'prospeccion', 'lun,mar,mie,jue,vie', '08:20',
 'Empresas con flotillas en México: transporte, distribución, construcción, servicios de campo. Ángulo de los cambios fiscales de 2027 con fuente oficial.',
 'Busca hasta 5 empresas con contacto directo de Flotilla, Operaciones o Compras. Cita la fuente oficial cuando uses el ángulo 2027. Envía todo a /api/ingesta con producto combustible.', 5);
