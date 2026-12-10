// Prepara Cloudflare de forma idempotente: base D1, subdominio workers.dev y aplicación de Access.
// Requiere CLOUDFLARE_API_TOKEN y CLOUDFLARE_ACCOUNT_ID. Escribe los valores en $GITHUB_OUTPUT.
import { appendFileSync } from 'node:fs';

const { CLOUDFLARE_API_TOKEN: T, CLOUDFLARE_ACCOUNT_ID: A, GITHUB_OUTPUT } = process.env;
const WORKER = 'travex-prospeccion';
const DB = 'travex';
const EMAIL = process.env.ALLOWED_EMAIL || 'agutierrez@onecard.mx';
if (!T || !A) { console.error('Faltan CLOUDFLARE_API_TOKEN o CLOUDFLARE_ACCOUNT_ID'); process.exit(1); }

async function cf(ruta, opts = {}) {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${A}${ruta}`, {
    ...opts, headers: { authorization: `Bearer ${T}`, 'content-type': 'application/json' }, body: opts.body && JSON.stringify(opts.body),
  });
  const d = await r.json().catch(() => ({}));
  if (!d.success) throw new Error(`${opts.method || 'GET'} ${ruta}: ${JSON.stringify(d.errors || d).slice(0, 400)}`);
  return d.result;
}
const salida = (k, v) => { console.log(`${k}=${k.includes('AUD') ? v.slice(0, 6) + '…' : v}`); if (GITHUB_OUTPUT) appendFileSync(GITHUB_OUTPUT, `${k}=${v}\n`); };

// 0) Protección: la cuenta debe ser exclusiva de Travex. Si tiene Workers o bases de otros proyectos, se detiene.
const cuenta = await fetch(`https://api.cloudflare.com/client/v4/accounts/${A}`, { headers: { authorization: `Bearer ${T}` } }).then((r) => r.json()).then((d) => d.result?.name).catch(() => null);
console.log(`Cuenta de Cloudflare: ${cuenta || '(sin permiso para leer el nombre)'}`);
const ajenosW = (await cf('/workers/scripts')).map((w) => w.id).filter((n) => n !== WORKER);
const ajenosD = (await cf('/d1/database')).map((d) => d.name).filter((n) => n !== DB);
if (ajenosW.length || ajenosD.length) {
  console.error(`ALTO: esta cuenta tiene recursos de otros proyectos (Workers: ${ajenosW.join(', ') || '—'}; D1: ${ajenosD.join(', ') || '—'}). Travex debe ir en una cuenta exclusiva. No se modificó nada.`);
  process.exit(1);
}

// 1) Base D1
let db = (await cf(`/d1/database?name=${DB}`)).find((d) => d.name === DB);
if (!db) { db = await cf('/d1/database', { method: 'POST', body: { name: DB } }); console.log('Base D1 creada'); }
salida('DATABASE_ID', db.uuid);

// 2) Subdominio workers.dev
let sub;
try { sub = (await cf('/workers/subdomain')).subdomain; } catch { sub = null; }
if (!sub) { sub = await cf('/workers/subdomain', { method: 'PUT', body: { subdomain: `travex-${A.slice(0, 6)}` } }).then((r) => r.subdomain); }
const host = `${WORKER}.${sub}.workers.dev`;
salida('HOST', host);

// 3) Equipo de Zero Trust
let org;
try { org = await cf('/access/organizations'); } catch (e) {
  if (!/not_enabled/.test(e.message)) throw e;
  // Activa Access creando la organización de Zero Trust (equivale al botón «Enable Access»).
  const equipo = process.env.ACCESS_TEAM || `travex-${A.slice(0, 6)}`;
  console.log(`Access no estaba activado; creando la organización ${equipo}.cloudflareaccess.com`);
  org = await cf('/access/organizations', { method: 'POST', body: { name: 'Travex', auth_domain: `${equipo}.cloudflareaccess.com`, is_ui_read_only: false } });
}
salida('ACCESS_TEAM_DOMAIN', `https://${org.auth_domain}`);

// 3b) Inicio de sesión con código de un solo uso enviado al correo
const idps = await cf('/access/identity_providers');
if (!idps.some((i) => i.type === 'onetimepin')) {
  await cf('/access/identity_providers', { method: 'POST', body: { name: 'Código por correo', type: 'onetimepin', config: {} } });
  console.log('Inicio de sesión por código de correo activado');
} else console.log('Inicio de sesión por código de correo ya activo');

// 4) Aplicación de Access solo para el correo autorizado
const apps = await cf('/access/apps');
let app = apps.find((a) => a.domain === host);
const politica = { name: 'Solo Alejandro', decision: 'allow', include: [{ email: { email: EMAIL } }] };
if (!app) {
  app = await cf('/access/apps', { method: 'POST', body: { name: 'Travex prospección', domain: host, type: 'self_hosted', session_duration: '24h', app_launcher_visible: false, policies: [politica] } });
  console.log('Aplicación de Access creada');
} else {
  console.log('Aplicación de Access existente');
}
salida('ACCESS_AUD', app.aud);

// 5) Ruta de ingesta de agentes: Access la deja pasar (bypass) solo en /api/ingesta.
//    El Worker exige ahí Authorization: Bearer INGEST_TOKEN (64 caracteres hex); el resto del sitio sigue protegido por Access.
const hostIngesta = `${host}/api/ingesta`;
const appsIngesta = await cf('/access/apps');
if (!appsIngesta.some((a) => a.domain === hostIngesta)) {
  await cf('/access/apps', { method: 'POST', body: { name: 'Travex ingesta de agentes', domain: hostIngesta, type: 'self_hosted', app_launcher_visible: false, policies: [{ name: 'Agentes con token propio', decision: 'bypass', include: [{ everyone: {} }] }] } });
  console.log('Ruta /api/ingesta habilitada para agentes (protegida por token)');
} else console.log('Ruta /api/ingesta ya habilitada para agentes');

