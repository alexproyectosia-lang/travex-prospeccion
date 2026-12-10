// Prueba de extremo a extremo contra el servidor local (wrangler dev). Uso: node test/e2e.mjs [url]
import assert from 'node:assert/strict';
const B = process.argv[2] || 'http://127.0.0.1:8787';
const TOKEN = 'dev-token-0123456789abcdef0123456789abcdef';
const j = async (p, o = {}) => { const r = await fetch(B + p, { ...o, headers: { 'content-type': 'application/json; charset=utf-8', ...(o.headers || {}) }, body: o.body && JSON.stringify(o.body) }); return { s: r.status, h: r.headers, d: await r.json().catch(() => null) }; };

// 1) Ingesta sin token → 401
assert.equal((await j('/api/ingesta', { method: 'POST', body: { agente: 'x' } })).s, 401);
// 2) Ingesta con texto mal codificado → reparado y reportado
const ing = await j('/api/ingesta', { method: 'POST', headers: { authorization: `Bearer ${TOKEN}` }, body: { agente: 'prueba_utf8', resumen: 'Prueba UTF-8', prospectos: [{ empresa: 'Empresa Prueba Ñandú', persona: 'José Peña', cargo: 'Gerente de Viu00e1ticos', email: 'jose.pena@ejemplo.mx', email_estado: 'sin_verificar', asunto: 'Viu00e1ticos en planta', cuerpo: 'Hola, José:\\n\\nLínea dos con acentos: áéíóú ñ ü.\n\nSaludos' }] } });
assert.equal(ing.s, 200); assert.equal(ing.d.contactos_nuevos, 1);
const lista = (await j('/api/mensajes?q=' + encodeURIComponent('Ñandú'))).d;
assert.equal(lista.length, 1);
const m = lista[0];
assert.equal(m.asunto, 'Viáticos en planta');
assert.equal(m.cargo, 'Gerente de Viáticos');
assert.equal(m.cuerpo, 'Hola, José:\n\nLínea dos con acentos: áéíóú ñ ü.\n\nSaludos');
assert.equal(m.listo, 0, 'un correo sin verificar no cuenta como listo');
// 3) Edición desde la interfaz conserva UTF-8 y saltos de línea
const nuevo = 'Hola, José:\n\nTexto editado con «comillas» y ñ.\n— Alejandro';
const ed = await j(`/api/mensajes/${m.id}`, { method: 'PATCH', body: { cuerpo: nuevo } });
assert.equal(ed.d.cuerpo, nuevo);
// 4) Registro manual de envío → seguimiento; luego rebote → revisión y contacto en rebote
const env = await j(`/api/mensajes/${m.id}`, { method: 'PATCH', body: { estado: 'enviado' } });
assert.equal(env.d.estado, 'enviado'); assert.ok(env.d.proximo_seguimiento);
const reb = await j(`/api/mensajes/${m.id}`, { method: 'PATCH', body: { estado: 'rebote' } });
assert.equal(reb.d.requiere_revision, 1); assert.equal(reb.d.proximo_seguimiento, null); assert.equal(reb.d.email_estado, 'rebote');
// 5) Panel coincide con la lista que lo explica
const panel = (await j('/api/panel')).d;
for (const k of Object.keys(panel)) assert.equal((await j(`/api/panel/${k}`)).d.filas.length, panel[k].total, k);
// 6) Exportación UTF-8 sin escapes
const r = await fetch(B + '/api/exportar'); const txt = await r.text();
assert.match(r.headers.get('content-type'), /charset=utf-8/);
assert.ok(txt.includes('Viáticos') && !/u00e1/.test(txt), 'exportación sin escapes');
// 7) Encabezados de seguridad
assert.equal(r.headers.get('x-frame-options'), 'DENY');
console.log('E2E OK · panel:', Object.fromEntries(Object.entries(panel).map(([k, v]) => [k, v.total])));

// 8) Pipeline: mover a enviado agenda seguimiento y marca el borrador como enviado; respondio actualiza la cuenta
const pipe = (await j('/api/pipeline')).d;
const mayra = pipe.find((c) => c.nombre === 'Mayra Rodallegas');
assert.equal(mayra.pipeline, 'por_contactar');
const env2 = (await j(`/api/contactos/${mayra.id}`, { method: 'PATCH', body: { pipeline: 'enviado' } })).d;
assert.equal(env2.pipeline, 'enviado'); assert.ok(env2.siguiente_fecha); assert.equal(env2.mensaje_estado, 'enviado');
const resp = (await j(`/api/contactos/${mayra.id}`, { method: 'PATCH', body: { pipeline: 'respondio', nota: 'Contestó que lo ve Finanzas de planta' } })).d;
assert.equal(resp.pipeline, 'respondio');
const cuenta = (await j(`/api/empresas/${mayra.empresa_id}`)).d;
assert.equal(cuenta.empresa.etapa, 'respondio');
assert.ok(cuenta.actividades.some((a) => a.tipo === 'pipeline' && a.detalle.includes('Respondió')));
const ficha = (await j(`/api/contactos/${mayra.id}`)).d;
assert.ok(ficha.actividades.length >= 2);
// 9) Hallazgos: convertir crea o enlaza la cuenta
const hz = (await j('/api/hallazgos?tipo=competencia')).d.filas.find((h) => !h.empresa_id);
if (hz) { const cv = (await j(`/api/hallazgos/${hz.id}/convertir`, { method: 'POST' })).d; assert.ok(cv.empresa_id); }
// 10) Importar Apollo responde (501 sin módulo o 422/200 con módulo)
assert.ok([200, 422, 501, 400].includes((await j('/api/importar/apollo', { method: 'POST', body: { csv: 'a,b\n1,2', aplicar: false } })).s));
console.log('E2E pipeline y hallazgos OK');
