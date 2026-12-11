// Prueba la llamada a la IA contra un servidor falso (no gasta créditos ni sale a internet).
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { reescribirCorreo, redactarAgente } from '../src/ia.js';

function servidor(respuesta) {
  const pedidos = [];
  const s = http.createServer((req, res) => {
    let b = ''; req.on('data', (c) => { b += c; });
    req.on('end', () => { pedidos.push({ url: req.url, headers: req.headers, body: JSON.parse(b) }); res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(respuesta)); });
  });
  return new Promise((r) => s.listen(0, '127.0.0.1', () => r({ s, pedidos, url: `http://127.0.0.1:${s.address().port}` })));
}
const dbFalsa = () => { const filas = []; return { filas, prepare: () => ({ bind: (...a) => ({ run: async () => { filas.push(a); } }) }) }; };
const msg = (obj, stop = 'end_turn') => ({ id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-5', stop_reason: stop, usage: { input_tokens: 900, output_tokens: 200 }, content: [{ type: 'text', text: JSON.stringify(obj) }] });

test('reescribir correo: manda reglas, esquema y fallbacks; registra uso', async () => {
  const { s, pedidos, url } = await servidor(msg({ asunto: 'la guantera', cuerpo: 'Hola {nombre}', notas: 'más corto' }));
  const db = dbFalsa();
  const r = await reescribirCorreo({ ANTHROPIC_API_KEY: 'k', ANTHROPIC_BASE_URL: url }, db, { campana: { nombre: 'Travex', prohibido: 'No nombrar SAP' }, asunto: 'a', cuerpo: 'b', instruccion: 'más corto', referencia: 'plantilla:1' });
  s.close();
  assert.equal(r.asunto, 'la guantera');
  const p = pedidos[0];
  assert.match(p.url, /\/v1\/messages/);
  assert.equal(p.body.model, 'claude-opus-5-5');
  assert.equal(p.body.fallbacks, 'default');
  assert.equal(p.body.output_config.format.type, 'json_schema');
  assert.match(p.headers['anthropic-beta'], /server-side-fallback-2026-07-01/);
  assert.match(p.body.messages[0].content, /No nombrar SAP/);
  assert.match(p.body.messages[0].content, /más corto/);
  assert.deepEqual(db.filas[0].slice(0, 4), ['reescribir_correo', 'claude-opus-5-5', 900, 200]);
});

test('rechazo de la IA se reporta con mensaje claro', async () => {
  const { s, url } = await servidor(msg({}, 'refusal'));
  await assert.rejects(redactarAgente({ ANTHROPIC_API_KEY: 'k', ANTHROPIC_BASE_URL: url }, dbFalsa(), { descripcion: 'x' }), /no quiso/);
  s.close();
});

test('sin clave: error 503', async () => {
  await assert.rejects(reescribirCorreo({}, dbFalsa(), { asunto: 'a', cuerpo: 'b' }), (e) => e.status === 503);
});
