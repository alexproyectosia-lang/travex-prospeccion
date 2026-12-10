// Importación de CSV de Apollo. Lo implementa el hilo de integraciones; esta versión solo responde 501.
export async function importarApollo() {
  return new Response(JSON.stringify({ error: 'Importación de Apollo aún no disponible' }), { status: 501, headers: { 'content-type': 'application/json; charset=utf-8' } });
}
