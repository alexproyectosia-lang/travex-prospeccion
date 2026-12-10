-- LEGO y Callaway (2026-12-10): contactos recuperados del mensaje de Alex + borradores v2 (CFDI desde la foto + ERP).
-- Idempotente: no duplica contactos por correo ni borradores; no toca notas. Solo saca de 'pausa' la cuenta si sigue con la nota del seed.
INSERT INTO fuentes (url,descripcion,tipo,consultado) SELECT NULL,'Contactos LEGO y Callaway de la plataforma anterior (Apollo), compartidos por Alex','apollo','2026-12-10' WHERE NOT EXISTS (SELECT 1 FROM fuentes WHERE descripcion='Contactos LEGO y Callaway de la plataforma anterior (Apollo), compartidos por Alex');
INSERT INTO contactos (empresa_id,nombre,cargo,area,relacion_mexico,email,email_estado,fuente_id,rol,siguiente_accion,notas,pipeline)
  SELECT e.id,'Ivonne Pérez','Contabilidad LATAM','contraloria','LEGO México','ivonne.perez@lego.com','apollo_verificado',(SELECT MAX(id) FROM fuentes WHERE descripcion LIKE 'Contactos LEGO y Callaway%'),'principal','Revisar y aprobar correo 1',NULL,'por_contactar'
  FROM empresas e WHERE e.nombre='LEGO' AND NOT EXISTS (SELECT 1 FROM contactos WHERE lower(email)='ivonne.perez@lego.com');
INSERT INTO mensajes (empresa_id,contacto_id,destinatario,asunto,cuerpo,estado,requiere_revision)
  SELECT c.empresa_id,c.id,c.email,'facturas de gastos en México','Hola, Ivonne:

Desde Contabilidad LATAM, ¿cuántos gastos de empleados de LEGO México llegan al cierre con ticket pero sin CFDI?

En México, sin CFDI no se deduce, y alguien termina persiguiendo facturas una por una. Con Travex el empleado le toma foto al ticket, Travex recupera el CFDI y el cargo entra a su ERP ya conciliado. Lo pendiente se ve antes del cierre, no después.

¿Te lo enseño con un caso real en 15 minutos?

Alejandro Gutiérrez
Director Comercial, Travex · Onecard','borrador',1 FROM contactos c
  WHERE lower(c.email)='ivonne.perez@lego.com' AND c.email_estado<>'rebote' AND c.baja=0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id=c.id);
INSERT INTO contactos (empresa_id,nombre,cargo,area,relacion_mexico,email,email_estado,fuente_id,rol,siguiente_accion,notas,pipeline)
  SELECT e.id,'Marcela Carrillo Aguirre','Compras','compras','LEGO México','marcela.carrillo@lego.com','apollo_verificado',(SELECT MAX(id) FROM fuentes WHERE descripcion LIKE 'Contactos LEGO y Callaway%'),'principal','Revisar y aprobar correo 1',NULL,'por_contactar'
  FROM empresas e WHERE e.nombre='LEGO' AND NOT EXISTS (SELECT 1 FROM contactos WHERE lower(email)='marcela.carrillo@lego.com');
INSERT INTO mensajes (empresa_id,contacto_id,destinatario,asunto,cuerpo,estado,requiere_revision)
  SELECT c.empresa_id,c.id,c.email,'tarjetas de viáticos en LEGO','Hola, Marcela:

Pregunta rápida: en LEGO México, ¿la categoría de tarjetas corporativas y viáticos la llevas tú o alguien de Finanzas?

Te pregunto porque Travex resuelve lo que más duele de esa categoría: el empleado le toma foto al ticket, Travex recupera el CFDI y el cargo llega al ERP ya conciliado. Nadie captura ni persigue facturas.

Con saber quién lo lleva me basta.

Alejandro Gutiérrez
Director Comercial, Travex · Onecard','borrador',1 FROM contactos c
  WHERE lower(c.email)='marcela.carrillo@lego.com' AND c.email_estado<>'rebote' AND c.baja=0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id=c.id);
INSERT INTO contactos (empresa_id,nombre,cargo,area,relacion_mexico,email,email_estado,fuente_id,rol,siguiente_accion,notas,pipeline)
  SELECT e.id,'Melissa Campos','Finanzas','finanzas','Callaway México','melissa.campos@callawaygolf.com','rebote',(SELECT MAX(id) FROM fuentes WHERE descripcion LIKE 'Contactos LEGO y Callaway%'),'principal','Buscar otro contacto de Finanzas','Rebote conocido (plataforma anterior). Sin borrador: buscar otro contacto de Finanzas.','rebote'
  FROM empresas e WHERE e.nombre='Callaway' AND NOT EXISTS (SELECT 1 FROM contactos WHERE lower(email)='melissa.campos@callawaygolf.com');
INSERT INTO contactos (empresa_id,nombre,cargo,area,relacion_mexico,email,email_estado,fuente_id,rol,siguiente_accion,notas,pipeline)
  SELECT e.id,'Juan Olmeda Encinas','Contabilidad de Costos','contraloria','Callaway México','juan.olmeda@callawaygolf.com','apollo_verificado',(SELECT MAX(id) FROM fuentes WHERE descripcion LIKE 'Contactos LEGO y Callaway%'),'principal','Revisar y aprobar correo 1',NULL,'por_contactar'
  FROM empresas e WHERE e.nombre='Callaway' AND NOT EXISTS (SELECT 1 FROM contactos WHERE lower(email)='juan.olmeda@callawaygolf.com');
INSERT INTO mensajes (empresa_id,contacto_id,destinatario,asunto,cuerpo,estado,requiere_revision)
  SELECT c.empresa_id,c.id,c.email,'centro de costo y CFDI','Hola, Juan:

En Contabilidad de Costos cada gasto de tarjeta tiene dos preguntas: a qué centro de costo va y si ya tiene CFDI. En Callaway México, ¿cuántos cargos cierran el mes sin alguna de las dos?

Con Travex el empleado le toma foto al ticket, Travex recupera el CFDI y el cargo entra a su ERP ya conciliado y con su centro de costo.

¿Te enseño cómo queda un gasto real en 15 minutos?

Alejandro Gutiérrez
Director Comercial, Travex · Onecard','borrador',1 FROM contactos c
  WHERE lower(c.email)='juan.olmeda@callawaygolf.com' AND c.email_estado<>'rebote' AND c.baja=0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id=c.id);
INSERT INTO contactos (empresa_id,nombre,cargo,area,relacion_mexico,email,email_estado,fuente_id,rol,siguiente_accion,notas,pipeline)
  SELECT e.id,'Alondra Ávalos','Contabilidad de Costos','contraloria','Callaway México','alondra.avalos@callawaygolf.com','sin_verificar',(SELECT MAX(id) FROM fuentes WHERE descripcion LIKE 'Contactos LEGO y Callaway%'),'principal','Verificar correo en Apollo y enviar correo 1','Correo sin verificar en Apollo: verificar antes de enviar.','por_contactar'
  FROM empresas e WHERE e.nombre='Callaway' AND NOT EXISTS (SELECT 1 FROM contactos WHERE lower(email)='alondra.avalos@callawaygolf.com');
INSERT INTO mensajes (empresa_id,contacto_id,destinatario,asunto,cuerpo,estado,requiere_revision)
  SELECT c.empresa_id,c.id,c.email,'gastos pendientes de factura','Hola, Alondra:

¿Cuántos gastos operativos de Callaway México llegan al cierre con ticket y sin factura?

Con Travex ese ticket deja de ser problema: el empleado le toma foto, Travex recupera el CFDI y el cargo entra a su ERP ya conciliado, por centro de costo. Contabilidad ve lo pendiente antes del cierre.

¿Es tema tuyo o de alguien más en Finanzas?

Alejandro Gutiérrez
Director Comercial, Travex · Onecard','borrador',1 FROM contactos c
  WHERE lower(c.email)='alondra.avalos@callawaygolf.com' AND c.email_estado<>'rebote' AND c.baja=0 AND NOT EXISTS (SELECT 1 FROM mensajes x WHERE x.contacto_id=c.id);
UPDATE empresas SET etapa='listo', siguiente_accion='Revisar y aprobar correos v2', actualizado=datetime('now')
  WHERE nombre IN ('LEGO','Callaway') AND etapa='pausa' AND notas='Registro previo de la plataforma en ChatGPT Sites. Contactos, borradores e historial no recuperados.' AND siguiente_accion='Recuperar historial de la plataforma anterior';
INSERT INTO actividades (empresa_id,contacto_id,mensaje_id,tipo,detalle,autor)
  SELECT m.empresa_id,m.contacto_id,m.id,'nota','Contacto y borrador v2 agregados desde el mensaje de Alex (LEGO/Callaway)','Claude' FROM mensajes m JOIN empresas e ON e.id=m.empresa_id
  WHERE e.nombre IN ('LEGO','Callaway') AND m.estado='borrador' AND NOT EXISTS (SELECT 1 FROM actividades a WHERE a.mensaje_id=m.id AND a.detalle LIKE 'Contacto y borrador v2%');
