-- Onecard Combustible, lote 1 (2026-12-10). Correos aprobados por Alex en el hilo de la campaña.
-- Traxión ya existe (Travex) → venta cruzada. Minsa y Arca Continental son cuentas nuevas. Grupo Ortiz: competencia, sin contacto aún.
-- Idempotente: no duplica empresas, fuentes, contactos, oportunidades ni correos.

INSERT OR IGNORE INTO empresas (nombre, sector, etapa, senal, lote, siguiente_accion) VALUES
 ('Grupo Minsa','Alimentos / distribución nacional','listo','Distribución nacional con flota de reparto','Combustible 2026-12-10','Enviar correo 1 de Combustible'),
 ('Arca Continental','Bebidas / reparto directo a tienda','listo','Reparto directo a tienda con flota propia','Combustible 2026-12-10','Pedir canalización a quien lleva combustible de flota'),
 ('Grupo Ortiz','Flota con control de combustible (Michoacán)','investigacion','Vacante de Controlador de combustible pide manejar Edenred, Efectivale y Sí Vale','Combustible 2026-12-10','Apollo: Controlador o Gerente de Combustible; confirmar razón social');
INSERT INTO fuentes (url, descripcion, tipo, consultado)
SELECT 'https://www.bmv.com.mx/es/emisoras/perfil/MINSA-5557','Ficha de emisora BMV de Grupo Minsa','registro','2026-12-10'
WHERE NOT EXISTS (SELECT 1 FROM fuentes WHERE url='https://www.bmv.com.mx/es/emisoras/perfil/MINSA-5557');
INSERT INTO fuentes (url, descripcion, tipo, consultado)
SELECT 'https://www.bmv.com.mx/es/emisoras/perfil/AC-6081','Ficha de emisora BMV de Arca Continental','registro','2026-12-10'
WHERE NOT EXISTS (SELECT 1 FROM fuentes WHERE url='https://www.bmv.com.mx/es/emisoras/perfil/AC-6081');
INSERT INTO fuentes (url, descripcion, tipo, consultado)
SELECT 'https://mx.indeed.com/jefe-de-combustible-jobs?fromage=2','Vacante Controlador de combustible de Grupo Ortiz (Indeed)','otro','2026-12-10'
WHERE NOT EXISTS (SELECT 1 FROM fuentes WHERE url='https://mx.indeed.com/jefe-de-combustible-jobs?fromage=2');

INSERT INTO contactos (empresa_id, nombre, cargo, area, relacion_mexico, email, email_estado, fuente_id, rol, siguiente_accion, pipeline, producto, notas)
SELECT e.id, 'Arturo Molina', 'Contralor (contacto de Relación con Inversionistas)', 'contraloria', 'Emisora mexicana listada en BMV; contacto publicado en su ficha',
       'arturo.molina@minsa.com.mx', 'publicado_empresa', (SELECT id FROM fuentes WHERE url='https://www.bmv.com.mx/es/emisoras/perfil/MINSA-5557'),
       'principal', 'Enviar correo 1 de Combustible', 'por_contactar', 'combustible', 'Correo publicado por la empresa en su ficha BMV. No verificado por Apollo.'
FROM empresas e WHERE e.nombre='Grupo Minsa'
  AND NOT EXISTS (SELECT 1 FROM contactos WHERE email='arturo.molina@minsa.com.mx');
INSERT INTO contactos (empresa_id, nombre, cargo, area, relacion_mexico, email, email_estado, fuente_id, rol, siguiente_accion, pipeline, producto, notas)
SELECT e.id, 'Emma Rebeca Pinto', 'Relación con Inversionistas', 'otra', 'Emisora mexicana listada en BMV; contacto publicado en su ficha',
       'emmarebeca.pinto@arcacontal.com', 'publicado_empresa', (SELECT id FROM fuentes WHERE url='https://www.bmv.com.mx/es/emisoras/perfil/AC-6081'),
       'canalizacion', 'Pedir canalización a quien lleva combustible de flota', 'por_contactar', 'combustible', 'Correo publicado por la empresa en su ficha BMV. No verificado por Apollo. Dir. Finanzas: Emilio Marcos Charur (pendiente Apollo).'
FROM empresas e WHERE e.nombre='Arca Continental'
  AND NOT EXISTS (SELECT 1 FROM contactos WHERE email='emmarebeca.pinto@arcacontal.com');

INSERT OR IGNORE INTO oportunidades (empresa_id, producto, etapa, eje, competidor, senal, siguiente_accion)
SELECT id, 'combustible', 'listo', 'nuevo', NULL, 'Más de 11,100 unidades (La Razón, 9 dic 2025)', 'Correo 1 a Antonio Tejedo pidiendo canalización a combustible' FROM empresas WHERE nombre='Grupo Traxión';
INSERT OR IGNORE INTO oportunidades (empresa_id, producto, etapa, eje, competidor, senal, siguiente_accion)
SELECT id, 'combustible', 'listo', 'nuevo', NULL, 'Distribución nacional con flota de reparto', 'Enviar correo 1 (ángulo fiscal, art. 27-III LISR)' FROM empresas WHERE nombre='Grupo Minsa';
INSERT OR IGNORE INTO oportunidades (empresa_id, producto, etapa, eje, competidor, senal, siguiente_accion)
SELECT id, 'combustible', 'listo', 'nuevo', NULL, 'Reparto directo a tienda con flota propia', 'Correo 1 a Emma Rebeca Pinto pidiendo canalización' FROM empresas WHERE nombre='Arca Continental';
INSERT OR IGNORE INTO oportunidades (empresa_id, producto, etapa, eje, competidor, senal, siguiente_accion)
SELECT id, 'combustible', 'investigacion', 'competencia', 'Edenred / Efectivale / Sí Vale', 'Vacante de Controlador de combustible pide manejar las tres marcas (Indeed)', 'Apollo: contacto; correo listo en espera' FROM empresas WHERE nombre='Grupo Ortiz';

INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto)
SELECT e.id, c.id, c.email, '11,100 unidades y el DOF del 27', 'Antonio:

Con más de 11,100 unidades, cada litro que no pasa por un medio digital es un litro sin rastro. El 27 de noviembre Hacienda publicó en el DOF que en gasolineras el pago digital podrá ser la única forma de pago, con transición durante 2027.

En Onecard damos una tarjeta por unidad, con límite por ruta y cada carga facturada con complemento de combustibles y conciliada en su ERP. Es Visa: entra en cualquier gasolinera.

¿Me orientas con quién lleva combustible en Traxión?

Alejandro Gutiérrez | Director Comercial, Onecard', 'borrador', 1, 'combustible'
FROM empresas e JOIN contactos c ON c.empresa_id=e.id AND c.email='a.tejedo@traxion.global'
WHERE e.nombre='Grupo Traxión' AND NOT EXISTS (SELECT 1 FROM mensajes m WHERE m.empresa_id=e.id AND m.asunto='11,100 unidades y el DOF del 27');

INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto)
SELECT e.id, c.id, c.email, 'Arturo, la carga en efectivo no se deduce', 'Arturo:

Algo que muchas contralorías descubren en auditoría: el combustible pagado en efectivo no es deducible, aunque sean $300 (art. 27-III LISR). Y desde el 27 de noviembre el DOF abre la puerta a gasolineras que solo cobren en digital en 2027.

Con Onecard cada unidad de reparto carga con su tarjeta: monedero autorizado por el SAT, factura con complemento de combustibles y todo directo a su ERP.

¿Sus choferes todavía cargan con anticipo en efectivo o ya todo va en tarjeta?

Alejandro Gutiérrez | Director Comercial, Onecard', 'borrador', 1, 'combustible'
FROM empresas e JOIN contactos c ON c.empresa_id=e.id AND c.email='arturo.molina@minsa.com.mx'
WHERE e.nombre='Grupo Minsa' AND NOT EXISTS (SELECT 1 FROM mensajes m WHERE m.empresa_id=e.id AND m.asunto='Arturo, la carga en efectivo no se deduce');

INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto)
SELECT e.id, c.id, c.email, '¿Y si la gasolinera ya no acepta efectivo?', 'Emma:

Arca vive de que el camión llegue a la tienda. En 2027 las gasolineras pueden empezar a cobrar solo en digital (acuerdo de Hacienda, DOF del 27 de noviembre). El chofer que hoy carga en efectivo en una ruta foránea se va a quedar sin opción.

Onecard da una tarjeta por camión, con límite por ruta, aceptada en cualquier gasolinera (es Visa) y cada carga conciliada en su ERP.

¿Me ayudas a llegar con quien ve el combustible de la flota en México?

Alejandro Gutiérrez | Director Comercial, Onecard', 'borrador', 1, 'combustible'
FROM empresas e JOIN contactos c ON c.empresa_id=e.id AND c.email='emmarebeca.pinto@arcacontal.com'
WHERE e.nombre='Arca Continental' AND NOT EXISTS (SELECT 1 FROM mensajes m WHERE m.empresa_id=e.id AND m.asunto='¿Y si la gasolinera ya no acepta efectivo?');

INSERT INTO actividades (empresa_id, tipo, detalle, autor)
SELECT e.id, 'nota', 'Campaña Combustible lote 1 cargada (correos aprobados por Alex 2026-12-10). Nada enviado.', 'agente_combustible'
FROM empresas e WHERE e.nombre IN ('Grupo Traxión','Grupo Minsa','Arca Continental','Grupo Ortiz')
  AND NOT EXISTS (SELECT 1 FROM actividades a WHERE a.empresa_id=e.id AND a.detalle LIKE 'Campaña Combustible lote 1%');
