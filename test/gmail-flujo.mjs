// Flujo completo de Gmail con Google simulado contra D1 local. Uso: npm run db:local && node test/gmail-flujo.mjs
import { getPlatformProxy } from 'wrangler';
import assert from 'node:assert/strict';
const { gmailApi, gmailCron } = await import('../src/gmail.js');
const { env: e0, dispose } = await getPlatformProxy({ configPath: 'wrangler.jsonc', persist: true });
import { readFile } from 'node:fs/promises';
// Archivos estáticos (public/) como los sirve el binding ASSETS del Worker
const ASSETS = { fetch: async (req) => { try { return new Response(await readFile(new URL('../public' + new URL(req.url).pathname, import.meta.url))); } catch { return new Response('no', { status: 404 }); } } };
const env = { ...e0, ASSETS, GOOGLE_CLIENT_ID: 'cid', GOOGLE_CLIENT_SECRET: 'secreto-prueba', ALLOWED_EMAIL: 'agutierrez@onecard.mx' };
const db = env.DB; const yo = { email: 'agutierrez@onecard.mx' };
const one = async (s, ...a) => db.prepare(s).bind(...a).first();
// Google simulado
const enviados = []; const borradores = []; let hiloMsgs = []; let hilo2 = [];
const realFetch = globalThis.fetch;
globalThis.fetch = async (u, o = {}) => {
  u = String(u);
  const r = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json' } });
  if (u.startsWith('https://oauth2.googleapis.com/token')) { const p = new URLSearchParams(o.body); return r(p.get('grant_type') === 'authorization_code' ? { access_token: 'at', refresh_token: 'rt-secreto', expires_in: 3600 } : { access_token: 'at2', expires_in: 3600 }); }
  if (u.endsWith('/users/me/profile')) return r({ emailAddress: 'agutierrez@onecard.mx' });
  if (u.includes('/upload/gmail/v1/users/me/drafts')) { const mime = String(o.body); borradores.push((mime.match(/Content-Disposition: attachment/g) || []).length); return r({ id: 'd1', message: { id: 'm-borrador', threadId: 'h-borrador' } }); }
  if (u.includes('/upload/gmail/v1/users/me/messages/send')) { const mime = String(o.body); enviados.push({ mime, adjuntos: (mime.match(/Content-Disposition: attachment/g) || []).length }); return r({ id: `g${enviados.length}`, threadId: `hilo${enviados.length}` }); }
  if (u.endsWith('/messages/send')) { const b = JSON.parse(o.body); enviados.push(b); return r({ id: `g${enviados.length}`, threadId: b.threadId || 'hilo1' }); }
  if (u.includes('/threads/hilo2')) return r({ messages: hilo2 });
  if (u.includes('/threads/')) return r({ messages: hiloMsgs });
  return realFetch(u, o);
};
const req = (path, method = 'GET', body) => new Request('https://travex.test/api' + path, { method, body: body && JSON.stringify(body) });
const call = async (path, method, body) => { const res = await gmailApi(req(path, method, body), env, yo, path.split("?")[0]); return { s: res.status, loc: res.headers.get('location'), d: res.headers.get('content-type')?.includes('json') ? await res.json() : null }; };

// Conectar
const c1 = await call('/gmail/conectar'); assert.equal(c1.s, 302); const state = new URL(c1.loc).searchParams.get('state');
assert.ok(c1.loc.includes('gmail.send'));
const cb = await call(`/gmail/callback?state=${state}&code=abc`); assert.match(cb.loc, /gmail=ok/);
const est = (await call('/gmail/estado')).d; assert.equal(est.conectado, true); assert.equal(est.cuenta, 'agutierrez@onecard.mx');
const guardado = (await one(`SELECT valor FROM ajustes WHERE clave='gmail_refresh'`)).valor; assert.ok(!guardado.includes('rt-secreto'), 'token cifrado');
// Mensaje de prueba
const emp = await one(`SELECT id FROM empresas LIMIT 1`);
const ct = (await db.prepare(`INSERT INTO contactos (empresa_id, nombre, email, email_estado, pipeline) VALUES (?, 'Prueba Gmail', 'prueba@ejemplo.mx', 'apollo_verificado', 'por_contactar')`).bind(emp.id).run()).meta.last_row_id;
const mid = (await db.prepare(`INSERT INTO mensajes (empresa_id, contacto_id, asunto, cuerpo) VALUES (?,?, 'Viáticos', 'Hola')`).bind(emp.id, ct).run()).meta.last_row_id;
// Borrador en Gmail con adjuntos: no envía nada ni cambia el estado
const bg = await call(`/mensajes/${mid}/borrador-gmail`, 'POST'); assert.equal(bg.s, 200, JSON.stringify(bg.d)); assert.deepEqual(borradores, [2]); assert.match(bg.d.url, /#drafts\?compose=m-borrador/);
assert.equal(enviados.length, 0); assert.equal((await one(`SELECT envio_estado FROM mensajes WHERE id=?`, mid)).envio_estado, 'pendiente');
// Sin aprobar no se envía
assert.equal((await call(`/mensajes/${mid}/enviar`, 'POST')).s, 409); assert.equal(enviados.length, 0);
assert.equal((await call(`/mensajes/${mid}/aprobar`, 'POST')).d.mensaje.envio_estado, 'aprobado');
// Tres clics seguidos en «Enviar ahora»: sale un solo correo
const clics = await Promise.all([1, 2, 3].map(() => call(`/mensajes/${mid}/enviar`, 'POST')));
const env1 = clics.find((x) => x.s === 200); assert.ok(env1, JSON.stringify(clics.map((x) => x.d))); assert.equal(clics.filter((x) => x.s === 200).length, 1, 'solo un envío'); assert.equal(enviados.length, 1);
assert.equal(enviados[0].adjuntos, 2, 'primer correo Travex con PDF e infografía');
let m = await one(`SELECT * FROM mensajes WHERE id=?`, mid); assert.equal(m.estado, 'enviado'); assert.equal(m.gmail_thread_id, 'hilo1'); assert.ok(m.proximo_seguimiento);
assert.equal((await one(`SELECT pipeline FROM contactos WHERE id=?`, ct)).pipeline, 'enviado');
assert.equal((await call(`/mensajes/${mid}/enviar`, 'POST')).s, 409, 'no reenvía');
// Seguimiento vencido → borrador pendiente (no se envía solo)
await db.prepare(`UPDATE mensajes SET proximo_seguimiento=datetime('now','-1 hour') WHERE id=?`).bind(mid).run();
hiloMsgs = [{ id: 'g1', payload: { headers: [{ name: 'From', value: 'agutierrez@onecard.mx' }, { name: 'Message-ID', value: '<m1@x>' }, { name: 'Subject', value: 'Viáticos' }] } }];
await gmailCron(env);
const seg = await one(`SELECT * FROM mensajes WHERE gmail_thread_id='hilo1' AND paso_secuencia=1`);
assert.equal(seg.envio_estado, 'pendiente'); assert.equal(enviados.length, 1);
assert.equal((await one(`SELECT pipeline FROM contactos WHERE id=?`, ct)).pipeline, 'seguimiento');
// Respuesta humana → respondio, seguimiento cancelado
await call(`/mensajes/${seg.id}/aprobar`, 'POST');
hiloMsgs.push({ id: 'r1', internalDate: String(Date.now()), snippet: 'Claro, platiquemos el jueves', payload: { headers: [{ name: 'From', value: 'Prueba <prueba@ejemplo.mx>' }, { name: 'Subject', value: 'Re: Viáticos' }] } });
await gmailCron(env); await gmailCron(env);
assert.equal((await one(`SELECT pipeline FROM contactos WHERE id=?`, ct)).pipeline, 'respondio');
assert.equal((await one(`SELECT envio_estado FROM mensajes WHERE id=?`, seg.id)).envio_estado, 'cancelado');
assert.equal((await one(`SELECT estado, requiere_revision FROM mensajes WHERE id=?`, mid)).estado, 'respuesta_humana');
assert.equal((await one(`SELECT COUNT(*) n FROM eventos_correo WHERE gmail_message_id='r1'`)).n, 1, 'sin duplicar eventos');
assert.equal((await call(`/mensajes/${seg.id}/enviar`, 'POST')).s, 409);
// Rebote en otro hilo
const ct2 = (await db.prepare(`INSERT INTO contactos (empresa_id, nombre, email, email_estado) VALUES (?, 'Rebote', 'no-existe@ejemplo.mx', 'apollo_verificado')`).bind(emp.id).run()).meta.last_row_id;
const mid2 = (await db.prepare(`INSERT INTO mensajes (empresa_id, contacto_id, asunto, cuerpo) VALUES (?,?, 'Hola', 'x')`).bind(emp.id, ct2).run()).meta.last_row_id;
await call(`/mensajes/${mid2}/aprobar`, 'POST');
globalThis.fetch = ((f) => async (u, o) => { if (String(u).endsWith('/messages/send')) { enviados.push(1); return new Response(JSON.stringify({ id: 'g9', threadId: 'hilo2' })); } return f(u, o); })(globalThis.fetch);
await call(`/mensajes/${mid2}/enviar`, 'POST');
hilo2 = [{ id: 'g9', payload: { headers: [{ name: 'From', value: 'agutierrez@onecard.mx' }] } }, { id: 'b1', snippet: "Address not found", payload: { headers: [{ name: 'From', value: 'Mail Delivery Subsystem <mailer-daemon@googlemail.com>' }, { name: 'Subject', value: 'Delivery Status Notification (Failure)' }] } }];
await gmailCron(env);
const c2 = await one(`SELECT pipeline, email_estado FROM contactos WHERE id=?`, ct2); assert.equal(c2.pipeline, 'rebote'); assert.equal(c2.email_estado, 'rebote');
// Desconectar
await call('/gmail/desconectar', 'POST'); assert.equal((await call('/gmail/estado')).d.conectado, false);
assert.match((await one(`SELECT cuerpo FROM mensajes WHERE id=?`, seg.id)).cuerpo, /811 619 4806/, 'seguimiento v4');
console.log('OK: adjuntos en el primer correo, conexión, aprobación obligatoria, envío, seguimiento como borrador, respuesta, rebote y desconexión');
await dispose();
