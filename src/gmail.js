// Integración con Gmail. La implementa el hilo de integraciones; esta versión solo responde 501.
const r501 = () => new Response(JSON.stringify({ error: 'Gmail aún no está disponible' }), { status: 501, headers: { 'content-type': 'application/json; charset=utf-8' } });
export async function gmailApi(request, env, usuario, ruta) {
  if (ruta === '/gmail/estado') return new Response(JSON.stringify({ configurado: false, conectado: false }), { headers: { 'content-type': 'application/json; charset=utf-8' } });
  return r501();
}
export async function gmailCron() {}
