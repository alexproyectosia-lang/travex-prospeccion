-- Correos v2 (2026-12-10): borradores reescritos con la guía nueva: CFDI desde la foto del ticket + interfaz al ERP.
-- Solo reemplaza borradores que siguen exactamente como en el seed (si Alex editó uno, no se toca) y que no se han enviado.
UPDATE mensajes SET asunto='tickets de planta sin factura', cuerpo='Hola, Mayra:

En las plantas de Daimler Truck México, cada viaje de mantenimiento o supervisión deja tickets. Los que no se vuelven CFDI acaban como gasto no deducible o como alguien persiguiendo facturas al cierre.

Travex lo resuelve en dos pasos:
- El colaborador le toma foto al ticket y Travex recupera el CFDI.
- La factura queda ligada al cargo y entra a su ERP ya conciliada, sin captura.

¿Lo llevas tú o alguien de Finanzas de planta? Si es tuyo, te lo enseño en 15 minutos con un ticket real.

Alejandro Gutiérrez
Director Comercial, Travex · Onecard', requiere_revision=1, actualizado=datetime('now')
  WHERE id=1 AND estado='borrador' AND envio_estado IN ('pendiente','cancelado') AND gmail_message_id IS NULL AND paso_secuencia=0
    AND asunto='Viáticos del personal de planta en Daimler Truck México' AND cuerpo='Hola, Mayra:

Le escribo porque en plantas automotrices como las de Daimler Truck México, los viáticos y gastos de viaje del personal de operación, mantenimiento y supervisión suelen manejarse con anticipos y reembolsos que Compras y Finanzas tienen que conciliar cada cierre.

En Onecard y Travex damos tarjetas de viáticos y combustible por colaborador, con límites por categoría y planta y comprobación con CFDI, para que el gasto se vea en tiempo real.

¿Le parece si conversamos 20 minutos la próxima semana? Si el tema lo lleva otra área, como Finanzas de planta o Compras Indirectas, le agradecería que me indicara con quién.

Saludos,
Alejandro Gutiérrez
Director Comercial, Onecard / Travex';
UPDATE mensajes SET asunto='Mendel, vales y el ERP', cuerpo='Hola, Alejandra:

Vi tu testimonio sobre Mendel y la recuperación de comprobantes. No te voy a pedir que lo cambies.

Mi pregunta es otra: los vales de combustible y despensa de la operación, ¿también llegan conciliados a su ERP o viven en otro proveedor?

Con Onecard y Travex van juntos: viáticos, combustible y despensa en un solo proveedor. La foto del ticket basta para recuperar el CFDI y todo entra al ERP ya conciliado.

¿Te sirve compararlo en 15 minutos?

Alejandro Gutiérrez
Director Comercial, Travex · Onecard', requiere_revision=1, actualizado=datetime('now')
  WHERE id=2 AND estado='borrador' AND envio_estado IN ('pendiente','cancelado') AND gmail_message_id IS NULL AND paso_secuencia=0
    AND asunto='Tesorería y viáticos en Mercado Libre: una segunda opción a Mendel' AND cuerpo='Hola Alejandra:

Leí su testimonio sobre la recuperación de comprobantes con Mendel. Me interesa entender cómo resuelven en Tesorería el fondeo de viáticos y gastos operativos de los equipos de campo y logística.

En Travex y Onecard damos tarjetas de viáticos, combustible y despensa con dispersión desde una sola cuenta, límites por categoría y CFDI. Varias empresas nos usan junto a su plataforma de gastos, o como segundo proveedor para comparar comisiones y cobertura.

¿Le parece una llamada de 20 minutos?

Saludos,
Alejandro Gutiérrez';
UPDATE mensajes SET asunto='tickets sin factura en sucursales', cuerpo='Hola, María del Rocío:

Cada ticket de caseta, comida u hotel que no se vuelve CFDI es gasto que Pochteca no deduce. Con su red de sucursales, imagino cuántos se quedan en el camino cada cierre.

Con Travex:
- El colaborador le toma foto al ticket y Travex recupera el CFDI.
- La factura queda ligada al cargo y entra a su ERP ya conciliada. Su equipo deja de capturar y de perseguir tickets.

¿Le enseño en 15 minutos cómo queda un gasto real, del ticket al ERP?

Alejandro Gutiérrez
Director Comercial, Travex · Onecard', requiere_revision=1, actualizado=datetime('now')
  WHERE id=3 AND estado='borrador' AND envio_estado IN ('pendiente','cancelado') AND gmail_message_id IS NULL AND paso_secuencia=0
    AND asunto='Control de viáticos en la red de sucursales de Pochteca' AND cuerpo='Hola, María del Rocío:

Con una red de sucursales y personal comercial y de reparto en todo el país, imagino que la comprobación de viáticos y gastos de campo consume tiempo de su equipo de Finanzas cada cierre.

En Onecard ayudamos a empresas mexicanas a dar tarjetas de gasto con límites por persona y comprobación ligada a CFDI, para que Finanzas vea el gasto en tiempo real y no al final del mes.

¿Le parece si conversamos 20 minutos la próxima semana para ver si aplica en Pochteca?

Saludos,
Alejandro Gutiérrez
Director Comercial, Onecard / Travex';
UPDATE mensajes SET asunto='anticipos sin CFDI', cuerpo='Hola, Andrés:

¿Qué parte del gasto de viaje de Rotoplas sale como anticipo y se comprueba semanas después, si se comprueba?

Es el gasto que no se ve hasta el cierre y el que más CFDI pierde. Con Travex cada colaborador paga con su tarjeta, le toma foto al ticket y Travex recupera la factura. El cargo llega a su ERP ya conciliado, sin captura manual.

Si lo ve alguien de su equipo, ¿con quién lo platico?

Alejandro Gutiérrez
Director Comercial, Travex · Onecard', requiere_revision=1, actualizado=datetime('now')
  WHERE id=4 AND estado='borrador' AND envio_estado IN ('pendiente','cancelado') AND gmail_message_id IS NULL AND paso_secuencia=0
    AND asunto='Viáticos de equipos de campo en Rotoplas' AND cuerpo='Hola, Andrés:

Rotoplas tiene plantas y equipos de servicio e instalación en varias regiones de México, y ese tipo de operación suele generar muchos gastos de viaje y combustible difíciles de comprobar a tiempo.

En Onecard trabajamos con áreas de Finanzas para controlar viáticos con tarjetas corporativas, reglas por persona y comprobación con CFDI.

¿Tendría 20 minutos la próxima semana? Si esto lo lleva otra persona de su equipo, le agradecería que me indicara quién.

Saludos,
Alejandro Gutiérrez
Director Comercial, Onecard / Travex';
UPDATE mensajes SET asunto='gastos de obra sin factura', cuerpo='Hola, Carlos:

En obra, el gasto de cuadrillas y supervisión muchas veces no llega con factura: llega un ticket, semanas después. Y sin CFDI no se deduce.

Con Travex el supervisor le toma foto al ticket en el momento y Travex recupera el CFDI. La factura queda ligada al cargo y entra a su ERP ya conciliada, por obra o centro de costo.

¿Quién ve este tema en PINFRA? Con gusto se lo muestro en 15 minutos.

Alejandro Gutiérrez
Director Comercial, Travex · Onecard', requiere_revision=1, actualizado=datetime('now')
  WHERE id=5 AND estado='borrador' AND envio_estado IN ('pendiente','cancelado') AND gmail_message_id IS NULL AND paso_secuencia=0
    AND asunto='Gasto de cuadrillas y viáticos en obra, PINFRA' AND cuerpo='Hola, Carlos:

En empresas de infraestructura como PINFRA, el gasto de cuadrillas, supervisión en obra y viajes entre tramos suele dispersarse en anticipos y reembolsos.

En Onecard ayudamos a centralizarlo con tarjetas corporativas con límites, control por proyecto y comprobación con CFDI.

¿Le parece una llamada de 20 minutos la próxima semana?

Saludos,
Alejandro Gutiérrez
Director Comercial, Onecard / Travex';
UPDATE mensajes SET asunto='anticipos abiertos por una factura', cuerpo='Hola, Luz María:

¿Cuántos anticipos de viaje de KUO siguen abiertos a fin de mes porque falta una factura?

En empresas con varias divisiones y plantas, el problema casi nunca es la tarjeta: es el ticket que nunca se vuelve CFDI. Con Travex el empleado le toma foto al ticket, Travex recupera el CFDI y el cargo entra a su ERP ya conciliado. Tesorería ve al día lo que falta.

¿Es tema tuyo o de Contraloría?

Alejandro Gutiérrez
Director Comercial, Travex · Onecard', requiere_revision=1, actualizado=datetime('now')
  WHERE id=6 AND estado='borrador' AND envio_estado IN ('pendiente','cancelado') AND gmail_message_id IS NULL AND paso_secuencia=0
    AND asunto='Viáticos y gastos de viaje en las divisiones de KUO' AND cuerpo='Hola, Luz María:

KUO opera varias divisiones con plantas y viajes frecuentes de personal, y desde Tesorería ese gasto suele verse tarde y en anticipos.

En Onecard damos tarjetas corporativas de viáticos con reglas por persona y comprobación con CFDI, con visibilidad diaria para Tesorería.

¿Podríamos conversar 20 minutos? Si el tema lo lleva Compras o Contraloría, le agradecería que me canalizara.

Saludos,
Alejandro Gutiérrez
Director Comercial, Onecard / Travex';
UPDATE mensajes SET asunto='viáticos de planta y el ERP', cuerpo='Hola, Ricardo:

Con plantas en varias regiones, en Vitro alguien fondea anticipos de viaje y alguien más los persigue para conciliarlos. Lo que casi siempre falta es el CFDI.

Con Travex el colaborador paga con su tarjeta, le toma foto al ticket y Travex recupera la factura. El movimiento llega a su ERP ya conciliado y Tesorería deja de fondear anticipos a ciegas.

¿Quién ve los viáticos en México? Si eres tú, te lo enseño en 15 minutos.

Alejandro Gutiérrez
Director Comercial, Travex · Onecard', requiere_revision=1, actualizado=datetime('now')
  WHERE id=7 AND estado='borrador' AND envio_estado IN ('pendiente','cancelado') AND gmail_message_id IS NULL AND paso_secuencia=0
    AND asunto='Control de viáticos para las plantas de Vitro' AND cuerpo='Hola, Ricardo:

Con plantas en varias regiones, los viáticos y gastos de viaje de Vitro probablemente pasan por anticipos y reembolsos que Tesorería tiene que fondear y conciliar.

En Onecard reemplazamos ese flujo con tarjetas corporativas con límites y comprobación con CFDI, para que Tesorería vea el gasto en tiempo real.

¿Tendría 20 minutos la próxima semana, o me indica quién lleva viáticos en Compras Indirectas?

Saludos,
Alejandro Gutiérrez
Director Comercial, Onecard / Travex';
UPDATE mensajes SET asunto='cierre de mes en planta', cuerpo='Hola, Mario:

Pregunta directa: en Simec, ¿quién persigue las facturas de los viáticos de planta cuando se acerca el cierre?

Casi siempre es alguien de Finanzas, ticket por ticket. Con Travex el empleado le toma foto al ticket, Travex recupera el CFDI y el cargo entra a su ERP ya conciliado, por persona y centro de costo. Nadie captura nada.

¿Te enseño cómo se ve con un caso real en 15 minutos?

Alejandro Gutiérrez
Director Comercial, Travex · Onecard', requiere_revision=1, actualizado=datetime('now')
  WHERE id=8 AND estado='borrador' AND envio_estado IN ('pendiente','cancelado') AND gmail_message_id IS NULL AND paso_secuencia=0
    AND asunto='Viáticos y gastos de planta en Grupo Simec' AND cuerpo='Hola, Mario:

Simec opera plantas en distintos estados, y el gasto de viajes de mantenimiento, ventas y supervisión suele comprobarse tarde y con mucho trabajo manual.

En Onecard ayudamos a Finanzas a controlarlo con tarjetas corporativas con límites por persona y comprobación con CFDI.

¿Le parece si conversamos 20 minutos la próxima semana?

Saludos,
Alejandro Gutiérrez
Director Comercial, Onecard / Travex';
UPDATE mensajes SET asunto='Concur y el ticket sin factura', cuerpo='Hola, [Nombre]:

Vi que Viakable llevó viajes y gastos de toda la división a SAP Concur. Buen paso para la política y las aprobaciones.

Concur ordena el reporte, pero el ticket sin factura sigue siendo problema de alguien. Con Travex el colaborador paga con su tarjeta, le toma foto al ticket y Travex recupera el CFDI. El cargo llega a su ERP ya conciliado.

¿Cómo se pagan hoy los viajes del personal de planta?

Alejandro Gutiérrez
Director Comercial, Travex · Onecard', requiere_revision=1, actualizado=datetime('now')
  WHERE id=9 AND estado='borrador' AND envio_estado IN ('pendiente','cancelado') AND gmail_message_id IS NULL AND paso_secuencia=0
    AND asunto='Viakable: tarjeta de viáticos que concilia directo con Concur' AND cuerpo='Hola [Nombre]:

Vi que Viakable estandarizó viajes y gastos de toda la división con SAP Concur. Es un gran paso para la política y la aprobación. Donde muchas empresas siguen perdiendo control es en el pago: anticipos en efectivo, tarjetas personales y comprobantes que llegan tarde.

En Travex y Onecard damos tarjetas de viáticos y combustible por colaborador, con límites por categoría y planta, y los movimientos se cargan a Concur con su CFDI. Así el reporte llega casi armado.

¿Le parece una llamada de 20 minutos la próxima semana para revisar cómo pagan hoy los viajes en las plantas de México?

Saludos,
Alejandro Gutiérrez
Director Comercial, Onecard y Travex';
UPDATE mensajes SET asunto='viáticos entre plantas', cuerpo='Hola, Ivonne:

Leí el caso de Nissan Mexicana con Concur. Mi pregunta va por otro lado: el personal que viaja entre Aguascalientes, Cuernavaca y Toluca, ¿con qué paga y quién recupera sus facturas?

Con Travex el colaborador paga con su tarjeta, le toma foto al ticket y Travex recupera el CFDI. El cargo llega al ERP ya conciliado. No sustituye a Concur.

¿Sigues llevando el tema de viajes en Nissan?

Alejandro Gutiérrez
Director Comercial, Travex · Onecard', requiere_revision=1, actualizado=datetime('now')
  WHERE id=10 AND estado='borrador' AND envio_estado IN ('pendiente','cancelado') AND gmail_message_id IS NULL AND paso_secuencia=0
    AND asunto='Viáticos en planta: el paso que Concur no cubre' AND cuerpo='Hola Ivonne:

Sé que Nissan Mexicana gestiona sus viajes en SAP Concur desde hace varios años. Le escribo porque trabajamos con empresas automotrices que ya tienen Concur y querían resolver el medio de pago: viáticos y combustible para personal de planta en Aguascalientes, Cuernavaca o Toluca, sin anticipos ni reembolsos.

Travex entrega tarjetas por colaborador con reglas por categoría, CFDI recuperado y conciliación con Concur.

¿Tiene 20 minutos para comparar cómo lo resuelven hoy?

Saludos,
Alejandro Gutiérrez';
UPDATE mensajes SET asunto='Clara y los viáticos', cuerpo='Hola, Mauricio:

Vi que en la BMV usan Clara como tarjeta corporativa. Para el gasto general tiene sentido.

Mi pregunta es por los viáticos: ¿quién recupera hoy el CFDI de cada ticket y lo concilia en el ERP? Con Travex Tesorería asigna el monto a cada persona, la foto del ticket basta para recuperar el CFDI y el cargo llega al ERP ya conciliado.

¿Te sirve una comparación de 15 minutos?

Alejandro Gutiérrez
Director Comercial, Travex · Onecard', requiere_revision=1, actualizado=datetime('now')
  WHERE id=11 AND estado='borrador' AND envio_estado IN ('pendiente','cancelado') AND gmail_message_id IS NULL AND paso_secuencia=0
    AND asunto='Bolsa Mexicana de Valores: tarjetas de gasto con dispersión y CFDI desde Tesorería' AND cuerpo='Hola Mauricio:

Vi que Bolsa Mexicana de Valores usa tarjetas corporativas para controlar el gasto. Desde Tesorería, ¿cómo resuelven hoy los viáticos y los vales para los equipos que viajan o están en operación?

Onecard y Travex combinan tarjetas de viáticos, combustible y despensa en una sola dispersión, con reglas por categoría y comprobación fiscal. Suele ser un complemento útil a una tarjeta de crédito empresarial.

¿Podemos platicar 20 minutos la próxima semana?

Saludos,
Alejandro Gutiérrez';
UPDATE mensajes SET asunto='Clara y los tickets sin factura', cuerpo='Hola, Tania:

Vi el testimonio de RLH Properties con Clara. Para el gasto general tiene mucho sentido.

Mi pregunta es por los tickets: ¿quién recupera hoy el CFDI de cada gasto y lo concilia en el ERP? Con Travex la foto del ticket basta para recuperar el CFDI y el cargo llega al ERP ya conciliado, sin captura.

¿Te sirve compararlo en 15 minutos?

Alejandro Gutiérrez
Director Comercial, Travex · Onecard', requiere_revision=1, actualizado=datetime('now')
  WHERE id=12 AND estado='borrador' AND envio_estado IN ('pendiente','cancelado') AND gmail_message_id IS NULL AND paso_secuencia=0
    AND asunto='RLH Properties: tarjetas de gasto con dispersión y CFDI desde Tesorería' AND cuerpo='Hola Tania:

Vi que RLH Properties usa tarjetas corporativas para controlar el gasto. Desde Tesorería, ¿cómo resuelven hoy los viáticos y los vales para los equipos que viajan o están en operación?

Onecard y Travex combinan tarjetas de viáticos, combustible y despensa en una sola dispersión, con reglas por categoría y comprobación fiscal. Suele ser un complemento útil a una tarjeta de crédito empresarial.

¿Podemos platicar 20 minutos la próxima semana?

Saludos,
Alejandro Gutiérrez';
INSERT INTO actividades (empresa_id,contacto_id,mensaje_id,tipo,detalle,autor) SELECT empresa_id,contacto_id,id,'nota','Borrador reescrito con la guía de correos v2 (CFDI desde la foto del ticket + ERP)','Claude' FROM mensajes WHERE id BETWEEN 1 AND 12 AND estado='borrador' AND cuerpo LIKE '%Director Comercial, Travex · Onecard';
