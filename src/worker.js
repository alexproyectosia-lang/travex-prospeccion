// Travex · Worker principal: autenticación, API y archivos estáticos.
import { autenticar, autenticarAgente } from './auth.js';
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
  return { listos, respuestas, vencidos, revision, decisiones, agentes: ultima };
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
      if (campos.estado === 'enviado') await db.prepare(`UPDATE empresas SET etapa='contactado', actualizado=datetime('now') WHERE id=? AND etapa IN ('investigacion','listo')`).bind(antes.empresa_id).run();
      if (campos.estado && campos.estado !== antes.estado) await registrarActividad(db, { empresa_id: antes.empresa_id, contacto_id: antes.contacto_id, mensaje_id: id, tipo: `mensaje_${campos.estado}`, detalle: `«${antes.asunto}»: ${antes.estado} → ${campos.estado}`, autor: usuario.email });
      else await registrarActividad(db, { empresa_id: antes.empresa_id, contacto_id: antes.contacto_id, mensaje_id: id, tipo: 'edicion_borrador', detalle: `Editado: ${claves.join(', ')}`, autor: usuario.email });
      return json(await uno(db, `${SQL_MENSAJES} WHERE m.id = ?`, id));
    }
  }
  if (ruta === '/mensajes' && metodo === 'POST') {
    const b = await leerJSON(request); if (!b?.empresa_id || !b.asunto || !b.cuerpo) return error('Faltan empresa, asunto o cuerpo');
    const r = await db.prepare(`INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo) VALUES (?,?,?,?,?)`).bind(b.empresa_id, b.contacto_id ?? null, b.destinatario ?? null, b.asunto, b.cuerpo).run();
    await registrarActividad(db, { empresa_id: b.empresa_id, contacto_id: b.contacto_id, mensaje_id: r.meta.last_row_id, tipo: 'borrador_nuevo', detalle: b.asunto, autor: usuario.email });
    return json({ id: r.meta.last_row_id }, 201);
  }

  // Cuentas
  if (ruta === '/empresas' && metodo === 'GET') {
    return json(await todos(db, `SELECT e.*, (SELECT COUNT(*) FROM contactos c WHERE c.empresa_id=e.id) AS contactos,
      (SELECT COUNT(*) FROM v_listos l WHERE l.empresa_id=e.id) AS listos,
      (SELECT MAX(fecha) FROM actividades a WHERE a.empresa_id=e.id) AS ultima_interaccion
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
      return json({ empresa, sedes, contactos, mensajes, actividades, competencia });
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
    for (const k of ['nombre', 'cargo', 'email', 'relacion_mexico', 'perfil_url', 'siguiente_accion', 'notas', 'telefono']) if (k in b) campos[k] = b[k] || null;
    if ('email_estado' in b) { if (!ESTADOS_EMAIL.includes(b.email_estado)) return error('Estado de correo inválido'); campos.email_estado = b.email_estado; }
    if ('baja' in b) campos.baja = b.baja ? 1 : 0;
    const claves = Object.keys(campos); if (!claves.length) return error('Nada que actualizar');
    const c = await uno(db, `SELECT empresa_id FROM contactos WHERE id=?`, Number(m[1])); if (!c) return error('No existe', 404);
    await db.prepare(`UPDATE contactos SET ${claves.map((k) => `${k} = ?`).join(', ')}, actualizado = datetime('now') WHERE id = ?`).bind(...claves.map((k) => campos[k]), Number(m[1])).run();
    await registrarActividad(db, { empresa_id: c.empresa_id, contacto_id: Number(m[1]), tipo: 'edicion_contacto', detalle: claves.join(', '), autor: usuario.email });
    return json({ ok: true });
  }

  // Panel
  if (ruta === '/panel' && metodo === 'GET') return json(await panel(db));
  if ((m = ruta.match(/^\/panel\/([a-z_]+)$/)) && METRICAS[m[1]]) {
    const met = METRICAS[m[1]];
    return json({ titulo: met.titulo, unidad: met.unidad, filas: await todos(db, met.sql) });
  }

  // Agentes e integraciones
  if (ruta === '/agentes' && metodo === 'GET') {
    const ejecuciones = await todos(db, `SELECT id, agente, inicio, fin, estado, modo, resultados, resumen, incidencias FROM ejecuciones ORDER BY inicio DESC LIMIT 60`);
    const ajustes = Object.fromEntries((await todos(db, `SELECT clave, valor FROM ajustes`)).map((r) => [r.clave, r.valor]));
    const competencia = await todos(db, `SELECT * FROM competencia ORDER BY fecha DESC, relevancia LIMIT 100`);
    return json({ ejecuciones, ajustes, competencia, apollo_api_configurada: !!env.APOLLO_API_KEY, ingesta_configurada: !!env.INGEST_TOKEN });
  }

  // Respaldo completo (JSON UTF-8)
  if (ruta === '/exportar' && metodo === 'GET') {
    const tablas = ['empresas', 'sedes', 'fuentes', 'contactos', 'mensajes', 'actividades', 'ejecuciones', 'competencia', 'ajustes'];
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
  let n = 0;
  for (const p of b.prospectos || []) {
    if (!p.empresa) { incidencias.push('Prospecto sin empresa'); continue; }
    for (const [k, v] of Object.entries(p)) if (textoSospechoso(v)) incidencias.push(`Texto sospechoso en ${k}: ${String(v).slice(0, 40)}`);
    await db.prepare(`INSERT INTO empresas (nombre, sector, senal, lote, siguiente_accion) VALUES (?,?,?,?,?) ON CONFLICT(nombre) DO UPDATE SET senal = COALESCE(excluded.senal, senal), actualizado = datetime('now')`)
      .bind(p.empresa, p.sector ?? null, p.senal ?? null, p.lote ?? `Agente ${b.agente}`, p.siguiente_accion ?? null).run();
    const e = await uno(db, `SELECT id FROM empresas WHERE nombre = ?`, p.empresa);
    let fuenteId = null;
    if (p.fuente_url || p.fuente) {
      const f = await db.prepare(`INSERT INTO fuentes (url, descripcion, tipo, consultado) VALUES (?,?,?,?)`).bind(p.fuente_url ?? null, p.fuente ?? 'Fuente del agente', p.fuente_tipo ?? 'otro', p.consultado ?? new Date().toISOString().slice(0, 10)).run();
      fuenteId = f.meta.last_row_id;
    }
    let contactoId = null;
    if (p.persona) {
      const previo = p.email ? await uno(db, `SELECT id FROM contactos WHERE lower(email) = lower(?)`, p.email) : await uno(db, `SELECT id FROM contactos WHERE empresa_id = ? AND nombre = ?`, e.id, p.persona);
      if (previo) contactoId = previo.id;
      else {
        const estado = ESTADOS_EMAIL.includes(p.email_estado) ? p.email_estado : p.email ? 'sin_verificar' : 'sin_correo';
        const c = await db.prepare(`INSERT INTO contactos (empresa_id, nombre, cargo, area, relacion_mexico, email, email_estado, perfil_url, fuente_id, rol, siguiente_accion) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
          .bind(e.id, p.persona, p.cargo ?? null, p.area ?? null, p.relacion_mexico ?? null, p.email ?? null, estado, p.perfil_url ?? null, fuenteId, p.rol ?? 'principal', p.siguiente_accion ?? null).run();
        contactoId = c.meta.last_row_id; n++;
      }
    }
    if (p.asunto && p.cuerpo) {
      const ya = await uno(db, `SELECT id FROM mensajes WHERE empresa_id = ? AND asunto = ?`, e.id, p.asunto);
      if (!ya) await db.prepare(`INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo) VALUES (?,?,?,?,?)`).bind(e.id, contactoId, p.email ?? null, p.asunto, p.cuerpo).run();
    }
    await registrarActividad(db, { empresa_id: e.id, contacto_id: contactoId, tipo: 'agente', detalle: `${b.agente}: ${p.senal || p.siguiente_accion || 'registro'}`, autor: b.agente });
  }
  for (const h of b.competencia || []) {
    if (!h.competidor || !h.hallazgo) continue;
    await db.prepare(`INSERT INTO competencia (competidor, hallazgo, url, fecha, relevancia) VALUES (?,?,?,?,?)`).bind(h.competidor, h.hallazgo, h.url ?? null, h.fecha ?? new Date().toISOString().slice(0, 10), h.relevancia ?? null).run();
  }
  await db.prepare(`INSERT INTO ejecuciones (agente, inicio, fin, estado, modo, resultados, resumen, incidencias, payload) VALUES (?,?,datetime('now'),?,?,?,?,?,?)`)
    .bind(b.agente, b.inicio ?? new Date().toISOString(), incidencias.length ? 'parcial' : (b.estado ?? 'ok'), 'plataforma', n + (b.competencia?.length || 0), b.resumen ?? null, [...(b.incidencias || []), ...incidencias].join('\n') || null, JSON.stringify(b).slice(0, 100000)).run();
  return json({ ok: true, contactos_nuevos: n, incidencias });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/ingesta' && request.method === 'POST') {
      if (!autenticarAgente(request, env)) return error('No autorizado', 401);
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
