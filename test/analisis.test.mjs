import test from 'node:test';
import assert from 'node:assert/strict';
import { resumir } from '../src/analisis.js';

const f = (o) => ({ email: 'a@b.mx', email_estado: 'publicado_empresa', rol: 'principal', pipeline: 'investigar', origen: 'agente', borradores: 0, salidos: 0, respuestas: 0, listo: 0, ...o });

test('resumir: % validados, origen, embudo y bloqueos', () => {
  const r = resumir([
    f({}),
    f({ origen: 'apollo', email_estado: 'apollo_verificado', borradores: 1, listo: 1 }),
    f({ email: null, email_estado: 'sin_correo', origen: 'investigacion' }),
    f({ email_estado: 'rebote', origen: 'apollo', salidos: 1 }),
  ], { total: 5, con_persona: 4 });
  assert.equal(r.contactos, 4);
  assert.equal(r.validados, 2);
  assert.equal(r.pct_validados, 50);
  assert.deepEqual(r.origen, { apollo: 2, agente: 1, investigacion: 1 });
  assert.equal(r.pct_apollo, 50);
  assert.equal(r.pct_organicos, 50);
  assert.equal(r.bloqueos.sin_correo, 1);
  assert.equal(r.bloqueos.rebote, 1);
  assert.equal(r.bloqueos.validado_sin_borrador, 1);
  assert.equal(r.embudo.listos, 1);
  assert.equal(r.embudo.enviados, 1);
  assert.equal(r.pct_cuentas_con_persona, 80);
});

test('resumir: campaña vacía no divide entre cero', () => {
  const r = resumir([], { total: 0, con_persona: 0 });
  assert.equal(r.pct_validados, 0);
  assert.equal(r.pct_organicos, 0);
});
