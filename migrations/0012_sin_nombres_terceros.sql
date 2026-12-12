-- Regla de Alex (2026-12-12): en los correos no se mencionan nombres de terceros (CFO u otros); solo áreas.
-- Solo toca borradores que no han salido. Los correos ya enviados no cambian.
UPDATE mensajes SET cuerpo = REPLACE(cuerpo, '¿Sería con el equipo de Jorge Touche o con Contraloría?', '¿Sería con Contraloría o con Finanzas corporativas?'), actualizado = datetime('now')
  WHERE estado = 'borrador' AND envio_estado NOT IN ('enviado','enviando') AND cuerpo LIKE '%Jorge Touche%';
UPDATE mensajes SET cuerpo = REPLACE(cuerpo, '¿Sería con el equipo de Jorge Touche?', '¿Sería con Contraloría o con Finanzas corporativas?'), actualizado = datetime('now')
  WHERE estado = 'borrador' AND envio_estado NOT IN ('enviado','enviando') AND cuerpo LIKE '%Jorge Touche%';
UPDATE mensajes SET cuerpo = REPLACE(cuerpo, '¿Lo platico con el equipo de Miguel Ángel Villegas o con Contraloría?', '¿Lo platico con Contraloría o con Finanzas?'), actualizado = datetime('now')
  WHERE estado = 'borrador' AND envio_estado NOT IN ('enviado','enviando') AND cuerpo LIKE '%Villegas%';
UPDATE mensajes SET cuerpo = REPLACE(cuerpo, '¿Sería con el equipo de Alberto Vergara o con Contraloría?', '¿Sería con Contraloría o con Finanzas?'), actualizado = datetime('now')
  WHERE estado = 'borrador' AND envio_estado NOT IN ('enviado','enviando') AND cuerpo LIKE '%Vergara%';
UPDATE mensajes SET cuerpo = REPLACE(cuerpo, '¿Lo vería el equipo de Wolf Silverstein o alguien en Contraloría?', '¿Lo vería Contraloría o Finanzas?'), actualizado = datetime('now')
  WHERE estado = 'borrador' AND envio_estado NOT IN ('enviado','enviando') AND cuerpo LIKE '%Silverstein%';
UPDATE mensajes SET cuerpo = REPLACE(cuerpo, '¿Lo vería el equipo de Alberto Sada o Contraloría?', '¿Lo vería Contraloría o Finanzas?'), actualizado = datetime('now')
  WHERE estado = 'borrador' AND envio_estado NOT IN ('enviado','enviando') AND cuerpo LIKE '%Alberto Sada%';
UPDATE mensajes SET cuerpo = REPLACE(cuerpo, '¿Me recomienda hablar con el equipo de Saúl Castañeda?', '¿Me recomienda hablar con Contraloría o con Finanzas?'), actualizado = datetime('now')
  WHERE estado = 'borrador' AND envio_estado NOT IN ('enviado','enviando') AND cuerpo LIKE '%Castañeda%';

-- La regla queda en las tres campañas para los agentes (lo prohibido se lee por /api/ingesta?config).
UPDATE campanas SET prohibido = COALESCE(prohibido, '') || ' No mencionar por nombre a otras personas de la empresa (CFO, directores u otros) en el correo: referirse solo a áreas (Contraloría, Finanzas, Compras, RH, Operaciones).', actualizado = datetime('now')
  WHERE COALESCE(prohibido, '') NOT LIKE '%solo a áreas%';
