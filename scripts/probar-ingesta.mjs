// Prueba real de ingesta en producción: envía el mismo lote dos veces y verifica que no se duplique.
// Uso: INGEST_TOKEN=… node scripts/probar-ingesta.mjs https://host
// El token nunca se imprime. Los datos de prueba usan la empresa «Prueba de ingesta Travex» y se borran después en el flujo.
const base = process.argv[2];
const token = process.env.INGEST_TOKEN;
if (!base || !token) { console.error('Faltan URL o INGEST_TOKEN'); process.exit(1); }
const lote = {
  agente: 'prueba_ingesta', producto: 'combustible', resumen: 'Prueba automática de ingesta (se borra al terminar)',
  hallazgos: [{ tipo: 'cliente_nuevo', empresa: 'Prueba de ingesta Travex', titulo: 'Hallazgo de prueba: flotilla con viáticos', detalle: 'Línea 1 con acentos: áéíóú ñ.\nLínea 2.', evidencia: 'media', fuente_url: 'https://example.com/prueba-ingesta', fuente: 'Prueba' }],
  prospectos: [{ empresa: 'Prueba de ingesta Travex', persona: 'Persona de Prueba', cargo: 'Gerente de Flotilla', eje: 'competencia', competidor: 'Edenred', fuente_url: 'https://example.com/prueba-ingesta', fuente: 'Prueba', asunto: 'Prueba de ingesta: combustible', cuerpo: 'Hola:\n\nEsto es una prueba.' }],
};
async function enviar() {
  const r = await fetch(`${base}/api/ingesta`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify(lote), redirect: 'manual' });
  const t = await r.text();
  if (r.status !== 200) { console.error(`Respuesta ${r.status}: ${t.slice(0, 200)}`); process.exit(1); }
  return JSON.parse(t);
}
const sinToken = await fetch(`${base}/api/ingesta`, { method: 'POST', body: '{}', redirect: 'manual' });
console.log(`Sin token: ${sinToken.status} (esperado 401)`);
if (sinToken.status !== 401) process.exit(1);
const a = await enviar();
console.log(`Primer envío: contactos_nuevos=${a.contactos_nuevos} hallazgos_nuevos=${a.hallazgos_nuevos} duplicados=${a.duplicados} incidencias=${a.incidencias.length}`);
const b = await enviar();
console.log(`Segundo envío: contactos_nuevos=${b.contactos_nuevos} hallazgos_nuevos=${b.hallazgos_nuevos} duplicados=${b.duplicados}`);
if (a.contactos_nuevos !== 1 || a.hallazgos_nuevos !== 1 || b.contactos_nuevos !== 0 || b.hallazgos_nuevos !== 0 || b.duplicados < 2) { console.error('La ingesta no es idempotente'); process.exit(1); }
const panel = await fetch(`${base}/api/hoy`, { redirect: 'manual' });
console.log(`Resto del sitio sin sesión: ${panel.status} (esperado 302 a Access)`);
if (panel.status === 200) process.exit(1);
console.log('Ingesta OK e idempotente');
