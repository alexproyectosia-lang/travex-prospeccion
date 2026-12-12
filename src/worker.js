// Travex · Worker principal: autenticación, API y archivos estáticos.
import { autenticar, autenticarAgente } from './auth.js';
import { importarApollo } from './importar-apollo.js';
import { gmailApi, gmailCron } from './gmail.js';
import { configApi, configAgentes } from './configuracion.js';
import { analisis } from './analisis.js';
import { repararObjeto, repararTexto, textoSospechoso } from './texto.js';

const JSON_HDR = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const SEGURIDAD = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  'strict-transport-security': 'max-age=31536000',
  'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'",
};
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...JSON_HDR, ...SEGURIDAD } });
const error = (msg, status = 400) => json({ error: msg }, status);

const ESTADOS_MENSAJE = ['borrador', 'enviado', 'respuesta_humana', 'respuesta_automatica', 'rebote', 'reunion', 'baja'];
const ESTADOS_EMAIL = ['apollo_verificado', 'publicado_empresa', 'sin_verificar', 'rebote', 'buzon_generico', 'formulario', 'sin_correo'];
const PRODUCTOS = ['travex', 'despensa', 'combustible'];
const prodValido = (p) => (PRODUCTOS.includes(p) ? p : 'travex');
const EJES = ['nuevo', 'competencia'];
const EVIDENCIAS = ['alta', 'media', 'indicio', 'historico'];
const PIPELINE = ['investigar', 'por_contactar', 'enviado', 'respondio', 'seguimiento', 'reunion', 'ganado', 'descartado', 'rebote', 'baja'];
const ESTADOS_HALLAZGO = ['nuevo', 'revisado', 'convertido', 'descartado'];
const ETAPAS = ['investigacion', 'listo', 'contactado', 'respondio', 'reunion', 'propuesta', 'ganado', 'perdido', 'pausa'];

async function todos(db, sql, ...args) { return (await db.prepare(sql).bind(...args).all()).results; }
async function uno(db, sql, ...args) { return db.prepare(sql).bind(...args).first(); }
async function leerJSON(request) {
  try { return repararObjeto(await request.json()); } catch { return null; }
}

// ---------------- vistas ----------------
const SQL_MENSAJES = `
SELECT m.id, m.empresa_id, e.nombre AS empresa, m.contacto_id, c.nombre AS persona, c.cargo, c.rol,
       COALESCE(m.destinatario, c.email) AS correo, c.email_estado, m.estado, m.asunto, m.cuerpo,
       m.requiere_revision, m.fecha, m.proximo_seguimiento, m.actualizado,
       m.envio_estado, m.programado_para, m.error_envio, m.canal, m.aprobado_en, m.producto, m.paso_secuencia,
       f.url AS fuente_url, f.descripcion AS fuente, f.consultado AS fuente_fecha,
       CASE WHEN l.mensaje_id IS NOT NULL THEN 1 ELSE 0 END AS listo
FROM mensajes m
JOIN empresas e ON e.id = m.empresa_id
LEFT JOIN contactos c ON c.id = m.contacto_id
LEFT JOIN fuentes f ON f.id = c.fuente_id
LEFT JOIN v_listos l ON l.mensaje_id = m.id`;

async function hoy(db) {
  const listos = await todos(db, `SELECT * FROM v_listos ORDER BY empresa`);
  const respuestas = await todos(db, `${SQL_MENSAJES} WHERE m.estado IN ('respuesta_humana','reunion') ORDER BY m.fecha DESC LIMIT 50`);
  const vencidos = await todos(db, `${SQL_MENSAJES} WHERE m.estado = 'enviado' AND m.proximo_seguimiento IS NOT NULL AND m.proximo_seguimiento <= datetime('now') ORDER BY m.proximo_seguimiento`);
  const revision = await todos(db, `${SQL_MENSAJES} WHERE m.requiere_revision = 1 ORDER BY m.actualizado DESC`);
  const decisiones = await todos(db, `SELECT id, nombre AS empresa, siguiente_accion, notas FROM empresas WHERE etapa = 'pausa' AND (siguiente_accion LIKE 'Alex%' OR nombre = 'Sin empresa asignada')`);
  const ultima = await todos(db, `SELECT agente, MAX(inicio) AS inicio, estado FROM ejecuciones GROUP BY agente`);
  const hoyF = new Date().toISOString().slice(0, 10);
  const pendientes = await todos(db, `${SQL_PIPELINE} WHERE c.siguiente_fecha IS NOT NULL AND c.siguiente_fecha <= ? AND c.pipeline NOT IN ('baja','descartado','rebote','ganado') ORDER BY c.siguiente_fecha, c.prioridad DESC`, hoyF);
  const embudo = await todos(db, `SELECT pipeline, COUNT(*) AS n FROM contactos WHERE nombre IS NOT NULL GROUP BY pipeline`);
  const hallazgosHoy = await uno(db, `SELECT MAX(fecha) AS fecha, SUM(estado='nuevo') AS sin_revisar FROM hallazgos WHERE fecha = (SELECT MAX(fecha) FROM hallazgos)`);
  const hallazgosTot = await uno(db, `SELECT COUNT(*) AS n, SUM(tipo='cliente_nuevo') AS clientes, SUM(tipo='competencia') AS competencia FROM hallazgos WHERE fecha = ?`, hallazgosHoy?.fecha || hoyF);
  const siguiente = (await todos(db, `${SQL_PIPELINE} WHERE c.pipeline = 'por_contactar' AND c.baja = 0 ORDER BY listo DESC, c.prioridad DESC LIMIT 1`))[0] || null;
  const campanas = await todos(db, `SELECT p.producto,
      (SELECT COUNT(*) FROM v_listos l WHERE l.producto = p.producto) AS listos,
      (SELECT COUNT(*) FROM contactos c WHERE c.producto = p.producto AND c.nombre IS NOT NULL AND c.pipeline NOT IN ('descartado','rebote','baja')) AS en_pipeline,
      (SELECT COUNT(*) FROM contactos c WHERE c.producto = p.producto AND c.pipeline IN ('enviado','respondio','seguimiento','reunion','ganado')) AS contactados,
      (SELECT COUNT(*) FROM oportunidades o WHERE o.producto = p.producto) AS cuentas,
      (SELECT COUNT(*) FROM hallazgos h WHERE h.producto = p.producto AND h.estado = 'nuevo') AS hallazgos_nuevos
    FROM (SELECT 'travex' AS producto UNION ALL SELECT 'despensa' UNION ALL SELECT 'combustible') p`);
  return { listos, respuestas, vencidos, revision, decisiones, agentes: ultima, pendientes, embudo, hallazgos: { ...hallazgosHoy, ...hallazgosTot }, siguiente, campanas };
}

// Panel: cada métrica tiene su lista explicativa
const METRICAS = {
  empresas_contactadas: { titulo: 'Empresas contactadas', unidad: 'empresas',
    sql: `SELECT DISTINCT e.id, e.nombre AS empresa, e.etapa FROM empresas e JOIN mensajes m ON m.empresa_id = e.id WHERE m.estado <> 'borrador' ORDER BY e.nombre` },
  personas_contactadas: { titulo: 'Personas contactadas', unidad: 'personas',
    sql: `SELECT DISTINCT c.id, c.nombre AS persona, e.nombre AS empresa, c.email AS correo FROM contactos c JOIN empresas e ON e.id=c.empresa_id JOIN mensajes m ON m.contacto_id = c.id WHERE m.estado <> 'borrador' ORDER BY e.nombre` },
  mensajes_enviados: { titulo: 'Mensajes enviados', unidad: 'mensajes',
    sql: `${SQL_MENSAJES} WHERE m.estado <> 'borrador' AND m.estado NOT IN ('respuesta_humana','respuesta_automatica') ORDER BY m.fecha DESC` },
  respuestas_humanas: { titulo: 'Respuestas humanas', unidad: 'mensajes', sql: `${SQL_MENSAJES} WHERE m.estado = 'respuesta_humana' ORDER BY m.fecha DESC` },
  respuestas_positivas: { titulo: 'Respuestas positivas', unidad: 'mensajes', sql: `${SQL_MENSAJES} WHERE m.estado = 'respuesta_humana' AND m.positiva = 1 ORDER BY m.fecha DESC` },
  reuniones: { titulo: 'Reuniones', unidad: 'mensajes', sql: `${SQL_MENSAJES} WHERE m.estado = 'reunion' ORDER BY m.fecha DESC` },
  rebotes: { titulo: 'Rebotes', unidad: 'personas',
    sql: `SELECT c.id, c.nombre AS persona, e.nombre AS empresa, c.email AS correo, c.notas FROM contactos c JOIN empresas e ON e.id=c.empresa_id WHERE c.email_estado='rebote' OR EXISTS (SELECT 1 FROM mensajes m WHERE m.contacto_id=c.id AND m.estado='rebote')` },
  seguimientos_vencidos: { titulo: 'Seguimientos vencidos', unidad: 'mensajes',
    sql: `${SQL_MENSAJES} WHERE m.estado='enviado' AND m.proximo_seguimiento IS NOT NULL AND m.proximo_seguimiento <= datetime('now')` },
  contactos_listos: { titulo: 'Contactos listos para escribir', unidad: 'personas', sql: `SELECT * FROM v_listos ORDER BY empresa` },
  bajas: { titulo: 'Bajas', unidad: 'personas', sql: `SELECT c.id, c.nombre AS persona, e.nombre AS empresa, c.email AS correo FROM contactos c JOIN empresas e ON e.id=c.empresa_id WHERE c.baja = 1` },
};

async function panel(db) {
  const out = {};
  for (const [k, m] of Object.entries(METRICAS)) {
    const r = await uno(db, `SELECT COUNT(*) AS n FROM (${m.sql})`);
    out[k] = { titulo: m.titulo, unidad: m.unidad, total: r.n };
  }
  return out;
}

function diasHabiles(n, desde = new Date()) {
  const d = new Date(desde);
  while (n > 0) { d.setUTCDate(d.getUTCDate() + 1); const w = d.getUTCDay(); if (w !== 0 && w !== 6) n--; }
  return d.toISOString().slice(0, 10);
}
const ahoraSQL = () => new Date().toISOString().slice(0, 19).replace('T', ' ');

const SQL_PIPELINE = `
SELECT c.id, c.empresa_id, e.nombre AS empresa, e.sector, c.nombre, c.cargo, c.rol, c.email, c.email_estado, c.pipeline,
       c.prioridad, c.siguiente_accion, c.siguiente_fecha, c.ultima_interaccion, c.relacion_mexico, c.baja,
       (SELECT COUNT(*) FROM mensajes m WHERE m.contacto_id = c.id) AS mensajes,
       (SELECT m.id FROM mensajes m WHERE m.contacto_id = c.id ORDER BY m.actualizado DESC LIMIT 1) AS mensaje_id,
       (SELECT m.estado FROM mensajes m WHERE m.contacto_id = c.id ORDER BY m.actualizado DESC LIMIT 1) AS mensaje_estado,
       CASE WHEN EXISTS (SELECT 1 FROM v_listos l WHERE l.contacto_id = c.id) THEN 1 ELSE 0 END AS listo,
       c.producto, COALESCE(o.eje, 'nuevo') AS eje, o.competidor, o.id AS oportunidad_id,
       (SELECT COUNT(*) FROM oportunidades o2 WHERE o2.empresa_id = c.empresa_id) AS productos_empresa
FROM contactos c JOIN empresas e ON e.id = c.empresa_id
LEFT JOIN oportunidades o ON o.empresa_id = c.empresa_id AND o.producto = c.producto`;

// Garantiza la oportunidad (empresa, producto); no cambia el eje si ya existe salvo que sea competencia
async function asegurarOportunidad(db, empresaId, producto, d = {}) {
  await db.prepare(`INSERT INTO oportunidades (empresa_id, producto, eje, competidor, senal, siguiente_accion) VALUES (?,?,?,?,?,?)
    ON CONFLICT(empresa_id, producto) DO UPDATE SET eje = CASE WHEN excluded.eje = 'competencia' THEN 'competencia' ELSE eje END,
      competidor = COALESCE(competidor, excluded.competidor), senal = COALESCE(senal, excluded.senal), actualizado = datetime('now')`)
    .bind(empresaId, prodValido(producto), EJES.includes(d.eje) ? d.eje : 'nuevo', d.competidor ?? null, d.senal ?? null, d.siguiente_accion ?? null).run();
  return uno(db, `SELECT * FROM oportunidades WHERE empresa_id = ? AND producto = ?`, empresaId, prodValido(producto));
}

// Mover un contacto en el pipeline y sincronizar mensajes, cuenta e historial
async function moverContacto(db, id, destino, usuario, extra = {}) {
  const c = await uno(db, `SELECT * FROM contactos WHERE id = ?`, id);
  if (!c) throw new Error('Contacto no existe');
  if (!PIPELINE.includes(destino)) throw new Error('Etapa de pipeline inválida');
  const sets = { pipeline: destino, ultima_interaccion: ahoraSQL() };
  const m = await uno(db, `SELECT * FROM mensajes WHERE contacto_id = ? ORDER BY CASE estado WHEN 'borrador' THEN 0 ELSE 1 END, actualizado DESC LIMIT 1`, id);
  if (destino === 'enviado') {
    const seg = diasHabiles(3);
    sets.siguiente_fecha = extra.siguiente_fecha ?? seg;
    sets.siguiente_accion = extra.siguiente_accion ?? 'Seguimiento 1 si no responde';
    if (m && m.estado === 'borrador') await db.prepare(`UPDATE mensajes SET estado='enviado', fecha=?, proximo_seguimiento=?, actualizado=datetime('now') WHERE id=?`).bind(ahoraSQL(), `${seg} 09:00:00`, m.id).run();
  }
  if (destino === 'respondio' && m && m.estado === 'enviado') await db.prepare(`UPDATE mensajes SET proximo_seguimiento=NULL, requiere_revision=1, actualizado=datetime('now') WHERE id=?`).bind(m.id).run();
  if (destino === 'seguimiento') { sets.siguiente_fecha = extra.siguiente_fecha ?? diasHabiles(2); sets.siguiente_accion = extra.siguiente_accion ?? 'Dar seguimiento a la respuesta'; }
  if (destino === 'reunion') sets.siguiente_accion = extra.siguiente_accion ?? 'Preparar reunión y propuesta';
  if (destino === 'rebote') { sets.email_estado = 'rebote'; if (m && m.estado === 'enviado') await db.prepare(`UPDATE mensajes SET estado='rebote', proximo_seguimiento=NULL, requiere_revision=1, actualizado=datetime('now') WHERE id=?`).bind(m.id).run(); }
  if (destino === 'baja') { sets.baja = 1; sets.siguiente_accion = 'No volver a contactar'; sets.siguiente_fecha = null; if (m && m.estado === 'enviado') await db.prepare(`UPDATE mensajes SET estado='baja', proximo_seguimiento=NULL, actualizado=datetime('now') WHERE id=?`).bind(m.id).run(); }
  for (const k of ['siguiente_accion', 'siguiente_fecha']) if (k in extra && !(destino === 'baja')) sets[k] = extra[k] || null;
  const claves = Object.keys(sets);
  await db.prepare(`UPDATE contactos SET ${claves.map((k) => `${k} = ?`).join(', ')}, actualizado = datetime('now') WHERE id = ?`).bind(...claves.map((k) => sets[k]), id).run();
  const etapaCuenta = { enviado: 'contactado', respondio: 'respondio', seguimiento: 'respondio', reunion: 'reunion', ganado: 'ganado' }[destino];
  if (etapaCuenta) {
    await db.prepare(`UPDATE empresas SET etapa = ?, actualizado = datetime('now') WHERE id = ? AND etapa NOT IN ('ganado')`).bind(etapaCuenta, c.empresa_id).run();
    await asegurarOportunidad(db, c.empresa_id, c.producto);
    await db.prepare(`UPDATE oportunidades SET etapa = ?, actualizado = datetime('now') WHERE empresa_id = ? AND producto = ? AND etapa NOT IN ('ganado')`).bind(etapaCuenta, c.empresa_id, c.producto).run();
  }
  const nombres = { investigar: 'Investigar', por_contactar: 'Por contactar', enviado: 'Correo enviado', respondio: 'Respondió', seguimiento: 'Seguimiento', reunion: 'Reunión', ganado: 'Ganado', descartado: 'Descartado', rebote: 'Rebote', baja: 'Baja' };
  await registrarActividad(db, { empresa_id: c.empresa_id, contacto_id: id, mensaje_id: m?.id, tipo: 'pipeline', detalle: `${c.nombre || 'Contacto'}: ${nombres[c.pipeline] || c.pipeline} → ${nombres[destino]}${extra.nota ? ` · ${extra.nota}` : ''}`, autor: usuario.email });
  return uno(db, `${SQL_PIPELINE} WHERE c.id = ?`, id);
}

async function registrarActividad(db, d) {
  await db.prepare(`INSERT INTO actividades (empresa_id, contacto_id, mensaje_id, tipo, detalle, autor) VALUES (?,?,?,?,?,?)`)
    .bind(d.empresa_id ?? null, d.contacto_id ?? null, d.mensaje_id ?? null, d.tipo, d.detalle ?? null, d.autor ?? null).run();
}

// ---------------- API ----------------
async function api(request, env, usuario, url) {
  const db = env.DB;
  const ruta = url.pathname.replace(/^\/api/, '');
  const metodo = request.method;
  let m;

  if (ruta.startsWith('/gmail/') || /^\/mensajes\/\d+\/(aprobar|enviar|cancelar|borrador-gmail)$/.test(ruta)) return gmailApi(request, env, usuario, ruta);
  if (ruta === '/importar/apollo' && metodo === 'POST') return importarApollo(request, env, usuario);
  if (ruta.startsWith('/config')) { const r = await configApi(ruta, metodo, request, env, usuario); if (r) return r; }
  if (ruta === '/yo') return json({ email: usuario.email, dev: !!usuario.dev });
  if (ruta === '/hoy' && metodo === 'GET') return json(await hoy(db));

  // Correos y borradores
  if (ruta === '/mensajes' && metodo === 'GET') {
    const filtros = []; const args = [];
    const qtext = url.searchParams.get('q');
    if (qtext) { filtros.push(`(e.nombre LIKE ?1 OR c.nombre LIKE ?1 OR m.asunto LIKE ?1 OR c.cargo LIKE ?1 OR COALESCE(m.destinatario,c.email) LIKE ?1)`); args.push(`%${qtext}%`); }
    const estado = url.searchParams.get('estado');
    if (estado && ESTADOS_MENSAJE.includes(estado)) { filtros.push(`m.estado = ?${args.length + 1}`); args.push(estado); }
    const ce = url.searchParams.get('correo');
    if (ce === 'con') filtros.push(`COALESCE(m.destinatario,c.email) IS NOT NULL`);
    if (ce === 'sin') filtros.push(`COALESCE(m.destinatario,c.email) IS NULL`);
    if (url.searchParams.get('listos') === '1') filtros.push(`l.mensaje_id IS NOT NULL`);
    const pm = url.searchParams.get('producto'); if (pm && PRODUCTOS.includes(pm)) { filtros.push(`m.producto = ?${args.length + 1}`); args.push(pm); }
    const where = filtros.length ? `WHERE ${filtros.join(' AND ')}` : '';
    return json(await todos(db, `${SQL_MENSAJES} ${where} ORDER BY listo DESC, (correo IS NULL), e.nombre`, ...args));
  }
  if ((m = ruta.match(/^\/mensajes\/(\d+)$/))) {
    const id = Number(m[1]);
    if (metodo === 'GET') return json(await uno(db, `${SQL_MENSAJES} WHERE m.id = ?`, id) || {}, 200);
    if (metodo === 'PATCH') {
      const b = await leerJSON(request); if (!b) return error('JSON inválido');
      const antes = await uno(db, `SELECT * FROM mensajes WHERE id = ?`, id);
      if (!antes) return error('No existe', 404);
      const campos = {};
      for (const k of ['asunto', 'cuerpo', 'destinatario', 'proximo_seguimiento', 'fecha']) if (k in b) campos[k] = b[k] === '' ? null : b[k];
      if ('estado' in b) { if (!ESTADOS_MENSAJE.includes(b.estado)) return error('Estado inválido'); campos.estado = b.estado; }
      if ('positiva' in b) campos.positiva = b.positiva === null ? null : b.positiva ? 1 : 0;
      if ('requiere_revision' in b) campos.requiere_revision = b.requiere_revision ? 1 : 0;
      // Envío manual registrado: fecha y seguimiento a 4 días hábiles aprox.
      if (campos.estado === 'enviado' && antes.estado === 'borrador') {
        campos.fecha ??= new Date().toISOString().slice(0, 19).replace('T', ' ');
        campos.proximo_seguimiento ??= new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10) + ' 09:00:00';
      }
      // Respuestas, rebotes y bajas pasan a revisión y frenan seguimientos
      if (['respuesta_humana', 'respuesta_automatica', 'rebote', 'baja'].includes(campos.estado)) { campos.requiere_revision = 1; campos.proximo_seguimiento = null; }
      const claves = Object.keys(campos);
      if (!claves.length) return error('Nada que actualizar');
      await db.prepare(`UPDATE mensajes SET ${claves.map((k) => `${k} = ?`).join(', ')}, actualizado = datetime('now') WHERE id = ?`).bind(...claves.map((k) => campos[k]), id).run();
      if (campos.estado === 'rebote' && antes.contacto_id) await db.prepare(`UPDATE contactos SET email_estado='rebote', actualizado=datetime('now') WHERE id=?`).bind(antes.contacto_id).run();
      if (campos.estado === 'baja' && antes.contacto_id) await db.prepare(`UPDATE contactos SET baja=1, actualizado=datetime('now') WHERE id=?`).bind(antes.contacto_id).run();
      const pipe = { enviado: 'enviado', respuesta_humana: 'respondio', reunion: 'reunion', rebote: 'rebote', baja: 'baja' }[campos.estado];
      if (pipe && antes.contacto_id) await db.prepare(`UPDATE contactos SET pipeline = ?, ultima_interaccion = datetime('now'), siguiente_fecha = COALESCE(?, siguiente_fecha) WHERE id = ?`).bind(pipe, campos.estado === 'enviado' ? (campos.proximo_seguimiento || '').slice(0, 10) || null : null, antes.contacto_id).run();
      if (campos.estado === 'enviado') await db.prepare(`UPDATE empresas SET etapa='contactado', actualizado=datetime('now') WHERE id=? AND etapa IN ('investigacion','listo')`).bind(antes.empresa_id).run();
      if (campos.estado && campos.estado !== antes.estado) await registrarActividad(db, { empresa_id: antes.empresa_id, contacto_id: antes.contacto_id, mensaje_id: id, tipo: `mensaje_${campos.estado}`, detalle: `«${antes.asunto}»: ${antes.estado} → ${campos.estado}`, autor: usuario.email });
      else await registrarActividad(db, { empresa_id: antes.empresa_id, contacto_id: antes.contacto_id, mensaje_id: id, tipo: 'edicion_borrador', detalle: `Editado: ${claves.join(', ')}`, autor: usuario.email });
      return json(await uno(db, `${SQL_MENSAJES} WHERE m.id = ?`, id));
    }
  }
  if (ruta === '/mensajes' && metodo === 'POST') {
    const b = await leerJSON(request); if (!b?.empresa_id || !b.asunto || !b.cuerpo) return error('Faltan empresa, asunto o cuerpo');
    const r = await db.prepare(`INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, producto) VALUES (?,?,?,?,?,?)`).bind(b.empresa_id, b.contacto_id ?? null, b.destinatario ?? null, b.asunto, b.cuerpo, prodValido(b.producto)).run();
    await registrarActividad(db, { empresa_id: b.empresa_id, contacto_id: b.contacto_id, mensaje_id: r.meta.last_row_id, tipo: 'borrador_nuevo', detalle: b.asunto, autor: usuario.email });
    return json({ id: r.meta.last_row_id }, 201);
  }

  // Cuentas
  if (ruta === '/empresas' && metodo === 'GET') {
    return json(await todos(db, `SELECT e.*, (SELECT COUNT(*) FROM contactos c WHERE c.empresa_id=e.id) AS contactos,
      (SELECT COUNT(*) FROM v_listos l WHERE l.empresa_id=e.id) AS listos,
      (SELECT MAX(fecha) FROM actividades a WHERE a.empresa_id=e.id) AS ultima_interaccion,
      (SELECT GROUP_CONCAT(o.producto || ':' || o.eje) FROM oportunidades o WHERE o.empresa_id=e.id) AS productos
      FROM empresas e ORDER BY CASE e.etapa WHEN 'respondio' THEN 0 WHEN 'reunion' THEN 1 WHEN 'listo' THEN 2 WHEN 'contactado' THEN 3 WHEN 'investigacion' THEN 4 ELSE 5 END, e.nombre`));
  }
  if ((m = ruta.match(/^\/empresas\/(\d+)$/))) {
    const id = Number(m[1]);
    if (metodo === 'GET') {
      const empresa = await uno(db, `SELECT * FROM empresas WHERE id = ?`, id);
      if (!empresa) return error('No existe', 404);
      const [sedes, contactos, mensajes, actividades] = await Promise.all([
        todos(db, `SELECT * FROM sedes WHERE empresa_id = ?`, id),
        todos(db, `SELECT c.*, f.url AS fuente_url, f.descripcion AS fuente, f.consultado AS fuente_fecha, s.nombre AS sede,
                    CASE WHEN EXISTS (SELECT 1 FROM v_listos l WHERE l.contacto_id=c.id) THEN 1 ELSE 0 END AS listo
                   FROM contactos c LEFT JOIN fuentes f ON f.id=c.fuente_id LEFT JOIN sedes s ON s.id=c.sede_id WHERE c.empresa_id = ? ORDER BY c.rol, c.nombre`, id),
        todos(db, `${SQL_MENSAJES} WHERE m.empresa_id = ? ORDER BY m.actualizado DESC`, id),
        todos(db, `SELECT * FROM actividades WHERE empresa_id = ? ORDER BY fecha DESC, id DESC`, id),
      ]);
      const competencia = await todos(db, `SELECT * FROM competencia WHERE hallazgo LIKE ? ORDER BY fecha DESC`, `${empresa.nombre}:%`);
      const oportunidades = await todos(db, `SELECT o.*, (SELECT COUNT(*) FROM contactos c WHERE c.empresa_id = o.empresa_id AND c.producto = o.producto) AS contactos,
        (SELECT COUNT(*) FROM v_listos l WHERE l.empresa_id = o.empresa_id AND l.producto = o.producto) AS listos FROM oportunidades o WHERE o.empresa_id = ? ORDER BY CASE o.producto WHEN 'travex' THEN 0 WHEN 'despensa' THEN 1 ELSE 2 END`, id);
      const hallazgos = await todos(db, `SELECT id, fecha, tipo, producto, titulo, competidor, evidencia, fuente_url FROM hallazgos WHERE empresa_id = ? ORDER BY fecha DESC`, id);
      return json({ empresa, sedes, contactos, mensajes, actividades, competencia, oportunidades, hallazgos });
    }
    if (metodo === 'PATCH') {
      const b = await leerJSON(request); if (!b) return error('JSON inválido');
      const campos = {};
      for (const k of ['siguiente_accion', 'siguiente_fecha', 'notas', 'senal', 'sector']) if (k in b) campos[k] = b[k] || null;
      if ('etapa' in b) { if (!ETAPAS.includes(b.etapa)) return error('Etapa inválida'); campos.etapa = b.etapa; }
      const claves = Object.keys(campos); if (!claves.length) return error('Nada que actualizar');
      await db.prepare(`UPDATE empresas SET ${claves.map((k) => `${k} = ?`).join(', ')}, actualizado = datetime('now') WHERE id = ?`).bind(...claves.map((k) => campos[k]), id).run();
      await registrarActividad(db, { empresa_id: id, tipo: campos.etapa ? 'cambio_etapa' : 'edicion_cuenta', detalle: claves.map((k) => `${k}: ${campos[k] ?? '—'}`).join(' · '), autor: usuario.email });
      return json(await uno(db, `SELECT * FROM empresas WHERE id = ?`, id));
    }
  }
  if ((m = ruta.match(/^\/empresas\/(\d+)\/actividades$/)) && metodo === 'POST') {
    const b = await leerJSON(request); if (!b?.detalle) return error('Falta el detalle');
    await registrarActividad(db, { empresa_id: Number(m[1]), contacto_id: b.contacto_id, tipo: b.tipo || 'nota', detalle: b.detalle, autor: usuario.email });
    return json({ ok: true }, 201);
  }
  if ((m = ruta.match(/^\/contactos\/(\d+)$/)) && metodo === 'PATCH') {
    const b = await leerJSON(request); if (!b) return error('JSON inválido');
    const campos = {};
    if ('pipeline' in b) {
      try { return json(await moverContacto(db, Number(m[1]), b.pipeline, usuario, b)); } catch (e) { return error(e.message); }
    }
    for (const k of ['nombre', 'cargo', 'email', 'relacion_mexico', 'perfil_url', 'siguiente_accion', 'siguiente_fecha', 'notas', 'telefono']) if (k in b) campos[k] = b[k] || null;
    if ('producto' in b) {
      if (!PRODUCTOS.includes(b.producto)) return error('Producto inválido');
      campos.producto = b.producto;
    }
    if ('prioridad' in b) campos.prioridad = Math.max(0, Math.min(100, Number(b.prioridad) || 0));
    if ('email_estado' in b) { if (!ESTADOS_EMAIL.includes(b.email_estado)) return error('Estado de correo inválido'); campos.email_estado = b.email_estado; }
    if ('baja' in b) campos.baja = b.baja ? 1 : 0;
    const claves = Object.keys(campos); if (!claves.length) return error('Nada que actualizar');
    const c = await uno(db, `SELECT empresa_id FROM contactos WHERE id=?`, Number(m[1])); if (!c) return error('No existe', 404);
    await db.prepare(`UPDATE contactos SET ${claves.map((k) => `${k} = ?`).join(', ')}, actualizado = datetime('now') WHERE id = ?`).bind(...claves.map((k) => campos[k]), Number(m[1])).run();
    if (campos.producto) {
      await asegurarOportunidad(db, c.empresa_id, campos.producto);
      await db.prepare(`UPDATE mensajes SET producto = ? WHERE contacto_id = ? AND estado = 'borrador'`).bind(campos.producto, Number(m[1])).run();
    }
    await registrarActividad(db, { empresa_id: c.empresa_id, contacto_id: Number(m[1]), tipo: 'edicion_contacto', detalle: claves.join(', '), autor: usuario.email });
    return json({ ok: true });
  }

  // Oportunidades por producto (venta cruzada)
  if ((m = ruta.match(/^\/empresas\/(\d+)\/oportunidades$/)) && metodo === 'POST') {
    const b = await leerJSON(request); if (!PRODUCTOS.includes(b?.producto)) return error('Producto inválido');
    const id = Number(m[1]); if (!(await uno(db, `SELECT id FROM empresas WHERE id = ?`, id))) return error('No existe', 404);
    const o = await asegurarOportunidad(db, id, b.producto, b);
    await registrarActividad(db, { empresa_id: id, tipo: 'oportunidad', detalle: `Nueva oportunidad: ${b.producto}${b.eje === 'competencia' ? ' (cliente de la competencia)' : ''}`, autor: usuario.email });
    return json(o, 201);
  }
  if ((m = ruta.match(/^\/oportunidades\/(\d+)$/)) && metodo === 'PATCH') {
    const b = await leerJSON(request); if (!b) return error('JSON inválido');
    const o = await uno(db, `SELECT * FROM oportunidades WHERE id = ?`, Number(m[1])); if (!o) return error('No existe', 404);
    const campos = {};
    for (const k of ['siguiente_accion', 'siguiente_fecha', 'notas', 'competidor', 'senal']) if (k in b) campos[k] = b[k] || null;
    if ('etapa' in b) { if (!ETAPAS.includes(b.etapa)) return error('Etapa inválida'); campos.etapa = b.etapa; }
    if ('eje' in b) { if (!EJES.includes(b.eje)) return error('Eje inválido'); campos.eje = b.eje; }
    const claves = Object.keys(campos); if (!claves.length) return error('Nada que actualizar');
    await db.prepare(`UPDATE oportunidades SET ${claves.map((k) => `${k} = ?`).join(', ')}, actualizado = datetime('now') WHERE id = ?`).bind(...claves.map((k) => campos[k]), o.id).run();
    await registrarActividad(db, { empresa_id: o.empresa_id, tipo: 'oportunidad', detalle: `${o.producto}: ${claves.map((k) => `${k} → ${campos[k] ?? '—'}`).join(' · ')}`, autor: usuario.email });
    return json(await uno(db, `SELECT * FROM oportunidades WHERE id = ?`, o.id));
  }

  // Pipeline de contactos
  if (ruta === '/pipeline' && metodo === 'GET') {
    const prod = url.searchParams.get('producto');
    if (prod && PRODUCTOS.includes(prod)) return json(await todos(db, `${SQL_PIPELINE} WHERE c.nombre IS NOT NULL AND c.producto = ? ORDER BY c.prioridad DESC, e.nombre`, prod));
    return json(await todos(db, `${SQL_PIPELINE} WHERE c.nombre IS NOT NULL ORDER BY c.prioridad DESC, e.nombre`));
  }
  if ((m = ruta.match(/^\/contactos\/(\d+)$/)) && metodo === 'GET') {
    const id = Number(m[1]);
    const c = await uno(db, `${SQL_PIPELINE} WHERE c.id = ?`, id);
    if (!c) return error('No existe', 404);
    const det = await uno(db, `SELECT c.notas, c.perfil_url, c.telefono, c.creditos_apollo, f.url AS fuente_url, f.descripcion AS fuente, f.consultado AS fuente_fecha FROM contactos c LEFT JOIN fuentes f ON f.id = c.fuente_id WHERE c.id = ?`, id);
    const mensajes = await todos(db, `${SQL_MENSAJES} WHERE m.contacto_id = ? ORDER BY m.actualizado DESC`, id);
    const actividades = await todos(db, `SELECT * FROM actividades WHERE contacto_id = ? ORDER BY fecha DESC, id DESC`, id);
    return json({ ...c, ...det, mensajes, actividades });
  }
  if ((m = ruta.match(/^\/contactos\/(\d+)\/actividades$/)) && metodo === 'POST') {
    const b = await leerJSON(request); if (!b?.detalle) return error('Falta el detalle');
    const c = await uno(db, `SELECT empresa_id FROM contactos WHERE id = ?`, Number(m[1])); if (!c) return error('No existe', 404);
    await registrarActividad(db, { empresa_id: c.empresa_id, contacto_id: Number(m[1]), tipo: b.tipo || 'nota', detalle: b.detalle, autor: usuario.email });
    await db.prepare(`UPDATE contactos SET ultima_interaccion = datetime('now') WHERE id = ?`).bind(Number(m[1])).run();
    return json({ ok: true }, 201);
  }

  // Hallazgos diarios
  if (ruta === '/hallazgos' && metodo === 'GET') {
    const f = []; const a = [];
    const fecha = url.searchParams.get('fecha'); if (fecha) { f.push(`h.fecha = ?${a.length + 1}`); a.push(fecha); }
    const tipo = url.searchParams.get('tipo'); if (tipo) { f.push(`h.tipo = ?${a.length + 1}`); a.push(tipo); }
    const prodH = url.searchParams.get('producto'); if (prodH && PRODUCTOS.includes(prodH)) { f.push(`h.producto = ?${a.length + 1}`); a.push(prodH); }
    const est = url.searchParams.get('estado'); if (est) { f.push(`h.estado = ?${a.length + 1}`); a.push(est); }
    const qq = url.searchParams.get('q'); if (qq) { f.push(`(h.empresa LIKE ?${a.length + 1} OR h.titulo LIKE ?${a.length + 1} OR h.detalle LIKE ?${a.length + 1} OR h.competidor LIKE ?${a.length + 1})`); a.push(`%${qq}%`); }
    const where = f.length ? `WHERE ${f.join(' AND ')}` : '';
    const filas = await todos(db, `SELECT h.*, (SELECT COUNT(*) FROM contactos c WHERE c.empresa_id = h.empresa_id) AS contactos FROM hallazgos h ${where} ORDER BY h.fecha DESC, h.estado = 'descartado', h.estado = 'convertido', CASE h.evidencia WHEN 'alta' THEN 0 WHEN 'media' THEN 1 WHEN 'historico' THEN 2 ELSE 3 END, h.empresa`, ...a);
    const pf = prodH && PRODUCTOS.includes(prodH) ? prodH : null;
    const dias = await todos(db, `SELECT fecha, SUM(tipo='cliente_nuevo') AS clientes_nuevos, SUM(tipo='competencia') AS competencia, SUM(estado='nuevo') AS sin_revisar FROM hallazgos WHERE (?1 IS NULL OR producto = ?1) GROUP BY fecha ORDER BY fecha DESC LIMIT 30`, pf);
    const competidores = await todos(db, `SELECT competidor, COUNT(*) AS n FROM hallazgos WHERE tipo='competencia' AND (?1 IS NULL OR producto = ?1) GROUP BY competidor ORDER BY n DESC`, pf);
    return json({ filas, dias, competidores });
  }
  if ((m = ruta.match(/^\/hallazgos\/(\d+)$/)) && metodo === 'PATCH') {
    const b = await leerJSON(request); if (!ESTADOS_HALLAZGO.includes(b?.estado)) return error('Estado inválido');
    await db.prepare(`UPDATE hallazgos SET estado = ? WHERE id = ?`).bind(b.estado, Number(m[1])).run();
    return json({ ok: true });
  }
  if ((m = ruta.match(/^\/hallazgos\/(\d+)\/convertir$/)) && metodo === 'POST') {
    const h = await uno(db, `SELECT * FROM hallazgos WHERE id = ?`, Number(m[1])); if (!h) return error('No existe', 404);
    const senal = h.tipo === 'competencia' ? `Usa ${h.competidor}: ${h.titulo}` : h.titulo;
    await db.prepare(`INSERT INTO empresas (nombre, sector, senal, lote, siguiente_accion) VALUES (?,?,?,?,?) ON CONFLICT(nombre) DO UPDATE SET senal = COALESCE(senal, excluded.senal), actualizado = datetime('now')`)
      .bind(h.empresa, h.sector, senal, `Hallazgos ${h.fecha}`, { travex: 'Buscar contacto de Finanzas, Tesorería o T&E', despensa: 'Buscar contacto de RH o Compensaciones', combustible: 'Buscar gerente de Flotilla, Operaciones o Compras' }[h.producto] || 'Buscar contacto').run();
    const e = await uno(db, `SELECT id FROM empresas WHERE nombre = ?`, h.empresa);
    await db.prepare(`UPDATE hallazgos SET estado = 'convertido', empresa_id = ? WHERE id = ?`).bind(e.id, h.id).run();
    await asegurarOportunidad(db, e.id, h.producto, { eje: h.tipo === 'competencia' ? 'competencia' : 'nuevo', competidor: h.competidor, senal });
    await registrarActividad(db, { empresa_id: e.id, tipo: 'hallazgo', detalle: `Cuenta creada desde hallazgo: ${senal}${h.fuente_url ? ` (${h.fuente_url})` : ''}`, autor: usuario.email });
    return json({ empresa_id: e.id });
  }

  // Búsqueda global
  if (ruta === '/buscar' && metodo === 'GET') {
    const t = `%${url.searchParams.get('q') || ''}%`;
    if (t.length < 4) return json({ empresas: [], contactos: [], mensajes: [], hallazgos: [] });
    const [empresas, contactos, mensajes, hallazgos] = await Promise.all([
      todos(db, `SELECT id, nombre, sector, etapa FROM empresas WHERE nombre LIKE ?1 OR sector LIKE ?1 OR senal LIKE ?1 LIMIT 8`, t),
      todos(db, `SELECT c.id, c.nombre, c.cargo, c.email, c.pipeline, c.producto, e.nombre AS empresa FROM contactos c JOIN empresas e ON e.id = c.empresa_id WHERE c.nombre LIKE ?1 OR c.cargo LIKE ?1 OR c.email LIKE ?1 LIMIT 8`, t),
      todos(db, `SELECT m.id, m.asunto, e.nombre AS empresa FROM mensajes m JOIN empresas e ON e.id = m.empresa_id WHERE m.asunto LIKE ?1 OR m.cuerpo LIKE ?1 LIMIT 6`, t),
      todos(db, `SELECT id, empresa, titulo, tipo, fecha FROM hallazgos WHERE empresa LIKE ?1 OR titulo LIKE ?1 OR detalle LIKE ?1 OR competidor LIKE ?1 LIMIT 6`, t),
    ]);
    return json({ empresas, contactos, mensajes, hallazgos });
  }

  // Panel
  if (ruta === '/panel' && metodo === 'GET') return json(await panel(db));
  if ((m = ruta.match(/^\/panel\/([a-z_]+)$/)) && METRICAS[m[1]]) {
    const met = METRICAS[m[1]];
    return json({ titulo: met.titulo, unidad: met.unidad, filas: await todos(db, met.sql) });
  }

  // Análisis: KPIs de calidad de contactos por campaña
  if (ruta === '/analisis' && metodo === 'GET') return json(await analisis(db));

  // Agentes e integraciones
  if (ruta === '/agentes' && metodo === 'GET') {
    const ejecuciones = await todos(db, `SELECT id, agente, inicio, fin, estado, modo, resultados, resumen, incidencias FROM ejecuciones ORDER BY inicio DESC LIMIT 60`);
    const ajustes = Object.fromEntries((await todos(db, `SELECT clave, valor FROM ajustes`)).map((r) => [r.clave, r.valor]));
    const competencia = await todos(db, `SELECT * FROM competencia ORDER BY fecha DESC, relevancia LIMIT 100`);
    return json({ ejecuciones, ajustes, competencia, apollo_api_configurada: !!env.APOLLO_API_KEY, ingesta_configurada: !!env.INGEST_TOKEN });
  }

  // Respaldo completo (JSON UTF-8)
  if (ruta === '/exportar' && metodo === 'GET') {
    const tablas = ['empresas', 'sedes', 'fuentes', 'contactos', 'mensajes', 'actividades', 'ejecuciones', 'competencia', 'ajustes', 'hallazgos', 'eventos_correo', 'oportunidades', 'campanas', 'plantillas', 'plantillas_versiones', 'agentes'];
    const out = { exportado: new Date().toISOString(), tablas: {} };
    for (const t of tablas) out.tablas[t] = await todos(db, `SELECT * FROM ${t}`);
    return new Response(JSON.stringify(out, null, 1), { headers: { ...JSON_HDR, ...SEGURIDAD, 'content-disposition': `attachment; filename="travex-respaldo-${out.exportado.slice(0, 10)}.json"` } });
  }
  return error('Ruta no encontrada', 404);
}

// Ingesta de los agentes programados (prospección diaria y radar). Idempotente por empresa+correo.
async function ingesta(request, env) {
  const db = env.DB;
  const b = await leerJSON(request);
  if (!b?.agente) return error('Falta agente');
  const incidencias = [];
  let n = 0; let duplicados = 0; let hNuevos = 0;
  for (const p of b.prospectos || []) {
    if (!p.empresa) { incidencias.push('Prospecto sin empresa'); continue; }
    for (const [k, v] of Object.entries(p)) if (textoSospechoso(v)) incidencias.push(`Texto sospechoso en ${k}: ${String(v).slice(0, 40)}`);
    await db.prepare(`INSERT INTO empresas (nombre, sector, senal, lote, siguiente_accion) VALUES (?,?,?,?,?) ON CONFLICT(nombre) DO UPDATE SET senal = COALESCE(excluded.senal, senal), actualizado = datetime('now')`)
      .bind(p.empresa, p.sector ?? null, p.senal ?? null, p.lote ?? `Agente ${b.agente}`, p.siguiente_accion ?? null).run();
    const e = await uno(db, `SELECT id FROM empresas WHERE nombre = ?`, p.empresa);
    const prodP = p.producto ?? b.producto;
    if (prodP && !PRODUCTOS.includes(prodP)) incidencias.push(`Producto desconocido «${prodP}» en ${p.empresa}; se usó travex`);
    const producto = prodValido(prodP);
    await asegurarOportunidad(db, e.id, producto, { eje: p.eje, competidor: p.competidor, senal: p.senal, siguiente_accion: p.siguiente_accion });
    let fuenteId = null;
    if (p.fuente_url || p.fuente) {
      const desc = p.fuente ?? 'Fuente del agente';
      const previa = await uno(db, `SELECT id FROM fuentes WHERE COALESCE(url, '') = ? AND descripcion = ?`, p.fuente_url ?? '', desc);
      if (previa) fuenteId = previa.id;
      else {
        const f = await db.prepare(`INSERT INTO fuentes (url, descripcion, tipo, consultado) VALUES (?,?,?,?)`).bind(p.fuente_url ?? null, desc, p.fuente_tipo ?? 'otro', p.consultado ?? new Date().toISOString().slice(0, 10)).run();
        fuenteId = f.meta.last_row_id;
      }
    }
    let nuevo = false;
    let contactoId = null;
    if (p.persona) {
      const previo = p.email ? await uno(db, `SELECT id FROM contactos WHERE lower(email) = lower(?)`, p.email) : await uno(db, `SELECT id FROM contactos WHERE empresa_id = ? AND nombre = ?`, e.id, p.persona);
      if (previo) contactoId = previo.id;
      else {
        const estado = ESTADOS_EMAIL.includes(p.email_estado) ? p.email_estado : p.email ? 'sin_verificar' : 'sin_correo';
        const c = await db.prepare(`INSERT INTO contactos (empresa_id, nombre, cargo, area, relacion_mexico, email, email_estado, perfil_url, fuente_id, rol, siguiente_accion, pipeline, producto) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
          .bind(e.id, p.persona, p.cargo ?? null, p.area ?? null, p.relacion_mexico ?? null, p.email ?? null, estado, p.perfil_url ?? null, fuenteId, p.rol ?? 'principal', p.siguiente_accion ?? null, ['apollo_verificado', 'publicado_empresa'].includes(estado) ? 'por_contactar' : 'investigar', producto).run();
        contactoId = c.meta.last_row_id; n++; nuevo = true;
      }
    }
    if (p.asunto && p.cuerpo) {
      const ya = await uno(db, `SELECT id FROM mensajes WHERE empresa_id = ? AND asunto = ?`, e.id, p.asunto);
      if (!ya) { await db.prepare(`INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, producto) VALUES (?,?,?,?,?,?)`).bind(e.id, contactoId, p.email ?? null, p.asunto, p.cuerpo, producto).run(); nuevo = true; }
    }
    if (nuevo) await registrarActividad(db, { empresa_id: e.id, contacto_id: contactoId, tipo: 'agente', detalle: `${b.agente}: ${p.senal || p.siguiente_accion || 'registro'}`, autor: b.agente });
    else duplicados++;
  }
  // Un hallazgo (cliente nuevo o de la competencia) para el tablero diario. Devuelve true si es nuevo.
  const guardarHallazgo = async (h) => {
    const e = await uno(db, `SELECT id FROM empresas WHERE nombre = ?`, h.empresa);
    const prodH = h.producto ?? b.producto;
    if (prodH && !PRODUCTOS.includes(prodH)) incidencias.push(`Producto desconocido «${prodH}» en hallazgo ${h.empresa}; se usó travex`);
    const fechaH = h.fecha ?? new Date().toISOString().slice(0, 10);
    // Idempotente: el mismo hallazgo (día, tipo, empresa, título, producto) no se duplica
    if (await uno(db, `SELECT id FROM hallazgos WHERE fecha = ? AND tipo = ? AND empresa = ? AND titulo = ? AND producto = ?`, fechaH, h.tipo, h.empresa, h.titulo, prodValido(prodH))) return false;
    await db.prepare(`INSERT INTO hallazgos (fecha, tipo, empresa, empresa_id, titulo, detalle, sector, competidor, evidencia, fuente_url, fuente, agente, producto) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(fechaH, h.tipo, h.empresa, e?.id ?? null, h.titulo, h.detalle ?? null, h.sector ?? null, h.competidor ?? null, EVIDENCIAS.includes(h.evidencia) ? h.evidencia : null, h.fuente_url ?? null, h.fuente ?? null, b.agente, prodValido(prodH)).run();
    if (e) await asegurarOportunidad(db, e.id, prodH, { eje: h.tipo === 'competencia' ? 'competencia' : 'nuevo', competidor: h.competidor });
    return true;
  };
  for (const h of b.hallazgos || []) {
    if (!h.empresa || !h.titulo || !['cliente_nuevo', 'competencia'].includes(h.tipo)) { incidencias.push('Hallazgo incompleto'); continue; }
    if (await guardarHallazgo(h)) hNuevos++; else duplicados++;
  }
  // Radar de competencia: va a la lista del radar (tabla competencia) y también al tablero de hallazgos.
  // Campos: competidor, hallazgo («Empresa: detalle…»), url, fecha, relevancia, producto; opcionales empresa, titulo, sector, evidencia, fuente.
  let cNuevos = 0;
  for (const h of b.competencia || []) {
    if (!h.competidor || !h.hallazgo) { incidencias.push('Competencia sin competidor o hallazgo'); continue; }
    const fecha = h.fecha ?? new Date().toISOString().slice(0, 10);
    let nuevo = false;
    if (!await uno(db, `SELECT id FROM competencia WHERE competidor = ? AND hallazgo = ?`, h.competidor, h.hallazgo)) {
      await db.prepare(`INSERT INTO competencia (competidor, hallazgo, url, fecha, relevancia) VALUES (?,?,?,?,?)`).bind(h.competidor, h.hallazgo, h.url ?? h.fuente_url ?? null, fecha, h.relevancia ?? null).run();
      cNuevos++; nuevo = true;
    }
    const dosPuntos = h.hallazgo.indexOf(':');
    const empresa = (h.empresa || (dosPuntos > 0 && dosPuntos <= 80 ? h.hallazgo.slice(0, dosPuntos) : '')).trim();
    if (!empresa) { incidencias.push(`Competencia sin empresa (${h.competidor}); agrega «empresa» o escribe «Empresa: …»`); if (!nuevo) duplicados++; continue; }
    const resto = dosPuntos > 0 ? h.hallazgo.slice(dosPuntos + 1).trim() : h.hallazgo;
    const ev = h.evidencia ?? (/hist[oó]ric/i.test(h.hallazgo) ? 'historico' : /evidencia alta/i.test(h.hallazgo) ? 'alta' : /evidencia media/i.test(h.hallazgo) ? 'media' : /indicio/i.test(h.hallazgo) ? 'indicio' : null);
    const titulo = h.titulo ?? `Usa ${h.competidor}: ${resto.split(/(?<=\.)\s/)[0].replace(/\.$/, '').slice(0, 140)}`;
    const hn = await guardarHallazgo({ tipo: 'competencia', empresa, titulo, detalle: h.detalle ?? resto, sector: h.sector, competidor: h.competidor, evidencia: ev, fuente_url: h.url ?? h.fuente_url, fuente: h.fuente, fecha, producto: h.producto });
    if (hn) { hNuevos++; nuevo = true; }
    if (!nuevo) duplicados++;
  }
  await db.prepare(`INSERT INTO ejecuciones (agente, inicio, fin, estado, modo, resultados, resumen, incidencias, payload) VALUES (?,?,datetime('now'),?,?,?,?,?,?)`)
    .bind(b.agente, b.inicio ?? new Date().toISOString(), incidencias.length ? 'parcial' : (b.estado ?? 'ok'), 'plataforma', n + hNuevos, b.resumen ?? null, [...(b.incidencias || []), ...incidencias].join('\n') || null, JSON.stringify(b).slice(0, 100000)).run();
  return json({ ok: true, contactos_nuevos: n, hallazgos_nuevos: hNuevos, competencia_nuevos: cNuevos, duplicados, incidencias });
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(gmailCron(env));
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/ingesta' && (request.method === 'POST' || request.method === 'GET')) {
      if (!autenticarAgente(request, env)) return error('No autorizado', 401);
      if (request.method === 'GET') return url.searchParams.has('config') ? configAgentes(url, env) : error('Usa ?config=<clave del agente> o ?config=pendientes');
      return ingesta(request, env);
    }
    const usuario = await autenticar(request, env);
    if (!usuario) return new Response('Acceso restringido.', { status: 403, headers: { 'content-type': 'text/plain; charset=utf-8', ...SEGURIDAD } });
    if (url.pathname.startsWith('/api/')) {
      try { return await api(request, env, usuario, url); } catch (e) { return error(`Error interno: ${e.message}`, 500); }
    }
    const r = await env.ASSETS.fetch(request);
    const h = new Headers(r.headers);
    for (const [k, v] of Object.entries(SEGURIDAD)) h.set(k, v);
    if ((h.get('content-type') || '').startsWith('text/')) h.set('content-type', h.get('content-type').replace(/;.*$/, '') + '; charset=utf-8');
    return new Response(r.body, { status: r.status, headers: h });
  },
};
