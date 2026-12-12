// Análisis: KPIs de calidad de contactos por campaña (solo lectura, sin IA).
// Validado = correo verificado por Apollo o publicado por la propia empresa.
// Origen: apollo (id/créditos/estado/fuente Apollo), agente (lo cargó un agente diario) o investigación (cargado en hilos/migraciones).
const VALIDADOS = `('apollo_verificado','publicado_empresa')`;
export const SQL_ORIGEN = `CASE
  WHEN c.apollo_id IS NOT NULL OR c.creditos_apollo > 0 OR c.email_estado = 'apollo_verificado' OR f.tipo = 'apollo' THEN 'apollo'
  WHEN EXISTS (SELECT 1 FROM actividades a WHERE a.contacto_id = c.id AND a.tipo = 'agente') OR e.lote LIKE 'Agente %' THEN 'agente'
  ELSE 'investigacion' END`;

const BASE = `SELECT c.id, c.producto, c.email, c.email_estado, c.rol, c.pipeline, c.creado, ${SQL_ORIGEN} AS origen,
  (SELECT COUNT(*) FROM mensajes m WHERE m.contacto_id = c.id AND m.estado IN ('borrador','aprobado')) AS borradores,
  (SELECT COUNT(*) FROM mensajes m WHERE m.contacto_id = c.id AND m.estado NOT IN ('borrador','aprobado')) AS salidos,
  (SELECT COUNT(*) FROM mensajes m WHERE m.contacto_id = c.id AND m.estado IN ('respuesta_humana','reunion')) AS respuestas,
  EXISTS (SELECT 1 FROM v_listos l WHERE l.contacto_id = c.id) AS listo
FROM contactos c JOIN empresas e ON e.id = c.empresa_id LEFT JOIN fuentes f ON f.id = c.fuente_id
WHERE c.nombre IS NOT NULL AND c.nombre <> ''`;

const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

export function resumir(filas, cuentas) {
  const n = filas.length;
  const validados = filas.filter((r) => ['apollo_verificado', 'publicado_empresa'].includes(r.email_estado)).length;
  const conCorreo = filas.filter((r) => r.email).length;
  const origen = { apollo: 0, agente: 0, investigacion: 0 };
  const validadosPorOrigen = { apollo: 0, agente: 0, investigacion: 0 };
  for (const r of filas) { origen[r.origen]++; if (['apollo_verificado', 'publicado_empresa'].includes(r.email_estado)) validadosPorOrigen[r.origen]++; }
  const estados = {}; for (const r of filas) estados[r.email_estado] = (estados[r.email_estado] || 0) + 1;
  const enviados = filas.filter((r) => r.salidos > 0 || ['enviado', 'respondio', 'seguimiento', 'reunion', 'ganado'].includes(r.pipeline)).length;
  const respondieron = filas.filter((r) => r.respuestas > 0 || ['respondio', 'reunion', 'ganado'].includes(r.pipeline)).length;
  return {
    cuentas: cuentas.total, cuentas_con_persona: cuentas.con_persona, pct_cuentas_con_persona: pct(cuentas.con_persona, cuentas.total),
    contactos: n, con_correo: conCorreo, pct_con_correo: pct(conCorreo, n), validados, pct_validados: pct(validados, n),
    origen, validados_por_origen: validadosPorOrigen,
    pct_apollo: pct(origen.apollo, n), pct_organicos: n ? 100 - pct(origen.apollo, n) : 0,
    estados,
    embudo: {
      con_persona: n, validados, con_borrador: filas.filter((r) => r.borradores > 0).length,
      listos: filas.filter((r) => r.listo).length, enviados, respondieron,
    },
    bloqueos: {
      sin_correo: filas.filter((r) => r.email_estado === 'sin_correo').length,
      sin_verificar: filas.filter((r) => r.email && ['sin_verificar', 'buzon_generico', 'formulario'].includes(r.email_estado)).length,
      rebote: filas.filter((r) => r.email_estado === 'rebote').length,
      validado_sin_borrador: filas.filter((r) => ['apollo_verificado', 'publicado_empresa'].includes(r.email_estado) && !r.borradores && !r.salidos).length,
      canalizacion: filas.filter((r) => r.rol === 'canalizacion').length,
    },
  };
}

export async function analisis(db) {
  const filas = (await db.prepare(BASE).all()).results;
  const cuentasRows = (await db.prepare(`SELECT o.producto, COUNT(*) AS total,
      SUM(EXISTS (SELECT 1 FROM contactos c WHERE c.empresa_id = o.empresa_id AND c.producto = o.producto AND c.nombre IS NOT NULL AND c.nombre <> '')) AS con_persona
    FROM oportunidades o GROUP BY o.producto`).all()).results;
  const dias = (await db.prepare(`SELECT substr(c.creado, 1, 10) AS dia, c.producto, ${SQL_ORIGEN} AS origen, COUNT(*) AS n,
      SUM(c.email_estado IN ${VALIDADOS}) AS validados
    FROM contactos c JOIN empresas e ON e.id = c.empresa_id LEFT JOIN fuentes f ON f.id = c.fuente_id
    WHERE c.nombre IS NOT NULL AND c.nombre <> '' GROUP BY 1, 2, 3 ORDER BY 1 DESC LIMIT 120`).all()).results;
  const corridas = (await db.prepare(`SELECT agente, substr(inicio, 1, 10) AS dia, estado, resultados, resumen FROM ejecuciones
    WHERE agente NOT IN ('prueba_ingesta') ORDER BY inicio DESC LIMIT 30`).all()).results;
  const cuentas = Object.fromEntries(cuentasRows.map((r) => [r.producto, r]));
  const sum = (k) => cuentasRows.reduce((a, r) => a + (r[k] || 0), 0);
  const por = {};
  for (const p of ['travex', 'despensa', 'combustible']) por[p] = resumir(filas.filter((r) => r.producto === p), cuentas[p] || { total: 0, con_persona: 0 });
  return { generado: new Date().toISOString(), total: resumir(filas, { total: sum('total'), con_persona: sum('con_persona') }), productos: por, dias, corridas };
}
