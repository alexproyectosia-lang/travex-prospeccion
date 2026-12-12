-- Correos Travex v4 (aprobados por Alex el 2026-12-12, con ajustes del premortem).
-- Reemplaza el texto del primer correo SOLO si no se ha enviado; si ya hubo envío a ese contacto, no toca nada.
-- El borrador queda sin aprobar (Alex lo aprueba desde la plataforma). Nada se envía aquí.

-- 1. veronica.tego@tmm.com.mx
UPDATE mensajes SET asunto='Viáticos de TMM en puerto', cuerpo='Hola, Verónica:

Le escribo por la gente de TMM que trabaja en puerto y en carretera. En operaciones así, el ticket se pierde antes de que alguien pida la factura, y al cierre ese gasto termina como no deducible.

En One Card creamos Travex para cerrar justo ese hueco. El colaborador toma una foto del ticket y nosotros solicitamos el CFDI al establecimiento, lo validamos ante el SAT y lo ligamos al cargo de su tarjeta. Todo llega a su ERP por API, con cuenta contable y centro de costos, listo para el asiento.

Le comparto la presentación y el detalle de la integración para que lo vea con calma.

¿Le hace sentido que lo revisemos con un mes real de gastos de TMM?

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', estado='borrador', envio_estado='pendiente', aprobado_en=NULL, aprobado_por=NULL, programado_para=NULL, requiere_revision=1, producto='travex', actualizado=datetime('now')
  WHERE id = (SELECT MIN(m.id) FROM mensajes m JOIN contactos c ON c.id = m.contacto_id WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='veronica.tego@tmm.com.mx' ORDER BY id LIMIT 1) AND m.paso_secuencia = 0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND (x.estado <> 'borrador' OR x.envio_estado IN ('enviado','enviando') OR x.gmail_message_id IS NOT NULL)));
INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto, paso_secuencia)
  SELECT c.empresa_id, c.id, c.email, 'Viáticos de TMM en puerto', 'Hola, Verónica:

Le escribo por la gente de TMM que trabaja en puerto y en carretera. En operaciones así, el ticket se pierde antes de que alguien pida la factura, y al cierre ese gasto termina como no deducible.

En One Card creamos Travex para cerrar justo ese hueco. El colaborador toma una foto del ticket y nosotros solicitamos el CFDI al establecimiento, lo validamos ante el SAT y lo ligamos al cargo de su tarjeta. Todo llega a su ERP por API, con cuenta contable y centro de costos, listo para el asiento.

Le comparto la presentación y el detalle de la integración para que lo vea con calma.

¿Le hace sentido que lo revisemos con un mes real de gastos de TMM?

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', 'borrador', 1, 'travex', 0 FROM contactos c
  WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='veronica.tego@tmm.com.mx' ORDER BY id LIMIT 1) AND c.baja = 0 AND c.email_estado <> 'rebote' AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.paso_secuencia = 0);

-- 2. mlgg@herdez.com
UPDATE mensajes SET asunto='Anticipos de la gente en ruta', cuerpo='Hola, Marcela:

Si en Herdez la gente en ruta todavía trabaja con anticipos de viáticos, sabe cómo termina: el anticipo se queda abierto hasta que alguien junta las facturas, y Tesorería carga con ese saldo durante semanas.

Con Travex el anticipo deja de existir. El gasto va a una tarjeta con límite y candados por política; el colaborador fotografía el ticket y nosotros recuperamos el CFDI, lo validamos ante el SAT y lo conciliamos contra el cargo. Su ERP recibe el movimiento completo por API.

Le adjunto la presentación y el detalle de la integración.

¿Su equipo es quien da seguimiento hoy a esos anticipos, o lo lleva Contraloría?

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', estado='borrador', envio_estado='pendiente', aprobado_en=NULL, aprobado_por=NULL, programado_para=NULL, requiere_revision=1, producto='travex', actualizado=datetime('now')
  WHERE id = (SELECT MIN(m.id) FROM mensajes m JOIN contactos c ON c.id = m.contacto_id WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='mlgg@herdez.com' ORDER BY id LIMIT 1) AND m.paso_secuencia = 0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND (x.estado <> 'borrador' OR x.envio_estado IN ('enviado','enviando') OR x.gmail_message_id IS NOT NULL)));
INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto, paso_secuencia)
  SELECT c.empresa_id, c.id, c.email, 'Anticipos de la gente en ruta', 'Hola, Marcela:

Si en Herdez la gente en ruta todavía trabaja con anticipos de viáticos, sabe cómo termina: el anticipo se queda abierto hasta que alguien junta las facturas, y Tesorería carga con ese saldo durante semanas.

Con Travex el anticipo deja de existir. El gasto va a una tarjeta con límite y candados por política; el colaborador fotografía el ticket y nosotros recuperamos el CFDI, lo validamos ante el SAT y lo conciliamos contra el cargo. Su ERP recibe el movimiento completo por API.

Le adjunto la presentación y el detalle de la integración.

¿Su equipo es quien da seguimiento hoy a esos anticipos, o lo lleva Contraloría?

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', 'borrador', 1, 'travex', 0 FROM contactos c
  WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='mlgg@herdez.com' ORDER BY id LIMIT 1) AND c.baja = 0 AND c.email_estado <> 'rebote' AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.paso_secuencia = 0);

-- 3. mrpereza@pochteca.net
UPDATE mensajes SET asunto='Gastos de sucursal en Pochteca', cuerpo='Hola, María del Rocío:

Con centros de distribución y vendedores en todo el país, en Pochteca el gasto se dispersa: caja chica en sucursal, viáticos de ventas, hospedaje y comidas en ruta. Cada uno llega con su propio ticket y a su propio ritmo.

Travex lo junta en una sola plataforma. El colaborador toma una foto del ticket, nosotros recuperamos el CFDI, lo validamos ante el SAT y lo ligamos al cargo; su ERP lo recibe por API con cuenta contable y centro de costos.

Y si la flota de reparto todavía carga combustible con efectivo o vales, en One Card también lo resolvemos con un monedero autorizado por el SAT.

Le comparto la presentación y el detalle de la integración.

¿Hoy cada sucursal comprueba por su lado o ya lo tienen centralizado?

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', estado='borrador', envio_estado='pendiente', aprobado_en=NULL, aprobado_por=NULL, programado_para=NULL, requiere_revision=1, producto='travex', actualizado=datetime('now')
  WHERE id = (SELECT MIN(m.id) FROM mensajes m JOIN contactos c ON c.id = m.contacto_id WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='mrpereza@pochteca.net' ORDER BY id LIMIT 1) AND m.paso_secuencia = 0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND (x.estado <> 'borrador' OR x.envio_estado IN ('enviado','enviando') OR x.gmail_message_id IS NOT NULL)));
INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto, paso_secuencia)
  SELECT c.empresa_id, c.id, c.email, 'Gastos de sucursal en Pochteca', 'Hola, María del Rocío:

Con centros de distribución y vendedores en todo el país, en Pochteca el gasto se dispersa: caja chica en sucursal, viáticos de ventas, hospedaje y comidas en ruta. Cada uno llega con su propio ticket y a su propio ritmo.

Travex lo junta en una sola plataforma. El colaborador toma una foto del ticket, nosotros recuperamos el CFDI, lo validamos ante el SAT y lo ligamos al cargo; su ERP lo recibe por API con cuenta contable y centro de costos.

Y si la flota de reparto todavía carga combustible con efectivo o vales, en One Card también lo resolvemos con un monedero autorizado por el SAT.

Le comparto la presentación y el detalle de la integración.

¿Hoy cada sucursal comprueba por su lado o ya lo tienen centralizado?

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', 'borrador', 1, 'travex', 0 FROM contactos c
  WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='mrpereza@pochteca.net' ORDER BY id LIMIT 1) AND c.baja = 0 AND c.email_estado <> 'rebote' AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.paso_secuencia = 0);

-- 4. apliego@rotoplas.com
UPDATE mensajes SET asunto='Rotoplas y el cierre de gastos', cuerpo='Hola, Andrés:

Rotoplas tiene plantas en varios estados y equipos que instalan y dan servicio en sitio. Esa gente paga hospedaje, comidas y traslados con tickets que rara vez regresan con factura, y al cierre ese gasto termina como no deducible.

Travex lo cierra desde el origen. Con la foto del ticket recuperamos el CFDI y lo vinculamos al cargo con un proceso patentado. Su ERP recibe la información por API, con cuenta contable y centro de costos, lista para el asiento.

Le adjunto la presentación y la ficha de integración.

¿Quién de su equipo sería la persona indicada para revisarlo con un mes real?

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', estado='borrador', envio_estado='pendiente', aprobado_en=NULL, aprobado_por=NULL, programado_para=NULL, requiere_revision=1, producto='travex', actualizado=datetime('now')
  WHERE id = (SELECT MIN(m.id) FROM mensajes m JOIN contactos c ON c.id = m.contacto_id WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='apliego@rotoplas.com' ORDER BY id LIMIT 1) AND m.paso_secuencia = 0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND (x.estado <> 'borrador' OR x.envio_estado IN ('enviado','enviando') OR x.gmail_message_id IS NOT NULL)));
INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto, paso_secuencia)
  SELECT c.empresa_id, c.id, c.email, 'Rotoplas y el cierre de gastos', 'Hola, Andrés:

Rotoplas tiene plantas en varios estados y equipos que instalan y dan servicio en sitio. Esa gente paga hospedaje, comidas y traslados con tickets que rara vez regresan con factura, y al cierre ese gasto termina como no deducible.

Travex lo cierra desde el origen. Con la foto del ticket recuperamos el CFDI y lo vinculamos al cargo con un proceso patentado. Su ERP recibe la información por API, con cuenta contable y centro de costos, lista para el asiento.

Le adjunto la presentación y la ficha de integración.

¿Quién de su equipo sería la persona indicada para revisarlo con un mes real?

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', 'borrador', 1, 'travex', 0 FROM contactos c
  WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='apliego@rotoplas.com' ORDER BY id LIMIT 1) AND c.baja = 0 AND c.email_estado <> 'rebote' AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.paso_secuencia = 0);

-- 5. carloscesarman@pinfra.com.mx
UPDATE mensajes SET asunto='Gastos de campo en PINFRA', cuerpo='Hola, Carlos:

Los equipos de PINFRA en autopistas y plantas de asfalto suelen pasar la semana en carretera: hospedaje, comidas y traslados pagados en sitio, con tickets que rara vez regresan con factura.

Travex resuelve justo eso. El colaborador toma una foto del ticket y nosotros solicitamos el CFDI al establecimiento, lo validamos ante el SAT y lo ligamos al cargo de su tarjeta. La información llega a su ERP por API, clasificada por concepto y por proyecto.

Le comparto la presentación y el detalle de la integración.

¿Cómo comprueban hoy esos gastos de campo: con tarjeta o con anticipo?

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', estado='borrador', envio_estado='pendiente', aprobado_en=NULL, aprobado_por=NULL, programado_para=NULL, requiere_revision=1, producto='travex', actualizado=datetime('now')
  WHERE id = (SELECT MIN(m.id) FROM mensajes m JOIN contactos c ON c.id = m.contacto_id WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='carloscesarman@pinfra.com.mx' ORDER BY id LIMIT 1) AND m.paso_secuencia = 0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND (x.estado <> 'borrador' OR x.envio_estado IN ('enviado','enviando') OR x.gmail_message_id IS NOT NULL)));
INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto, paso_secuencia)
  SELECT c.empresa_id, c.id, c.email, 'Gastos de campo en PINFRA', 'Hola, Carlos:

Los equipos de PINFRA en autopistas y plantas de asfalto suelen pasar la semana en carretera: hospedaje, comidas y traslados pagados en sitio, con tickets que rara vez regresan con factura.

Travex resuelve justo eso. El colaborador toma una foto del ticket y nosotros solicitamos el CFDI al establecimiento, lo validamos ante el SAT y lo ligamos al cargo de su tarjeta. La información llega a su ERP por API, clasificada por concepto y por proyecto.

Le comparto la presentación y el detalle de la integración.

¿Cómo comprueban hoy esos gastos de campo: con tarjeta o con anticipo?

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', 'borrador', 1, 'travex', 0 FROM contactos c
  WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='carloscesarman@pinfra.com.mx' ORDER BY id LIMIT 1) AND c.baja = 0 AND c.email_estado <> 'rebote' AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.paso_secuencia = 0);

-- 6. luz.chavez@desc.com
UPDATE mensajes SET asunto='Tres negocios, un solo cierre', cuerpo='Hola, Luz María:

KUO tiene algo poco común: consumo, químico y automotriz bajo un mismo grupo, cada uno con su gente en campo y su propia forma de gastar. Para Tesorería eso suele significar tres reglas de comprobación y un solo cierre.

Travex permite políticas distintas por negocio en la misma plataforma. Con la foto del ticket recuperamos el CFDI, lo validamos ante el SAT y lo enviamos a su ERP con la cuenta contable de cada unidad.

Le adjunto la presentación y el detalle de la integración.

¿Es un tema que ve su equipo o me recomienda hablarlo con Contraloría?

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', estado='borrador', envio_estado='pendiente', aprobado_en=NULL, aprobado_por=NULL, programado_para=NULL, requiere_revision=1, producto='travex', actualizado=datetime('now')
  WHERE id = (SELECT MIN(m.id) FROM mensajes m JOIN contactos c ON c.id = m.contacto_id WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='luz.chavez@desc.com' ORDER BY id LIMIT 1) AND m.paso_secuencia = 0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND (x.estado <> 'borrador' OR x.envio_estado IN ('enviado','enviando') OR x.gmail_message_id IS NOT NULL)));
INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto, paso_secuencia)
  SELECT c.empresa_id, c.id, c.email, 'Tres negocios, un solo cierre', 'Hola, Luz María:

KUO tiene algo poco común: consumo, químico y automotriz bajo un mismo grupo, cada uno con su gente en campo y su propia forma de gastar. Para Tesorería eso suele significar tres reglas de comprobación y un solo cierre.

Travex permite políticas distintas por negocio en la misma plataforma. Con la foto del ticket recuperamos el CFDI, lo validamos ante el SAT y lo enviamos a su ERP con la cuenta contable de cada unidad.

Le adjunto la presentación y el detalle de la integración.

¿Es un tema que ve su equipo o me recomienda hablarlo con Contraloría?

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', 'borrador', 1, 'travex', 0 FROM contactos c
  WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='luz.chavez@desc.com' ORDER BY id LIMIT 1) AND c.baja = 0 AND c.email_estado <> 'rebote' AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.paso_secuencia = 0);

-- 7. rfloresd@vitro.com
UPDATE mensajes SET asunto='Vitro México y sus viáticos', cuerpo='Hola, Ricardo:

Sé que su área ve financiamiento y no viáticos, así que le pido una orientación. En una tesorería global, México siempre es el caso especial: aquí un gasto sin CFDI no se deduce, y la factura hay que pedirla al establecimiento antes de que venza el plazo. Con plantas de Vitro en varios estados, eso se multiplica.

Travex resuelve la parte mexicana. Con la foto del ticket recuperamos el CFDI, lo validamos ante el SAT y lo ligamos al cargo; su ERP lo recibe por API, listo para consolidar.

Le adjunto la presentación y el detalle de la integración.

¿Me podría indicar quién lleva la comprobación de viáticos en Contraloría México?

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', estado='borrador', envio_estado='pendiente', aprobado_en=NULL, aprobado_por=NULL, programado_para=NULL, requiere_revision=1, producto='travex', actualizado=datetime('now')
  WHERE id = (SELECT MIN(m.id) FROM mensajes m JOIN contactos c ON c.id = m.contacto_id WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='rfloresd@vitro.com' ORDER BY id LIMIT 1) AND m.paso_secuencia = 0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND (x.estado <> 'borrador' OR x.envio_estado IN ('enviado','enviando') OR x.gmail_message_id IS NOT NULL)));
INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto, paso_secuencia)
  SELECT c.empresa_id, c.id, c.email, 'Vitro México y sus viáticos', 'Hola, Ricardo:

Sé que su área ve financiamiento y no viáticos, así que le pido una orientación. En una tesorería global, México siempre es el caso especial: aquí un gasto sin CFDI no se deduce, y la factura hay que pedirla al establecimiento antes de que venza el plazo. Con plantas de Vitro en varios estados, eso se multiplica.

Travex resuelve la parte mexicana. Con la foto del ticket recuperamos el CFDI, lo validamos ante el SAT y lo ligamos al cargo; su ERP lo recibe por API, listo para consolidar.

Le adjunto la presentación y el detalle de la integración.

¿Me podría indicar quién lleva la comprobación de viáticos en Contraloría México?

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', 'borrador', 1, 'travex', 0 FROM contactos c
  WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='rfloresd@vitro.com' ORDER BY id LIMIT 1) AND c.baja = 0 AND c.email_estado <> 'rebote' AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.paso_secuencia = 0);

-- 8. mmoreno@gruposimec.com.mx
UPDATE mensajes SET asunto='Viáticos entre plantas de Simec', cuerpo='Hola, Mario:

Con plantas de acero en varios estados, en Simec es común que ingenieros y personal de mantenimiento viajen entre sitios. Y quien coordina Finanzas termina conciliando tickets sueltos contra estados de cuenta al cierre.

Travex hace esa conciliación por usted. El colaborador toma una foto del ticket, nosotros recuperamos el CFDI, lo validamos ante el SAT y queda ligado al cargo; su ERP lo recibe por API con cuenta contable y centro de costos.

Le comparto la presentación y el detalle de la integración.

¿Cuántos días le toma hoy a su equipo cerrar la comprobación del mes?

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', estado='borrador', envio_estado='pendiente', aprobado_en=NULL, aprobado_por=NULL, programado_para=NULL, requiere_revision=1, producto='travex', actualizado=datetime('now')
  WHERE id = (SELECT MIN(m.id) FROM mensajes m JOIN contactos c ON c.id = m.contacto_id WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='mmoreno@gruposimec.com.mx' ORDER BY id LIMIT 1) AND m.paso_secuencia = 0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND (x.estado <> 'borrador' OR x.envio_estado IN ('enviado','enviando') OR x.gmail_message_id IS NOT NULL)));
INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto, paso_secuencia)
  SELECT c.empresa_id, c.id, c.email, 'Viáticos entre plantas de Simec', 'Hola, Mario:

Con plantas de acero en varios estados, en Simec es común que ingenieros y personal de mantenimiento viajen entre sitios. Y quien coordina Finanzas termina conciliando tickets sueltos contra estados de cuenta al cierre.

Travex hace esa conciliación por usted. El colaborador toma una foto del ticket, nosotros recuperamos el CFDI, lo validamos ante el SAT y queda ligado al cargo; su ERP lo recibe por API con cuenta contable y centro de costos.

Le comparto la presentación y el detalle de la integración.

¿Cuántos días le toma hoy a su equipo cerrar la comprobación del mes?

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', 'borrador', 1, 'travex', 0 FROM contactos c
  WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='mmoreno@gruposimec.com.mx' ORDER BY id LIMIT 1) AND c.baja = 0 AND c.email_estado <> 'rebote' AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.paso_secuencia = 0);

-- 9. mayra_cecilia.rodallegas@daimlertruck.com
UPDATE mensajes SET asunto='Tarjetas y viáticos en Daimler Truck', cuerpo='Hola, Mayra:

En Compras, tarjetas corporativas y viáticos suele ser la categoría incómoda: Compras elige al proveedor, pero Finanzas vive con las facturas que nunca llegan.

Aunque Daimler Truck ya tenga una herramienta global de gastos, en México el hueco casi siempre es el mismo: el CFDI. Travex lo resuelve desde el ticket. El colaborador toma una foto y nosotros recuperamos el CFDI, lo validamos ante el SAT y lo ligamos al cargo; su ERP lo recibe por API. Funciona con tarjetas One Card o con las que ya tengan, así que no obliga a cambiar de banco.

Le comparto la presentación y el detalle de la integración.

¿Cómo está resuelta hoy esa categoría en las plantas de México?

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', estado='borrador', envio_estado='pendiente', aprobado_en=NULL, aprobado_por=NULL, programado_para=NULL, requiere_revision=1, producto='travex', actualizado=datetime('now')
  WHERE id = (SELECT MIN(m.id) FROM mensajes m JOIN contactos c ON c.id = m.contacto_id WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='mayra_cecilia.rodallegas@daimlertruck.com' ORDER BY id LIMIT 1) AND m.paso_secuencia = 0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND (x.estado <> 'borrador' OR x.envio_estado IN ('enviado','enviando') OR x.gmail_message_id IS NOT NULL)));
INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto, paso_secuencia)
  SELECT c.empresa_id, c.id, c.email, 'Tarjetas y viáticos en Daimler Truck', 'Hola, Mayra:

En Compras, tarjetas corporativas y viáticos suele ser la categoría incómoda: Compras elige al proveedor, pero Finanzas vive con las facturas que nunca llegan.

Aunque Daimler Truck ya tenga una herramienta global de gastos, en México el hueco casi siempre es el mismo: el CFDI. Travex lo resuelve desde el ticket. El colaborador toma una foto y nosotros recuperamos el CFDI, lo validamos ante el SAT y lo ligamos al cargo; su ERP lo recibe por API. Funciona con tarjetas One Card o con las que ya tengan, así que no obliga a cambiar de banco.

Le comparto la presentación y el detalle de la integración.

¿Cómo está resuelta hoy esa categoría en las plantas de México?

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', 'borrador', 1, 'travex', 0 FROM contactos c
  WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='mayra_cecilia.rodallegas@daimlertruck.com' ORDER BY id LIMIT 1) AND c.baja = 0 AND c.email_estado <> 'rebote' AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.paso_secuencia = 0);

-- 14. estefania.poucel@grupobimbo.com
UPDATE mensajes SET asunto='Una consulta para Grupo Bimbo', cuerpo='Hola, Estefanía:

Sé que Relación con Inversionistas no es el área indicada, por eso seré breve: busco a quien lleva la comprobación de viáticos y gastos de campo de Bimbo en México.

Con miles de rutas, es justo donde más se pierde la deducción. Travex recupera el CFDI desde la foto del ticket y lo entrega ligado al cargo, directo al ERP de la empresa.

Le adjunto la presentación por si prefiere reenviarla tal cual. ¿Me podría indicar con quién platicarlo?

Gracias,

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', estado='borrador', envio_estado='pendiente', aprobado_en=NULL, aprobado_por=NULL, programado_para=NULL, requiere_revision=1, producto='travex', actualizado=datetime('now')
  WHERE id = (SELECT MIN(m.id) FROM mensajes m JOIN contactos c ON c.id = m.contacto_id WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='estefania.poucel@grupobimbo.com' ORDER BY id LIMIT 1) AND m.paso_secuencia = 0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND (x.estado <> 'borrador' OR x.envio_estado IN ('enviado','enviando') OR x.gmail_message_id IS NOT NULL)));
INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto, paso_secuencia)
  SELECT c.empresa_id, c.id, c.email, 'Una consulta para Grupo Bimbo', 'Hola, Estefanía:

Sé que Relación con Inversionistas no es el área indicada, por eso seré breve: busco a quien lleva la comprobación de viáticos y gastos de campo de Bimbo en México.

Con miles de rutas, es justo donde más se pierde la deducción. Travex recupera el CFDI desde la foto del ticket y lo entrega ligado al cargo, directo al ERP de la empresa.

Le adjunto la presentación por si prefiere reenviarla tal cual. ¿Me podría indicar con quién platicarlo?

Gracias,

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', 'borrador', 1, 'travex', 0 FROM contactos c
  WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='estefania.poucel@grupobimbo.com' ORDER BY id LIMIT 1) AND c.baja = 0 AND c.email_estado <> 'rebote' AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.paso_secuencia = 0);

-- 15. louisap.rodriguez@cemex.com
UPDATE mensajes SET asunto='Viáticos de campo en CEMEX México', cuerpo='Hola, Louisa:

Le escribo a usted porque su correo es el que CEMEX publica, aunque sé que el tema es de otra área: busco a quien administra viáticos y gastos de campo en México.

Los técnicos y vendedores que se mueven entre plantas, concreteras y clientes juntan tickets toda la semana, y casi ninguno llega con factura. Travex recupera el CFDI desde la foto del ticket, lo valida ante el SAT y lo deja conciliado en el ERP, con su centro de costos.

Adjunto la presentación para que pueda reenviarla sin tener que explicar nada. ¿Con quién me recomendaría hablar?

Gracias,

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', estado='borrador', envio_estado='pendiente', aprobado_en=NULL, aprobado_por=NULL, programado_para=NULL, requiere_revision=1, producto='travex', actualizado=datetime('now')
  WHERE id = (SELECT MIN(m.id) FROM mensajes m JOIN contactos c ON c.id = m.contacto_id WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='louisap.rodriguez@cemex.com' ORDER BY id LIMIT 1) AND m.paso_secuencia = 0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND (x.estado <> 'borrador' OR x.envio_estado IN ('enviado','enviando') OR x.gmail_message_id IS NOT NULL)));
INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto, paso_secuencia)
  SELECT c.empresa_id, c.id, c.email, 'Viáticos de campo en CEMEX México', 'Hola, Louisa:

Le escribo a usted porque su correo es el que CEMEX publica, aunque sé que el tema es de otra área: busco a quien administra viáticos y gastos de campo en México.

Los técnicos y vendedores que se mueven entre plantas, concreteras y clientes juntan tickets toda la semana, y casi ninguno llega con factura. Travex recupera el CFDI desde la foto del ticket, lo valida ante el SAT y lo deja conciliado en el ERP, con su centro de costos.

Adjunto la presentación para que pueda reenviarla sin tener que explicar nada. ¿Con quién me recomendaría hablar?

Gracias,

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', 'borrador', 1, 'travex', 0 FROM contactos c
  WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='louisap.rodriguez@cemex.com' ORDER BY id LIMIT 1) AND c.baja = 0 AND c.email_estado <> 'rebote' AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.paso_secuencia = 0);

-- 16. vfueyo@homex.com.mx
UPDATE mensajes SET asunto='Caja chica en obra', cuerpo='Hola, Vania:

En vivienda, la caja chica de obra y los viáticos de supervisión se comprueban con tickets sin factura que alguien captura a mano al final del mes.

Travex cambia eso. El residente toma una foto del ticket, nosotros recuperamos el CFDI y el gasto queda en el ERP con su proyecto y su cuenta contable. También administra la caja chica de cada obra en la misma plataforma.

Le adjunto la presentación. ¿Lo platico con el equipo de Miguel Ángel Villegas o con Contraloría?

Gracias,

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', estado='borrador', envio_estado='pendiente', aprobado_en=NULL, aprobado_por=NULL, programado_para=NULL, requiere_revision=1, producto='travex', actualizado=datetime('now')
  WHERE id = (SELECT MIN(m.id) FROM mensajes m JOIN contactos c ON c.id = m.contacto_id WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='vfueyo@homex.com.mx' ORDER BY id LIMIT 1) AND m.paso_secuencia = 0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND (x.estado <> 'borrador' OR x.envio_estado IN ('enviado','enviando') OR x.gmail_message_id IS NOT NULL)));
INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto, paso_secuencia)
  SELECT c.empresa_id, c.id, c.email, 'Caja chica en obra', 'Hola, Vania:

En vivienda, la caja chica de obra y los viáticos de supervisión se comprueban con tickets sin factura que alguien captura a mano al final del mes.

Travex cambia eso. El residente toma una foto del ticket, nosotros recuperamos el CFDI y el gasto queda en el ERP con su proyecto y su cuenta contable. También administra la caja chica de cada obra en la misma plataforma.

Le adjunto la presentación. ¿Lo platico con el equipo de Miguel Ángel Villegas o con Contraloría?

Gracias,

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', 'borrador', 1, 'travex', 0 FROM contactos c
  WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='vfueyo@homex.com.mx' ORDER BY id LIMIT 1) AND c.baja = 0 AND c.email_estado <> 'rebote' AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.paso_secuencia = 0);

-- 17. genaro.guerrero@gmxt.mx
UPDATE mensajes SET asunto='Una consulta para GMXT', cuerpo='Hola, Genaro:

Le escribo a usted porque es el contacto que GMXT publica para consultas, aunque sé que el tema es de otra área: busco a quien lleva viáticos y comprobación de gastos del personal de vía y operación en México.

En una operación repartida a lo largo de miles de kilómetros de vía, es donde más se pierde la factura. Travex recupera el CFDI desde la foto del ticket y lo entrega ligado al cargo, directo al ERP de la empresa.

Le adjunto la presentación para que pueda reenviarla. ¿Sería con el equipo de Alberto Vergara o con Contraloría?

Gracias,

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', estado='borrador', envio_estado='pendiente', aprobado_en=NULL, aprobado_por=NULL, programado_para=NULL, requiere_revision=1, producto='travex', actualizado=datetime('now')
  WHERE id = (SELECT MIN(m.id) FROM mensajes m JOIN contactos c ON c.id = m.contacto_id WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='genaro.guerrero@gmxt.mx' ORDER BY id LIMIT 1) AND m.paso_secuencia = 0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND (x.estado <> 'borrador' OR x.envio_estado IN ('enviado','enviando') OR x.gmail_message_id IS NOT NULL)));
INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto, paso_secuencia)
  SELECT c.empresa_id, c.id, c.email, 'Una consulta para GMXT', 'Hola, Genaro:

Le escribo a usted porque es el contacto que GMXT publica para consultas, aunque sé que el tema es de otra área: busco a quien lleva viáticos y comprobación de gastos del personal de vía y operación en México.

En una operación repartida a lo largo de miles de kilómetros de vía, es donde más se pierde la factura. Travex recupera el CFDI desde la foto del ticket y lo entrega ligado al cargo, directo al ERP de la empresa.

Le adjunto la presentación para que pueda reenviarla. ¿Sería con el equipo de Alberto Vergara o con Contraloría?

Gracias,

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', 'borrador', 1, 'travex', 0 FROM contactos c
  WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='genaro.guerrero@gmxt.mx' ORDER BY id LIMIT 1) AND c.baja = 0 AND c.email_estado <> 'rebote' AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.paso_secuencia = 0);

-- 18. a.tejedo@traxion.global
UPDATE mensajes SET asunto='Viáticos y combustible en Traxión', cuerpo='Hola, Antonio:

Le escribo con una consulta breve, aunque sé que no es su área: busco a quienes llevan los viáticos y el combustible de la operación de Traxión.

En autotransporte, el ticket de la comida, el hospedaje o las maniobras rara vez regresa con factura. Travex lo recupera: con la foto del ticket obtenemos el CFDI, lo validamos ante el SAT y queda conciliado en el ERP. Para una flota como la suya, en One Card también tenemos un monedero de combustible autorizado por el SAT.

Le adjunto la presentación. ¿Lo vería el equipo de Wolf Silverstein o alguien en Contraloría?

Gracias,

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', estado='borrador', envio_estado='pendiente', aprobado_en=NULL, aprobado_por=NULL, programado_para=NULL, requiere_revision=1, producto='travex', actualizado=datetime('now')
  WHERE id = (SELECT MIN(m.id) FROM mensajes m JOIN contactos c ON c.id = m.contacto_id WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='a.tejedo@traxion.global' ORDER BY id LIMIT 1) AND m.paso_secuencia = 0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND (x.estado <> 'borrador' OR x.envio_estado IN ('enviado','enviando') OR x.gmail_message_id IS NOT NULL)));
INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto, paso_secuencia)
  SELECT c.empresa_id, c.id, c.email, 'Viáticos y combustible en Traxión', 'Hola, Antonio:

Le escribo con una consulta breve, aunque sé que no es su área: busco a quienes llevan los viáticos y el combustible de la operación de Traxión.

En autotransporte, el ticket de la comida, el hospedaje o las maniobras rara vez regresa con factura. Travex lo recupera: con la foto del ticket obtenemos el CFDI, lo validamos ante el SAT y queda conciliado en el ERP. Para una flota como la suya, en One Card también tenemos un monedero de combustible autorizado por el SAT.

Le adjunto la presentación. ¿Lo vería el equipo de Wolf Silverstein o alguien en Contraloría?

Gracias,

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', 'borrador', 1, 'travex', 0 FROM contactos c
  WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='a.tejedo@traxion.global' ORDER BY id LIMIT 1) AND c.baja = 0 AND c.email_estado <> 'rebote' AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.paso_secuencia = 0);

-- 19. denise.reyes@nemak.com
UPDATE mensajes SET asunto='Viáticos de ingeniería en Nemak', cuerpo='Hola, Denise:

Sé que no es su área, así que voy al punto: busco a quien lleva la comprobación de viáticos de Nemak en México. Los ingenieros que viajan a plantas y a clientes generan justo el tipo de gasto que se queda sin factura.

Aunque ya tengan una herramienta global de gastos, el CFDI en México suele quedar fuera. Travex lo recupera desde la foto del ticket, lo valida ante el SAT y lo concilia con el cargo en el ERP de la empresa.

Le adjunto la presentación para que pueda reenviarla tal cual. ¿Lo vería el equipo de Alberto Sada o Contraloría?

Gracias,

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', estado='borrador', envio_estado='pendiente', aprobado_en=NULL, aprobado_por=NULL, programado_para=NULL, requiere_revision=1, producto='travex', actualizado=datetime('now')
  WHERE id = (SELECT MIN(m.id) FROM mensajes m JOIN contactos c ON c.id = m.contacto_id WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='denise.reyes@nemak.com' ORDER BY id LIMIT 1) AND m.paso_secuencia = 0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND (x.estado <> 'borrador' OR x.envio_estado IN ('enviado','enviando') OR x.gmail_message_id IS NOT NULL)));
INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto, paso_secuencia)
  SELECT c.empresa_id, c.id, c.email, 'Viáticos de ingeniería en Nemak', 'Hola, Denise:

Sé que no es su área, así que voy al punto: busco a quien lleva la comprobación de viáticos de Nemak en México. Los ingenieros que viajan a plantas y a clientes generan justo el tipo de gasto que se queda sin factura.

Aunque ya tengan una herramienta global de gastos, el CFDI en México suele quedar fuera. Travex lo recupera desde la foto del ticket, lo valida ante el SAT y lo concilia con el cargo en el ERP de la empresa.

Le adjunto la presentación para que pueda reenviarla tal cual. ¿Lo vería el equipo de Alberto Sada o Contraloría?

Gracias,

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', 'borrador', 1, 'travex', 0 FROM contactos c
  WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='denise.reyes@nemak.com' ORDER BY id LIMIT 1) AND c.baja = 0 AND c.email_estado <> 'rebote' AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.paso_secuencia = 0);

-- 20. ernesto.aburto@gis.com.mx
UPDATE mensajes SET asunto='Una consulta para GIS', cuerpo='Hola, Ernesto:

Le escribo porque su correo es el que GIS publica, aunque el tema es de Finanzas: busco a quien administra los viáticos y gastos de planta.

Entre visitas a clientes automotrices y traslados entre plantas, se juntan muchos tickets que nunca se convierten en factura. Travex los recupera: con la foto del ticket obtenemos el CFDI, lo validamos ante el SAT y lo dejamos conciliado en el ERP.

Le adjunto la presentación. ¿Me recomienda hablar con el equipo de Saúl Castañeda?

Gracias,

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', estado='borrador', envio_estado='pendiente', aprobado_en=NULL, aprobado_por=NULL, programado_para=NULL, requiere_revision=1, producto='travex', actualizado=datetime('now')
  WHERE id = (SELECT MIN(m.id) FROM mensajes m JOIN contactos c ON c.id = m.contacto_id WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='ernesto.aburto@gis.com.mx' ORDER BY id LIMIT 1) AND m.paso_secuencia = 0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND (x.estado <> 'borrador' OR x.envio_estado IN ('enviado','enviando') OR x.gmail_message_id IS NOT NULL)));
INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto, paso_secuencia)
  SELECT c.empresa_id, c.id, c.email, 'Una consulta para GIS', 'Hola, Ernesto:

Le escribo porque su correo es el que GIS publica, aunque el tema es de Finanzas: busco a quien administra los viáticos y gastos de planta.

Entre visitas a clientes automotrices y traslados entre plantas, se juntan muchos tickets que nunca se convierten en factura. Travex los recupera: con la foto del ticket obtenemos el CFDI, lo validamos ante el SAT y lo dejamos conciliado en el ERP.

Le adjunto la presentación. ¿Me recomienda hablar con el equipo de Saúl Castañeda?

Gracias,

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', 'borrador', 1, 'travex', 0 FROM contactos c
  WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='ernesto.aburto@gis.com.mx' ORDER BY id LIMIT 1) AND c.baja = 0 AND c.email_estado <> 'rebote' AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.paso_secuencia = 0);

-- 21. moises.benavides@lamosa.com
UPDATE mensajes SET asunto='Viáticos de ventas en Lamosa', cuerpo='Hola, Moisés:

Busco a quien lleva la comprobación de viáticos en Lamosa y pensé que usted podría orientarme. Con plantas en varios estados y una fuerza de ventas que visita distribuidores, es un gasto que se queda sin factura con facilidad.

Travex recupera el CFDI desde la foto del ticket, lo valida ante el SAT y lo entrega conciliado al ERP, con cuenta contable y centro de costos.

Le adjunto la presentación para que pueda reenviarla. ¿Sería con el equipo de Jorge Touche o con Contraloría?

Gracias,

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', estado='borrador', envio_estado='pendiente', aprobado_en=NULL, aprobado_por=NULL, programado_para=NULL, requiere_revision=1, producto='travex', actualizado=datetime('now')
  WHERE id = (SELECT MIN(m.id) FROM mensajes m JOIN contactos c ON c.id = m.contacto_id WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='moises.benavides@lamosa.com' ORDER BY id LIMIT 1) AND m.paso_secuencia = 0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND (x.estado <> 'borrador' OR x.envio_estado IN ('enviado','enviando') OR x.gmail_message_id IS NOT NULL)));
INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto, paso_secuencia)
  SELECT c.empresa_id, c.id, c.email, 'Viáticos de ventas en Lamosa', 'Hola, Moisés:

Busco a quien lleva la comprobación de viáticos en Lamosa y pensé que usted podría orientarme. Con plantas en varios estados y una fuerza de ventas que visita distribuidores, es un gasto que se queda sin factura con facilidad.

Travex recupera el CFDI desde la foto del ticket, lo valida ante el SAT y lo entrega conciliado al ERP, con cuenta contable y centro de costos.

Le adjunto la presentación para que pueda reenviarla. ¿Sería con el equipo de Jorge Touche o con Contraloría?

Gracias,

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', 'borrador', 1, 'travex', 0 FROM contactos c
  WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='moises.benavides@lamosa.com' ORDER BY id LIMIT 1) AND c.baja = 0 AND c.email_estado <> 'rebote' AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.paso_secuencia = 0);

-- 22. federico.rodriguez@cat.com
UPDATE mensajes SET asunto='Una consulta sobre Caterpillar México', cuerpo='Hola, Federico:

Le escribo por su posición en Caterpillar Crédito, aunque el tema toca más a las plantas: busco a quien lleva viáticos y gastos de campo de Caterpillar en México, en Finanzas o en Compras indirectas.

Técnicos y personal de servicio que se mueven entre plantas y clientes generan muchos tickets sin factura. Travex recupera el CFDI desde la foto del ticket, lo valida ante el SAT y lo concilia en el ERP de la empresa.

Le adjunto la presentación. ¿A quién me recomienda contactar?

Gracias,

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', estado='borrador', envio_estado='pendiente', aprobado_en=NULL, aprobado_por=NULL, programado_para=NULL, requiere_revision=1, producto='travex', actualizado=datetime('now')
  WHERE id = (SELECT MIN(m.id) FROM mensajes m JOIN contactos c ON c.id = m.contacto_id WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='federico.rodriguez@cat.com' ORDER BY id LIMIT 1) AND m.paso_secuencia = 0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND (x.estado <> 'borrador' OR x.envio_estado IN ('enviado','enviando') OR x.gmail_message_id IS NOT NULL)));
INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, requiere_revision, producto, paso_secuencia)
  SELECT c.empresa_id, c.id, c.email, 'Una consulta sobre Caterpillar México', 'Hola, Federico:

Le escribo por su posición en Caterpillar Crédito, aunque el tema toca más a las plantas: busco a quien lleva viáticos y gastos de campo de Caterpillar en México, en Finanzas o en Compras indirectas.

Técnicos y personal de servicio que se mueven entre plantas y clientes generan muchos tickets sin factura. Travex recupera el CFDI desde la foto del ticket, lo valida ante el SAT y lo concilia en el ERP de la empresa.

Le adjunto la presentación. ¿A quién me recomienda contactar?

Gracias,

Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx', 'borrador', 1, 'travex', 0 FROM contactos c
  WHERE c.id = (SELECT id FROM contactos WHERE lower(email)='federico.rodriguez@cat.com' ORDER BY id LIMIT 1) AND c.baja = 0 AND c.email_estado <> 'rebote' AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id = c.id AND x.paso_secuencia = 0);

-- Campaña Travex: reglas de estilo y firma v4 (las leen los agentes por /api/ingesta?config).
UPDATE campanas SET
  estilo = 'Corporativo y humano, de usted. Asunto de 3 a 6 palabras con el nombre de la empresa o de la persona; sin "factura", "CFDI", "pago", "comprobante" ni "adjunto" en el asunto (el primer correo lleva PDF y parece phishing), sin signos de exclamación ni mayúsculas. Cuerpo de 90 a 130 palabras, texto plano: 1) un párrafo propio de la empresa con una señal real y verificable; 2) foto del ticket → CFDI solicitado al establecimiento, validado ante el SAT, ligado al cargo y enviado a su ERP por API; 3) "Le comparto la presentación y el detalle de la integración"; 4) una sola pregunta concreta. A Relación con Inversionistas o Dirección General: pedir el contacto correcto y que reenvíe. No empezar con "Soy Alejandro", no pedir 20 minutos, no listar funciones, sin guiones largos.',
  firma = 'Alejandro Gutiérrez
Director Comercial
One Card · Travex
811 619 4806 · agutierrez@onecard.mx',
  actualizado = datetime('now')
WHERE producto = 'travex';

-- Plantillas Travex v4 (nueva versión; la anterior queda en el historial).
UPDATE plantillas SET asunto = 'Viáticos de {empresa}', cuerpo = 'Hola, {nombre}:

{senal}

En One Card creamos Travex para cerrar justo ese hueco. El colaborador toma una foto del ticket y nosotros solicitamos el CFDI al establecimiento, lo validamos ante el SAT y lo ligamos al cargo de su tarjeta. Todo llega a su ERP por API, con cuenta contable y centro de costos, listo para el asiento.

Le comparto la presentación y el detalle de la integración para que lo vea con calma.

{pregunta}

{firma}', version = version + 1, actualizado = datetime('now') WHERE producto = 'travex' AND paso = 0 AND eje = 'nuevo';

UPDATE plantillas SET asunto = '{empresa} y los gastos de campo', cuerpo = 'Hola, {nombre}:

Vi que en {empresa} usan {competidor}. No le escribo para proponerle cambiarlo, sino por lo que suele quedar afuera: el ticket de comida, hospedaje o casetas que se sube como foto y que nadie convierte en factura.

Travex hace exactamente eso. Con la foto del ticket solicitamos el CFDI al establecimiento, lo validamos ante el SAT y lo entregamos ligado al cargo, listo para su ERP.

Le adjunto la presentación y el detalle de la integración.

{pregunta}

{firma}', version = version + 1, actualizado = datetime('now') WHERE producto = 'travex' AND paso = 0 AND eje = 'competencia';

UPDATE plantillas SET cuerpo = 'Hola, {nombre}:

Un punto que suele cambiar la conversación: la vinculación del CFDI con la transacción es un proceso patentado de Travex. No depende de que el colaborador se acuerde de pedir la factura; con la foto basta.

¿Quién en su equipo revisa hoy los gastos que llegan sin comprobante?

{firma}', version = version + 1, actualizado = datetime('now') WHERE producto = 'travex' AND paso = 3 AND eje = 'nuevo';

UPDATE plantillas SET cuerpo = 'Hola, {nombre}:

Si {empresa} ya tiene tarjetas corporativas con su banco, no hay que cambiarlas. Travex funciona con tarjetas One Card o con las que ya usan, y a cada una le agrega su buzón fiscal, candados por política y la conciliación automática con su ERP.

¿Hoy cómo comprueban los viáticos: con tarjeta, con anticipo o con reembolso?

{firma}', version = version + 1, actualizado = datetime('now') WHERE producto = 'travex' AND paso = 7 AND eje = 'nuevo';

INSERT OR IGNORE INTO plantillas (producto, paso, eje, nombre, asunto, cuerpo, version) VALUES
('travex', 14, 'nuevo', 'Seguimiento día 14', 'Re: {asunto}', 'Hola, {nombre}:

No quiero saturar su bandeja. Si la comprobación de viáticos en {empresa} la lleva otra persona, con su nombre me basta para escribirle. Y si el tema regresa a la mesa con el cierre del año, aquí sigo.

{firma}', 1);

INSERT INTO plantillas_versiones (plantilla_id, version, asunto, cuerpo, nota, autor)
SELECT id, version, asunto, cuerpo, 'v4: corporativo con punch, adjuntos en el primer correo (aprobado por Alex 2026-12-12)', 'alex'
FROM plantillas WHERE producto = 'travex' AND NOT EXISTS (SELECT 1 FROM plantillas_versiones v WHERE v.plantilla_id = plantillas.id AND v.version = plantillas.version);
