// Autenticación del lado del servidor con Cloudflare Access.
// Access bloquea la URL antes de llegar al Worker; además el Worker valida el JWT
// (firma, audiencia, expiración) y que el correo sea exactamente ALLOWED_EMAIL.

let cacheLlaves = { t: 0, llaves: null, dominio: null };

function b64urlABytes(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function llavesAccess(dominio) {
  const ahora = Date.now();
  if (cacheLlaves.llaves && cacheLlaves.dominio === dominio && ahora - cacheLlaves.t < 3600_000) return cacheLlaves.llaves;
  const r = await fetch(`${dominio}/cdn-cgi/access/certs`);
  if (!r.ok) throw new Error('No se pudieron obtener las llaves de Access');
  const { keys } = await r.json();
  cacheLlaves = { t: ahora, llaves: keys, dominio };
  return keys;
}

export async function verificarJWT(token, env) {
  const [h, p, firma] = token.split('.');
  if (!h || !p || !firma) throw new Error('Token mal formado');
  const header = JSON.parse(new TextDecoder().decode(b64urlABytes(h)));
  const payload = JSON.parse(new TextDecoder().decode(b64urlABytes(p)));
  const dominio = env.ACCESS_TEAM_DOMAIN.replace(/\/$/, '');
  const jwk = (await llavesAccess(dominio)).find((k) => k.kid === header.kid);
  if (!jwk) throw new Error('Llave desconocida');
  const llave = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', llave, b64urlABytes(firma), new TextEncoder().encode(`${h}.${p}`));
  if (!ok) throw new Error('Firma inválida');
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!aud.includes(env.ACCESS_AUD)) throw new Error('Audiencia inválida');
  if (payload.iss !== dominio) throw new Error('Emisor inválido');
  if (payload.exp * 1000 < Date.now()) throw new Error('Sesión expirada');
  return payload;
}

// Devuelve { email } si la petición está autorizada, o null.
export async function autenticar(request, env) {
  const url = new URL(request.url);
  // Modo desarrollo: solo en localhost y solo si DEV_BYPASS=1 (nunca configurado en producción).
  if (env.DEV_BYPASS === '1' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1')) {
    return { email: env.ALLOWED_EMAIL, dev: true };
  }
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD || !env.ALLOWED_EMAIL) return null; // falla cerrado
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) return null;
  try {
    const payload = await verificarJWT(token, env);
    if ((payload.email || '').toLowerCase() !== env.ALLOWED_EMAIL.toLowerCase()) return null;
    return { email: payload.email };
  } catch {
    return null;
  }
}

// Los agentes programados escriben con un token propio (secreto INGEST_TOKEN), solo en /api/ingesta.
// Tolera lo que suele colarse al copiar y pegar: espacios, saltos de línea, comillas,
// un prefijo «INGEST_TOKEN=» o «Bearer » de más (en el secreto o en la cabecera).
export function normalizarToken(v) {
  let t = String(v || '').trim();
  for (let i = 0; i < 3; i++) {
    const antes = t;
    t = t.replace(/^(export\s+)?INGEST_TOKEN\s*[=:]\s*/i, '').replace(/^bearer\s+/i, '').replace(/^["'`]+|["'`]+$/g, '').trim();
    if (t === antes) break;
  }
  return t.replace(/\s+/g, '');
}

export function autenticarAgente(request, env) {
  const esperado = normalizarToken(env.INGEST_TOKEN);
  if (esperado.length < 32) return false;
  const h = normalizarToken(request.headers.get('Authorization') || request.headers.get('X-Ingest-Token'));
  if (h.length !== esperado.length) return false;
  let dif = 0;
  for (let i = 0; i < h.length; i++) dif |= h.charCodeAt(i) ^ esperado.charCodeAt(i);
  return dif === 0;
}
