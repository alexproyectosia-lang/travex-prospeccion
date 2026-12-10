import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV, mapearEncabezados, planificar, dominioDe, claveEmpresa, estadoCorreo, areaDe } from '../src/apollo-csv.js';

const CSV = `﻿First Name,Last Name,Title,Company Name,Email,Email Status,Departments,Person Linkedin Url,Website,Industry,# Employees,City,State,Country,Work Direct Phone,Apollo Contact Id
Mayra,Rodallegas,"Gerente de Tesorería, México",Daimler Truck México,mayra.rodallegas@daimlertruck.com,Verified,Finance,https://linkedin.com/in/mayra,https://www.daimlertruck.com,Automotive,10000,Santiago Tianguistenco,Estado de México,Mexico,+52 55 1234,ap1
Juan,Pérez,Travel Manager,Daimler Truck Mexico S.A. de C.V.,juan.perez@daimlertruck.com,Extrapolated,Operations,,daimlertruck.com,Automotive,10000,CDMX,,Mexico,,ap2
Ana,López,CFO,Lennox México,ana@lennox.com,Verified,Finance,,lennox.com,HVAC,500,Monterrey,Nuevo León,Mexico,,ap3
Ana,López,CFO,Lennox México,ana@lennox.com,Verified,Finance,,lennox.com,HVAC,500,Monterrey,Nuevo León,Mexico,,ap3
,,Director,Sin Nombre SA,x@sinnombre.com,Verified,,,,,,,,,,ap4
Federico,Rodríguez,Director General,Caterpillar Crédito,federico.rodriguez@cat.com,Verified,Finance,https://linkedin.com/in/fede,cat.com,Finance,1000,Monterrey,,Mexico,+52 81 9999,ap5
Info,Ventas,Contacto,Caterpillar,info@cat.com,Verified,,,cat.com,,,,,Mexico,,ap6
`;

const existentes = () => ({
  empresas: [{ id: 1, nombre: 'Caterpillar', dominio: null }, { id: 2, nombre: 'Daimler Truck México', dominio: null }],
  contactos: [
    { id: 10, empresa_id: 1, nombre: 'Federico Rodríguez', email: 'federico.rodriguez@cat.com', email_estado: 'publicado_empresa', cargo: 'Director General', perfil_url: null, telefono: null, area: 'direccion', apollo_id: null, notas: 'Nota manual', relacion_mexico: 'BMV' },
    { id: 11, empresa_id: 2, nombre: 'Mayra Rodallegas', email: null, email_estado: 'sin_correo', cargo: null, perfil_url: null, telefono: null, area: null, apollo_id: null },
  ],
});

test('parsea CSV con BOM, comillas y comas internas', () => {
  const { encabezados, registros } = parseCSV(CSV);
  assert.equal(encabezados[0], 'First Name');
  assert.equal(registros.length, 7);
  assert.equal(registros[0].Title, 'Gerente de Tesorería, México');
});
test('acepta punto y coma (Excel en español) y saltos de línea en campos', () => {
  const { registros } = parseCSV('Nombre;Empresa;Notas\r\n"Ana";"ACME";"línea 1\nlínea 2"\r\n');
  assert.equal(registros[0].Notas, 'línea 1\nlínea 2');
  assert.equal(registros[0].Empresa, 'ACME');
});
test('mapea encabezados de Apollo y reporta faltantes', () => {
  const { mapa, faltan } = mapearEncabezados(parseCSV(CSV).encabezados);
  assert.equal(mapa.empresa, 'Company Name'); assert.equal(mapa.email_estado, 'Email Status'); assert.equal(mapa.apollo_id, 'Apollo Contact Id');
  assert.deepEqual(faltan, []);
  assert.deepEqual(mapearEncabezados(['Email']).faltan.length, 2);
});
test('normalizaciones', () => {
  assert.equal(dominioDe('https://www.cat.com/es_MX'), 'cat.com');
  assert.equal(dominioDe('ana@Lennox.com'), 'lennox.com');
  assert.equal(claveEmpresa('Daimler Truck Mexico S.A. de C.V.'), claveEmpresa('Daimler Truck México'));
  assert.equal(estadoCorreo('a@b.com', 'Verified'), 'apollo_verificado');
  assert.equal(estadoCorreo('a@b.com', 'Extrapolated'), 'sin_verificar');
  assert.equal(estadoCorreo('info@b.com', 'Verified'), 'buzon_generico');
  assert.equal(areaDe('Gerente de Tesorería', ''), 'tesoreria');
  assert.equal(areaDe('Travel Manager', ''), 'travel_expense');
});
test('plan: deduplica, rellena vacíos y no sobrescribe lo manual', () => {
  const { encabezados, registros } = parseCSV(CSV);
  const { mapa } = mapearEncabezados(encabezados);
  const p = planificar(registros, mapa, existentes());
  // Mayra existente sin correo → se rellenan correo verificado, cargo, perfil, teléfono, apollo_id
  const mayra = p.contactos_actualizados.find((c) => c.id === 11);
  assert.equal(mayra.campos.email, 'mayra.rodallegas@daimlertruck.com');
  assert.equal(mayra.campos.email_estado, 'apollo_verificado');
  assert.equal(mayra.campos.cargo, 'Gerente de Tesorería, México');
  // Federico existente: no se cambia cargo, correo, estado publicado_empresa ni relación; solo se rellenan vacíos
  const fede = p.contactos_actualizados.find((c) => c.id === 10);
  assert.deepEqual(Object.keys(fede.campos).sort(), ['apollo_id', 'perfil_url', 'telefono']);
  // Juan entra a Daimler existente (nombre con S.A. de C.V.), no crea empresa nueva
  const juan = p.contactos_nuevos.find((c) => c.nombre === 'Juan Pérez');
  assert.deepEqual(juan.empresa, { id: 2 }); assert.equal(juan.email_estado, 'sin_verificar');
  // Lennox es nueva, una sola vez; Ana duplicada en el archivo
  assert.equal(p.empresas_nuevas.length, 1); assert.equal(p.empresas_nuevas[0].dominio, 'lennox.com');
  assert.equal(p.duplicados_archivo.length, 1);
  // Fila sin nombre → error; info@ → buzón genérico
  assert.equal(p.errores[0].motivo, 'Sin nombre de persona');
  assert.equal(p.contactos_nuevos.find((c) => c.email === 'info@cat.com').email_estado, 'buzon_generico');
  // Caterpillar y Daimler reciben dominio
  assert.deepEqual(p.empresas_dominio.map((x) => x.id).sort(), [1, 2]);
  assert.equal(p.resumen.contactos_nuevos, 3);
});
test('reimportar el mismo archivo no duplica nada', () => {
  const { encabezados, registros } = parseCSV(CSV);
  const { mapa } = mapearEncabezados(encabezados);
  const ex = existentes();
  const p1 = planificar(registros, mapa, ex);
  // Simula aplicar el plan
  let id = 100;
  const empIds = {};
  for (const e of p1.empresas_nuevas) { empIds[e.ref] = id; ex.empresas.push({ id: id++, nombre: e.nombre, dominio: e.dominio }); }
  for (const d of p1.empresas_dominio) ex.empresas.find((e) => e.id === d.id).dominio = d.dominio;
  for (const c of p1.contactos_actualizados) Object.assign(ex.contactos.find((x) => x.id === c.id), c.campos);
  for (const c of p1.contactos_nuevos) ex.contactos.push({ id: id++, empresa_id: c.empresa.id ?? empIds[c.empresa.nueva], ...c });
  const p2 = planificar(registros, mapa, ex);
  assert.equal(p2.resumen.contactos_nuevos, 0);
  assert.equal(p2.resumen.empresas_nuevas, 0);
  assert.equal(p2.resumen.contactos_actualizados, 0);
});
test('reporta conflictos sin sobrescribir', () => {
  const { encabezados, registros } = parseCSV('First Name,Last Name,Title,Company Name,Email,Email Status\nMayra,Rodallegas,CFO,Daimler Truck México,otra@daimlertruck.com,Verified\n');
  const ex = existentes(); ex.contactos[1].email = 'mayra@daimlertruck.com'; ex.contactos[1].cargo = 'Tesorera';
  const p = planificar(registros, mapearEncabezados(encabezados).mapa, ex);
  assert.deepEqual(p.conflictos.map((c) => c.campo).sort(), ['cargo', 'email']);
  const campos = p.contactos_actualizados[0]?.campos || {};
  assert.ok(!('email' in campos) && !('cargo' in campos) && !('email_estado' in campos));
});
test('producto por defecto, por fila y oportunidades únicas', () => {
  const csv = 'First Name,Last Name,Company Name,Email,Producto\nA,Uno,Lennox México,a@lennox.com,\nB,Dos,Lennox México,b@lennox.com,Despensa\nC,Tres,Lennox,c@lennox.com,despensa\nD,Cuatro,Otra,d@otra.com,gasolina\n';
  const { encabezados, registros } = parseCSV(csv);
  const p = planificar(registros, mapearEncabezados(encabezados).mapa, { empresas: [], contactos: [] }, { producto: 'combustible' });
  assert.deepEqual(p.contactos_nuevos.map((c) => c.producto), ['combustible', 'despensa', 'despensa']);
  assert.deepEqual(p.oportunidades.map((o) => o.producto), ['combustible', 'despensa']);
  assert.match(p.errores[0].motivo, /Producto desconocido/);
  const p2 = planificar(registros.slice(0, 1), mapearEncabezados(encabezados).mapa, { empresas: [], contactos: [] });
  assert.equal(p2.contactos_nuevos[0].producto, 'travex');
});
