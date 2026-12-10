// Travex · interfaz. Todo el texto se inserta escapado.
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const vista = $('#vista');

async function api(ruta, opts = {}) {
  const r = await fetch(`/api${ruta}`, { headers: { 'content-type': 'application/json; charset=utf-8' }, credentials: 'same-origin', ...opts, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || `Error ${r.status}`);
  return d;
}
function aviso(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove('ver'), 2200); }
async function copiar(t, que) { try { await navigator.clipboard.writeText(t); aviso(`${que} copiado`); } catch { aviso('No se pudo copiar'); } }

const ETQ_EMAIL = { apollo_verificado: ['Verificado por Apollo', 'ok'], publicado_empresa: ['Publicado por la empresa', 'ok'], sin_verificar: ['Sin verificar', 'warn'], rebote: ['Rebote', 'bad'], buzon_generico: ['Buzón genérico', 'warn'], formulario: ['Solo formulario', 'warn'], sin_correo: ['Sin correo', ''] };
const ETQ_MSG = { borrador: ['Borrador', 'pri'], enviado: ['Enviado', ''], respuesta_humana: ['Respuesta humana', 'ok'], respuesta_automatica: ['Respuesta automática', 'warn'], rebote: ['Rebote', 'bad'], reunion: ['Reunión', 'ok'], baja: ['Baja', 'bad'] };
const ETAPAS = { investigacion: 'Investigación', listo: 'Listo', contactado: 'Contactado', respondio: 'Respondió', reunion: 'Reunión', propuesta: 'Propuesta', ganado: 'Ganado', perdido: 'Perdido', pausa: 'En pausa' };
const chip = (m, k) => { const [t, c] = m[k] || [k || '—', '']; return `<span class="chip ${c}">${esc(t)}</span>`; };
const fecha = (s) => s ? esc(String(s).slice(0, 16).replace('T', ' ')) : '—';
const fuente = (r) => r.fuente_url ? `<a href="${esc(r.fuente_url)}" target="_blank" rel="noopener noreferrer">${esc(r.fuente || 'Fuente')}</a>${r.fuente_fecha ? ` <span class="mut">(${esc(r.fuente_fecha)})</span>` : ''}` : esc(r.fuente || '—');
const vacio = (t) => `<p class="vacio">${esc(t)}</p>`;

// ---------- Editor de correo ----------
let msgCache = new Map();
async function abrirMensaje(id, alGuardar) {
  const m = msgCache.get(id) || await api(`/mensajes/${id}`);
  const dlg = $('#dlg'); const f = $('#dlg-form');
  f.innerHTML = `
    <div class="fila"><strong>${esc(m.empresa)}</strong>${m.persona ? ` · ${esc(m.persona)}` : ''}${m.cargo ? ` <span class="mut">${esc(m.cargo)}</span>` : ''} ${chip(ETQ_MSG, m.estado)} ${m.listo ? '<span class="chip ok">Listo para contactar</span>' : ''}</div>
    <label>Para <div class="fila"><input name="destinatario" value="${esc(m.correo || '')}" placeholder="Sin destinatario directo" style="flex:1"><button type="button" data-c="destinatario">Copiar</button></div></label>
    <div class="mut">Estado del correo: ${m.email_estado ? chip(ETQ_EMAIL, m.email_estado) : '—'} · Fuente: ${fuente(m)}</div>
    <label>Asunto <div class="fila"><input name="asunto" value="${esc(m.asunto)}" style="flex:1"><button type="button" data-c="asunto">Copiar</button></div></label>
    <label>Cuerpo <textarea name="cuerpo">${esc(m.cuerpo)}</textarea></label>
    <div class="fila"><button type="button" data-c="cuerpo">Copiar cuerpo</button><button type="button" data-c="todo">Copiar todo</button></div>
    <div class="fila">
      <label>Registrar estado <select name="estado">${Object.entries(ETQ_MSG).map(([k, [t]]) => `<option value="${k}" ${k === m.estado ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <label>Próximo seguimiento <input type="date" name="proximo_seguimiento" value="${esc((m.proximo_seguimiento || '').slice(0, 10))}"></label>
      <label><span>Revisión</span><select name="requiere_revision"><option value="0">No</option><option value="1" ${m.requiere_revision ? 'selected' : ''}>Pendiente de mi decisión</option></select></label>
    </div>
    <p class="mut">La plataforma no envía correos. Copia el texto a tu buzón y registra aquí «Enviado» cuando lo mandes.</p>
    <div class="acciones"><button value="cancel" formnovalidate>Cerrar</button><button type="button" class="pri" id="guardar">Guardar</button></div>`;
  const val = (n) => f.elements[n].value;
  f.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => {
    const k = b.dataset.c;
    if (k === 'todo') copiar(`Para: ${val('destinatario')}\nAsunto: ${val('asunto')}\n\n${val('cuerpo')}`, 'Correo');
    else copiar(val(k), { destinatario: 'Destinatario', asunto: 'Asunto', cuerpo: 'Cuerpo' }[k]);
  });
  $('#guardar', f).onclick = async () => {
    const body = { destinatario: val('destinatario'), asunto: val('asunto'), cuerpo: val('cuerpo'), requiere_revision: val('requiere_revision') === '1' };
    if (val('estado') !== m.estado) body.estado = val('estado');
    const ps = val('proximo_seguimiento'); if (ps !== (m.proximo_seguimiento || '').slice(0, 10)) body.proximo_seguimiento = ps ? `${ps} 09:00:00` : '';
    try { await api(`/mensajes/${id}`, { method: 'PATCH', body }); aviso('Guardado'); dlg.close(); msgCache.delete(id); alGuardar?.(); } catch (e) { aviso(e.message); }
  };
  dlg.showModal();
}

function tablaMensajes(filas, recargar) {
  if (!filas.length) return vacio('No hay registros con estos filtros.');
  filas.forEach((r) => msgCache.set(r.id, r));
  setTimeout(() => vista.querySelectorAll('[data-msg]').forEach((b) => b.onclick = () => abrirMensaje(Number(b.dataset.msg), recargar)));
  return `<div class="tabla-env responsive"><table><thead><tr><th>Empresa</th><th>Persona</th><th>Cargo</th><th>Correo directo</th><th>Estado</th><th>Fuente</th><th>Asunto</th></tr></thead><tbody>
  ${filas.map((r) => `<tr class="${r.listo ? 'listo' : ''}">
    <td data-l="Empresa"><a href="#cuenta/${r.empresa_id}">${esc(r.empresa)}</a>${r.listo ? '<br><span class="chip ok">Listo</span>' : ''}</td>
    <td data-l="Persona">${esc(r.persona || '—')}${r.rol && r.rol !== 'principal' ? ` <span class="chip">${esc(r.rol === 'canalizacion' ? 'Canalización' : 'Referencia')}</span>` : ''}</td>
    <td data-l="Cargo">${esc(r.cargo || '—')}</td>
    <td data-l="Correo">${r.correo ? `${esc(r.correo)}<br>${chip(ETQ_EMAIL, r.email_estado)}` : '<span class="chip warn">Sin correo directo</span>'}</td>
    <td data-l="Estado">${chip(ETQ_MSG, r.estado)}${r.requiere_revision ? ' <span class="chip warn">Revisar</span>' : ''}</td>
    <td data-l="Fuente">${fuente(r)}</td>
    <td data-l="Asunto"><button class="link" data-msg="${r.id}">${esc(r.asunto)}</button></td></tr>`).join('')}
  </tbody></table></div>`;
}

// ---------- Vistas ----------
const V = {};
V.hoy = async () => {
  const d = await api('/hoy');
  vista.innerHTML = `<h1>Hoy</h1>
  <div class="grid">
    <a class="tarjeta" href="#correos?listos=1"><div class="cifra">${d.listos.length}</div><div class="etq">contactos listos para escribir</div></a>
    <a class="tarjeta" href="#panel/respuestas_humanas"><div class="cifra">${d.respuestas.length}</div><div class="etq">respuestas y reuniones</div></a>
    <a class="tarjeta" href="#panel/seguimientos_vencidos"><div class="cifra">${d.vencidos.length}</div><div class="etq">seguimientos vencidos</div></a>
    <div class="tarjeta"><div class="cifra">${d.revision.length + d.decisiones.length}</div><div class="etq">asuntos que requieren tu decisión</div></div>
  </div>
  <h2>Listos para escribir</h2>
  ${d.listos.length ? `<div class="tabla-env responsive"><table><thead><tr><th>Empresa</th><th>Persona</th><th>Cargo</th><th>Correo</th><th>Asunto</th><th>Próxima acción</th></tr></thead><tbody>
    ${d.listos.map((r) => `<tr class="listo"><td data-l="Empresa"><a href="#cuenta/${r.empresa_id}">${esc(r.empresa)}</a></td><td data-l="Persona">${esc(r.nombre)}</td><td data-l="Cargo">${esc(r.cargo)}</td><td data-l="Correo">${esc(r.email)}<br>${chip(ETQ_EMAIL, r.email_estado)}</td><td data-l="Asunto"><button class="link" data-msg="${r.mensaje_id}">${esc(r.asunto)}</button></td><td data-l="Acción">${esc(r.siguiente_accion || '')}</td></tr>`).join('')}
  </tbody></table></div>` : vacio('No hay contactos listos. Revisa la investigación pendiente en Cuentas.')}
  <h2>Quién respondió</h2>${d.respuestas.length ? tablaMensajes(d.respuestas, V.hoy) : vacio('Sin respuestas registradas todavía.')}
  <h2>Seguimientos vencidos</h2>${d.vencidos.length ? tablaMensajes(d.vencidos, V.hoy) : vacio('Ningún seguimiento vencido.')}
  <h2>Requieren tu decisión</h2>
  ${d.revision.length ? tablaMensajes(d.revision, V.hoy) : ''}
  ${d.decisiones.map((e) => `<div class="tarjeta" style="margin-top:8px"><a href="#cuenta/${e.id}"><strong>${esc(e.empresa)}</strong></a>: ${esc(e.siguiente_accion)}${e.notas ? `<div class="mut">${esc(e.notas)}</div>` : ''}</div>`).join('')}
  ${!d.revision.length && !d.decisiones.length ? vacio('Nada pendiente de tu decisión.') : ''}`;
  vista.querySelectorAll('[data-msg]').forEach((b) => b.onclick = () => abrirMensaje(Number(b.dataset.msg), V.hoy));
};

V.correos = async (params) => {
  const p = new URLSearchParams(params);
  vista.innerHTML = `<h1>Correos y borradores</h1>
  <div class="filtros">
    <input type="search" id="q" placeholder="Buscar empresa, persona, cargo, correo o asunto" value="${esc(p.get('q') || '')}">
    <select id="estado"><option value="">Todos los estados</option>${Object.entries(ETQ_MSG).map(([k, [t]]) => `<option value="${k}" ${p.get('estado') === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
    <select id="correo"><option value="">Con y sin correo</option><option value="con" ${p.get('correo') === 'con' ? 'selected' : ''}>Con correo directo</option><option value="sin" ${p.get('correo') === 'sin' ? 'selected' : ''}>Sin correo directo</option></select>
    <label class="fila mut"><input type="checkbox" id="listos" ${p.get('listos') === '1' ? 'checked' : ''}> Solo listos</label>
  </div><div id="res"><p class="cargando">Cargando…</p></div>`;
  const cargar = async () => {
    const qs = new URLSearchParams();
    for (const k of ['q', 'estado', 'correo']) if ($(`#${k}`).value) qs.set(k, $(`#${k}`).value);
    if ($('#listos').checked) qs.set('listos', '1');
    history.replaceState(null, '', `#correos${qs.toString() ? '?' + qs : ''}`);
    const filas = await api(`/mensajes?${qs}`);
    $('#res').innerHTML = `<p class="mut">${filas.length} registros · ${filas.filter((r) => r.listo).length} listos para contactar</p>` + tablaMensajes(filas, cargar);
  };
  let t; $('#q').oninput = () => { clearTimeout(t); t = setTimeout(cargar, 250); };
  ['estado', 'correo', 'listos'].forEach((k) => $(`#${k}`).onchange = cargar);
  await cargar();
};

V.cuentas = async () => {
  const filas = await api('/empresas');
  vista.innerHTML = `<h1>Cuentas</h1><div class="filtros"><input type="search" id="q" placeholder="Buscar cuenta"></div>
  <div class="tabla-env responsive"><table><thead><tr><th>Empresa</th><th>Sector</th><th>Etapa</th><th>Contactos</th><th>Última interacción</th><th>Siguiente acción</th></tr></thead><tbody id="tb"></tbody></table></div>`;
  const pintar = () => {
    const q = $('#q').value.toLowerCase();
    $('#tb').innerHTML = filas.filter((e) => !q || `${e.nombre} ${e.sector} ${e.lote}`.toLowerCase().includes(q)).map((e) => `<tr class="${e.listos ? 'listo' : ''}">
      <td data-l="Empresa"><a href="#cuenta/${e.id}">${esc(e.nombre)}</a><br><span class="mut">${esc(e.lote || '')}</span></td>
      <td data-l="Sector">${esc(e.sector || '—')}</td><td data-l="Etapa"><span class="chip">${esc(ETAPAS[e.etapa] || e.etapa)}</span></td>
      <td data-l="Contactos">${e.contactos}${e.listos ? ` · <span class="chip ok">${e.listos} listo${e.listos > 1 ? 's' : ''}</span>` : ''}</td>
      <td data-l="Última">${fecha(e.ultima_interaccion)}</td><td data-l="Acción">${esc(e.siguiente_accion || '—')}</td></tr>`).join('');
  };
  $('#q').oninput = pintar; pintar();
};

V.cuenta = async (id) => {
  const d = await api(`/empresas/${id}`); const e = d.empresa;
  vista.innerHTML = `<p><a href="#cuentas">← Cuentas</a></p><h1>${esc(e.nombre)}</h1>
  <div class="dos">
    <div class="tarjeta">
      <div class="fila"><label class="mut">Etapa <select id="etapa">${Object.entries(ETAPAS).map(([k, t]) => `<option value="${k}" ${k === e.etapa ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label></div>
      <p><strong>Sector:</strong> ${esc(e.sector || '—')}<br><strong>Lote:</strong> ${esc(e.lote || '—')}<br><strong>Señal comercial:</strong> ${esc(e.senal || '—')}</p>
      <label class="mut">Siguiente acción<input id="accion" value="${esc(e.siguiente_accion || '')}" style="width:100%"></label>
      ${e.notas ? `<p class="mut">${esc(e.notas)}</p>` : ''}
      <div class="acciones"><button class="pri" id="guardar-e">Guardar</button></div>
    </div>
    <div class="tarjeta"><strong>Plantas y razones sociales</strong>
      ${d.sedes.length ? `<ul>${d.sedes.map((s) => `<li>${esc(s.nombre)} <span class="mut">${esc({ planta: 'Planta', razon_social: 'Razón social', oficina: 'Oficina', centro_distribucion: 'CEDIS' }[s.tipo])}${s.ciudad ? ' · ' + esc(s.ciudad) : ''}</span>${s.notas ? `<div class="mut">${esc(s.notas)}</div>` : ''}</li>`).join('')}</ul>` : vacio('Sin plantas registradas.')}
      ${d.competencia.length ? `<strong>Evidencia de competencia</strong><ul>${d.competencia.map((c) => `<li>${esc(c.hallazgo)} ${c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">fuente</a>` : ''}</li>`).join('')}</ul>` : ''}
    </div>
  </div>
  <h2>Contactos</h2>
  ${d.contactos.length ? `<div class="tabla-env responsive"><table><thead><tr><th>Persona</th><th>Cargo</th><th>Relación con México</th><th>Correo</th><th>Fuente</th><th>Siguiente acción</th></tr></thead><tbody>
  ${d.contactos.map((c) => `<tr class="${c.listo ? 'listo' : ''}"><td data-l="Persona">${esc(c.nombre || '—')}${c.listo ? ' <span class="chip ok">Listo</span>' : ''}${c.rol !== 'principal' ? ` <span class="chip">${esc(c.rol === 'canalizacion' ? 'Canalización' : 'Referencia')}</span>` : ''}${c.sede ? `<div class="mut">${esc(c.sede)}</div>` : ''}</td>
    <td data-l="Cargo">${esc(c.cargo || '—')}</td><td data-l="México">${esc(c.relacion_mexico || 'Sin confirmar')}</td>
    <td data-l="Correo">${c.email ? esc(c.email) + '<br>' : ''}${chip(ETQ_EMAIL, c.email_estado)}${c.creditos_apollo ? ` <span class="mut">${c.creditos_apollo} crédito(s) Apollo</span>` : ''}</td>
    <td data-l="Fuente">${fuente(c)}</td><td data-l="Acción">${esc(c.siguiente_accion || '—')}${c.notas ? `<div class="mut">${esc(c.notas)}</div>` : ''}</td></tr>`).join('')}
  </tbody></table></div>` : vacio('Investigación pendiente: sin contactos.')}
  <h2>Correos</h2>${tablaMensajes(d.mensajes, () => V.cuenta(id))}
  <h2>Historial</h2>
  <div class="tarjeta"><div class="fila"><input id="nota" placeholder="Agregar nota o interacción manual" style="flex:1"><button id="add-nota">Agregar</button></div>
  <ul class="hist">${d.actividades.map((a) => `<li><span class="mut">${fecha(a.fecha)} · ${esc(a.tipo)}${a.autor ? ' · ' + esc(a.autor) : ''}</span><br>${esc(a.detalle || '')}</li>`).join('') || '<li class="mut">Sin historial.</li>'}</ul></div>`;
  $('#guardar-e').onclick = async () => { try { await api(`/empresas/${id}`, { method: 'PATCH', body: { etapa: $('#etapa').value, siguiente_accion: $('#accion').value } }); aviso('Cuenta actualizada'); V.cuenta(id); } catch (x) { aviso(x.message); } };
  $('#add-nota').onclick = async () => { const t = $('#nota').value.trim(); if (!t) return; await api(`/empresas/${id}/actividades`, { method: 'POST', body: { detalle: t } }); V.cuenta(id); };
};

V.panel = async (metrica) => {
  if (metrica) {
    const d = await api(`/panel/${metrica}`);
    const cols = d.filas[0] ? Object.keys(d.filas[0]).filter((k) => !['cuerpo', 'id', 'empresa_id', 'contacto_id', 'mensaje_id'].includes(k)).slice(0, 7) : [];
    vista.innerHTML = `<p><a href="#panel">← Panel</a></p><h1>${esc(d.titulo)} <span class="mut">(${d.filas.length} ${esc(d.unidad)})</span></h1>
    ${d.filas.length ? `<div class="tabla-env responsive"><table><thead><tr>${cols.map((c) => `<th>${esc(c.replace(/_/g, ' '))}</th>`).join('')}</tr></thead><tbody>${d.filas.map((f) => `<tr>${cols.map((c) => `<td data-l="${esc(c)}">${c === 'empresa' && f.empresa_id ? `<a href="#cuenta/${f.empresa_id}">${esc(f[c])}</a>` : esc(f[c] ?? '—')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : vacio('Sin registros. El total es cero.')}`;
    return;
  }
  const d = await api('/panel');
  const grupo = (t, ks) => `<h2>${t}</h2><div class="grid">${ks.map((k) => `<a class="tarjeta" href="#panel/${k}"><div class="cifra">${d[k].total}</div><div class="etq">${esc(d[k].titulo)} · ${esc(d[k].unidad)}</div></a>`).join('')}</div>`;
  vista.innerHTML = `<h1>Panel comercial</h1>` + grupo('Empresas', ['empresas_contactadas']) + grupo('Personas', ['personas_contactadas', 'contactos_listos', 'rebotes', 'bajas']) + grupo('Mensajes', ['mensajes_enviados', 'respuestas_humanas', 'respuestas_positivas', 'reuniones', 'seguimientos_vencidos']);
};

V.agentes = async () => {
  const d = await api('/agentes');
  const NOM = { prospeccion_diaria: 'Prospección diaria Travex', radar_competencia: 'Radar de competencia Travex', apollo_check: 'Apollo', buzon_check: 'Buzón corporativo', importacion: 'Importación' };
  const ag = {}; for (const e of d.ejecuciones) (ag[e.agente] ||= []).push(e);
  const prog = { prospeccion_diaria: 'Diaria 8:00 (hora centro). Sin programar en la plataforma nueva', radar_competencia: 'Diaria 9:00 (hora centro). Sin programar en la plataforma nueva' };
  vista.innerHTML = `<h1>Agentes e integraciones</h1>
  <div class="grid">
    <div class="tarjeta"><strong>Apollo</strong><p class="mut">API en plataforma: ${d.apollo_api_configurada ? 'configurada' : 'sin configurar'}<br>Últimos créditos conocidos: ${esc(d.ajustes.apollo_creditos_ultimo || '—')} (${esc(d.ajustes.apollo_creditos_fecha || '')})</p></div>
    <div class="tarjeta"><strong>Buzón</strong><p class="mut">${esc(d.ajustes.buzon || '—')}<br>${esc(d.ajustes.buzon_estado || '')}</p></div>
    <div class="tarjeta"><strong>Ingesta de agentes</strong><p class="mut">${d.ingesta_configurada ? 'Token configurado' : 'Token sin configurar: los agentes aún no pueden escribir'}</p></div>
  </div>
  ${Object.entries(ag).map(([k, l]) => { const ok = l.find((e) => e.estado === 'ok' || e.estado === 'parcial'); return `<h2>${esc(NOM[k] || k)}</h2>
    <p class="mut">Última ejecución con resultados: ${ok ? fecha(ok.inicio) + ' · modo ' + esc(ok.modo) : 'ninguna'}${prog[k] ? ' · Próxima: ' + esc(prog[k]) : ''}</p>
    <div class="tabla-env responsive"><table><thead><tr><th>Inicio</th><th>Estado</th><th>Modo</th><th>Resultados</th><th>Resumen</th><th>Incidencias</th></tr></thead><tbody>
    ${l.map((e) => `<tr><td data-l="Inicio">${fecha(e.inicio)}</td><td data-l="Estado"><span class="chip ${e.estado === 'ok' ? 'ok' : e.estado === 'error' ? 'bad' : 'warn'}">${esc(e.estado)}</span></td><td data-l="Modo">${esc(e.modo || '—')}</td><td data-l="Resultados">${e.resultados ?? 0}</td><td data-l="Resumen">${esc(e.resumen || '')}</td><td data-l="Incidencias">${esc(e.incidencias || '—')}</td></tr>`).join('')}
    </tbody></table></div>`; }).join('')}
  <h2>Radar de competencia</h2>
  <div class="tabla-env responsive"><table><thead><tr><th>Competidor</th><th>Hallazgo</th><th>Relevancia</th><th>Fecha</th></tr></thead><tbody>
  ${d.competencia.map((c) => `<tr><td data-l="Competidor">${esc(c.competidor)}</td><td data-l="Hallazgo">${esc(c.hallazgo)} ${c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">fuente</a>` : ''}</td><td data-l="Relevancia">${esc(c.relevancia || '—')}</td><td data-l="Fecha">${esc(c.fecha)}</td></tr>`).join('')}
  </tbody></table></div>
  <p><a class="btn" href="/api/exportar">Descargar respaldo completo (JSON)</a></p>`;
};

// ---------- Router ----------
async function router() {
  let h = location.hash.slice(1);
  const qv = new URLSearchParams(location.search).get('vista');
  if (!h && qv) h = qv; // compatibilidad con ?vista=correos
  if (!h) h = 'hoy';
  const [ruta, qs] = h.split('?'); const [v, arg] = ruta.split('/');
  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('activo', a.dataset.v === (v === 'cuenta' ? 'cuentas' : v)));
  vista.innerHTML = '<p class="cargando">Cargando…</p>';
  try {
    if (v === 'correos') await V.correos(qs || '');
    else if (v === 'cuenta') await V.cuenta(Number(arg));
    else if (V[v]) await V[v](arg);
    else await V.hoy();
  } catch (e) { vista.innerHTML = `<p class="vacio">No se pudo cargar: ${esc(e.message)}</p>`; }
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', router);
api('/yo').then((u) => { $('#yo').textContent = u.email + (u.dev ? ' (desarrollo)' : ''); }).catch(() => {});
router();
