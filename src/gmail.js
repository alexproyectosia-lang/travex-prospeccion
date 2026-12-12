// Gmail (Google Workspace de onecard.mx) para Travex.
// - Conexión OAuth una sola vez desde el portal: /api/gmail/conectar → Google → /api/gmail/callback.
// - El refresh token se guarda cifrado (AES-GCM) en ajustes; la llave deriva de GOOGLE_CLIENT_SECRET.
// - Regla de oro: NADA se envía sin aprobación explícita (mensajes.aprobado_en). Los seguimientos
//   se crean como borradores y también requieren aprobación.
// - Cron (cada 15 min): envía lo aprobado y programado, detecta respuestas, respuestas automáticas y rebotes.

// gmail.compose: crear borradores en el Gmail de Alex con los adjuntos ya puestos (él los revisa y envía desde Gmail)
const SCOPES = ['https://www.googleapis.com/auth/gmail.send', 'https://www.googleapis.com/auth/gmail.readonly', 'https://www.googleapis.com/auth/gmail.compose'];
const LIMITE_DIARIO = 30;              // tope de envíos por día (entregabilidad)
// Días hábiles entre un toque y el siguiente: toques en los días 0, 3, 7 y 14 del primer correo (guía de correos 2026-12-10)
const SEGUIMIENTO_DIAS = [3, 4, 7];
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const err = (msg, status = 400) => json({ ok: false, error: msg }, status);
const ahoraSQL = (d = new Date()) => d.toISOString().slice(0, 19).replace('T', ' ');

// ---------------- utilidades puras (probadas en test/gmail.test.mjs) ----------------
const b64url = (bytes) => bytesB64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const utf8b64 = (s) => { const b = new TextEncoder().encode(s); let bin = ''; for (const x of b) bin += String.fromCharCode(x); return btoa(bin); };
export const encabezadoUTF8 = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${utf8b64(s)}?=`);

// Base64 por bloques (los adjuntos pesan MB: String.fromCharCode(...bytes) desbordaría la pila)
export const bytesB64 = (bytes) => { let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(bin); };
const lineas76 = (b64) => b64.replace(/.{1,76}/g, '$&\r\n');

// Adjuntos fijos por campaña: solo van en el primer correo (paso 0); los seguimientos van en el mismo hilo sin adjuntos.
// Decisión de Alex (2026-12-12): presentación + infografía de la API en cada primer correo de Travex.
export const ADJUNTOS = {
  travex: [
    { ruta: '/adjuntos/Travex-One-Card-2026.pdf', nombre: 'Travex-One-Card-2026.pdf', tipo: 'application/pdf' },
    { ruta: '/adjuntos/Travex-integracion-ERP.jpg', nombre: 'Travex-integracion-ERP.jpg', tipo: 'image/jpeg' },
  ],
};

// Mensaje MIME como texto (RFC 822). Texto plano UTF-8; con adjuntos, multipart/mixed.
export function mimeTexto({ de, para, asunto, cuerpo, enRespuestaA, referencias, adjuntos = [] }) {
  const lineas = [`From: ${de}`, `To: ${para}`, `Subject: ${encabezadoUTF8(asunto)}`, 'MIME-Version: 1.0'];
  if (enRespuestaA) lineas.push(`In-Reply-To: ${enRespuestaA}`, `References: ${referencias || enRespuestaA}`);
  const cuerpoB64 = lineas76(utf8b64(String(cuerpo).replace(/\r?\n/g, '\r\n')));
  const texto = ['Content-Type: text/plain; charset="UTF-8"', 'Content-Transfer-Encoding: base64'];
  if (!adjuntos.length) return `${[...lineas, ...texto].join('\r\n')}\r\n\r\n${cuerpoB64}`;
  const limite = `travex_${crypto.randomUUID().replace(/-/g, '')}`;
  const partes = [`--${limite}\r\n${texto.join('\r\n')}\r\n\r\n${cuerpoB64}`];
  for (const a of adjuntos) {
    const n = encabezadoUTF8(a.nombre);
    partes.push(`--${limite}\r\nContent-Type: ${a.tipo}; name="${n}"\r\nContent-Disposition: attachment; filename="${n}"\r\nContent-Transfer-Encoding: base64\r\n\r\n${lineas76(bytesB64(a.bytes))}`);
  }
  lineas.push(`Content-Type: multipart/mixed; boundary="${limite}"`);
  return `${lineas.join('\r\n')}\r\n\r\n${partes.join('\r\n')}\r\n--${limite}--\r\n`;
}

// El mismo mensaje en base64url para messages/send (JSON, permite threadId).
export function construirMIME(opciones) {
  return b64url(new TextEncoder().encode(mimeTexto(opciones)));
}

// Lee los adjuntos de la campaña desde los archivos estáticos del Worker (public/adjuntos).
async function cargarAdjuntos(env, producto) {
  const lista = ADJUNTOS[producto] || [];
  const out = [];
  for (const a of lista) {
    const r = await env.ASSETS.fetch(new Request(`https://adjuntos.travex${a.ruta}`));
    if (!r.ok) throw new Error(`No se encontró el adjunto ${a.nombre} (${r.status}); no se envía sin él`);
    out.push({ ...a, bytes: new Uint8Array(await r.arrayBuffer()) });
  }
  return out;
}

const hdr = (msg, nombre) => (msg.payload?.headers || []).find((h) => h.name.toLowerCase() === nombre.toLowerCase())?.value || '';
const correoDe = (v) => (String(v).match(/<([^>]+)>/)?.[1] || String(v)).trim().toLowerCase();

// Clasifica un mensaje entrante de un hilo: 'rebote' | 'respuesta_automatica' | 'baja' | 'respuesta'
export function clasificar(msg) {
  const de = correoDe(hdr(msg, 'From'));
  const asunto = hdr(msg, 'Subject');
  const texto = `${asunto} ${msg.snippet || ''}`;
  if (/^(mailer-daemon|postmaster)@/.test(de) || /delivery status notification|undeliverable|no se puede entregar|no entregado|returned mail|failure notice|address not found|no se encontró la dirección/i.test(texto)) return 'rebote';
  const auto = hdr(msg, 'Auto-Submitted');
  if ((auto && auto.toLowerCase() !== 'no') || hdr(msg, 'X-Autoreply') || hdr(msg, 'X-Autorespond') || /^(auto|bulk|junk)$/i.test(hdr(msg, 'Precedence'))
      || /fuera de la oficina|out of office|respuesta autom[aá]tica|automatic reply|autoreply|vacaciones|ausente/i.test(asunto)) return 'respuesta_automatica';
  if (/darme de baja|no me (vuelva|vuelvan) a (escribir|contactar)|unsubscribe|remove me|no estoy interesad[oa]|not interested/i.test(msg.snippet || '')) return 'baja';
  return 'respuesta';
}

// Fecha del siguiente seguimiento a partir del envío del primer correo (días hábiles, 9:00 hora centro ≈ 15:00 UTC)
export function fechaSeguimiento(envioISO, paso) {
  const dias = SEGUIMIENTO_DIAS[paso];
  if (dias == null) return null;
  const d = new Date(envioISO.replace(' ', 'T') + (envioISO.includes('Z') ? '' : 'Z'));
  let habiles = 0;
  while (habiles < dias) { d.setUTCDate(d.getUTCDate() + 1); const w = d.getUTCDay(); if (w !== 0 && w !== 6) habiles++; }
  d.setUTCHours(15, 0, 0, 0);
  return ahoraSQL(d);
}

// Ventana de envío: lunes a viernes, 8:00 a 18:00 hora centro de México (UTC-6, sin horario de verano)
export function enVentana(d = new Date()) {
  const mx = new Date(d.getTime() - 6 * 3600_000);
  const w = mx.getUTCDay(); const h = mx.getUTCHours();
  return w >= 1 && w <= 5 && h >= 8 && h < 18;
}

// ---------------- cifrado del token ----------------
async function llave(env) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.GOOGLE_CLIENT_SECRET), 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new TextEncoder().encode('travex-gmail'), info: new Uint8Array() }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function cifrar(env, texto) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await llave(env), new TextEncoder().encode(texto)));
  return `${b64url(iv)}.${b64url(c)}`;
}
async function descifrar(env, valor) {
  const d = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (x) => x.charCodeAt(0));
  const [iv, c] = valor.split('.');
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d(iv) }, await llave(env), d(c)));
}

// ---------------- ajustes ----------------
async function leerAjuste(db, clave) { return (await db.prepare(`SELECT valor FROM ajustes WHERE clave = ?`).bind(clave).first())?.valor ?? null; }
async function guardarAjuste(db, clave, valor) {
  if (valor == null) return db.prepare(`DELETE FROM ajustes WHERE clave = ?`).bind(clave).run();
  return db.prepare(`INSERT INTO ajustes (clave, valor) VALUES (?, ?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor`).bind(clave, valor).run();
}

// ---------------- Google ----------------
const redirectURI = (env, origen) => `${env.PUBLIC_URL || origen}/api/gmail/callback`;

async function tokenAcceso(env) {
  const db = env.DB;
  const cache = JSON.parse((await leerAjuste(db, 'gmail_access')) || 'null');
  if (cache && cache.exp > Date.now() + 60_000) return cache.token;
  const cifrado = await leerAjuste(db, 'gmail_refresh');
  if (!cifrado) throw new Error('Gmail no está conectado');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, refresh_token: await descifrar(env, cifrado), grant_type: 'refresh_token' }) });
  const t = await r.json();
  if (!r.ok) {
    if (t.error === 'invalid_grant') await guardarAjuste(db, 'gmail_estado', 'reconectar');
    throw new Error(`Google rechazó el token: ${t.error_description || t.error}`);
  }
  await guardarAjuste(db, 'gmail_access', JSON.stringify({ token: t.access_token, exp: Date.now() + t.expires_in * 1000 }));
  return t.access_token;
}
async function gmailSubir(env, mime, destino = 'messages/send') {
  const r = await fetch(`https://gmail.googleapis.com/upload/gmail/v1/users/me/${destino}?uploadType=media`, {
    method: 'POST', headers: { authorization: `Bearer ${await tokenAcceso(env)}`, 'content-type': 'message/rfc822' }, body: mime });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Gmail ${r.status}: ${d.error?.message || 'error'}`);
  return d;
}

async function gmail(env, ruta, opts = {}) {
  const r = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/${ruta}`, { ...opts, headers: { authorization: `Bearer ${await tokenAcceso(env)}`, 'content-type': 'application/json', ...(opts.headers || {}) } });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Gmail ${r.status}: ${d.error?.message || 'error'}`);
  return d;
}

// ---------------- envío ----------------
async function enviadosHoy(db) {
  return (await db.prepare(`SELECT COUNT(*) AS n FROM eventos_correo WHERE proveedor='gmail' AND tipo='enviado' AND fecha >= datetime('now','-24 hours')`).first()).n;
}

async function enviarMensaje(env, id, autor) {
  const db = env.DB;
  const m = await db.prepare(`SELECT m.*, c.email AS c_email, c.baja AS c_baja, c.email_estado AS c_estado, c.id AS cid FROM mensajes m LEFT JOIN contactos c ON c.id = m.contacto_id WHERE m.id = ?`).bind(id).first();
  if (!m) throw new Error('El mensaje no existe');
  if (!m.aprobado_en) throw new Error('El mensaje no está aprobado');
  if (m.envio_estado === 'enviado' || m.gmail_message_id) throw new Error('El mensaje ya se envió');
  if (m.envio_estado === 'cancelado') throw new Error('El envío está cancelado');
  if (m.c_baja) throw new Error('El contacto pidió no ser contactado');
  if (m.c_estado === 'rebote') throw new Error('El correo del contacto rebotó');
  const para = m.destinatario || m.c_email;
  if (!para) throw new Error('El mensaje no tiene destinatario');
  if ((await enviadosHoy(db)) >= LIMITE_DIARIO) throw new Error(`Se alcanzó el límite de ${LIMITE_DIARIO} correos en 24 horas`);
  // Un seguimiento no sale si alguien ya respondió en ese hilo
  if (m.paso_secuencia > 0 && m.gmail_thread_id) {
    const resp = await db.prepare(`SELECT 1 FROM eventos_correo WHERE gmail_thread_id = ? AND tipo IN ('respuesta','respuesta_automatica','rebote','baja') AND tipo <> 'respuesta_automatica'`).bind(m.gmail_thread_id).first();
    if (resp) { await db.prepare(`UPDATE mensajes SET envio_estado='cancelado', error_envio='Cancelado: ya hubo respuesta en el hilo', actualizado=datetime('now') WHERE id=?`).bind(id).run(); throw new Error('Ya hubo respuesta en el hilo: seguimiento cancelado'); }
  }
  // Toma el envío de forma atómica: si otro clic o el cron ya lo está enviando, este no sale (evita correos duplicados).
  // Un 'enviando' de más de 10 minutos se considera atorado y se puede reintentar.
  const toma = await db.prepare(`UPDATE mensajes SET envio_estado='enviando', actualizado=datetime('now') WHERE id=? AND gmail_message_id IS NULL
    AND (envio_estado NOT IN ('enviando','enviado','cancelado') OR (envio_estado='enviando' AND actualizado < datetime('now','-10 minutes')))`).bind(id).run();
  if (!toma.meta?.changes) throw new Error('Este correo ya se está enviando o ya salió; no se manda dos veces');
  try {
    const cuenta = await leerAjuste(db, 'gmail_cuenta');
    let enRespuestaA = null; let asunto = m.asunto;
    if (m.paso_secuencia > 0 && m.gmail_thread_id) {
      const hilo = await gmail(env, `threads/${m.gmail_thread_id}?format=metadata&metadataHeaders=Message-ID&metadataHeaders=Subject`);
      const ultimo = hilo.messages?.[hilo.messages.length - 1];
      enRespuestaA = ultimo ? hdr(ultimo, 'Message-ID') : null;
      const original = hilo.messages?.[0] ? hdr(hilo.messages[0], 'Subject') : null;
      if (original) asunto = /^re:/i.test(original) ? original : `Re: ${original}`;
    }
    // Primer correo de una campaña con adjuntos: se sube como message/rfc822 (sin doble base64; hasta 35 MB)
    const adjuntos = m.paso_secuencia === 0 && !m.gmail_thread_id ? await cargarAdjuntos(env, m.producto || 'travex') : [];
    const r = adjuntos.length
      ? await gmailSubir(env, mimeTexto({ de: cuenta, para, asunto, cuerpo: m.cuerpo, adjuntos }))
      : await gmail(env, 'messages/send', { method: 'POST', body: JSON.stringify((raw => (m.gmail_thread_id ? { raw, threadId: m.gmail_thread_id } : { raw }))(construirMIME({ de: cuenta, para, asunto, cuerpo: m.cuerpo, enRespuestaA }))) });
    const fecha = ahoraSQL();
    const sig = fechaSeguimiento(fecha, m.paso_secuencia);
    await db.batch([
      db.prepare(`UPDATE mensajes SET estado='enviado', envio_estado='enviado', canal='gmail', gmail_message_id=?, gmail_thread_id=?, destinatario=?, fecha=?, proximo_seguimiento=?, error_envio=NULL, actualizado=datetime('now') WHERE id=?`).bind(r.id, r.threadId, para, fecha, sig, id),
      db.prepare(`INSERT INTO eventos_correo (proveedor, tipo, mensaje_id, gmail_message_id, gmail_thread_id, remitente, asunto) VALUES ('gmail','enviado',?,?,?,?,?)`).bind(id, r.id, r.threadId, cuenta, asunto),
      db.prepare(`UPDATE contactos SET pipeline = CASE WHEN pipeline IN ('investigar','por_contactar') THEN 'enviado' ELSE pipeline END, ultima_interaccion=?, actualizado=datetime('now') WHERE id=?`).bind(fecha, m.cid ?? -1),
      db.prepare(`UPDATE empresas SET etapa='contactado', actualizado=datetime('now') WHERE id=? AND etapa IN ('investigacion','listo')`).bind(m.empresa_id),
      db.prepare(`INSERT INTO actividades (empresa_id, contacto_id, mensaje_id, tipo, detalle, autor) VALUES (?,?,?,?,?,?)`).bind(m.empresa_id, m.cid, id, 'envio_gmail', `Enviado por Gmail a ${para}: «${asunto}»${m.paso_secuencia ? ` (seguimiento ${m.paso_secuencia})` : ''}${adjuntos.length ? ` con adjuntos: ${adjuntos.map((a) => a.nombre).join(', ')}` : ''}`, autor),
    ]);
    return { id, gmail_message_id: r.id, gmail_thread_id: r.threadId, proximo_seguimiento: sig };
  } catch (e) {
    await db.prepare(`UPDATE mensajes SET envio_estado='error', error_envio=?, actualizado=datetime('now') WHERE id=?`).bind(String(e.message).slice(0, 500), id).run();
    await db.prepare(`INSERT INTO eventos_correo (proveedor, tipo, mensaje_id, extracto) VALUES ('gmail','error',?,?)`).bind(id, String(e.message).slice(0, 500)).run();
    throw e;
  }
}

// ---------------- detección de respuestas y rebotes ----------------
async function revisarHilos(env) {
  const db = env.DB;
  const cuenta = (await leerAjuste(db, 'gmail_cuenta'))?.toLowerCase();
  const hilos = (await db.prepare(`SELECT gmail_thread_id AS t, MIN(id) AS mensaje_id, empresa_id, contacto_id FROM mensajes
    WHERE gmail_thread_id IS NOT NULL AND fecha >= datetime('now','-45 days') GROUP BY gmail_thread_id`).all()).results;
  let nuevos = 0;
  for (const h of hilos) {
    const hilo = await gmail(env, `threads/${h.t}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Auto-Submitted&metadataHeaders=X-Autoreply&metadataHeaders=X-Autorespond&metadataHeaders=Precedence`);
    for (const msg of hilo.messages || []) {
      if (correoDe(hdr(msg, 'From')) === cuenta) continue;
      const ya = await db.prepare(`SELECT 1 FROM eventos_correo WHERE gmail_message_id = ?`).bind(msg.id).first();
      if (ya) continue;
      const tipo = clasificar(msg);
      nuevos++;
      const fecha = ahoraSQL(new Date(Number(msg.internalDate) || Date.now()));
      const ops = [
        db.prepare(`INSERT INTO eventos_correo (proveedor, tipo, mensaje_id, gmail_message_id, gmail_thread_id, remitente, asunto, extracto, payload) VALUES ('gmail',?,?,?,?,?,?,?,?)`)
          .bind(tipo, h.mensaje_id, msg.id, h.t, hdr(msg, 'From'), hdr(msg, 'Subject'), (msg.snippet || '').slice(0, 500), JSON.stringify(msg.payload?.headers || []).slice(0, 4000)),
        // Seguimientos pendientes de ese hilo se cancelan ante cualquier respuesta humana, baja o rebote
        ...(tipo !== 'respuesta_automatica' ? [db.prepare(`UPDATE mensajes SET envio_estado='cancelado', error_envio='Cancelado: hubo respuesta en el hilo', actualizado=datetime('now') WHERE gmail_thread_id=? AND paso_secuencia>0 AND envio_estado IN ('pendiente','aprobado','programado')`).bind(h.t),
          db.prepare(`UPDATE mensajes SET proximo_seguimiento=NULL WHERE gmail_thread_id=?`).bind(h.t)] : []),
      ];
      const estadoMsg = { respuesta: 'respuesta_humana', respuesta_automatica: 'respuesta_automatica', rebote: 'rebote', baja: 'baja' }[tipo];
      ops.push(db.prepare(`UPDATE mensajes SET estado=?, requiere_revision=1, actualizado=datetime('now') WHERE id = (SELECT MAX(id) FROM mensajes WHERE gmail_thread_id=? AND envio_estado='enviado')`).bind(estadoMsg, h.t));
      if (h.contacto_id) {
        if (tipo === 'respuesta') ops.push(db.prepare(`UPDATE contactos SET pipeline='respondio', ultima_interaccion=?, actualizado=datetime('now') WHERE id=?`).bind(fecha, h.contacto_id));
        if (tipo === 'rebote') ops.push(db.prepare(`UPDATE contactos SET pipeline='rebote', email_estado='rebote', actualizado=datetime('now') WHERE id=?`).bind(h.contacto_id));
        if (tipo === 'baja') ops.push(db.prepare(`UPDATE contactos SET pipeline='baja', baja=1, actualizado=datetime('now') WHERE id=?`).bind(h.contacto_id));
      }
      if (tipo === 'respuesta') ops.push(db.prepare(`UPDATE empresas SET etapa='respondio', actualizado=datetime('now') WHERE id=? AND etapa IN ('investigacion','listo','contactado')`).bind(h.empresa_id));
      ops.push(db.prepare(`INSERT INTO actividades (empresa_id, contacto_id, mensaje_id, tipo, detalle, autor) VALUES (?,?,?,?,?, 'gmail')`).bind(h.empresa_id, h.contacto_id, h.mensaje_id, `correo_${tipo}`, `${hdr(msg, 'From')}: ${(msg.snippet || '').slice(0, 200)}`));
      await db.batch(ops);
    }
  }
  return { hilos: hilos.length, nuevos };
}

// Texto de cada toque de seguimiento (mismo hilo, sin adjuntos). Versión v4 aprobada por Alex (2026-12-12).
// Toques 1, 2 y 3 = días 3, 7 y 14. Dos variantes: decisor y canalización (Relación con Inversionistas,
// Dirección General o rol 'canalizacion'), a quien solo se le pide el contacto correcto.
export const FIRMA = 'Alejandro Gutiérrez\nDirector Comercial\nOne Card · Travex\n811 619 4806 · agutierrez@onecard.mx';
export const esCanalizacion = ({ rol, cargo } = {}) => rol === 'canalizacion' || /inversionistas|director(a)? general|direcci[oó]n general/i.test(String(cargo || ''));
export function textoSeguimiento(paso, { nombre, empresa, canalizacion = false } = {}) {
  const pila = String(nombre || '').trim().split(/\s+/)[0];
  const saludo = pila ? `Hola, ${pila}:` : 'Hola:';
  const emp = String(empresa || '').trim() || 'su empresa';
  const decisor = {
    1: 'Un punto que suele cambiar la conversación: la vinculación del CFDI con la transacción es un proceso patentado de Travex. No depende de que el colaborador se acuerde de pedir la factura; con la foto basta.\n\n¿Quién en su equipo revisa hoy los gastos que llegan sin comprobante?',
    2: `Si ${emp} ya tiene tarjetas corporativas con su banco, no hay que cambiarlas. Travex funciona con tarjetas One Card o con las que ya usan, y a cada una le agrega su buzón fiscal, candados por política y la conciliación automática con su ERP.\n\n¿Hoy cómo comprueban los viáticos: con tarjeta, con anticipo o con reembolso?`,
    3: `No quiero saturar su bandeja. Si la comprobación de viáticos en ${emp} la lleva otra persona, con su nombre me basta para escribirle. Y si el tema regresa a la mesa con el cierre del año, aquí sigo.`,
  };
  const canal = {
    1: `Retomo mi correo anterior. Solo busco el nombre de quien lleva viáticos y comprobación de gastos en ${emp}.\n\n¿Me ayuda con ese contacto?`,
    2: 'Si le resulta más fácil, puede reenviar este hilo a Contraloría o a Cuentas por pagar. En dos líneas: recuperamos el CFDI desde la foto del ticket y lo entregamos conciliado a su ERP. No necesita más contexto.\n\nMuchas gracias.',
    3: `Le agradezco el tiempo y no vuelvo a insistir. Si en algún momento ${emp} revisa cómo comprueba sus viáticos, aquí estoy.`,
  };
  const cuerpos = canalizacion ? canal : decisor;
  return cuerpos[paso] ? `${saludo}\n\n${cuerpos[paso]}\n\n${FIRMA}` : null;
}

// Crea borradores de seguimiento cuando vence el plazo (requieren aprobación de Alex; no se envían solos)
async function crearSeguimientos(env) {
  const db = env.DB;
  const vencidos = (await db.prepare(`SELECT m.* FROM mensajes m WHERE m.envio_estado='enviado' AND m.estado='enviado' AND m.proximo_seguimiento IS NOT NULL AND m.proximo_seguimiento <= datetime('now')
    AND m.paso_secuencia < ? AND NOT EXISTS (SELECT 1 FROM mensajes s WHERE s.gmail_thread_id = m.gmail_thread_id AND s.paso_secuencia = m.paso_secuencia + 1)`).bind(SEGUIMIENTO_DIAS.length).all()).results;
  // Campañas por producto (migración 0007): el seguimiento hereda el producto del mensaje original
  const conProducto = 'producto' in (vencidos[0] || {});
  for (const m of vencidos) {
    const paso = m.paso_secuencia + 1;
    const datos = await db.prepare(`SELECT c.nombre AS persona, c.cargo, c.rol, e.nombre AS empresa FROM empresas e LEFT JOIN contactos c ON c.id = ? WHERE e.id = ?`).bind(m.contacto_id ?? -1, m.empresa_id).first();
    const cuerpo = textoSeguimiento(paso, { nombre: datos?.persona, empresa: datos?.empresa, canalizacion: esCanalizacion(datos || {}) });
    await db.batch([
      db.prepare(`INSERT INTO mensajes (empresa_id, contacto_id, destinatario, asunto, cuerpo, estado, envio_estado, canal, gmail_thread_id, paso_secuencia, requiere_revision${conProducto ? ', producto' : ''}) VALUES (?,?,?,?,?,'borrador','pendiente','gmail',?,?,1${conProducto ? ',?' : ''})`)
        .bind(m.empresa_id, m.contacto_id, m.destinatario, `Re: ${m.asunto.replace(/^re:\s*/i, '')}`, cuerpo, m.gmail_thread_id, paso, ...(conProducto ? [m.producto || 'travex'] : [])),
      db.prepare(`UPDATE mensajes SET proximo_seguimiento=NULL WHERE id=?`).bind(m.id),
      db.prepare(`UPDATE contactos SET pipeline = CASE WHEN pipeline='enviado' THEN 'seguimiento' ELSE pipeline END WHERE id=?`).bind(m.contacto_id ?? -1),
    ]);
  }
  return vencidos.length;
}

// ---------------- cron ----------------
export async function gmailCron(env) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !(await leerAjuste(env.DB, 'gmail_refresh'))) return;
  const db = env.DB; const inicio = new Date().toISOString(); const inc = [];
  let enviados = 0; let rev = { hilos: 0, nuevos: 0 }; let seg = 0;
  try {
    if (enVentana()) {
      const prog = (await db.prepare(`SELECT id FROM mensajes WHERE envio_estado IN ('aprobado','programado') AND aprobado_en IS NOT NULL AND programado_para IS NOT NULL AND programado_para <= datetime('now') ORDER BY programado_para LIMIT 10`).all()).results;
      for (const p of prog) { try { await enviarMensaje(env, p.id, 'cron'); enviados++; } catch (e) { inc.push(`Mensaje ${p.id}: ${e.message}`); } }
    }
    rev = await revisarHilos(env);
    seg = await crearSeguimientos(env);
  } catch (e) { inc.push(e.message); }
  if (enviados || rev.nuevos || seg || inc.length) {
    await db.prepare(`INSERT INTO ejecuciones (agente, inicio, fin, estado, modo, resultados, resumen, incidencias) VALUES ('gmail', ?, datetime('now'), ?, 'plataforma', ?, ?, ?)`)
      .bind(inicio, inc.length ? 'parcial' : 'ok', enviados + rev.nuevos + seg, `Enviados ${enviados} · eventos nuevos ${rev.nuevos} en ${rev.hilos} hilos · seguimientos creados ${seg}`, inc.join('\n') || null).run();
  }
}

// ---------------- API ----------------
export async function gmailApi(request, env, usuario, ruta) {
  const db = env.DB; const metodo = request.method; const url = new URL(request.url);
  const configurado = !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  let m;
  if (ruta === '/gmail/estado' && metodo === 'GET') {
    return json({ configurado, conectado: !!(await leerAjuste(db, 'gmail_refresh')) && (await leerAjuste(db, 'gmail_estado')) !== 'reconectar',
      reconectar: (await leerAjuste(db, 'gmail_estado')) === 'reconectar', cuenta: await leerAjuste(db, 'gmail_cuenta'), conectado_en: await leerAjuste(db, 'gmail_conectado_en'),
      enviados_hoy: await enviadosHoy(db), limite_diario: LIMITE_DIARIO, redirect_uri: redirectURI(env, url.origin) });
  }
  if (ruta === '/gmail/conectar' && metodo === 'GET') {
    if (!configurado) return err('Faltan GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET en los secretos del Worker', 501);
    const state = b64url(crypto.getRandomValues(new Uint8Array(24)));
    await guardarAjuste(db, 'gmail_oauth_state', JSON.stringify({ state, exp: Date.now() + 600_000 }));
    const q = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: redirectURI(env, url.origin), response_type: 'code', scope: SCOPES.join(' '),
      access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true', login_hint: env.ALLOWED_EMAIL || '', state });
    return Response.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${q}`, 302);
  }
  if (ruta === '/gmail/callback' && metodo === 'GET') {
    const volver = (estado) => Response.redirect(`${url.origin}/#agentes?gmail=${estado}`, 302);
    const guardado = JSON.parse((await leerAjuste(db, 'gmail_oauth_state')) || 'null');
    await guardarAjuste(db, 'gmail_oauth_state', null);
    if (!guardado || guardado.exp < Date.now() || guardado.state !== url.searchParams.get('state')) return volver('estado_invalido');
    if (url.searchParams.get('error')) return volver('cancelado');
    const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ code: url.searchParams.get('code') || '', client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: redirectURI(env, url.origin), grant_type: 'authorization_code' }) });
    const t = await r.json();
    if (!r.ok || !t.refresh_token) return volver('sin_token');
    const perfil = await (await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', { headers: { authorization: `Bearer ${t.access_token}` } })).json();
    // Solo el buzón autorizado puede conectarse
    if (!perfil.emailAddress || (env.ALLOWED_EMAIL && perfil.emailAddress.toLowerCase() !== env.ALLOWED_EMAIL.toLowerCase())) return volver('cuenta_no_permitida');
    await guardarAjuste(db, 'gmail_refresh', await cifrar(env, t.refresh_token));
    await guardarAjuste(db, 'gmail_access', JSON.stringify({ token: t.access_token, exp: Date.now() + t.expires_in * 1000 }));
    await guardarAjuste(db, 'gmail_cuenta', perfil.emailAddress);
    await guardarAjuste(db, 'gmail_conectado_en', ahoraSQL());
    await guardarAjuste(db, 'gmail_estado', 'ok');
    await db.prepare(`INSERT INTO actividades (tipo, detalle, autor) VALUES ('integracion', ?, ?)`).bind(`Gmail conectado: ${perfil.emailAddress}`, usuario.email).run();
    return volver('ok');
  }
  if (ruta === '/gmail/desconectar' && metodo === 'POST') {
    const cif = await leerAjuste(db, 'gmail_refresh');
    if (cif && configurado) { try { await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(await descifrar(env, cif))}`, { method: 'POST' }); } catch { /* se borra igual */ } }
    for (const k of ['gmail_refresh', 'gmail_access', 'gmail_cuenta', 'gmail_conectado_en', 'gmail_estado']) await guardarAjuste(db, k, null);
    return json({ ok: true });
  }
  if ((m = ruta.match(/^\/mensajes\/(\d+)\/(aprobar|enviar|cancelar|borrador-gmail)$/)) && metodo === 'POST') {
    const id = Number(m[1]); const accion = m[2];
    const msg = await db.prepare(`SELECT * FROM mensajes WHERE id = ?`).bind(id).first();
    if (!msg) return err('El mensaje no existe', 404);
    if (accion === 'borrador-gmail') {
      // No envía nada: deja el correo como borrador en el Gmail de Alex, con los adjuntos de la campaña si es el primer correo.
      if (!configurado || !(await leerAjuste(db, 'gmail_refresh'))) return err('Primero conecta Gmail', 409);
      if (['enviado', 'enviando'].includes(msg.envio_estado) || msg.estado !== 'borrador') return err('Este correo ya se envió');
      const c = msg.contacto_id ? await db.prepare(`SELECT email FROM contactos WHERE id = ?`).bind(msg.contacto_id).first() : null;
      const para = msg.destinatario || c?.email;
      if (!para) return err('El mensaje no tiene destinatario');
      try {
        const cuenta = await leerAjuste(db, 'gmail_cuenta');
        const adjuntos = msg.paso_secuencia === 0 ? await cargarAdjuntos(env, msg.producto || 'travex') : [];
        const d = await gmailSubir(env, mimeTexto({ de: cuenta, para, asunto: msg.asunto, cuerpo: msg.cuerpo, adjuntos }), 'drafts');
        await db.prepare(`INSERT INTO actividades (empresa_id, contacto_id, mensaje_id, tipo, detalle, autor) VALUES (?,?,?,?,?,?)`)
          .bind(msg.empresa_id, msg.contacto_id, id, 'borrador_gmail', `Borrador creado en Gmail para ${para}${adjuntos.length ? ` con ${adjuntos.length} adjuntos` : ''}. Al enviarlo desde Gmail, registra el estado como Enviado.`, usuario.email).run();
        const url = `https://mail.google.com/mail/?authuser=${encodeURIComponent(cuenta || '')}#drafts?compose=${encodeURIComponent(d.message?.id || '')}`;
        return json({ ok: true, url, adjuntos: adjuntos.length, mensaje: `Borrador creado en Gmail${adjuntos.length ? ' con la presentación y la infografía' : ''}. Al enviarlo, marca este correo como Enviado.` });
      } catch (e) {
        if (/insufficient|scope|403/i.test(e.message)) return err('Gmail necesita un permiso nuevo para crear borradores: desconecta y vuelve a conectar Gmail (una sola vez).', 409);
        return err(e.message, 409);
      }
    }
    let b = {}; try { b = await request.json(); } catch { /* sin cuerpo */ }
    if (accion === 'aprobar') {
      if (['enviado', 'enviando'].includes(msg.envio_estado)) return err('El mensaje ya se envió');
      const prog = b.programado_para ? String(b.programado_para).replace('T', ' ').slice(0, 19) : null;
      await db.prepare(`UPDATE mensajes SET aprobado_en=datetime('now'), aprobado_por=?, envio_estado=?, programado_para=?, canal='gmail', error_envio=NULL, actualizado=datetime('now') WHERE id=?`)
        .bind(usuario.email, prog ? 'programado' : 'aprobado', prog, id).run();
      await db.prepare(`INSERT INTO actividades (empresa_id, contacto_id, mensaje_id, tipo, detalle, autor) VALUES (?,?,?,?,?,?)`).bind(msg.empresa_id, msg.contacto_id, id, 'aprobacion', prog ? `Aprobado para enviar el ${prog} UTC` : 'Aprobado para envío', usuario.email).run();
      return json({ ok: true, mensaje: await db.prepare(`SELECT * FROM mensajes WHERE id=?`).bind(id).first() });
    }
    if (accion === 'cancelar') {
      if (msg.envio_estado === 'enviado') return err('Ya se envió; no se puede cancelar');
      await db.prepare(`UPDATE mensajes SET envio_estado='cancelado', programado_para=NULL, actualizado=datetime('now') WHERE id=?`).bind(id).run();
      return json({ ok: true });
    }
    if (!configurado || !(await leerAjuste(db, 'gmail_refresh'))) return err('Primero conecta Gmail', 409);
    try { return json({ ok: true, ...(await enviarMensaje(env, id, usuario.email)) }); } catch (e) { return err(e.message, 409); }
  }
  return err('Ruta no encontrada', 404);
}
