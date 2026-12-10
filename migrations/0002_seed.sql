-- Datos iniciales Travex. Generado por scripts/build-seed.mjs. UTF-8.
PRAGMA foreign_keys = ON;
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (1,'Caterpillar','Maquinaria / manufactura','investigacion',NULL,'Lote 1','Pedir canalización a Finanzas o Compras Indirectas de Caterpillar México; buscar en Apollo T&E de plantas (Monterrey, Torreón, Acuña)',NULL);
INSERT INTO sedes (id,empresa_id,tipo,nombre,ciudad,notas) VALUES (1,1,'razon_social','Caterpillar Crédito, SOFOM','Monterrey','Brazo financiero, no plantas');
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (1,'https://www.bmv.com.mx/en/issuers/profile/CATFIN-7645','Ficha de emisora BMV de Caterpillar Crédito','registro','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (1,1,1,'Pedro Federico Wence Rodríguez Giacinti','Director General, Caterpillar Crédito','direccion','Filial financiera en Monterrey','federico.rodriguez@cat.com','publicado_empresa',NULL,1,'canalizacion','Pedir canalización a Finanzas o Compras Indirectas de Caterpillar México',0,'Correo publicado en ficha BMV; vigencia no confirmada; no verificado por Apollo. Cargo no ideal.');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (2,1,1,'Laura Romero Rojas','Director de Finanzas, Caterpillar Crédito','finanzas','Filial financiera en Monterrey',NULL,'sin_correo',NULL,1,'principal','Revelar correo en Apollo (1 crédito)',0,NULL);
INSERT INTO actividades (empresa_id,contacto_id,tipo,detalle,autor,fecha) VALUES (1,1,'investigacion','Ficha BMV de Caterpillar Crédito revisada. 0 contactos listos.','Claude','2026-12-10 18:45:00');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (2,'Lennox','Manufactura (HVAC)','investigacion',NULL,'Lote 1','Apollo: Lennox, México, cargos Plant Controller / Finance Manager / Procurement',NULL);
INSERT INTO sedes (id,empresa_id,tipo,nombre,ciudad,notas) VALUES (2,2,'razon_social','Industrias Lennox de México',NULL,NULL);
INSERT INTO sedes (id,empresa_id,tipo,nombre,ciudad,notas) VALUES (3,2,'planta','Planta Monterrey','Monterrey',NULL);
INSERT INTO sedes (id,empresa_id,tipo,nombre,ciudad,notas) VALUES (4,2,'planta','Planta Saltillo','Saltillo',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (2,'https://mxcareers-lennox.icims.com/jobs/48466/manager%2c-procurement/job','Vacante Procurement Manager Lennox México (confirma área local)','sitio_empresa','2026-12-10');
INSERT INTO actividades (empresa_id,contacto_id,tipo,detalle,autor,fecha) VALUES (2,NULL,'investigacion','Vacantes (Accounting Supervisor, Procurement Manager) confirman áreas locales. Sin nombre confirmado. Fuente #2.','Claude','2026-12-10 18:45:00');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (3,'Daimler Truck México','Automotriz','listo',NULL,'Lote 1','Confirmar si Mayra lleva viáticos y en qué planta; buscar Finanzas de planta Saltillo o Compras Indirectas',NULL);
INSERT INTO sedes (id,empresa_id,tipo,nombre,ciudad,notas) VALUES (5,3,'planta','Planta Saltillo','Saltillo','Director de planta: Jorge Verástegui (mexicoindustry.com, 2025)');
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (3,NULL,'Apollo, portal web (consulta previa de Alex; 1 crédito)','apollo','2026-12-09');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (3,3,NULL,'Mayra Rodallegas','Purchasing Manager','compras','Daimler Truck México (planta y responsabilidad sobre viáticos sin confirmar)','mayra_cecilia.rodallegas@daimlertruck.com','apollo_verificado',NULL,3,'principal','Enviar correo 1 y pedir canalización si no lleva viáticos',1,'Registro manual conservado de la plataforma anterior. Fecha exacta de la consulta en Apollo no recuperada.');
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (4,'https://mexicoindustry.com/noticia/daimler-truck-impulsa-manufactura-en-mexico-con-designaciones-estrategicas','Nota de designaciones Daimler Truck México (2025)','prensa','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (4,3,5,'Jorge Verástegui','Director de planta Saltillo','direccion','Planta Saltillo',NULL,'sin_correo',NULL,4,'referencia','Referencia para ubicar Finanzas de planta',0,NULL);
INSERT INTO mensajes (id,empresa_id,contacto_id,destinatario,asunto,cuerpo,estado,requiere_revision) VALUES (1,3,3,'mayra_cecilia.rodallegas@daimlertruck.com','Viáticos del personal de planta en Daimler Truck México','Hola, Mayra:

Le escribo porque en plantas automotrices como las de Daimler Truck México, los viáticos y gastos de viaje del personal de operación, mantenimiento y supervisión suelen manejarse con anticipos y reembolsos que Compras y Finanzas tienen que conciliar cada cierre.

En Onecard y Travex damos tarjetas de viáticos y combustible por colaborador, con límites por categoría y planta y comprobación con CFDI, para que el gasto se vea en tiempo real.

¿Le parece si conversamos 20 minutos la próxima semana? Si el tema lo lleva otra área, como Finanzas de planta o Compras Indirectas, le agradecería que me indicara con quién.

Saludos,
Alejandro Gutiérrez
Director Comercial, Onecard / Travex','borrador',1);
INSERT INTO actividades (empresa_id,contacto_id,tipo,detalle,autor,fecha) VALUES (3,3,'nota','Borrador nuevo para Mayra: el texto del borrador original no se recuperó (plataforma anterior sin acceso). El borrador al buzón corporativo general tampoco se recuperó.','Claude','2026-12-10 18:45:00');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (4,'Mercado Libre','Comercio electrónico / logística','investigacion','Testimonio en Mendel (recuperación de facturas, SAT): usa competidor','Lote 1','Apollo: revelar correo de Alejandra Vázquez (Cash Management) o Compras Indirectas / Travel / Tesorería México',NULL);
INSERT INTO sedes (id,empresa_id,tipo,nombre,ciudad,notas) VALUES (6,4,'razon_social','Mercado Lending',NULL,'Emite deuda en BIVA');
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (5,'https://mendel.com/?p=8195','Testimonios de clientes Mendel','sitio_empresa','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (5,4,NULL,'Alejandra Vázquez','Cash Management Manager','tesoreria','Testimonio menciona SAT (México); cargo sin fecha',NULL,'sin_correo',NULL,5,'principal','Revelar correo en Apollo (1 crédito)',0,NULL);
INSERT INTO mensajes (id,empresa_id,contacto_id,destinatario,asunto,cuerpo,estado,requiere_revision) VALUES (2,4,5,NULL,'Tesorería y viáticos en Mercado Libre: una segunda opción a Mendel','Hola Alejandra:

Leí su testimonio sobre la recuperación de comprobantes con Mendel. Me interesa entender cómo resuelven en Tesorería el fondeo de viáticos y gastos operativos de los equipos de campo y logística.

En Travex y Onecard damos tarjetas de viáticos, combustible y despensa con dispersión desde una sola cuenta, límites por categoría y CFDI. Varias empresas nos usan junto a su plataforma de gastos, o como segundo proveedor para comparar comisiones y cobertura.

¿Le parece una llamada de 20 minutos?

Saludos,
Alejandro Gutiérrez','borrador',0);
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (5,'Mobility Global',NULL,'pausa',NULL,'Lote 1','Alex confirma cuál empresa es: Mobility Global, Inc. (EE. UU.) o Mobility ADO (México)','«Mobility Global, Inc.» (BMV: MBGL) es la escisión de S&P Global Mobility (CARFAX), con sede en EE. UU. Si la cuenta es Mobility ADO (autobuses, México), es otra empresa; solo hay Director Legal en theorg.com, sin verificar.');
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (6,'https://simplywall.st/stocks/mx/commercial-services/bmv-mbgl/mobility-global-shares/management','Directivos Mobility Global (MBGL)','otro','2026-12-10');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (6,'LEGO',NULL,'pausa',NULL,'Registro previo','Recuperar historial de la plataforma anterior','Registro previo de la plataforma en ChatGPT Sites. Contactos, borradores e historial no recuperados.');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (7,'Callaway',NULL,'pausa',NULL,'Registro previo','Recuperar historial de la plataforma anterior','Registro previo de la plataforma en ChatGPT Sites. Contactos, borradores e historial no recuperados.');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (8,'ESGARI',NULL,'pausa',NULL,'Registro previo','Recuperar historial de la plataforma anterior','Registro previo de la plataforma en ChatGPT Sites. Contactos, borradores e historial no recuperados.');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (9,'Sin empresa asignada',NULL,'pausa',NULL,'Registro previo','Alex indica a qué empresa pertenece cada registro',NULL);
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (6,9,NULL,'Melissa Campos',NULL,NULL,NULL,NULL,'rebote',NULL,NULL,'principal','No escribir a esta dirección. Confirmar empresa y buscar dirección alternativa',0,'Rebote conocido en la plataforma anterior. Correo y empresa no recuperados.');
INSERT INTO actividades (empresa_id,contacto_id,tipo,detalle,autor,fecha) VALUES (9,6,'rebote','Rebote conocido de Melissa Campos conservado como registro manual.','Claude','2026-12-10 18:45:00');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (10,'Grupo Pochteca','Distribución química','listo',NULL,'Leads BMV 2026-12-10','Enviar correo 1',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (7,'https://www.bmv.com.mx/en/issuers/profile/POCHTEC-5261','Ficha de emisora BMV de Grupo Pochteca','registro','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (7,10,NULL,'María del Rocío Pérez de Acha','Directora de Administración y Finanzas','finanzas','Emisora mexicana listada en BMV','mrpereza@pochteca.net','publicado_empresa',NULL,7,'principal','Enviar correo 1',0,'Correo publicado por la empresa en su ficha BMV. No verificado por Apollo; puede estar desactualizado.');
INSERT INTO mensajes (id,empresa_id,contacto_id,destinatario,asunto,cuerpo,estado,requiere_revision) VALUES (3,10,7,'mrpereza@pochteca.net','Control de viáticos en la red de sucursales de Pochteca','Hola, María del Rocío:

Con una red de sucursales y personal comercial y de reparto en todo el país, imagino que la comprobación de viáticos y gastos de campo consume tiempo de su equipo de Finanzas cada cierre.

En Onecard ayudamos a empresas mexicanas a dar tarjetas de gasto con límites por persona y comprobación ligada a CFDI, para que Finanzas vea el gasto en tiempo real y no al final del mes.

¿Le parece si conversamos 20 minutos la próxima semana para ver si aplica en Pochteca?

Saludos,
Alejandro Gutiérrez
Director Comercial, Onecard / Travex','borrador',0);
INSERT INTO actividades (empresa_id,contacto_id,tipo,detalle,autor,fecha) VALUES (10,7,'importacion','Lead importado del lote BMV del 2026-12-10.','Claude','2026-12-10 18:45:00');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (11,'Grupo Rotoplas','Manufactura/construcción','listo',NULL,'Leads BMV 2026-12-10','Enviar correo 1',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (8,'https://www.bmv.com.mx/en/issuers/profile/AGUA-31600','Ficha de emisora BMV de Grupo Rotoplas','registro','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (8,11,NULL,'Andrés Pliego Rivero Borrell','CFO','finanzas','Emisora mexicana listada en BMV','apliego@rotoplas.com','publicado_empresa',NULL,8,'principal','Enviar correo 1',0,'Correo publicado por la empresa en su ficha BMV. No verificado por Apollo; puede estar desactualizado.');
INSERT INTO mensajes (id,empresa_id,contacto_id,destinatario,asunto,cuerpo,estado,requiere_revision) VALUES (4,11,8,'apliego@rotoplas.com','Viáticos de equipos de campo en Rotoplas','Hola, Andrés:

Rotoplas tiene plantas y equipos de servicio e instalación en varias regiones de México, y ese tipo de operación suele generar muchos gastos de viaje y combustible difíciles de comprobar a tiempo.

En Onecard trabajamos con áreas de Finanzas para controlar viáticos con tarjetas corporativas, reglas por persona y comprobación con CFDI.

¿Tendría 20 minutos la próxima semana? Si esto lo lleva otra persona de su equipo, le agradecería que me indicara quién.

Saludos,
Alejandro Gutiérrez
Director Comercial, Onecard / Travex','borrador',0);
INSERT INTO actividades (empresa_id,contacto_id,tipo,detalle,autor,fecha) VALUES (11,8,'importacion','Lead importado del lote BMV del 2026-12-10.','Claude','2026-12-10 18:45:00');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (12,'PINFRA','Infraestructura/construcción','listo',NULL,'Leads BMV 2026-12-10','Enviar correo 1',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (9,'https://www.bmv.com.mx/en/issuers/profile/PINFRA-5725','Ficha de emisora BMV de PINFRA','registro','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (9,12,NULL,'Carlos Cesarman Kolteniuk','Director Financiero','finanzas','Emisora mexicana listada en BMV','carloscesarman@pinfra.com.mx','publicado_empresa',NULL,9,'principal','Enviar correo 1',0,'Correo publicado por la empresa en su ficha BMV. No verificado por Apollo; puede estar desactualizado.');
INSERT INTO mensajes (id,empresa_id,contacto_id,destinatario,asunto,cuerpo,estado,requiere_revision) VALUES (5,12,9,'carloscesarman@pinfra.com.mx','Gasto de cuadrillas y viáticos en obra, PINFRA','Hola, Carlos:

En empresas de infraestructura como PINFRA, el gasto de cuadrillas, supervisión en obra y viajes entre tramos suele dispersarse en anticipos y reembolsos.

En Onecard ayudamos a centralizarlo con tarjetas corporativas con límites, control por proyecto y comprobación con CFDI.

¿Le parece una llamada de 20 minutos la próxima semana?

Saludos,
Alejandro Gutiérrez
Director Comercial, Onecard / Travex','borrador',0);
INSERT INTO actividades (empresa_id,contacto_id,tipo,detalle,autor,fecha) VALUES (12,9,'importacion','Lead importado del lote BMV del 2026-12-10.','Claude','2026-12-10 18:45:00');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (13,'KUO','Automotriz/consumo/químico','listo',NULL,'Leads BMV 2026-12-10','Enviar correo 1 y pedir canalización',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (10,'https://www.bmv.com.mx/en/issuers/profile/KUO-5262','Ficha de emisora BMV de KUO','registro','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (10,13,NULL,'Luz María Chávez','Gerente de Tesorería y RI','tesoreria','Emisora mexicana listada en BMV','luz.chavez@desc.com','publicado_empresa',NULL,10,'principal','Enviar correo 1 y pedir canalización',0,'Correo publicado por la empresa en su ficha BMV. No verificado por Apollo; puede estar desactualizado.');
INSERT INTO mensajes (id,empresa_id,contacto_id,destinatario,asunto,cuerpo,estado,requiere_revision) VALUES (6,13,10,'luz.chavez@desc.com','Viáticos y gastos de viaje en las divisiones de KUO','Hola, Luz María:

KUO opera varias divisiones con plantas y viajes frecuentes de personal, y desde Tesorería ese gasto suele verse tarde y en anticipos.

En Onecard damos tarjetas corporativas de viáticos con reglas por persona y comprobación con CFDI, con visibilidad diaria para Tesorería.

¿Podríamos conversar 20 minutos? Si el tema lo lleva Compras o Contraloría, le agradecería que me canalizara.

Saludos,
Alejandro Gutiérrez
Director Comercial, Onecard / Travex','borrador',0);
INSERT INTO actividades (empresa_id,contacto_id,tipo,detalle,autor,fecha) VALUES (13,10,'importacion','Lead importado del lote BMV del 2026-12-10.','Claude','2026-12-10 18:45:00');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (14,'Vitro','Manufactura','listo',NULL,'Leads BMV 2026-12-10','Enviar correo 1 y pedir canalización',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (11,'https://www.bmv.com.mx/en/issuers/profile/VITRO-5761','Ficha de emisora BMV de Vitro','registro','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (11,14,NULL,'Ricardo Flores','Tesorería Global y Financiamiento','tesoreria','Emisora mexicana listada en BMV','rfloresd@vitro.com','publicado_empresa',NULL,11,'principal','Enviar correo 1 y pedir canalización',0,'Correo publicado por la empresa en su ficha BMV. No verificado por Apollo; puede estar desactualizado.');
INSERT INTO mensajes (id,empresa_id,contacto_id,destinatario,asunto,cuerpo,estado,requiere_revision) VALUES (7,14,11,'rfloresd@vitro.com','Control de viáticos para las plantas de Vitro','Hola, Ricardo:

Con plantas en varias regiones, los viáticos y gastos de viaje de Vitro probablemente pasan por anticipos y reembolsos que Tesorería tiene que fondear y conciliar.

En Onecard reemplazamos ese flujo con tarjetas corporativas con límites y comprobación con CFDI, para que Tesorería vea el gasto en tiempo real.

¿Tendría 20 minutos la próxima semana, o me indica quién lleva viáticos en Compras Indirectas?

Saludos,
Alejandro Gutiérrez
Director Comercial, Onecard / Travex','borrador',0);
INSERT INTO actividades (empresa_id,contacto_id,tipo,detalle,autor,fecha) VALUES (14,11,'importacion','Lead importado del lote BMV del 2026-12-10.','Claude','2026-12-10 18:45:00');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (15,'Grupo Simec','Acero','listo',NULL,'Leads BMV 2026-12-10','Enviar correo 1',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (12,'https://www.bmv.com.mx/en/issuers/profile/SIMEC-5685','Ficha de emisora BMV de Grupo Simec','registro','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (12,15,NULL,'Mario Moreno Cortez','Coordinador de Finanzas','finanzas','Emisora mexicana listada en BMV','mmoreno@gruposimec.com.mx','publicado_empresa',NULL,12,'principal','Enviar correo 1',0,'Correo publicado por la empresa en su ficha BMV. No verificado por Apollo; puede estar desactualizado.');
INSERT INTO mensajes (id,empresa_id,contacto_id,destinatario,asunto,cuerpo,estado,requiere_revision) VALUES (8,15,12,'mmoreno@gruposimec.com.mx','Viáticos y gastos de planta en Grupo Simec','Hola, Mario:

Simec opera plantas en distintos estados, y el gasto de viajes de mantenimiento, ventas y supervisión suele comprobarse tarde y con mucho trabajo manual.

En Onecard ayudamos a Finanzas a controlarlo con tarjetas corporativas con límites por persona y comprobación con CFDI.

¿Le parece si conversamos 20 minutos la próxima semana?

Saludos,
Alejandro Gutiérrez
Director Comercial, Onecard / Travex','borrador',0);
INSERT INTO actividades (empresa_id,contacto_id,tipo,detalle,autor,fecha) VALUES (15,12,'importacion','Lead importado del lote BMV del 2026-12-10.','Claude','2026-12-10 18:45:00');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (16,'GMéxico Transportes','Ferroviario/logística','investigacion',NULL,'Leads BMV 2026-12-10','Apollo: Alberto Vergara Perrilliat',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (13,'https://www.bmv.com.mx/en/issuers/profile/-32769','Ficha de emisora BMV de GMéxico Transportes','registro','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (13,16,NULL,'Genaro Guerrero','Dir. Relación con Inversionistas','otra','Emisora mexicana listada en BMV','genaro.guerrero@gmxt.mx','publicado_empresa',NULL,13,'canalizacion','Pedir canalización a Finanzas / Compras',0,'Correo publicado por la empresa en su ficha BMV. No verificado por Apollo; puede estar desactualizado.');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (14,16,NULL,'Alberto Vergara Perrilliat','Director de Finanzas / Administración (según ficha BMV)','finanzas','Emisora mexicana listada en BMV',NULL,'sin_correo',NULL,13,'principal','Revelar correo en Apollo (1 crédito)',0,NULL);
INSERT INTO actividades (empresa_id,contacto_id,tipo,detalle,autor,fecha) VALUES (16,13,'importacion','Lead importado del lote BMV del 2026-12-10.','Claude','2026-12-10 18:45:00');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (17,'Grupo Traxión','Logística/transporte','investigacion',NULL,'Leads BMV 2026-12-10','Apollo: Wolf Silverstein Sandler',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (14,'https://www.bmv.com.mx/en/issuers/profile/TRAXION-32708','Ficha de emisora BMV de Grupo Traxión','registro','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (15,17,NULL,'Antonio Tejedo','VP Relación con Inversionistas','otra','Emisora mexicana listada en BMV','a.tejedo@traxion.global','publicado_empresa',NULL,14,'canalizacion','Pedir canalización a Finanzas / Compras',0,'Correo publicado por la empresa en su ficha BMV. No verificado por Apollo; puede estar desactualizado.');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (16,17,NULL,'Wolf Silverstein Sandler','Director de Finanzas / Administración (según ficha BMV)','finanzas','Emisora mexicana listada en BMV',NULL,'sin_correo',NULL,14,'principal','Revelar correo en Apollo (1 crédito)',0,NULL);
INSERT INTO actividades (empresa_id,contacto_id,tipo,detalle,autor,fecha) VALUES (17,15,'importacion','Lead importado del lote BMV del 2026-12-10.','Claude','2026-12-10 18:45:00');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (18,'Nemak','Autopartes','investigacion',NULL,'Leads BMV 2026-12-10','Apollo: Alberto Sada Medina',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (15,'https://www.bmv.com.mx/en/issuers/profile/NEMAK-6190','Ficha de emisora BMV de Nemak','registro','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (17,18,NULL,'Denise Reyes','Dir. Relación con Inversionistas','otra','Emisora mexicana listada en BMV','denise.reyes@nemak.com','publicado_empresa',NULL,15,'canalizacion','Pedir canalización a Finanzas / Compras',0,'Correo publicado por la empresa en su ficha BMV. No verificado por Apollo; puede estar desactualizado.');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (18,18,NULL,'Alberto Sada Medina','Director de Finanzas / Administración (según ficha BMV)','finanzas','Emisora mexicana listada en BMV',NULL,'sin_correo',NULL,15,'principal','Revelar correo en Apollo (1 crédito)',0,NULL);
INSERT INTO actividades (empresa_id,contacto_id,tipo,detalle,autor,fecha) VALUES (18,17,'importacion','Lead importado del lote BMV del 2026-12-10.','Claude','2026-12-10 18:45:00');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (19,'Grupo Industrial Saltillo','Autopartes','investigacion',NULL,'Leads BMV 2026-12-10','Apollo: Saúl Castañeda de Hoyos',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (16,'https://www.bmv.com.mx/en/issuers/profile/-5437','Ficha de emisora BMV de Grupo Industrial Saltillo','registro','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (19,19,NULL,'Ernesto Aburto','Relación con Inversionistas','otra','Emisora mexicana listada en BMV','ernesto.aburto@gis.com.mx','publicado_empresa',NULL,16,'canalizacion','Pedir canalización a Finanzas / Compras',0,'Correo publicado por la empresa en su ficha BMV. No verificado por Apollo; puede estar desactualizado.');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (20,19,NULL,'Saúl Castañeda de Hoyos','Director de Finanzas / Administración (según ficha BMV)','finanzas','Emisora mexicana listada en BMV',NULL,'sin_correo',NULL,16,'principal','Revelar correo en Apollo (1 crédito)',0,NULL);
INSERT INTO actividades (empresa_id,contacto_id,tipo,detalle,autor,fecha) VALUES (19,19,'importacion','Lead importado del lote BMV del 2026-12-10.','Claude','2026-12-10 18:45:00');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (20,'Grupo Lamosa','Construcción','investigacion',NULL,'Leads BMV 2026-12-10','Apollo: Jorge Antonio Touche Zambrano',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (17,'https://www.bmv.com.mx/en/issuers/profile/LAMOSA-5527','Ficha de emisora BMV de Grupo Lamosa','registro','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (21,20,NULL,'Moisés Iván Benavides','Relación con Inversionistas','otra','Emisora mexicana listada en BMV','moises.benavides@lamosa.com','publicado_empresa',NULL,17,'canalizacion','Pedir canalización a Finanzas / Compras',0,'Correo publicado por la empresa en su ficha BMV. No verificado por Apollo; puede estar desactualizado.');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (22,20,NULL,'Jorge Antonio Touche Zambrano','Director de Finanzas / Administración (según ficha BMV)','finanzas','Emisora mexicana listada en BMV',NULL,'sin_correo',NULL,17,'principal','Revelar correo en Apollo (1 crédito)',0,NULL);
INSERT INTO actividades (empresa_id,contacto_id,tipo,detalle,autor,fecha) VALUES (20,21,'importacion','Lead importado del lote BMV del 2026-12-10.','Claude','2026-12-10 18:45:00');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (21,'GCC',NULL,'pausa',NULL,'Leads BMV 2026-12-10','Apollo: revelar Dirección de Finanzas','Descartado por ahora. Solo buzón genérico investors@gcc.com; Dir. Finanzas Maik Strecker.');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (22,'Industrias CH',NULL,'pausa',NULL,'Leads BMV 2026-12-10','Apollo: revelar Dirección de Finanzas','Descartado por ahora. Correo incompleto en la ficha BMV; Directora de Finanzas Guadalupe Torreblanca Ybarra.');
INSERT INTO competencia (competidor,hallazgo,url,fecha,relevancia) VALUES ('SAP','Viakable (Grupo Xignux): SAP Concur Travel & Expense + Request, ExpenseIt, sobre S/4HANA. Uso: Viáticos y reembolsos. Alcance: Todas las empresas de la división, México y EE. UU.. Evidencia: Alta. Fecha de la fuente: 2026-06-17.','https://news.sap.com/latinamerica/2026/06/viakable-estandariza-la-gestion-de-viajes-y-gastos-en-toda-su-division-con-sap-concur/','2026-12-10','alta');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (23,'Viakable','Manufactura, cables','investigacion','Usa SAP Concur Travel & Expense + Request, ExpenseIt, sobre S/4HANA (Viáticos y reembolsos); evidencia Alta','Radar 2026-12-10','Apollo: Finanzas/Tesorería/T&E Viakable, Monterrey',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (18,'https://news.sap.com/latinamerica/2026/06/viakable-estandariza-la-gestion-de-viajes-y-gastos-en-toda-su-division-con-sap-concur/','Radar de competencia: SAP Concur Travel & Expense + Request, ExpenseIt, sobre S/4HANA en Viakable','sitio_empresa','2026-12-10');
INSERT INTO mensajes (id,empresa_id,contacto_id,destinatario,asunto,cuerpo,estado,requiere_revision) VALUES (9,23,NULL,NULL,'Viakable: tarjeta de viáticos que concilia directo con Concur','Hola [Nombre]:

Vi que Viakable estandarizó viajes y gastos de toda la división con SAP Concur. Es un gran paso para la política y la aprobación. Donde muchas empresas siguen perdiendo control es en el pago: anticipos en efectivo, tarjetas personales y comprobantes que llegan tarde.

En Travex y Onecard damos tarjetas de viáticos y combustible por colaborador, con límites por categoría y planta, y los movimientos se cargan a Concur con su CFDI. Así el reporte llega casi armado.

¿Le parece una llamada de 20 minutos la próxima semana para revisar cómo pagan hoy los viajes en las plantas de México?

Saludos,
Alejandro Gutiérrez
Director Comercial, Onecard y Travex','borrador',1);
INSERT INTO competencia (competidor,hallazgo,url,fecha,relevancia) VALUES ('SAP','Nissan Mexicana: SAP Concur Expense + Travel (desde 2015). Uso: Viáticos. Alcance: Aguascalientes, CDMX, Manzanillo, Cuernavaca, Toluca. Evidencia: Alta / Histórico. Fecha de la fuente: ~2020.','https://www.concur.com.mx/sites/mx/files/acn/brochure_concur_nissan_g.pdf','2026-12-10','alta');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (24,'Nissan Mexicana','Automotriz','investigacion','Usa SAP Concur Expense + Travel (desde 2015) (Viáticos); evidencia Alta / Histórico','Radar 2026-12-10','Confirmar si sigue en el cargo; Apollo',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (19,'https://www.concur.com.mx/sites/mx/files/acn/brochure_concur_nissan_g.pdf','Radar de competencia: SAP Concur Expense + Travel (desde 2015) en Nissan Mexicana','sitio_empresa','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (23,24,NULL,'Ivonne Córdova','Travel Manager','travel_expense','Según fuente del proveedor',NULL,'sin_correo',NULL,19,'principal','Confirmar cargo vigente y revelar correo en Apollo',0,NULL);
INSERT INTO mensajes (id,empresa_id,contacto_id,destinatario,asunto,cuerpo,estado,requiere_revision) VALUES (10,24,23,NULL,'Viáticos en planta: el paso que Concur no cubre','Hola Ivonne:

Sé que Nissan Mexicana gestiona sus viajes en SAP Concur desde hace varios años. Le escribo porque trabajamos con empresas automotrices que ya tienen Concur y querían resolver el medio de pago: viáticos y combustible para personal de planta en Aguascalientes, Cuernavaca o Toluca, sin anticipos ni reembolsos.

Travex entrega tarjetas por colaborador con reglas por categoría, CFDI recuperado y conciliación con Concur.

¿Tiene 20 minutos para comparar cómo lo resuelven hoy?

Saludos,
Alejandro Gutiérrez','borrador',0);
INSERT INTO competencia (competidor,hallazgo,url,fecha,relevancia) VALUES ('SAP','Productos Rich: SAP Concur Expense, Travel, Invoice. Uso: Viáticos y CxP. Alcance: ~1,100 empleados; CDMX, Edomex, MTY, GDL, Tijuana, Cancún. Evidencia: Alta / Histórico. Fecha de la fuente: ~2020.','https://www.concur.com.mx/sites/mx/files/acn/brochure_concur_productosrich.pdf','2026-12-10','alta');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (25,'Productos Rich','Manufactura alimentos','investigacion','Usa SAP Concur Expense, Travel, Invoice (Viáticos y CxP); evidencia Alta / Histórico','Radar 2026-12-10','Buscar Finanzas/Tesorería; Lizbeth es TI',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (20,'https://www.concur.com.mx/sites/mx/files/acn/brochure_concur_productosrich.pdf','Radar de competencia: SAP Concur Expense, Travel, Invoice en Productos Rich','sitio_empresa','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (24,25,NULL,'Lizbeth Gómez Ortega','Gerente de Desarrollo y Aplicaciones LATAM','otra','Según fuente del proveedor',NULL,'sin_correo',NULL,20,'referencia','Confirmar cargo vigente y revelar correo en Apollo',0,NULL);
INSERT INTO competencia (competidor,hallazgo,url,fecha,relevancia) VALUES ('SAP','Vitalmex: SAP Concur Expense + Travel, validación CFDI con RED COFIDI. Uso: Viáticos. Alcance: ~700 empleados, algunas subsidiarias, expansión planeada. Evidencia: Alta. Fecha de la fuente: 2025.','https://www.concur.com.mx/sites/mx/files/acn/vitalmex_case_study_2025_es-mx.pdf','2026-12-10','alta');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (26,'Vitalmex','Salud','investigacion','Usa SAP Concur Expense + Travel, validación CFDI con RED COFIDI (Viáticos); evidencia Alta','Radar 2026-12-10','Buscar Contraloría/Tesorería; usar a TI solo como referencia',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (21,'https://www.concur.com.mx/sites/mx/files/acn/vitalmex_case_study_2025_es-mx.pdf','Radar de competencia: SAP Concur Expense + Travel, validación CFDI con RED COFIDI en Vitalmex','sitio_empresa','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (25,26,NULL,'Irvin Pinilla Martínez','Lead IT Specialist','otra','Según fuente del proveedor',NULL,'sin_correo',NULL,21,'referencia','Confirmar cargo vigente y revelar correo en Apollo',0,NULL);
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (26,26,NULL,'Jazmín Rosas','Especialista Funcional SAP','otra','Según fuente del proveedor',NULL,'sin_correo',NULL,21,'referencia','Confirmar cargo vigente y revelar correo en Apollo',0,NULL);
INSERT INTO competencia (competidor,hallazgo,url,fecha,relevancia) VALUES ('SAP','TelevisaUnivision: SAP Concur. Uso: Viáticos. Alcance: Unificación tras fusión; volumen de viajes +150%. Evidencia: Alta / Histórico. Fecha de la fuente: 2022-05.','https://news.sap.com/latinamerica/2022/05/organizaciones-mexicanas-lideres-mejoran-su-gestion-del-gasto-empresarial-con-la-ayuda-de-soluciones-de-sap-basadas-en-la-nube/','2026-12-10','alta');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (27,'TelevisaUnivision','Medios','investigacion','Usa SAP Concur (Viáticos); evidencia Alta / Histórico','Radar 2026-12-10','Apollo: Tesorería/T&E México',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (22,'https://news.sap.com/latinamerica/2022/05/organizaciones-mexicanas-lideres-mejoran-su-gestion-del-gasto-empresarial-con-la-ayuda-de-soluciones-de-sap-basadas-en-la-nube/','Radar de competencia: SAP Concur en TelevisaUnivision','sitio_empresa','2026-12-10');
INSERT INTO competencia (competidor,hallazgo,url,fecha,relevancia) VALUES ('Mendel','Mercado Libre: Mendel (Financial Management, recuperación de facturas). Uso: Gasto corporativo / comprobación fiscal. Alcance: No indicado; menciona SAT → México. Evidencia: Media. Fecha de la fuente: Sin fecha.','https://mendel.com/?p=8195','2026-12-10','media');
INSERT INTO competencia (competidor,hallazgo,url,fecha,relevancia) VALUES ('Mendel','Minigrip: Mendel. Uso: Gasto corporativo. Alcance: No indicado. Evidencia: Media (país sin confirmar). Fecha de la fuente: Sin fecha.','https://mendel.com/?p=11184','2026-12-10','media');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (28,'Minigrip','Manufactura empaques','investigacion','Usa Mendel (Gasto corporativo); evidencia Media (país sin confirmar)','Radar 2026-12-10','Confirmar operación MX',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (23,'https://mendel.com/?p=11184','Radar de competencia: Mendel en Minigrip','sitio_empresa','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (27,28,NULL,'Emanuel Rosales','Contador','finanzas',NULL,NULL,'sin_correo',NULL,23,'principal','Confirmar cargo vigente y revelar correo en Apollo',0,NULL);
INSERT INTO competencia (competidor,hallazgo,url,fecha,relevancia) VALUES ('Mendel','Grupo Filoa: Mendel. Uso: Gasto corporativo. Alcance: No indicado. Evidencia: Media (país sin confirmar). Fecha de la fuente: Sin fecha.','https://mendel.com/?p=11184','2026-12-10','media');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (29,'Grupo Filoa','—','investigacion','Usa Mendel (Gasto corporativo); evidencia Media (país sin confirmar)','Radar 2026-12-10','Confirmar país',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (24,'https://mendel.com/?p=11184','Radar de competencia: Mendel en Grupo Filoa','sitio_empresa','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (28,29,NULL,'Karina Acevedo','Analista de Tesorería','tesoreria',NULL,NULL,'sin_correo',NULL,24,'principal','Confirmar cargo vigente y revelar correo en Apollo',0,NULL);
INSERT INTO competencia (competidor,hallazgo,url,fecha,relevancia) VALUES ('Mendel','Merck: Mendel. Uso: Gasto corporativo. Alcance: No indicado. Evidencia: Indicio (país sin confirmar; puede ser Argentina). Fecha de la fuente: Sin fecha.','https://mendel.com/?p=11184','2026-12-10','baja');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (30,'Merck','Farmacéutica','investigacion','Usa Mendel (Gasto corporativo); evidencia Indicio (país sin confirmar; puede ser Argentina)','Radar 2026-12-10','Confirmar país antes de usar',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (25,'https://mendel.com/?p=11184','Radar de competencia: Mendel en Merck','sitio_empresa','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (29,30,NULL,'Rossy Flores','CFO','finanzas',NULL,NULL,'sin_correo',NULL,25,'principal','Confirmar cargo vigente y revelar correo en Apollo',0,NULL);
INSERT INTO competencia (competidor,hallazgo,url,fecha,relevancia) VALUES ('Clara','Bolsa Mexicana de Valores: Clara (tarjeta corporativa). Uso: Gasto general. Alcance: No indicado. Evidencia: Media. Fecha de la fuente: Sin fecha.','https://www.clara.com/es-co/clientes','2026-12-10','media');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (31,'Bolsa Mexicana de Valores','Financiero','investigacion','Usa Clara (tarjeta corporativa) (Gasto general); evidencia Media','Radar 2026-12-10','Apollo',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (26,'https://www.clara.com/es-co/clientes','Radar de competencia: Clara (tarjeta corporativa) en Bolsa Mexicana de Valores','sitio_empresa','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (30,31,NULL,'Mauricio Borja Cortés','Gerente de Tesorería','tesoreria','Según fuente del proveedor',NULL,'sin_correo',NULL,26,'principal','Confirmar cargo vigente y revelar correo en Apollo',0,NULL);
INSERT INTO mensajes (id,empresa_id,contacto_id,destinatario,asunto,cuerpo,estado,requiere_revision) VALUES (11,31,30,NULL,'Bolsa Mexicana de Valores: tarjetas de gasto con dispersión y CFDI desde Tesorería','Hola Mauricio:

Vi que Bolsa Mexicana de Valores usa tarjetas corporativas para controlar el gasto. Desde Tesorería, ¿cómo resuelven hoy los viáticos y los vales para los equipos que viajan o están en operación?

Onecard y Travex combinan tarjetas de viáticos, combustible y despensa en una sola dispersión, con reglas por categoría y comprobación fiscal. Suele ser un complemento útil a una tarjeta de crédito empresarial.

¿Podemos platicar 20 minutos la próxima semana?

Saludos,
Alejandro Gutiérrez','borrador',0);
INSERT INTO competencia (competidor,hallazgo,url,fecha,relevancia) VALUES ('Clara','RLH Properties: Clara (tarjetas físicas y virtuales). Uso: Gasto general, no viáticos explícito. Alcance: México (cita a bancos en México). Evidencia: Media. Fecha de la fuente: Sin fecha.','https://www.clara.com/es-co/testimonial/rlh-properties','2026-12-10','media');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (32,'RLH Properties','Hotelería/inmobiliario','investigacion','Usa Clara (tarjetas físicas y virtuales) (Gasto general, no viáticos explícito); evidencia Media','Radar 2026-12-10','Apollo',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (27,'https://www.clara.com/es-co/testimonial/rlh-properties','Radar de competencia: Clara (tarjetas físicas y virtuales) en RLH Properties','sitio_empresa','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (31,32,NULL,'Tania Sánchez Gómez','Gerente de Tesorería','tesoreria','Según fuente del proveedor',NULL,'sin_correo',NULL,27,'principal','Confirmar cargo vigente y revelar correo en Apollo',0,NULL);
INSERT INTO mensajes (id,empresa_id,contacto_id,destinatario,asunto,cuerpo,estado,requiere_revision) VALUES (12,32,31,NULL,'RLH Properties: tarjetas de gasto con dispersión y CFDI desde Tesorería','Hola Tania:

Vi que RLH Properties usa tarjetas corporativas para controlar el gasto. Desde Tesorería, ¿cómo resuelven hoy los viáticos y los vales para los equipos que viajan o están en operación?

Onecard y Travex combinan tarjetas de viáticos, combustible y despensa en una sola dispersión, con reglas por categoría y comprobación fiscal. Suele ser un complemento útil a una tarjeta de crédito empresarial.

¿Podemos platicar 20 minutos la próxima semana?

Saludos,
Alejandro Gutiérrez','borrador',0);
INSERT INTO competencia (competidor,hallazgo,url,fecha,relevancia) VALUES ('Clara','Smart Fit: Clara. Uso: Gasto general. Alcance: No indicado. Evidencia: Media. Fecha de la fuente: Sin fecha.','https://www.clara.com/es-co/clientes','2026-12-10','media');
INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (33,'Smart Fit','Gimnasios','investigacion','Usa Clara (Gasto general); evidencia Media','Radar 2026-12-10','Confirmar si es México',NULL);
INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (28,'https://www.clara.com/es-co/clientes','Radar de competencia: Clara en Smart Fit','sitio_empresa','2026-12-10');
INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (32,33,NULL,'Rodrigo San Pedro','Director Financiero','finanzas','Según fuente del proveedor',NULL,'sin_correo',NULL,28,'principal','Confirmar cargo vigente y revelar correo en Apollo',0,NULL);
INSERT INTO competencia (competidor,hallazgo,url,fecha,relevancia) VALUES ('Clara','99 Minutos, Dprisa, American Roadlines: Clara. Uso: Gasto general / posible combustible. Alcance: No indicado. Evidencia: Indicio (lista de clientes). Fecha de la fuente: Sin fecha.','https://www.clara.com/es-mx/testimoniales','2026-12-10','baja');
INSERT INTO competencia (competidor,hallazgo,url,fecha,relevancia) VALUES ('Clara','Kavak, Jüsto, Casai: Clara. Uso: Gasto general. Alcance: —. Evidencia: Histórico. Fecha de la fuente: 2022-02.','https://www.clara.com/es-mx/testimoniales','2026-12-10','baja');
INSERT INTO competencia (competidor,hallazgo,url,fecha,relevancia) VALUES ('Clara','Schneider, Telefónica, Hilton, Hyatt, Mapfre, Caliente, Miniso, MCM Telecom, Cervecería Rrey, Camisas Manchester: Clara (logos en clara.com/es-mx/testimoniales). Uso: Gasto general. Alcance: —. Evidencia: Indicio. Fecha de la fuente: Sin fecha.','https://www.clara.com/es-mx/testimoniales','2026-12-10','baja');
INSERT INTO ejecuciones (agente,inicio,fin,estado,modo,resultados,resumen,incidencias) VALUES
('prospeccion_diaria','2026-12-10 18:33:00','2026-12-10 18:37:00','parcial','manual',6,'Lote BMV: 12 leads con correo publicado por la empresa; 6 listos para contactar, 5 de canalización. Cuentas del lote 1: 0 listos nuevos.','Apollo no consultado: sin navegador conectado. 0 créditos usados.'),
('radar_competencia','2026-12-10 18:37:00','2026-12-10 18:37:00','parcial','manual',15,'15 hallazgos (SAP Concur, Mendel, Clara). 0 contactos listos.','Apollo no consultado. Edenred, Toka, Up Sí Vale y Pluxee no publican clientes.'),
('apollo_check','2026-12-10 18:31:00','2026-12-10 18:31:00','error','manual',0,'Plan Free: el endpoint del agente de búsqueda por API fue rechazado (reportado por Alex). El portal web sí funciona.','Sin navegador conectado en esta sesión; saldo de créditos no verificado hoy.'),
('importacion','2026-12-10 18:45:00','2026-12-10 18:45:00','ok','plataforma',0,'Carga inicial de la plataforma nueva desde los archivos del 10 dic 2026.',NULL);
INSERT INTO ajustes (clave,valor) VALUES ('apollo_creditos_ultimo','65'),('apollo_creditos_fecha','consulta previa de Alex (fecha no registrada)'),('buzon','agutierrez@onecard.mx'),('buzon_estado','sin conectar: borradores y registro manual');
