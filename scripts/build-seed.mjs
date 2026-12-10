// Genera migrations/0002_seed.sql con los datos reales del 10 dic 2026.
// Uso: node scripts/build-seed.mjs <dir-prospeccion> <dir-radar>
// Lee: leads-nuevos-2026-12-10.csv, leads-nuevos-2026-12-10.md, radar-2026-12-10.md
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [dirP = '/mnt/project-files/prospeccion', dirR = '/mnt/project-files/radar-competencia'] = process.argv.slice(2);
const HOY = '2026-12-10';
const leer = (p) => readFileSync(p, 'utf8');

// ---------- utilidades ----------
const q = (v) => (v === null || v === undefined || v === '' ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
function csv(texto) {
  const filas = [];
  for (const linea of texto.trim().split(/\r?\n/)) {
    const celdas = []; let cur = ''; let dentro = false;
    for (let i = 0; i < linea.length; i++) {
      const c = linea[i];
      if (c === '"') { if (dentro && linea[i + 1] === '"') { cur += '"'; i++; } else dentro = !dentro; }
      else if (c === ',' && !dentro) { celdas.push(cur); cur = ''; }
      else cur += c;
    }
    celdas.push(cur); filas.push(celdas);
  }
  const [h, ...resto] = filas;
  return resto.map((f) => Object.fromEntries(h.map((k, i) => [k, (f[i] ?? '').trim()])));
}
// Borradores en markdown: "### Título" + "**Asunto:** ..." + cuerpo hasta el siguiente encabezado
function borradores(md) {
  const out = [];
  const partes = md.split(/^### /m).slice(1);
  for (const p of partes) {
    const [titulo, ...lineas] = p.split('\n');
    const texto = lineas.join('\n');
    const m = texto.match(/\*\*Asunto:\*\*\s*(.+)\n([\s\S]*)/);
    if (!m) continue;
    const cuerpo = m[2].split(/^(?:## |---)/m)[0].trim();
    out.push({ titulo: titulo.trim(), asunto: m[1].trim(), cuerpo });
  }
  return out;
}
function borrador(lista, inicio) {
  const b = lista.find((x) => x.titulo.toLowerCase().includes(inicio.toLowerCase()));
  if (!b) throw new Error(`No encontré el borrador «${inicio}»`);
  return b;
}

// ---------- construcción ----------
const sql = ['-- Datos iniciales Travex. Generado por scripts/build-seed.mjs. UTF-8.', 'PRAGMA foreign_keys = ON;'];
let idE = 0, idS = 0, idF = 0, idC = 0, idM = 0;
const empresas = new Map();
const fuentes = new Map();

function empresa(nombre, d = {}) {
  if (empresas.has(nombre)) return empresas.get(nombre);
  const id = ++idE; empresas.set(nombre, id);
  sql.push(`INSERT INTO empresas (id,nombre,sector,etapa,senal,lote,siguiente_accion,notas) VALUES (${id},${q(nombre)},${q(d.sector)},${q(d.etapa || 'investigacion')},${q(d.senal)},${q(d.lote)},${q(d.accion)},${q(d.notas)});`);
  return id;
}
function sede(empresaId, tipo, nombre, ciudad, notas) {
  const id = ++idS;
  sql.push(`INSERT INTO sedes (id,empresa_id,tipo,nombre,ciudad,notas) VALUES (${id},${empresaId},${q(tipo)},${q(nombre)},${q(ciudad)},${q(notas)});`);
  return id;
}
function fuente(url, descripcion, tipo, consultado = HOY) {
  const k = `${url}|${descripcion}`;
  if (fuentes.has(k)) return fuentes.get(k);
  const id = ++idF; fuentes.set(k, id);
  sql.push(`INSERT INTO fuentes (id,url,descripcion,tipo,consultado) VALUES (${id},${q(url)},${q(descripcion)},${q(tipo)},${q(consultado)});`);
  return id;
}
function contacto(d) {
  const id = ++idC;
  sql.push(`INSERT INTO contactos (id,empresa_id,sede_id,nombre,cargo,area,relacion_mexico,email,email_estado,perfil_url,fuente_id,rol,siguiente_accion,creditos_apollo,notas) VALUES (${id},${d.empresa},${q(d.sede)},${q(d.nombre)},${q(d.cargo)},${q(d.area)},${q(d.mexico)},${q(d.email)},${q(d.estado || 'sin_correo')},${q(d.perfil)},${q(d.fuente)},${q(d.rol || 'principal')},${q(d.accion)},${d.creditos || 0},${q(d.notas)});`);
  return id;
}
function mensaje(d) {
  const id = ++idM;
  sql.push(`INSERT INTO mensajes (id,empresa_id,contacto_id,destinatario,asunto,cuerpo,estado,requiere_revision) VALUES (${id},${d.empresa},${q(d.contacto)},${q(d.para)},${q(d.asunto)},${q(d.cuerpo)},'borrador',${d.revision ? 1 : 0});`);
  return id;
}
function actividad(empresaId, tipo, detalle, contactoId = null) {
  sql.push(`INSERT INTO actividades (empresa_id,contacto_id,tipo,detalle,autor,fecha) VALUES (${q(empresaId)},${q(contactoId)},${q(tipo)},${q(detalle)},'Claude','${HOY} 18:45:00');`);
}

const leadsCsv = csv(leer(join(dirP, 'leads-nuevos-2026-12-10.csv')));
const leadsMd = borradores(leer(join(dirP, 'leads-nuevos-2026-12-10.md')));
const radarMd = leer(join(dirR, 'radar-2026-12-10.md'));
const radarBorr = borradores(radarMd);

// ===== Lote 1 =====
const L1 = 'Lote 1';
// Caterpillar
const cat = empresa('Caterpillar', { sector: 'Maquinaria / manufactura', lote: L1, accion: 'Pedir canalización a Finanzas o Compras Indirectas de Caterpillar México; buscar en Apollo T&E de plantas (Monterrey, Torreón, Acuña)' });
const catCred = sede(cat, 'razon_social', 'Caterpillar Crédito, SOFOM', 'Monterrey', 'Brazo financiero, no plantas');
const fCat = fuente('https://www.bmv.com.mx/en/issuers/profile/CATFIN-7645', 'Ficha de emisora BMV de Caterpillar Crédito', 'registro');
const pedro = contacto({ empresa: cat, sede: catCred, nombre: 'Pedro Federico Wence Rodríguez Giacinti', cargo: 'Director General, Caterpillar Crédito', area: 'direccion', mexico: 'Filial financiera en Monterrey', email: 'federico.rodriguez@cat.com', estado: 'publicado_empresa', fuente: fCat, rol: 'canalizacion', accion: 'Pedir canalización a Finanzas o Compras Indirectas de Caterpillar México', notas: 'Correo publicado en ficha BMV; vigencia no confirmada; no verificado por Apollo. Cargo no ideal.' });
contacto({ empresa: cat, sede: catCred, nombre: 'Laura Romero Rojas', cargo: 'Director de Finanzas, Caterpillar Crédito', area: 'finanzas', mexico: 'Filial financiera en Monterrey', fuente: fCat, accion: 'Revelar correo en Apollo (1 crédito)' });
actividad(cat, 'investigacion', 'Ficha BMV de Caterpillar Crédito revisada. 0 contactos listos.', pedro);

// Lennox
const len = empresa('Lennox', { sector: 'Manufactura (HVAC)', lote: L1, accion: 'Apollo: Lennox, México, cargos Plant Controller / Finance Manager / Procurement' });
sede(len, 'razon_social', 'Industrias Lennox de México', null, null);
sede(len, 'planta', 'Planta Monterrey', 'Monterrey', null);
sede(len, 'planta', 'Planta Saltillo', 'Saltillo', null);
const fLen = fuente('https://mxcareers-lennox.icims.com/jobs/48466/manager%2c-procurement/job', 'Vacante Procurement Manager Lennox México (confirma área local)', 'sitio_empresa');
actividad(len, 'investigacion', `Vacantes (Accounting Supervisor, Procurement Manager) confirman áreas locales. Sin nombre confirmado. Fuente #${fLen}.`);

// Daimler
const dai = empresa('Daimler Truck México', { sector: 'Automotriz', lote: L1, etapa: 'listo', accion: 'Confirmar si Mayra lleva viáticos y en qué planta; buscar Finanzas de planta Saltillo o Compras Indirectas' });
const salt = sede(dai, 'planta', 'Planta Saltillo', 'Saltillo', 'Director de planta: Jorge Verástegui (mexicoindustry.com, 2025)');
const fApollo = fuente(null, 'Apollo, portal web (consulta previa de Alex; 1 crédito)', 'apollo', '2026-12-09');
const mayra = contacto({ empresa: dai, nombre: 'Mayra Rodallegas', cargo: 'Purchasing Manager', area: 'compras', mexico: 'Daimler Truck México (planta y responsabilidad sobre viáticos sin confirmar)', email: 'mayra_cecilia.rodallegas@daimlertruck.com', estado: 'apollo_verificado', fuente: fApollo, accion: 'Enviar correo 1 y pedir canalización si no lleva viáticos', creditos: 1, notas: 'Registro manual conservado de la plataforma anterior. Fecha exacta de la consulta en Apollo no recuperada.' });
const fDaiNota = fuente('https://mexicoindustry.com/noticia/daimler-truck-impulsa-manufactura-en-mexico-con-designaciones-estrategicas', 'Nota de designaciones Daimler Truck México (2025)', 'prensa');
contacto({ empresa: dai, sede: salt, nombre: 'Jorge Verástegui', cargo: 'Director de planta Saltillo', area: 'direccion', mexico: 'Planta Saltillo', fuente: fDaiNota, rol: 'referencia', accion: 'Referencia para ubicar Finanzas de planta' });
mensaje({ empresa: dai, contacto: mayra, para: 'mayra_cecilia.rodallegas@daimlertruck.com', revision: true,
  asunto: 'Viáticos del personal de planta en Daimler Truck México',
  cuerpo: 'Hola, Mayra:\n\nLe escribo porque en plantas automotrices como las de Daimler Truck México, los viáticos y gastos de viaje del personal de operación, mantenimiento y supervisión suelen manejarse con anticipos y reembolsos que Compras y Finanzas tienen que conciliar cada cierre.\n\nEn Onecard y Travex damos tarjetas de viáticos y combustible por colaborador, con límites por categoría y planta y comprobación con CFDI, para que el gasto se vea en tiempo real.\n\n¿Le parece si conversamos 20 minutos la próxima semana? Si el tema lo lleva otra área, como Finanzas de planta o Compras Indirectas, le agradecería que me indicara con quién.\n\nSaludos,\nAlejandro Gutiérrez\nDirector Comercial, Onecard / Travex' });
actividad(dai, 'nota', 'Borrador nuevo para Mayra: el texto del borrador original no se recuperó (plataforma anterior sin acceso). El borrador al buzón corporativo general tampoco se recuperó.', mayra);

// Mercado Libre
const meli = empresa('Mercado Libre', { sector: 'Comercio electrónico / logística', lote: L1, senal: 'Testimonio en Mendel (recuperación de facturas, SAT): usa competidor', accion: 'Apollo: revelar correo de Alejandra Vázquez (Cash Management) o Compras Indirectas / Travel / Tesorería México' });
sede(meli, 'razon_social', 'Mercado Lending', null, 'Emite deuda en BIVA');
const fMendel = fuente('https://mendel.com/?p=8195', 'Testimonios de clientes Mendel', 'sitio_empresa');
const ale = contacto({ empresa: meli, nombre: 'Alejandra Vázquez', cargo: 'Cash Management Manager', area: 'tesoreria', mexico: 'Testimonio menciona SAT (México); cargo sin fecha', fuente: fMendel, accion: 'Revelar correo en Apollo (1 crédito)' });
const bMeli = borrador(radarBorr, 'Mercado Libre');
mensaje({ empresa: meli, contacto: ale, asunto: bMeli.asunto, cuerpo: bMeli.cuerpo });

// Mobility Global
const mob = empresa('Mobility Global', { lote: L1, etapa: 'pausa', accion: 'Alex confirma cuál empresa es: Mobility Global, Inc. (EE. UU.) o Mobility ADO (México)',
  notas: '«Mobility Global, Inc.» (BMV: MBGL) es la escisión de S&P Global Mobility (CARFAX), con sede en EE. UU. Si la cuenta es Mobility ADO (autobuses, México), es otra empresa; solo hay Director Legal en theorg.com, sin verificar.' });
fuente('https://simplywall.st/stocks/mx/commercial-services/bmv-mbgl/mobility-global-shares/management', 'Directivos Mobility Global (MBGL)', 'otro');

// Registros previos conservados
for (const n of ['LEGO', 'Callaway', 'ESGARI']) {
  const id = empresa(n, { etapa: 'pausa', lote: 'Registro previo', accion: 'Recuperar historial de la plataforma anterior', notas: 'Registro previo de la plataforma en ChatGPT Sites. Contactos, borradores e historial no recuperados.' });
}
const previo = empresa('Sin empresa asignada', { etapa: 'pausa', lote: 'Registro previo', accion: 'Alex indica a qué empresa pertenece cada registro' });
const mel = contacto({ empresa: previo, nombre: 'Melissa Campos', rol: 'principal', estado: 'rebote', accion: 'No escribir a esta dirección. Confirmar empresa y buscar dirección alternativa',
  notas: 'Rebote conocido en la plataforma anterior. Correo y empresa no recuperados.' });
actividad(previo, 'rebote', 'Rebote conocido de Melissa Campos conservado como registro manual.', mel);

// ===== Leads nuevos (BMV) =====
const borrIdx = { 'Grupo Pochteca': 'Pochteca', 'Grupo Rotoplas': 'Rotoplas', PINFRA: 'PINFRA', KUO: 'KUO', Vitro: 'Vitro', 'Grupo Simec': 'Simec' };
const areaDe = (cargo) => /tesor/i.test(cargo) ? 'tesoreria' : /inversion/i.test(cargo) ? 'otra' : 'finanzas';
for (const f of leadsCsv) {
  if (f.empresa === 'Caterpillar Crédito') continue; // ya está como razón social de Caterpillar
  const canal = f.estado === 'Canalización';
  const e = empresa(f.empresa, { sector: f.sector, lote: 'Leads BMV 2026-12-10', etapa: canal ? 'investigacion' : 'listo', accion: f.proxima_accion });
  const fu = fuente(f.fuente, `Ficha de emisora BMV de ${f.empresa}`, 'registro', f.fecha_consulta);
  const c = contacto({ empresa: e, nombre: f.persona, cargo: f.cargo, area: areaDe(f.cargo), mexico: 'Emisora mexicana listada en BMV',
    email: f.correo, estado: 'publicado_empresa', fuente: fu, rol: canal ? 'canalizacion' : 'principal', accion: canal ? 'Pedir canalización a Finanzas / Compras' : f.proxima_accion,
    notas: 'Correo publicado por la empresa en su ficha BMV. No verificado por Apollo; puede estar desactualizado.' });
  if (canal) {
    const dir = f.proxima_accion.replace(/^Apollo:\s*/, '');
    contacto({ empresa: e, nombre: dir, cargo: 'Director de Finanzas / Administración (según ficha BMV)', area: 'finanzas', mexico: 'Emisora mexicana listada en BMV', fuente: fu, accion: 'Revelar correo en Apollo (1 crédito)' });
  } else {
    const b = borrador(leadsMd, borrIdx[f.empresa]);
    mensaje({ empresa: e, contacto: c, para: f.correo, asunto: b.asunto, cuerpo: b.cuerpo });
  }
  actividad(e, 'importacion', `Lead importado del lote BMV del ${HOY}.`, c);
}
for (const [n, nota] of [['GCC', 'Solo buzón genérico investors@gcc.com; Dir. Finanzas Maik Strecker'], ['Industrias CH', 'Correo incompleto en la ficha BMV; Directora de Finanzas Guadalupe Torreblanca Ybarra']]) {
  empresa(n, { lote: 'Leads BMV 2026-12-10', etapa: 'pausa', accion: 'Apollo: revelar Dirección de Finanzas', notas: `Descartado por ahora. ${nota}.` });
}

// ===== Radar de competencia =====
const filas = radarMd.split('\n').filter((l) => /^\| \d+ \|/.test(l)).map((l) => l.split('|').slice(1, -1).map((x) => x.trim().replace(/\*\*/g, '')));
const urls = {
  Viakable: 'https://news.sap.com/latinamerica/2026/06/viakable-estandariza-la-gestion-de-viajes-y-gastos-en-toda-su-division-con-sap-concur/',
  Nissan: 'https://www.concur.com.mx/sites/mx/files/acn/brochure_concur_nissan_g.pdf',
  'Productos Rich': 'https://www.concur.com.mx/sites/mx/files/acn/brochure_concur_productosrich.pdf',
  Vitalmex: 'https://www.concur.com.mx/sites/mx/files/acn/vitalmex_case_study_2025_es-mx.pdf',
  TelevisaUnivision: 'https://news.sap.com/latinamerica/2022/05/organizaciones-mexicanas-lideres-mejoran-su-gestion-del-gasto-empresarial-con-la-ayuda-de-soluciones-de-sap-basadas-en-la-nube/',
  'Mercado Libre': 'https://mendel.com/?p=8195', Minigrip: 'https://mendel.com/?p=11184', 'Grupo Filoa': 'https://mendel.com/?p=11184', Merck: 'https://mendel.com/?p=11184',
  'Bolsa Mexicana': 'https://www.clara.com/es-co/clientes', RLH: 'https://www.clara.com/es-co/testimonial/rlh-properties', 'Smart Fit': 'https://www.clara.com/es-co/clientes',
};
const urlDe = (emp) => Object.entries(urls).find(([k]) => emp.includes(k))?.[1] || 'https://www.clara.com/es-mx/testimoniales';
const relev = (ev) => /^Alta/.test(ev) ? 'alta' : /^Media/.test(ev) ? 'media' : 'baja';
for (const [num, emp, sector, prov, uso, alcance, fecha, evid, persona, , accion] of filas) {
  const competidor = prov.split(/[ (]/)[0];
  const url = urlDe(emp);
  sql.push(`INSERT INTO competencia (competidor,hallazgo,url,fecha,relevancia) VALUES (${q(competidor)},${q(`${emp}: ${prov}. Uso: ${uso}. Alcance: ${alcance}. Evidencia: ${evid}. Fecha de la fuente: ${fecha}.`)},${q(url)},'${HOY}',${q(relev(evid))});`);
  if (Number(num) >= 13) continue; // listas de logos: solo referencia de mercado
  const nombre = emp.replace(/ \(.*\)$/, '');
  const e = empresas.get(nombre) || empresa(nombre, { sector, lote: 'Radar 2026-12-10', senal: `Usa ${prov} (${uso}); evidencia ${evid}`, accion });
  if (empresas.get(nombre) === e && nombre === 'Mercado Libre') continue; // ya creada con su contacto
  const fu = fuente(url, `Radar de competencia: ${prov} en ${nombre}`, 'sitio_empresa');
  if (persona && persona !== 'Ninguna' && !persona.startsWith('Ninguna')) {
    for (const p of persona.split(';')) {
      const m = p.trim().match(/^(.+?),\s*(.+)$/) || p.trim().match(/^(.+?)\s*\((.+)\)$/);
      if (!m) continue;
      const c = contacto({ empresa: e, nombre: m[1].trim(), cargo: m[2].trim(), area: /tesor/i.test(m[2]) ? 'tesoreria' : /financ|cfo|contad/i.test(m[2]) ? 'finanzas' : /travel/i.test(m[2]) ? 'travel_expense' : 'otra',
        mexico: /pa[ií]s sin confirmar|Argentina/.test(evid) ? null : 'Según fuente del proveedor', fuente: fu, rol: /TI|IT |SAP|Aplicaciones/.test(m[2]) ? 'referencia' : 'principal', accion: 'Confirmar cargo vigente y revelar correo en Apollo' });
      const borr = radarBorr.find((b) => b.titulo.startsWith(nombre.split(' ')[0]) && b.titulo.includes(m[1].trim().split(' ')[0]));
      if (borr && !/Bolsa Mexicana|RLH/.test(nombre)) mensaje({ empresa: e, contacto: c, asunto: borr.asunto, cuerpo: borr.cuerpo });
      // Plantilla BMV / RLH
      if (/Bolsa Mexicana|RLH/.test(nombre)) {
        const t = borrador(radarBorr, 'Bolsa Mexicana');
        const nom = m[1].trim().split(' ')[0];
        mensaje({ empresa: e, contacto: c, asunto: t.asunto.replace('[Empresa]', nombre), cuerpo: t.cuerpo.replaceAll('[Empresa]', nombre).replace('[Nombre]', nom) });
      }
    }
  }
  if (nombre.startsWith('Viakable')) {
    const b = borrador(radarBorr, 'Viakable');
    mensaje({ empresa: e, asunto: b.asunto, cuerpo: b.cuerpo, revision: true });
  }
}

// ===== Ejecuciones reales registradas hoy =====
sql.push(`INSERT INTO ejecuciones (agente,inicio,fin,estado,modo,resultados,resumen,incidencias) VALUES
('prospeccion_diaria','${HOY} 18:33:00','${HOY} 18:37:00','parcial','manual',6,'Lote BMV: 12 leads con correo publicado por la empresa; 6 listos para contactar, 5 de canalización. Cuentas del lote 1: 0 listos nuevos.','Apollo no consultado: sin navegador conectado. 0 créditos usados.'),
('radar_competencia','${HOY} 18:37:00','${HOY} 18:37:00','parcial','manual',15,'15 hallazgos (SAP Concur, Mendel, Clara). 0 contactos listos.','Apollo no consultado. Edenred, Toka, Up Sí Vale y Pluxee no publican clientes.'),
('apollo_check','${HOY} 18:31:00','${HOY} 18:31:00','error','manual',0,'Plan Free: el endpoint del agente de búsqueda por API fue rechazado (reportado por Alex). El portal web sí funciona.','Sin navegador conectado en esta sesión; saldo de créditos no verificado hoy.'),
('importacion','${HOY} 18:45:00','${HOY} 18:45:00','ok','plataforma',0,'Carga inicial de la plataforma nueva desde los archivos del 10 dic 2026.',NULL);`);
sql.push(`INSERT INTO ajustes (clave,valor) VALUES ('apollo_creditos_ultimo','65'),('apollo_creditos_fecha','consulta previa de Alex (fecha no registrada)'),('buzon','agutierrez@onecard.mx'),('buzon_estado','sin conectar: borradores y registro manual');`);

writeFileSync(new URL('../migrations/0002_seed.sql', import.meta.url), sql.join('\n') + '\n', 'utf8');
console.log(`Empresas ${idE} · sedes ${idS} · fuentes ${idF} · contactos ${idC} · mensajes ${idM}`);
