import test from 'node:test';
import assert from 'node:assert/strict';
import { construirMIME, mimeTexto, bytesB64, encabezadoUTF8, clasificar, fechaSeguimiento, enVentana, textoSeguimiento, esCanalizacion, ADJUNTOS } from '../src/gmail.js';
import { readFileSync } from 'node:fs';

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
  assert.equal(fechaSeguimiento('2026-12-11 16:00:00', 1), '2026-12-17 15:00:00'); // + 4 hábiles
  assert.equal(fechaSeguimiento('2026-12-11 16:00:00', 2), '2026-12-22 15:00:00'); // + 7 hábiles
  assert.equal(fechaSeguimiento('2026-12-11 16:00:00', 3), null);
});
test('textos de seguimiento v4: decisor y canalización, cortos, con nombre y firma completa', () => {
  const t1 = textoSeguimiento(1, { nombre: 'Luz María Chávez', empresa: 'KUO' });
  assert.match(t1, /^Hola, Luz:/); assert.match(t1, /CFDI/); assert.match(t1, /811 619 4806/);
  assert.match(textoSeguimiento(2, { empresa: 'KUO' }), /^Hola:[\s\S]*KUO[\s\S]*ERP/);
  assert.match(textoSeguimiento(3, { nombre: 'Mario', empresa: 'Simec' }), /Simec/);
  assert.equal(textoSeguimiento(4), null);
  const c2 = textoSeguimiento(2, { nombre: 'Genaro', empresa: 'GMXT', canalizacion: true });
  assert.match(c2, /reenviar este hilo/); assert.match(c2, /CFDI/); assert.match(c2, /ERP/);
  assert.ok(esCanalizacion({ cargo: 'Dir. Relación con Inversionistas' }));
  assert.ok(esCanalizacion({ cargo: 'Director General' }));
  assert.ok(esCanalizacion({ rol: 'canalizacion' }));
  assert.ok(!esCanalizacion({ cargo: 'Directora de Finanzas y Administración' }));
  for (const canalizacion of [false, true]) for (const p of [1, 2, 3]) {
    const t = textoSeguimiento(p, { nombre: 'Ana', empresa: 'X', canalizacion });
    assert.doesNotMatch(t, /presentación/, 'el seguimiento no depende de que el adjunto haya llegado');
    const palabras = t.split('\n\n').slice(1, -1).join(' ').split(/\s+/).length;
    assert.ok(palabras <= 60, `toque ${p}: ${palabras} palabras`);
  }
});
test('primer correo con adjuntos: multipart/mixed con texto, PDF e imagen íntegros', () => {
  const pdf = new Uint8Array(readFileSync(new URL('../public/adjuntos/Travex-One-Card-2026.pdf', import.meta.url)));
  const jpg = new Uint8Array(readFileSync(new URL('../public/adjuntos/Travex-integracion-ERP.jpg', import.meta.url)));
  const adjuntos = ADJUNTOS.travex.map((a, i) => ({ ...a, bytes: [pdf, jpg][i] }));
  const raw = mimeTexto({ de: 'agutierrez@onecard.mx', para: 'veronica.tego@tmm.com.mx', asunto: 'Viáticos de TMM en puerto', cuerpo: 'Hola, Verónica:\n\nPrueba', adjuntos });
  const limite = raw.match(/boundary="([^"]+)"/)[1];
  const partes = raw.split(`--${limite}`).slice(1, -1);
  assert.equal(partes.length, 3);
  assert.match(partes[0], /text\/plain; charset="UTF-8"/);
  assert.match(partes[1], /application\/pdf; name="Travex-One-Card-2026.pdf"/);
  assert.match(partes[2], /Content-Disposition: attachment; filename="Travex-integracion-ERP.jpg"/);
  const pdfB64 = partes[1].split('\r\n\r\n')[1].replace(/\r\n/g, '');
  assert.ok(Buffer.from(pdfB64, 'base64').equals(Buffer.from(pdf)), 'PDF íntegro');
  assert.equal(bytesB64(pdf), Buffer.from(pdf).toString('base64'));
  assert.ok(raw.endsWith(`--${limite}--\r\n`));
  // Sin adjuntos sigue igual que antes (texto plano)
  assert.doesNotMatch(mimeTexto({ de: 'a@x.mx', para: 'b@y.mx', asunto: 'Re: x', cuerpo: 'y' }), /multipart/);
});
test('ventana de envío L-V 8 a 18 hora centro', () => {
  assert.ok(enVentana(new Date('2026-12-10T16:00:00Z')));   // jueves 10:00
  assert.ok(!enVentana(new Date('2026-12-12T16:00:00Z')));  // sábado
  assert.ok(!enVentana(new Date('2026-12-11T02:00:00Z')));  // jueves 20:00
});
