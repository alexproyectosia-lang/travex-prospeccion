import test from 'node:test';
import assert from 'node:assert/strict';
import { repararTexto, textoSospechoso } from '../src/texto.js';

test('repara «Viu00e1ticos» y variantes', () => {
  assert.equal(repararTexto('Viu00e1ticos'), 'Viáticos');
  assert.equal(repararTexto('Vi\\u00e1ticos'), 'Viáticos');
  assert.equal(repararTexto('ViÃ¡ticos y CompaÃ±Ã­a'), 'Viáticos y Compañía');
  assert.equal(repararTexto('Línea 1\\nLínea 2'), 'Línea 1\nLínea 2');
});
test('no altera texto correcto', () => {
  for (const s of ['Viáticos', 'María del Rocío Pérez de Acha', 'Hola, Ñandú:\n\nSaludos', 'u0001 código', 'menu00 test']) assert.equal(repararTexto(s), s.normalize('NFC'));
});
test('detecta texto sospechoso', () => {
  assert.ok(textoSospechoso('Viu00e1ticos'));
  assert.ok(!textoSospechoso('Viáticos'));
});
