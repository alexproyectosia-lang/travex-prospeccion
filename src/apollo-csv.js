// Importación masiva de exportaciones CSV del portal de Apollo (plan Free, flujo manual).
// Funciones puras: se prueban sin base de datos. El Worker aplica el plan contra D1.
import { repararTexto } from './texto.js';

// ---------- CSV (RFC 4180: comillas, comas y saltos de línea dentro de campos) ----------
export function parseCSV(texto) {
  let s = String(texto ?? '');
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1); // BOM de Excel
  const sep = detectarSeparador(s);
  const filas = []; let fila = []; let campo = ''; let comillas = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (comillas) {
      if (c === '"') { if (s[i + 1] === '"') { campo += '"'; i++; } else comillas = false; }
      else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === sep) { fila.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      fila.push(campo); campo = '';
      if (fila.some((v) => v !== '')) filas.push(fila);
      fila = [];
    } else campo += c;
  }
  fila.push(campo);
  if (fila.some((v) => v !== '')) filas.push(fila);
  if (!filas.length) return { encabezados: [], registros: [] };
  const encabezados = filas[0].map((h) => h.trim());
  const registros = filas.slice(1).map((f) => Object.fromEntries(encabezados.map((h, i) => [h, (f[i] ?? '').trim()])));
  return { encabezados, registros };
}
// Excel en español guarda CSV con punto y coma
function detectarSeparador(s) {
  const primera = s.slice(0, s.search(/\r?\n|$/));
  return (primera.match(/;/g) || []).length > (primera.match(/,/g) || []).length ? ';' : ',';
}

// ---------- Mapeo de columnas ----------
// Nombres de columna de la exportación de Apollo (inglés) y variantes en español o hechas a mano.
export const MAPEO = {
  nombre_pila: ['First Name', 'Nombre', 'Nombre de pila'],
  apellido: ['Last Name', 'Apellido', 'Apellidos'],
  nombre_completo: ['Name', 'Full Name', 'Nombre completo', 'Persona'],
  cargo: ['Title', 'Job Title', 'Cargo', 'Puesto'],
  empresa: ['Company Name', 'Company', 'Company Name for Emails', 'Empresa', 'Cuenta'],
  email: ['Email', 'Work Email', 'Correo', 'Correo electrónico'],
  email_estado: ['Email Status', 'Estado del correo'],
  seniority: ['Seniority'],
  departamentos: ['Departments', 'Sub Departments', 'Departamento'],
  linkedin: ['Person Linkedin Url', 'LinkedIn', 'Linkedin Url', 'Perfil'],
  sitio_web: ['Website', 'Company Website', 'Sitio web', 'Dominio'],
  industria: ['Industry', 'Industria', 'Sector'],
  empleados: ['# Employees', 'Employees', 'Empleados'],
  ciudad: ['City', 'Ciudad'],
  estado_geo: ['State', 'Estado'],
  pais: ['Country', 'País', 'Pais'],
  telefono_directo: ['Work Direct Phone', 'Direct Phone'],
  telefono_movil: ['Mobile Phone'],
  telefono_empresa: ['Corporate Phone', 'Company Phone', 'Teléfono', 'Telefono'],
  apollo_id: ['Apollo Contact Id', 'Apollo Person Id', 'Person Id'],
  apollo_cuenta_id: ['Apollo Account Id', 'Account Id'],
  producto: ['Producto', 'Product', 'Campaña', 'Campana'],
};
export const PRODUCTOS = ['travex', 'despensa', 'combustible'];
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9#]/g, '');

export function mapearEncabezados(encabezados) {
  const porNorm = new Map(encabezados.map((h) => [norm(h), h]));
  const mapa = {}; const usados = new Set();
  for (const [campo, alias] of Object.entries(MAPEO)) {
    for (const a of alias) {
      const h = porNorm.get(norm(a));
      if (h && !usados.has(h)) { mapa[campo] = h; usados.add(h); break; }
    }
  }
  const faltan = [];
  if (!mapa.empresa) faltan.push('Empresa (Company Name)');
  if (!mapa.nombre_completo && !(mapa.nombre_pila || mapa.apellido)) faltan.push('Nombre (First Name / Last Name)');
  return { mapa, faltan, ignoradas: encabezados.filter((h) => !usados.has(h)) };
}

// ---------- Normalización ----------
const GENERICOS = /^(info|contacto|contact|ventas|sales|hola|hello|admin|administracion|rh|recursoshumanos|facturacion|soporte|support|atencion|servicio|noreply|no-reply|marketing|compras)@/i;
const DOMINIOS_LIBRES = new Set(['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'yahoo.com.mx', 'live.com', 'icloud.com', 'prodigy.net.mx']);

export function dominioDe(valor) {
  if (!valor) return null;
  let v = String(valor).trim().toLowerCase();
  if (v.includes('@')) v = v.split('@').pop();
  v = v.replace(/^[a-z]+:\/\//, '').replace(/^www\./, '').split(/[/?#:]/)[0];
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(v) ? v : null;
}
export function claveEmpresa(nombre) {
  return norm(String(nombre ?? '')
    .replace(/\b(s\.?\s?a\.?\s?p\.?\s?i\.?|s\.?\s?a\.?|de\s+c\.?\s?v\.?|s\.?\s?de\s+r\.?\s?l\.?|inc\.?|llc|ltd\.?|corp(oration)?\.?|mexico|méxico)\b/gi, ' '));
}
export function estadoCorreo(email, estadoApollo) {
  if (!email) return 'sin_correo';
  if (GENERICOS.test(email)) return 'buzon_generico';
  const e = norm(estadoApollo || '');
  if (e === 'verified' || e === 'verificado') return 'apollo_verificado';
  return 'sin_verificar'; // Extrapolated, Unavailable, Likely to engage, Guessed… no cuentan como verificados
}
export function areaDe(cargo, departamentos) {
  const t = `${cargo || ''} ${departamentos || ''}`.toLowerCase();
  if (/travel|viaje|viatic|expense|gastos/.test(t)) return 'travel_expense';
  if (/tesor|treasur|cash/.test(t)) return 'tesoreria';
  if (/contral|controller|comptroller|contab|account/.test(t)) return 'contraloria';
  if (/shared service|servicios compartidos|\bssc\b|\bgbs\b/.test(t)) return 'servicios_compartidos';
  if (/indirect/.test(t)) return 'compras_indirectas';
  if (/compras|procure|purchas|sourcing|abastec/.test(t)) return 'compras';
  if (/financ|\bcfo\b|finance/.test(t)) return 'finanzas';
  if (/recursos humanos|human resources|\bhr\b|talent|people/.test(t)) return 'rh';
  if (/\bceo\b|director general|general manager|country manager|presidente/.test(t)) return 'direccion';
  return 'otra';
}

// Convierte un registro del CSV en { empresa, contacto } o { error }
export function normalizarRegistro(r, mapa) {
  const v = (k) => { const x = mapa[k] ? repararTexto(r[mapa[k]] ?? '').trim() : ''; return x || null; };
  const empresa = v('empresa');
  const nombre = v('nombre_completo') || [v('nombre_pila'), v('apellido')].filter(Boolean).join(' ') || null;
  if (!empresa) return { error: 'Sin empresa' };
  const prodTxt = v('producto') ? norm(v('producto')) : null;
  const producto = prodTxt ? PRODUCTOS.find((p) => prodTxt === p || prodTxt.startsWith(p)) : null;
  if (prodTxt && !producto) return { error: `Producto desconocido: «${v('producto')}» (usa travex, despensa o combustible)` };
  if (!nombre) return { error: 'Sin nombre de persona' };
  let email = v('email'); email = email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email.toLowerCase() : null;
  const dominioEmail = email ? dominioDe(email) : null;
  const dominio = dominioDe(v('sitio_web')) || (dominioEmail && !DOMINIOS_LIBRES.has(dominioEmail) ? dominioEmail : null);
  const ubic = [v('ciudad'), v('estado_geo'), v('pais')].filter(Boolean).join(', ') || null;
  const pais = (v('pais') || '').toLowerCase();
  return {
    empresa: { nombre: empresa, clave: claveEmpresa(empresa), dominio, sector: v('industria'), tamano: v('empleados'), sitio_web: v('sitio_web') },
    contacto: {
      nombre, cargo: v('cargo'), email, email_estado: estadoCorreo(email, v('email_estado')),
      area: areaDe(v('cargo'), v('departamentos')), perfil_url: v('linkedin'),
      telefono: v('telefono_directo') || v('telefono_movil') || v('telefono_empresa'),
      relacion_mexico: /mexico|méxico/.test(pais) ? `Apollo: ubicado en ${ubic}` : null,
      ubicacion: ubic, apollo_id: v('apollo_id'), producto,
    },
  };
}

// ---------- Plan de importación ----------
// existentes: { empresas: [{id,nombre,dominio}], contactos: [{id,empresa_id,nombre,email,apollo_id, ...campos}] }
// Reglas: deduplica empresas por dominio y luego por nombre normalizado; contactos por correo, id de Apollo
// o nombre dentro de la misma empresa. Nunca sobrescribe datos existentes: solo rellena campos vacíos.
// Nunca toca etapa, notas, siguiente_accion, baja ni un email_estado de rebote/baja.
const RELLENABLES = ['cargo', 'email', 'area', 'perfil_url', 'telefono', 'relacion_mexico', 'apollo_id'];

export function planificar(registros, mapa, existentes, opciones = {}) {
  const productoBase = PRODUCTOS.includes(opciones.producto) ? opciones.producto : 'travex';
  const empPorDominio = new Map(); const empPorClave = new Map();
  for (const e of existentes.empresas) {
    if (e.dominio) empPorDominio.set(e.dominio, e);
    empPorClave.set(claveEmpresa(e.nombre), e);
  }
  const ctPorEmail = new Map(); const ctPorApollo = new Map(); const ctPorNombre = new Map();
  for (const c of existentes.contactos) {
    if (c.email) ctPorEmail.set(c.email.toLowerCase(), c);
    if (c.apollo_id) ctPorApollo.set(c.apollo_id, c);
    ctPorNombre.set(`${c.empresa_id}|${norm(c.nombre || '')}`, c);
  }
  const plan = { empresas_nuevas: [], empresas_dominio: [], contactos_nuevos: [], contactos_actualizados: [], sin_cambios: [], duplicados_archivo: [], conflictos: [], oportunidades: [], errores: [] };
  const opVistas = new Set();
  const nuevasPorClave = new Map(); const vistos = new Set();

  registros.forEach((r, i) => {
    const filaN = i + 2; // fila 1 = encabezados
    const n = normalizarRegistro(r, mapa);
    if (n.error) { plan.errores.push({ fila: filaN, motivo: n.error }); return; }
    const { empresa: E, contacto: C } = n;

    const llave = C.email || C.apollo_id || `${E.clave}|${norm(C.nombre)}`;
    if (vistos.has(llave)) { plan.duplicados_archivo.push({ fila: filaN, persona: C.nombre, empresa: E.nombre }); return; }
    vistos.add(llave);

    const producto = C.producto || productoBase;
    C.producto = producto;
    // Contacto ya conocido por correo o id de Apollo: se queda en su empresa actual
    const previoFuerte = (C.email && ctPorEmail.get(C.email)) || (C.apollo_id && ctPorApollo.get(C.apollo_id)) || null;
    const empPrevio = previoFuerte?.empresa_id ? existentes.empresas.find((x) => x.id === previoFuerte.empresa_id) : null;

    // Empresa
    let emp = empPrevio || (E.dominio && empPorDominio.get(E.dominio)) || empPorClave.get(E.clave) || null;
    let ref;
    if (emp) {
      ref = { id: emp.id };
      if (E.dominio && !emp.dominio && !plan.empresas_dominio.some((x) => x.id === emp.id)) { plan.empresas_dominio.push({ id: emp.id, dominio: E.dominio }); emp.dominio = E.dominio; empPorDominio.set(E.dominio, emp); }
    } else {
      let nueva = (E.dominio && [...nuevasPorClave.values()].find((x) => x.dominio === E.dominio)) || nuevasPorClave.get(E.clave);
      if (!nueva) { nueva = { ref: `n${nuevasPorClave.size}`, ...E, filas: [] }; nuevasPorClave.set(E.clave, nueva); plan.empresas_nuevas.push(nueva); }
      nueva.filas.push(filaN);
      ref = { nueva: nueva.ref };
    }

    // Oportunidad empresa × producto (una sola vez por par)
    const llaveOp = `${ref.id ?? ref.nueva}|${producto}`;
    if (!opVistas.has(llaveOp)) { opVistas.add(llaveOp); plan.oportunidades.push({ empresa: ref, producto }); }

    // Contacto
    const previo = (previoFuerte?.id ? previoFuerte : null) || (ref.id && ctPorNombre.get(`${ref.id}|${norm(C.nombre)}`)) || null;
    if (previo) {
      const campos = {};
      for (const k of RELLENABLES) if (C[k] && !previo[k] && !(k === 'area' && C[k] === 'otra')) campos[k] = C[k];
      // El estado del correo solo sube cuando el correo es el mismo y aún no estaba verificado ni marcado como rebote/genérico
      const mismoCorreo = (campos.email || previo.email) === C.email;
      if (mismoCorreo && C.email_estado === 'apollo_verificado' && ['sin_verificar', 'sin_correo'].includes(previo.email_estado || 'sin_correo')) campos.email_estado = 'apollo_verificado';
      else if (campos.email && (previo.email_estado || 'sin_correo') === 'sin_correo') campos.email_estado = C.email_estado;
      // Datos distintos a los guardados: no se tocan, se reportan para que Alex decida
      if (previo.email && C.email && previo.email.toLowerCase() !== C.email) plan.conflictos.push({ fila: filaN, id: previo.id, persona: previo.nombre, campo: 'email', actual: previo.email, apollo: C.email, apollo_estado: C.email_estado });
      if (previo.cargo && C.cargo && norm(previo.cargo) !== norm(C.cargo)) plan.conflictos.push({ fila: filaN, id: previo.id, persona: previo.nombre, campo: 'cargo', actual: previo.cargo, apollo: C.cargo });
      if (Object.keys(campos).length) plan.contactos_actualizados.push({ fila: filaN, id: previo.id, persona: previo.nombre, campos });
      else plan.sin_cambios.push({ fila: filaN, id: previo.id, persona: previo.nombre });
    } else {
      plan.contactos_nuevos.push({ fila: filaN, empresa: ref, empresa_nombre: E.nombre, ...C });
      if (C.email) ctPorEmail.set(C.email, { id: null, ...C });
    }
  });
  plan.resumen = {
    filas: registros.length,
    empresas_nuevas: plan.empresas_nuevas.length,
    contactos_nuevos: plan.contactos_nuevos.length,
    contactos_actualizados: plan.contactos_actualizados.length,
    verificados_apollo: plan.contactos_nuevos.filter((c) => c.email_estado === 'apollo_verificado').length,
    sin_cambios: plan.sin_cambios.length,
    duplicados_archivo: plan.duplicados_archivo.length,
    conflictos: plan.conflictos.length,
    oportunidades: plan.oportunidades.length,
    errores: plan.errores.length,
  };
  return plan;
}
