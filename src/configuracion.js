// Menú Configuración: campañas, plantillas (con versiones), agentes y la IA que ayuda a editarlos.
// También entrega a los agentes programados su configuración (GET /api/ingesta?config=clave, con INGEST_TOKEN).
import { iaConfigurada, MODELO_IA, reescribirCorreo, redactarAgente } from './ia.js';

const JSON_HDR = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: JSON_HDR });
const error = (msg, status = 400) => json({ error: msg }, status);
const PRODUCTOS = ['travex', 'despensa', 'combustible'];
const PASOS = [0, 3, 7, 14];
const TIPOS = ['prospeccion', 'radar', 'seguimiento'];
const DIAS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'];
// Precio de lista de Claude Opus 5.5 (USD por millón de tokens) para estimar el gasto mostrado.
const PRECIO = { entrada: 4, salida: 20 };

const todos = async (db, sql, ...a) => (await db.prepare(sql).bind(...a).all()).results;
const uno = (db, sql, ...a) => db.prepare(sql).bind(...a).first();
const txt = (v, max = 8000) => (v == null ? null : String(v).trim().slice(0, max) || null);
async function leer(request) { try { return await request.json(); } catch { return null; } }
const diasValidos = (d) => {
  const l = String(d || '').split(',').map((x) => x.trim().toLowerCase()).filter((x) => DIAS.includes(x));
  return l.length ? [...new Set(l)].sort((a, b) => DIAS.indexOf(a) - DIAS.indexOf(b)).join(',') : null;
};
const horaValida = (h) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(h || '')) ? h : null);

async function uso(db) {
  const r = await uno(db, `SELECT COUNT(*) AS llamadas, COALESCE(SUM(entrada),0) AS entrada, COALESCE(SUM(salida),0) AS salida FROM ia_uso WHERE fecha >= date('now','start of month')`);
  return { ...r, costo_usd: Math.round(((r.entrada * PRECIO.entrada + r.salida * PRECIO.salida) / 1e6) * 100) / 100 };
}

const respuestaIA = async (fn) => {
  try { return json({ ok: true, propuesta: await fn() }); } catch (e) { return error(e.message, e.status || 500); }
};

export async function configApi(ruta, metodo, request, env, usuario) {
  const db = env.DB;
  let m;
  if (ruta === '/config' && metodo === 'GET') {
    const [campanas, plantillas, agentes] = await Promise.all([
      todos(db, `SELECT * FROM campanas ORDER BY CASE producto WHEN 'travex' THEN 1 WHEN 'despensa' THEN 2 ELSE 3 END`),
      todos(db, `SELECT * FROM plantillas ORDER BY producto, eje DESC, paso`),
      todos(db, `SELECT a.*, (SELECT MAX(inicio) FROM ejecuciones e WHERE e.agente = a.clave) AS ultima_corrida FROM agentes a ORDER BY a.activo DESC, a.hora`),
    ]);
    return json({ ia_configurada: iaConfigurada(env), modelo: env.MODELO_IA || MODELO_IA, campanas, plantillas, agentes, uso: await uso(db) });
  }
  // --- Campañas ---
  if ((m = ruta.match(/^\/config\/campanas\/([a-z]+)$/)) && metodo === 'PUT') {
    if (!PRODUCTOS.includes(m[1])) return error('Campaña desconocida', 404);
    const b = await leer(request); if (!b) return error('JSON inválido');
    const a = await uno(db, `SELECT * FROM campanas WHERE producto = ?`, m[1]); if (!a) return error('Campaña desconocida', 404);
    const v = (k, max) => (b[k] === undefined ? a[k] : txt(b[k], max));
    await db.prepare(`UPDATE campanas SET nombre = ?, publico = ?, mensaje_clave = ?, permitido = ?, prohibido = ?, estilo = ?, firma = ?, activa = ?, actualizado = datetime('now') WHERE producto = ?`)
      .bind(v('nombre', 120) || a.nombre, v('publico'), v('mensaje_clave'), v('permitido'), v('prohibido'), v('estilo'), v('firma', 500), b.activa === undefined ? a.activa : (b.activa ? 1 : 0), m[1]).run();
    return json({ ok: true, campana: await uno(db, `SELECT * FROM campanas WHERE producto = ?`, m[1]) });
  }
  // --- Plantillas ---
  if (ruta === '/config/plantillas' && metodo === 'POST') {
    const b = await leer(request); if (!b) return error('JSON inválido');
    const paso = Number(b.paso ?? 0);
    if (!PRODUCTOS.includes(b.producto) || !PASOS.includes(paso) || !['nuevo', 'competencia'].includes(b.eje || 'nuevo')) return error('Campaña, paso o eje inválido');
    if (!txt(b.asunto) || !txt(b.cuerpo)) return error('Faltan asunto o cuerpo');
    if (await uno(db, `SELECT id FROM plantillas WHERE producto = ? AND paso = ? AND eje = ?`, b.producto, paso, b.eje || 'nuevo')) return error('Ya existe una plantilla para esa campaña, paso y eje', 409);
    const r = await db.prepare(`INSERT INTO plantillas (producto, paso, eje, nombre, asunto, cuerpo) VALUES (?,?,?,?,?,?)`)
      .bind(b.producto, paso, b.eje || 'nuevo', txt(b.nombre, 120) || (paso ? `Seguimiento día ${paso}` : 'Primer correo'), txt(b.asunto, 300), txt(b.cuerpo)).run();
    const id = r.meta.last_row_id;
    await db.prepare(`INSERT INTO plantillas_versiones (plantilla_id, version, asunto, cuerpo, nota, autor) VALUES (?,1,?,?,?,?)`).bind(id, txt(b.asunto, 300), txt(b.cuerpo), 'Creada', usuario.email).run();
    return json({ ok: true, plantilla: await uno(db, `SELECT * FROM plantillas WHERE id = ?`, id) }, 201);
  }
  if ((m = ruta.match(/^\/config\/plantillas\/(\d+)$/)) && metodo === 'PUT') {
    const id = Number(m[1]); const p = await uno(db, `SELECT * FROM plantillas WHERE id = ?`, id); if (!p) return error('Plantilla no encontrada', 404);
    const b = await leer(request); if (!b) return error('JSON inválido');
    const asunto = txt(b.asunto, 300) ?? p.asunto; const cuerpo = txt(b.cuerpo) ?? p.cuerpo;
    const activa = b.activa === undefined ? p.activa : (b.activa ? 1 : 0);
    const cambioTexto = asunto !== p.asunto || cuerpo !== p.cuerpo;
    const version = cambioTexto ? p.version + 1 : p.version;
    await db.prepare(`UPDATE plantillas SET nombre = COALESCE(?, nombre), asunto = ?, cuerpo = ?, activa = ?, version = ?, actualizado = datetime('now') WHERE id = ?`).bind(txt(b.nombre, 120), asunto, cuerpo, activa, version, id).run();
    if (cambioTexto) await db.prepare(`INSERT INTO plantillas_versiones (plantilla_id, version, asunto, cuerpo, nota, autor) VALUES (?,?,?,?,?,?)`).bind(id, version, asunto, cuerpo, txt(b.nota, 500), usuario.email).run();
    return json({ ok: true, plantilla: await uno(db, `SELECT * FROM plantillas WHERE id = ?`, id) });
  }
  if ((m = ruta.match(/^\/config\/plantillas\/(\d+)\/versiones$/)) && metodo === 'GET') {
    return json(await todos(db, `SELECT * FROM plantillas_versiones WHERE plantilla_id = ? ORDER BY version DESC`, Number(m[1])));
  }
  if ((m = ruta.match(/^\/config\/plantillas\/(\d+)\/restaurar$/)) && metodo === 'POST') {
    const id = Number(m[1]); const b = await leer(request);
    const v = await uno(db, `SELECT * FROM plantillas_versiones WHERE plantilla_id = ? AND version = ?`, id, Number(b?.version));
    const p = await uno(db, `SELECT * FROM plantillas WHERE id = ?`, id);
    if (!v || !p) return error('Versión no encontrada', 404);
    const version = p.version + 1;
    await db.prepare(`UPDATE plantillas SET asunto = ?, cuerpo = ?, version = ?, actualizado = datetime('now') WHERE id = ?`).bind(v.asunto, v.cuerpo, version, id).run();
    await db.prepare(`INSERT INTO plantillas_versiones (plantilla_id, version, asunto, cuerpo, nota, autor) VALUES (?,?,?,?,?,?)`).bind(id, version, v.asunto, v.cuerpo, `Restaurada la versión ${v.version}`, usuario.email).run();
    return json({ ok: true, plantilla: await uno(db, `SELECT * FROM plantillas WHERE id = ?`, id) });
  }
  if ((m = ruta.match(/^\/config\/plantillas\/(\d+)\/reescribir$/)) && metodo === 'POST') {
    const p = await uno(db, `SELECT * FROM plantillas WHERE id = ?`, Number(m[1])); if (!p) return error('Plantilla no encontrada', 404);
    const b = await leer(request);
    const campana = await uno(db, `SELECT * FROM campanas WHERE producto = ?`, p.producto);
    return respuestaIA(() => reescribirCorreo(env, db, {
      campana, asunto: txt(b?.asunto, 300) ?? p.asunto, cuerpo: txt(b?.cuerpo) ?? p.cuerpo, instruccion: txt(b?.instruccion, 2000),
      contexto: `Es una plantilla (${p.paso ? `seguimiento del día ${p.paso}` : 'primer correo'}, eje ${p.eje}). Debe servir para muchas empresas: usa marcadores entre llaves.`,
      referencia: `plantilla:${p.id}`,
    }));
  }
  // --- Reescribir un borrador concreto (no lo guarda: la pantalla muestra la propuesta) ---
  if ((m = ruta.match(/^\/mensajes\/(\d+)\/reescribir$/)) && metodo === 'POST') {
    const msg = await uno(db, `SELECT m.*, e.nombre AS empresa, e.sector, e.senal, c.nombre AS persona, c.cargo FROM mensajes m JOIN empresas e ON e.id = m.empresa_id LEFT JOIN contactos c ON c.id = m.contacto_id WHERE m.id = ?`, Number(m[1]));
    if (!msg) return error('Correo no encontrado', 404);
    if (msg.estado !== 'borrador' || ['enviando', 'enviado'].includes(msg.envio_estado)) return error('Solo se pueden reescribir borradores sin enviar', 409);
    const b = await leer(request);
    const campana = await uno(db, `SELECT * FROM campanas WHERE producto = ?`, msg.producto || 'travex');
    return respuestaIA(() => reescribirCorreo(env, db, {
      campana, asunto: txt(b?.asunto, 300) ?? msg.asunto, cuerpo: txt(b?.cuerpo) ?? msg.cuerpo, instruccion: txt(b?.instruccion, 2000),
      contexto: `Empresa: ${msg.empresa}${msg.sector ? ` (${msg.sector})` : ''}\nPersona: ${msg.persona || '—'}${msg.cargo ? `, ${msg.cargo}` : ''}\nSeñal registrada: ${msg.senal || '—'}\nEs un correo ya personalizado: no uses marcadores, salvo que falte un dato.`,
      referencia: `mensaje:${msg.id}`,
    }));
  }
  // --- Agentes ---
  if (ruta === '/config/agentes/redactar' && metodo === 'POST') {
    const b = await leer(request); if (!txt(b?.descripcion)) return error('Describe qué quieres que haga el agente');
    const actual = b.id ? await uno(db, `SELECT * FROM agentes WHERE id = ?`, Number(b.id)) : null;
    const campana = await uno(db, `SELECT * FROM campanas WHERE producto = ?`, PRODUCTOS.includes(b.producto) ? b.producto : actual?.producto || 'travex');
    return respuestaIA(() => redactarAgente(env, db, { campana, descripcion: txt(b.descripcion, 3000), actual, referencia: `agente:${b.id || 'nuevo'}` }));
  }
  if (ruta === '/config/agentes' && metodo === 'POST') {
    const b = await leer(request); if (!b) return error('JSON inválido');
    const nombre = txt(b.nombre, 120); if (!nombre) return error('Falta el nombre');
    const base = (txt(b.clave, 60) || nombre).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 50) || 'agente';
    let clave = base; for (let i = 2; await uno(db, `SELECT id FROM agentes WHERE clave = ?`, clave); i++) clave = `${base}_${i}`;
    const r = await db.prepare(`INSERT INTO agentes (clave, nombre, producto, tipo, dias, hora, busca, instrucciones, max_contactos, activo) VALUES (?,?,?,?,?,?,?,?,?,?)`)
      .bind(clave, nombre, PRODUCTOS.includes(b.producto) ? b.producto : 'travex', TIPOS.includes(b.tipo) ? b.tipo : 'prospeccion', diasValidos(b.dias) || 'lun,mar,mie,jue,vie', horaValida(b.hora) || '08:00', txt(b.busca), txt(b.instrucciones), Math.max(1, Math.min(25, Number(b.max_contactos) || 5)), b.activo === false ? 0 : 1).run();
    return json({ ok: true, agente: await uno(db, `SELECT * FROM agentes WHERE id = ?`, r.meta.last_row_id) }, 201);
  }
  if ((m = ruta.match(/^\/config\/agentes\/(\d+)$/)) && metodo === 'PUT') {
    const id = Number(m[1]); const a = await uno(db, `SELECT * FROM agentes WHERE id = ?`, id); if (!a) return error('Agente no encontrado', 404);
    const b = await leer(request); if (!b) return error('JSON inválido');
    await db.prepare(`UPDATE agentes SET nombre = ?, producto = ?, tipo = ?, dias = ?, hora = ?, busca = ?, instrucciones = ?, max_contactos = ?, activo = ?, actualizado = datetime('now') WHERE id = ?`)
      .bind(txt(b.nombre, 120) || a.nombre, PRODUCTOS.includes(b.producto) ? b.producto : a.producto, TIPOS.includes(b.tipo) ? b.tipo : a.tipo, diasValidos(b.dias) || a.dias, horaValida(b.hora) || a.hora,
        b.busca === undefined ? a.busca : txt(b.busca), b.instrucciones === undefined ? a.instrucciones : txt(b.instrucciones),
        b.max_contactos === undefined ? a.max_contactos : Math.max(1, Math.min(25, Number(b.max_contactos) || 5)), b.activo === undefined ? a.activo : (b.activo ? 1 : 0), id).run();
    return json({ ok: true, agente: await uno(db, `SELECT * FROM agentes WHERE id = ?`, id) });
  }
  return null;
}

// Para los agentes programados: su ficha, las reglas de su campaña y las plantillas activas.
// ?config=<clave> devuelve un agente; ?config=pendientes devuelve los activos que tocan ahora (hora del centro).
export async function configAgentes(url, env) {
  const db = env.DB;
  const q = url.searchParams.get('config');
  const paquete = async (a) => ({
    agente: a,
    campana: await uno(db, `SELECT * FROM campanas WHERE producto = ?`, a.producto),
    plantillas: await todos(db, `SELECT paso, eje, nombre, asunto, cuerpo, version FROM plantillas WHERE producto = ? AND activa = 1 ORDER BY eje, paso`, a.producto),
    ingesta: { url: `${url.origin}/api/ingesta`, agente: a.clave, producto: a.producto },
  });
  if (q === 'pendientes' || q === 'todos') {
    const ahora = new Date();
    const partes = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: env.TZ_COMERCIAL || 'America/Mexico_City', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(ahora).map((p) => [p.type, p.value]));
    const dia = { Mon: 'lun', Tue: 'mar', Wed: 'mie', Thu: 'jue', Fri: 'vie', Sat: 'sab', Sun: 'dom' }[partes.weekday];
    const minAhora = Number(partes.hour) * 60 + Number(partes.minute);
    const ventana = Math.max(5, Math.min(180, Number(url.searchParams.get('ventana')) || 60));
    const activos = await todos(db, `SELECT * FROM agentes WHERE activo = 1 ORDER BY hora`);
    const toca = q === 'todos' ? activos : activos.filter((a) => {
      if (!a.dias.split(',').includes(dia)) return false;
      const [h, mi] = a.hora.split(':').map(Number); const d = minAhora - (h * 60 + mi);
      return d >= 0 && d < ventana;
    });
    return json({ hora_centro: `${dia} ${partes.hour}:${partes.minute}`, agentes: await Promise.all(toca.map(paquete)) });
  }
  const a = await uno(db, `SELECT * FROM agentes WHERE clave = ?`, String(q || ''));
  if (!a) return error('Agente no encontrado', 404);
  if (!a.activo) return json({ pausado: true, agente: a });
  return json(await paquete(a));
}
