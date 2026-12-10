import test from 'node:test';
import assert from 'node:assert/strict';
import { construirMIME, encabezadoUTF8, clasificar, fechaSeguimiento, enVentana } from '../src/gmail.js';

const dec = (raw) => Buffer.from(raw.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
const msg = (from, subject, snippet = '', extra = []) => ({ snippet, payload: { headers: [{ name: 'From', value: from }, { name: 'Subject', value: subject }, ...extra] } });

test('MIME UTF-8 con asunto codificado y cuerpo con acentos', () => {
  const raw = dec(construirMIME({ de: 'agutierrez@onecard.mx', para: 'mayra@daimlertruck.com', asunto: 'Viáticos en planta', cuerpo: 'Hola, Mayra:\n\nÑandú áéíóú' }));
  assert.match(raw, /Subject: =\?UTF-8\?B\?/);
  const [cab, cuerpo] = raw.split('\r\n\r\n');
  assert.equal(Buffer.from(cuerpo.replace(/\r\n/g, ''), 'base64').toString('utf8'), 'Hola, Mayra:\r\n\r\nÑandú áéíóú');
  assert.ok(!cab.includes('In-Reply-To'));
  assert.equal(encabezadoUTF8('Hola'), 'Hola');
});
test('seguimiento lleva In-Reply-To y References', () => {
  const raw = dec(construirMIME({ de: 'a@x.mx', para: 'b@y.mx', asunto: 'Re: Hola', cuerpo: 'x', enRespuestaA: '<abc@mail.gmail.com>' }));
  assert.match(raw, /In-Reply-To: <abc@mail.gmail.com>/); assert.match(raw, /References: <abc@mail.gmail.com>/);
});
test('clasifica respuestas, automáticas, rebotes y bajas', () => {
  assert.equal(clasificar(msg('Mail Delivery Subsystem <mailer-daemon@googlemail.com>', 'Delivery Status Notification (Failure)')), 'rebote');
  assert.equal(clasificar(msg('Mayra <mayra@daimlertruck.com>', 'Respuesta automática: Viáticos')), 'respuesta_automatica');
  assert.equal(clasificar(msg('Mayra <mayra@daimlertruck.com>', 'Re: Viáticos', '', [{ name: 'Auto-Submitted', value: 'auto-replied' }])), 'respuesta_automatica');
  assert.equal(clasificar(msg('Mayra <mayra@daimlertruck.com>', 'Re: Viáticos', 'Gracias, no estoy interesada por ahora')), 'baja');
  assert.equal(clasificar(msg('Mayra <mayra@daimlertruck.com>', 'Re: Viáticos', 'Claro, platiquemos el jueves')), 'respuesta');
});
test('seguimientos en días hábiles a las 9:00 CDMX', () => {
  assert.equal(fechaSeguimiento('2026-12-11 16:00:00', 0), '2026-12-16 15:00:00'); // viernes + 3 hábiles = miércoles
  assert.equal(fechaSeguimiento('2026-12-11 16:00:00', 1), '2026-12-22 15:00:00');
  assert.equal(fechaSeguimiento('2026-12-11 16:00:00', 2), null);
});
test('ventana de envío L-V 8 a 18 hora centro', () => {
  assert.ok(enVentana(new Date('2026-12-10T16:00:00Z')));   // jueves 10:00
  assert.ok(!enVentana(new Date('2026-12-12T16:00:00Z')));  // sábado
  assert.ok(!enVentana(new Date('2026-12-11T02:00:00Z')));  // jueves 20:00
});
