// Importación masiva desde CSV de Apollo: POST /api/importar/apollo con { csv, archivo, lote, aplicar }.
// Sin aplicar devuelve la vista previa; con aplicar:true escribe en D1. Nunca sobrescribe datos existentes.
import { parseCSV, mapearEncabezados, planificar, PRODUCTOS } from './apollo-csv.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
async function todos(db, sql, ...args) { return (await db.prepare(sql).bind(...args).all()).results; }
async function uno(db, sql, ...args) { return db.prepare(sql).bind(...args).first(); }

export async function importarApollo(request, env, usuario) {
  let b; try { b = await request.json(); } catch { return json({ error: 'JSON inválido' }, 400); }
  if (!b?.csv) return json({ error: 'Falta el contenido del CSV' }, 400);
  if (b.producto != null && !PRODUCTOS.includes(b.producto)) return json({ error: `Producto inválido: usa ${PRODUCTOS.join(', ')}` }, 400);
  if (b.csv.length > 8_000_000) return json({ error: 'Archivo demasiado grande: divídelo en partes de menos de 8 MB' }, 413);
  try {
    const r = await procesar(env.DB, b, usuario);
    return json(r, r.ok ? 200 : 422);
  } catch (e) { return json({ error: `Error al importar: ${e.message}` }, 500); }
}

async function columnas(db, tabla) { return new Set((await todos(db, `PRAGMA table_info(${tabla})`)).map((c) => c.name)); }

export async function procesar(db, b, usuario) {
  const { encabezados, registros } = parseCSV(b.csv);
  const { mapa, faltan, ignoradas } = mapearEncabezados(encabezados);
  if (faltan.length) return { ok: false, faltan, encabezados };
  const colsEmp = await columnas(db, 'empresas'); const colsCt = await columnas(db, 'contactos'); const colsF = await columnas(db, 'fuentes');
  const existentes = {
    empresas: await todos(db, `SELECT id, nombre, ${colsEmp.has('dominio') ? 'dominio' : 'NULL AS dominio'} FROM empresas`),
    contactos: await todos(db, `SELECT id, empresa_id, nombre, cargo, email, email_estado, area, perfil_url, telefono, relacion_mexico, ${colsCt.has('apollo_id') ? 'apollo_id' : 'NULL AS apollo_id'} FROM contactos`),
  };
  const plan = planificar(registros, mapa, existentes, { producto: b.producto || 'travex' });
  const muestra = (a) => a.slice(0, 100);
  const vista = { ok: true, aplicado: false, mapa, ignoradas, resumen: plan.resumen,
    empresas_nuevas: muestra(plan.empresas_nuevas.map(({ ref, filas, clave, ...e }) => e)),
    contactos_nuevos: muestra(plan.contactos_nuevos), contactos_actualizados: muestra(plan.contactos_actualizados),
    duplicados_archivo: muestra(plan.duplicados_archivo), conflictos: muestra(plan.conflictos), errores: muestra(plan.errores) };
  if (!b.aplicar) return vista;

  const hoyISO = new Date().toISOString().slice(0, 10);
  const archivo = String(b.archivo || 'apollo.csv').slice(0, 120);
  const lote = String(b.lote || `Apollo ${hoyISO}`).slice(0, 80);
  const f = colsF.has('subtipo')
    ? await db.prepare(`INSERT INTO fuentes (url, descripcion, tipo, subtipo, consultado) VALUES (?,?,?,?,?)`).bind(null, `Apollo CSV · ${archivo}`, 'apollo', 'apollo_csv', hoyISO).run()
    : await db.prepare(`INSERT INTO fuentes (url, descripcion, tipo, consultado) VALUES (?,?,?,?)`).bind(null, `Apollo CSV · ${archivo}`, 'apollo', hoyISO).run();
  const fuenteId = f.meta.last_row_id;

  // Empresas nuevas
  const idNueva = {};
  for (const e of plan.empresas_nuevas) {
    const r = await uno(db, `INSERT INTO empresas (nombre, sector, tamano, sitio_web, lote${colsEmp.has('dominio') ? ', dominio' : ''}) VALUES (?,?,?,?,?${colsEmp.has('dominio') ? ',?' : ''})
      ON CONFLICT(nombre) DO UPDATE SET actualizado = actualizado RETURNING id`,
      ...[e.nombre, e.sector, e.tamano, e.sitio_web, lote, ...(colsEmp.has('dominio') ? [e.dominio] : [])]);
    idNueva[e.ref] = r.id;
  }
  const stmts = [];
  if (colsEmp.has('dominio')) for (const d of plan.empresas_dominio) stmts.push(db.prepare(`UPDATE empresas SET dominio = COALESCE(dominio, ?) WHERE id = ?`).bind(d.dominio, d.id));
  // Contactos existentes: solo se rellenan campos vacíos (COALESCE protege contra cambios entre la vista previa y la aplicación)
  for (const c of plan.contactos_actualizados) {
    const campos = Object.entries(c.campos).filter(([k]) => k !== 'apollo_id' || colsCt.has('apollo_id'));
    const sets = campos.map(([k]) => k === 'email_estado'
      ? `email_estado = CASE WHEN email_estado IN ('sin_verificar','sin_correo') THEN ? ELSE email_estado END`
      : `${k} = COALESCE(${k}, ?)`);
    if (!sets.length) continue;
    stmts.push(db.prepare(`UPDATE contactos SET ${sets.join(', ')}, fuente_id = COALESCE(fuente_id, ?), actualizado = datetime('now') WHERE id = ?`).bind(...campos.map(([, v]) => v), fuenteId, c.id));
    stmts.push(db.prepare(`INSERT INTO actividades (contacto_id, empresa_id, tipo, detalle, autor) SELECT id, empresa_id, 'importacion', ?, ? FROM contactos WHERE id = ?`).bind(`Apollo CSV (${archivo}, fila ${c.fila}): completados ${Object.keys(c.campos).join(', ')}`, usuario.email, c.id));
  }
  // Contactos nuevos
  for (const c of plan.contactos_nuevos) {
    const empresaId = c.empresa.id ?? idNueva[c.empresa.nueva];
    const cols = ['empresa_id', 'nombre', 'cargo', 'area', 'relacion_mexico', 'email', 'email_estado', 'telefono', 'perfil_url', 'fuente_id', 'notas'];
    const vals = [empresaId, c.nombre, c.cargo, c.area, c.relacion_mexico, c.email, c.email_estado, c.telefono, c.perfil_url, fuenteId, c.ubicacion ? `Ubicación (Apollo): ${c.ubicacion}` : null];
    if (colsCt.has('apollo_id')) { cols.push('apollo_id'); vals.push(c.apollo_id); }
    if (colsCt.has('producto')) { cols.push('producto'); vals.push(c.producto); }
    stmts.push(db.prepare(`INSERT INTO contactos (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(',')})`).bind(...vals));
    stmts.push(db.prepare(`INSERT INTO actividades (empresa_id, tipo, detalle, autor) VALUES (?, 'importacion', ?, ?)`).bind(empresaId, `Apollo CSV (${archivo}): nuevo contacto ${c.nombre}${c.cargo ? `, ${c.cargo}` : ''}`, usuario.email));
  }
  const hayOportunidades = (await todos(db, `SELECT name FROM sqlite_master WHERE type='table' AND name='oportunidades'`)).length > 0;
  if (hayOportunidades) for (const o of plan.oportunidades) stmts.push(db.prepare(`INSERT OR IGNORE INTO oportunidades (empresa_id, producto, eje) VALUES (?, ?, 'nuevo')`).bind(o.empresa.id ?? idNueva[o.empresa.nueva], o.producto));
  for (const c of plan.conflictos) stmts.push(db.prepare(`INSERT INTO actividades (contacto_id, empresa_id, tipo, detalle, autor) SELECT id, empresa_id, 'importacion_conflicto', ?, ? FROM contactos WHERE id = ?`).bind(`Apollo CSV (${archivo}) trae otro ${c.campo}: «${c.apollo}» (se conservó «${c.actual}»)`, usuario.email, c.id));
  for (let i = 0; i < stmts.length; i += 80) await db.batch(stmts.slice(i, i + 80));
  const r = plan.resumen;
  await db.prepare(`INSERT INTO ejecuciones (agente, inicio, fin, estado, modo, resultados, resumen, incidencias) VALUES ('importacion_apollo', datetime('now'), datetime('now'), ?, 'manual', ?, ?, ?)`)
    .bind(r.errores ? 'parcial' : 'ok', r.contactos_nuevos + r.contactos_actualizados,
      `${archivo}: ${r.filas} filas · ${r.empresas_nuevas} empresas nuevas · ${r.contactos_nuevos} contactos nuevos (${r.verificados_apollo} verificados) · ${r.contactos_actualizados} completados · ${r.duplicados_archivo} duplicados`,
      plan.errores.map((e) => `Fila ${e.fila}: ${e.motivo}`).join('\n') || null).run();
  return { ...vista, aplicado: true, lote, producto: b.producto || 'travex' };
}

