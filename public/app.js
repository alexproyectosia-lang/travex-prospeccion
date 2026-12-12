// Travex · interfaz (estilo PreBorder, marca One Card). Todo el texto se inserta escapado.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const vista = $('#vista');
const HOY = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });

async function api(ruta, opts = {}) {
  const r = await fetch(`/api${ruta}`, { headers: { 'content-type': 'application/json; charset=utf-8' }, credentials: 'same-origin', ...opts, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || `Error ${r.status}`);
  return d;
}
function aviso(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove('ver'), 2400); }
async function copiar(t, que) { try { await navigator.clipboard.writeText(t); aviso(`${que} copiado`); } catch { aviso('No se pudo copiar'); } }
const anchos = (raiz = vista) => $$('[data-ancho]', raiz).forEach((el) => { el.style.width = `${Math.max(0, Math.min(100, Number(el.dataset.ancho)))}%`; });
// Abre el redactor de Gmail de la cuenta corporativa (no el cliente de correo predeterminado del equipo).
const CUENTA_GMAIL = 'agutierrez@onecard.mx';
const mailto = (para, asunto, cuerpo) => `https://mail.google.com/mail/?authuser=${encodeURIComponent(CUENTA_GMAIL)}&view=cm&fs=1&tf=1&to=${encodeURIComponent(para || '')}&su=${encodeURIComponent(asunto || '')}&body=${encodeURIComponent((cuerpo || '').replace(/\r?\n/g, '\r\n'))}`;

// ---------- Catálogos ----------
const ETQ_EMAIL = { apollo_verificado: ['Verificado Apollo', 'ok'], publicado_empresa: ['Publicado por la empresa', 'ok'], sin_verificar: ['Sin verificar', 'warn'], rebote: ['Rebote', 'bad'], buzon_generico: ['Buzón genérico', 'warn'], formulario: ['Solo formulario', 'warn'], sin_correo: ['Sin correo', ''] };
const ETQ_MSG = { borrador: ['Borrador', 'pri'], enviado: ['Enviado', ''], respuesta_humana: ['Respuesta humana', 'ok'], respuesta_automatica: ['Respuesta automática', 'warn'], rebote: ['Rebote', 'bad'], reunion: ['Reunión', 'ok'], baja: ['Baja', 'bad'] };
const ETAPAS = { investigacion: 'Investigación', listo: 'Listo', contactado: 'Contactado', respondio: 'Respondió', reunion: 'Reunión', propuesta: 'Propuesta', ganado: 'Ganado', perdido: 'Perdido', pausa: 'En pausa' };
const PIPE = [
  ['investigar', 'Investigar'], ['por_contactar', 'Por contactar'], ['enviado', 'Correo enviado'], ['respondio', 'Respondió'],
  ['seguimiento', 'Seguimiento'], ['reunion', 'Reunión'], ['ganado', 'Ganado'], ['descartado', 'Descartado'], ['rebote', 'Rebote'], ['baja', 'Baja'],
];
const PIPE_N = Object.fromEntries(PIPE);
const CERRADOS = ['descartado', 'rebote', 'baja'];
const ETQ_ENVIO = { pendiente: ['Sin aprobar', ''], aprobado: ['Aprobado', 'pri'], programado: ['Programado', 'pri'], enviando: ['Enviando', 'warn'], enviado: ['Enviado por Gmail', 'ok'], error: ['Error de envío', 'bad'], cancelado: ['Cancelado', ''] };
// Confirmación en la propia página (sin diálogos del navegador): segundo clic confirma.
let confirmar = 0;
function dobleClic(que) { if (Date.now() - confirmar < 4000) { confirmar = 0; return true; } confirmar = Date.now(); aviso(`Vuelve a pulsar para ${que}`); return false; }
// Primer correo de Travex: el envío desde la plataforma adjunta la presentación y la infografía (src/gmail.js ADJUNTOS)
const ADJUNTOS_TRAVEX = [['/adjuntos/Travex-One-Card-2026.pdf', 'Presentación (PDF)'], ['/adjuntos/Travex-integracion-ERP.jpg', 'Infografía API (JPG)']];
const conAdjuntos = (m) => (m.producto || 'travex') === 'travex' && !Number(m.paso_secuencia || 0);
const PRODUCTOS = { travex: ['Travex', 'Gastos y viáticos', 'Finanzas, Tesorería y Contraloría'], despensa: ['Despensa', 'Onecard Despensa', 'RH y Compensaciones'], combustible: ['Combustible', 'Onecard Combustible', 'Flotilla, Operaciones y Compras'] };
const prodChip = (p) => p ? `<span class="prod ${esc(p)}" title="${esc(PRODUCTOS[p]?.[1] || p)}">${esc(PRODUCTOS[p]?.[0] || p)}</span>` : '';
const ejeChip = (e, comp) => e === 'competencia' ? `<span class="eje comp" title="Cliente de la competencia${comp ? ': ' + esc(comp) : ''}">Competencia${comp ? ' · ' + esc(comp) : ''}</span>` : `<span class="eje nuevo" title="Cliente nuevo">Nuevo</span>`;
const selProducto = (id, actual, todos = false) => `<select id="${id}">${todos ? `<option value="">Todos los productos</option>` : ''}${Object.entries(PRODUCTOS).map(([k, [t]]) => `<option value="${k}" ${k === actual ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
const EVID = { alta: ['Evidencia alta', 'ok'], media: ['Evidencia media', 'pri'], indicio: ['Indicio', 'warn'], historico: ['Histórico', 'warn'] };
const chip = (m, k) => { const [t, c] = m[k] || [k || '—', '']; return `<span class="chip ${c}">${esc(t)}</span>`; };
const fecha = (s) => s ? esc(String(s).slice(0, 16).replace('T', ' ')) : '—';
const fCorta = (s) => { if (!s) return ''; const d = new Date(String(s).slice(0, 10) + 'T12:00:00'); return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }); };
const fuente = (r) => r.fuente_url ? `<a href="${esc(r.fuente_url)}" target="_blank" rel="noopener noreferrer">${esc(r.fuente || 'Fuente')}</a>${r.fuente_fecha ? ` <span class="mut">(${esc(r.fuente_fecha)})</span>` : ''}` : esc(r.fuente || '—');
const vacio = (t) => `<p class="vacio">${esc(t)}</p>`;
// Semáforo de prioridad: tres barras de señal + etiqueta; el número va en el tooltip.
const prio = (p) => {
  if (p == null) return '';
  const [nivel, txt, barras] = p >= 75 ? ['alta', 'Alta', 3] : p >= 50 ? ['media', 'Media', 2] : ['baja', 'Baja', 1];
  return `<span class="semaforo ${nivel}" title="Prioridad ${txt.toLowerCase()} (${p} de 100): correo confiable, área objetivo, contacto principal, relación con México y señal comercial" aria-label="Prioridad ${txt.toLowerCase()}"><span class="senal">${[1, 2, 3].map((i) => `<i class="${i <= barras ? 'on' : ''}"></i>`).join('')}</span>${txt}</span>`;
};
const vencida = (f) => f && String(f).slice(0, 10) <= HOY();

// ---------- Tema y navegación móvil ----------
const tema = localStorage.getItem('tema');
if (tema === 'oscuro') document.documentElement.dataset.tema = 'oscuro';
$('#tema').textContent = tema === 'oscuro' ? 'Claro' : 'Oscuro';
$('#tema').onclick = () => {
  const osc = document.documentElement.dataset.tema !== 'oscuro';
  if (osc) document.documentElement.dataset.tema = 'oscuro'; else delete document.documentElement.dataset.tema;
  localStorage.setItem('tema', osc ? 'oscuro' : 'claro'); $('#tema').textContent = osc ? 'Claro' : 'Oscuro';
};
$('#menu').onclick = () => $('#lateral').classList.toggle('abierta');

// ---------- Cajón lateral ----------
function abrirCajon(html) {
  const c = $('#cajon'); c.innerHTML = html; c.classList.add('abierto'); c.setAttribute('aria-hidden', 'false'); $('#velo').hidden = false; c.scrollTop = 0; anchos(c);
  return c;
}
function cerrarCajon() { $('#cajon').classList.remove('abierto'); $('#cajon').setAttribute('aria-hidden', 'true'); $('#velo').hidden = true; }
$('#velo').onclick = cerrarCajon;
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { cerrarCajon(); $('#resultados').hidden = true; } if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') { e.preventDefault(); $('#buscar').focus(); } });

// ---------- Editor de correo ----------
async function abrirMensaje(id, alGuardar) {
  const m = await api(`/mensajes/${id}`);
  const dlg = $('#dlg'); const f = $('#dlg-form');
  f.innerHTML = `
    <div class="fila"><strong>${esc(m.empresa)}</strong>${m.persona ? ` · ${esc(m.persona)}` : ''}${m.cargo ? ` <span class="mut">${esc(m.cargo)}</span>` : ''} ${chip(ETQ_MSG, m.estado)} ${m.listo ? '<span class="chip ok">Listo para contactar</span>' : ''}</div>
    <label>Para <div class="fila"><input name="destinatario" class="crece" value="${esc(m.correo || '')}" placeholder="Sin destinatario directo"><button type="button" data-c="destinatario">Copiar</button></div></label>
    <div class="mut">Estado del correo: ${m.email_estado ? chip(ETQ_EMAIL, m.email_estado) : '—'} · Fuente: ${fuente(m)}</div>
    <label>Asunto <div class="fila"><input name="asunto" class="crece" value="${esc(m.asunto)}"><button type="button" data-c="asunto">Copiar</button></div></label>
    <label>Cuerpo <textarea name="cuerpo">${esc(m.cuerpo)}</textarea></label>
    <div class="fila"><button type="button" data-c="cuerpo">Copiar cuerpo</button><button type="button" data-c="todo">Copiar todo</button>${m.estado === 'borrador' ? `<button type="button" class="btn-pri" data-envio="borrador-gmail">${conAdjuntos(m) ? 'Crear borrador en Gmail con adjuntos' : 'Crear borrador en Gmail'}</button>` : ''}<a class="btn btn-sec" id="abrir-correo" href="#" target="_blank" rel="noopener noreferrer">${conAdjuntos(m) ? 'Abrir en Gmail (sin adjuntos)' : 'Abrir en Gmail (onecard)'}</a></div>
    ${conAdjuntos(m) ? `<div class="tarjeta borde ambar"><p><b>Este correo lleva la presentación y la infografía.</b> Salen con «Crear borrador en Gmail con adjuntos» o con <b>Aprobar</b> → <b>Enviar ahora</b>. «Abrir en Gmail (sin adjuntos)» no puede adjuntar archivos; si lo usas, adjúntalos a mano: ${ADJUNTOS_TRAVEX.map(([r, n]) => `<a href="${r}" download>${n}</a>`).join(' · ')}. Al enviarlo desde Gmail, registra el estado como Enviado.</p></div>` : ''}
    <div class="fila">
      <label>Registrar estado <select name="estado">${Object.entries(ETQ_MSG).map(([k, [t]]) => `<option value="${k}" ${k === m.estado ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <label>Próximo seguimiento <input type="date" name="proximo_seguimiento" value="${esc((m.proximo_seguimiento || '').slice(0, 10))}"></label>
      <label>Revisión <select name="requiere_revision"><option value="0">No</option><option value="1" ${m.requiere_revision ? 'selected' : ''}>Pendiente de mi decisión</option></select></label>
    </div>
    <div class="tarjeta borde teal"><p class="titulo-sec">Envío desde Gmail</p>
      <div class="fila"><span>Estado de envío:</span>${chip(ETQ_ENVIO, m.envio_estado || 'pendiente')}${m.programado_para ? `<span class="mut">Programado: ${fecha(m.programado_para)}</span>` : ''}${m.error_envio ? `<span class="chip bad">${esc(m.error_envio)}</span>` : ''}</div>
      <div class="fila mt8" id="envio-acc">
        ${m.estado === 'borrador' && ['pendiente', 'error', 'cancelado'].includes(m.envio_estado || 'pendiente') ? `<label class="mut">Programar (opcional) <input type="datetime-local" id="prog"></label><button type="button" class="btn-sec" data-envio="aprobar">Aprobar</button>` : ''}
        ${m.estado === 'borrador' && ['aprobado', 'programado', 'error'].includes(m.envio_estado) ? `<button type="button" class="btn-pri" data-envio="enviar">Enviar ahora</button>` : ''}
        ${['aprobado', 'programado'].includes(m.envio_estado) ? `<button type="button" data-envio="cancelar">Cancelar envío</button>` : ''}
      </div>
      <p class="mut">Nada se envía sin tu aprobación. Si Gmail no está conectado, usa «Abrir en Gmail (onecard)» y registra el estado a mano.</p></div>
    <div class="acciones"><button value="cancel" formnovalidate>Cerrar</button><button type="button" class="btn-pri" id="guardar">Guardar</button></div>`;
  const val = (n) => f.elements[n].value;
  const actMail = () => { $('#abrir-correo', f).href = mailto(val('destinatario'), val('asunto'), val('cuerpo')); };
  actMail(); f.oninput = actMail;
  $$('[data-c]', f).forEach((b) => b.onclick = () => {
    const k = b.dataset.c;
    if (k === 'todo') copiar(`Para: ${val('destinatario')}\nAsunto: ${val('asunto')}\n\n${val('cuerpo')}`, 'Correo');
    else copiar(val(k), { destinatario: 'Destinatario', asunto: 'Asunto', cuerpo: 'Cuerpo' }[k]);
  });
  $$('[data-envio]', f).forEach((b) => b.onclick = async () => {
    const acc = b.dataset.envio; const body = {};
    if (b.disabled) return;
    if (acc === 'aprobar' && $('#prog', f)?.value) body.programado_para = new Date($('#prog', f).value).toISOString();
    // Enviar: el primer clic pide confirmar en el mismo botón; el segundo envía y el botón queda bloqueado
    if (acc === 'enviar' && b.dataset.confirmar !== '1') {
      b.dataset.confirmar = '1'; b.textContent = `Confirmar envío a ${m.correo || 'el destinatario'}`;
      setTimeout(() => { if (!b.disabled) { b.dataset.confirmar = ''; b.textContent = 'Enviar ahora'; } }, 6000);
      return;
    }
    const texto = acc === 'enviar' ? 'Enviar ahora' : b.textContent;
    $$('[data-envio]', f).forEach((x) => { x.disabled = true; });
    b.textContent = { enviar: 'Enviando… (con adjuntos tarda unos segundos)', aprobar: 'Aprobando…', 'borrador-gmail': 'Creando borrador…', cancelar: 'Cancelando…' }[acc] || 'Procesando…';
    // La pestaña se abre en el clic (si no, el navegador la bloquea) y luego se lleva al borrador
    const pestana = acc === 'borrador-gmail' ? window.open('about:blank', '_blank') : null;
    try {
      const resp = await fetch(`/api/mensajes/${id}/${acc}`, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify(body) });
      const r = await resp.json().catch(() => ({}));
      if (!resp.ok || r.error) throw new Error(r.error || `Error ${resp.status}`);
      if (pestana && r.url) pestana.location.href = r.url;
      aviso(r.mensaje || 'Listo'); dlg.close(); alGuardar?.();
    } catch (e) { pestana?.close(); aviso(e.message); $$('[data-envio]', f).forEach((x) => { x.disabled = false; }); b.textContent = texto; b.dataset.confirmar = ''; }
  });
  $('#guardar', f).onclick = async () => {
    const body = { destinatario: val('destinatario'), asunto: val('asunto'), cuerpo: val('cuerpo'), requiere_revision: val('requiere_revision') === '1' };
    if (val('estado') !== m.estado) body.estado = val('estado');
    const ps = val('proximo_seguimiento'); if (ps !== (m.proximo_seguimiento || '').slice(0, 10)) body.proximo_seguimiento = ps ? `${ps} 09:00:00` : '';
    try { await api(`/mensajes/${id}`, { method: 'PATCH', body }); aviso('Guardado'); dlg.close(); alGuardar?.(); } catch (e) { aviso(e.message); }
  };
  dlg.showModal();
}
function enlazarMensajes(raiz, recargar) { $$('[data-msg]', raiz).forEach((b) => b.onclick = (e) => { e.stopPropagation(); abrirMensaje(Number(b.dataset.msg), recargar); }); }
function enlazarContactos(raiz, recargar) { $$('[data-contacto]', raiz).forEach((b) => b.onclick = (e) => { if (e.target.closest('a,[data-msg]')) return; abrirContacto(Number(b.dataset.contacto), recargar); }); }

// ---------- Ficha de contacto (cajón) ----------
async function abrirContacto(id, recargar) {
  const c = await api(`/contactos/${id}`);
  const borrador = c.mensajes.find((m) => m.estado === 'borrador') || c.mensajes[0];
  const caj = abrirCajon(`
    <div class="cab"><div class="fila"><h3 class="crece">${esc(c.nombre)}</h3>${prio(c.prioridad)}<button type="button" id="cerrar-c" class="btn-chico">Cerrar</button></div>
      <div><a href="#cuenta/${c.empresa_id}">${esc(c.empresa)}</a> · ${esc(c.cargo || 'Cargo sin confirmar')}</div>
      <div class="fila mt8">${c.email ? `<span>${esc(c.email)}</span>` : ''}${chip(ETQ_EMAIL, c.email_estado)}${c.listo ? '<span class="chip ok">Listo para contactar</span>' : ''}</div>
      <div class="fila mt8">${prodChip(c.producto)}${ejeChip(c.eje, c.competidor)}${c.productos_empresa > 1 ? '<span class="eje cruzada">Venta cruzada</span>' : ''}</div></div>
    <div class="sec"><p class="titulo-sec">Mover a</p><div class="mover">${PIPE.map(([k, t]) => `<button type="button" data-mover="${k}" class="${k === c.pipeline ? 'actual' : ''}">${esc(t)}</button>`).join('')}</div></div>
    <div class="sec"><p class="titulo-sec">Próxima acción</p>
      <label class="campo">Qué sigue<input id="c-acc" value="${esc(c.siguiente_accion || '')}" placeholder="Ej. Llamar el martes para confirmar reunión"></label>
      <div class="fila"><label class="campo">Producto${selProducto('c-prod', c.producto)}</label><label class="campo crece">Fecha<input type="date" id="c-fecha" value="${esc((c.siguiente_fecha || '').slice(0, 10))}"></label><label class="campo">Prioridad<input type="number" id="c-prio" min="0" max="100" value="${c.prioridad ?? ''}"></label></div>
      <div class="fila"><button type="button" class="btn-pri" id="c-guardar">Guardar</button>
        ${borrador ? `<button type="button" data-msg="${borrador.id}">Ver correo</button>` : ''}
        ${borrador && c.email ? `<a class="btn btn-sec" href="${esc(mailto(c.email, borrador.asunto, borrador.cuerpo))}" target="_blank" rel="noopener noreferrer">${borrador.producto === 'despensa' || borrador.producto === 'combustible' || borrador.paso_secuencia ? 'Abrir en Gmail (onecard)' : 'Abrir en Gmail (sin adjuntos)'}</a>` : ''}</div></div>
    <div class="sec"><p class="titulo-sec">Datos y evidencia</p>
      <p><b>Relación con México:</b> ${esc(c.relacion_mexico || 'Sin confirmar')}<br><b>Fuente:</b> ${fuente(c)}${c.perfil_url ? `<br><a href="${esc(c.perfil_url)}" target="_blank" rel="noopener noreferrer">Perfil</a>` : ''}${c.creditos_apollo ? `<br><b>Créditos Apollo usados:</b> ${c.creditos_apollo}` : ''}</p>
      ${c.notas ? `<p class="mut">${esc(c.notas)}</p>` : ''}</div>
    <div class="sec"><p class="titulo-sec">Correos (${c.mensajes.length})</p>${c.mensajes.length ? c.mensajes.map((m) => `<div class="item"><div class="cuerpo-i"><button type="button" class="btn-link" data-msg="${m.id}">${esc(m.asunto)}</button><div class="mut">${fecha(m.fecha || m.actualizado)}</div></div>${chip(ETQ_MSG, m.estado)}</div>`).join('') : vacio('Sin correos.')}</div>
    <div class="sec"><p class="titulo-sec">Historial</p><div class="fila"><input id="c-nota" class="crece" placeholder="Anotar llamada, respuesta o comentario"><button type="button" id="c-add">Agregar</button></div>
      <ul class="hist">${c.actividades.map((a) => `<li><span class="mut">${fecha(a.fecha)} · ${esc(a.tipo)}</span><br>${esc(a.detalle || '')}</li>`).join('') || '<li class="mut">Sin historial.</li>'}</ul></div>`);
  const refrescar = () => { abrirContacto(id, recargar); recargar?.(); };
  $('#cerrar-c', caj).onclick = cerrarCajon;
  $$('[data-mover]', caj).forEach((b) => b.onclick = async () => {
    try { await api(`/contactos/${id}`, { method: 'PATCH', body: { pipeline: b.dataset.mover } }); aviso(`Movido a ${PIPE_N[b.dataset.mover]}`); refrescar(); } catch (e) { aviso(e.message); }
  });
  $('#c-guardar', caj).onclick = async () => {
    try { await api(`/contactos/${id}`, { method: 'PATCH', body: { siguiente_accion: $('#c-acc').value, siguiente_fecha: $('#c-fecha').value, prioridad: $('#c-prio').value, ...($('#c-prod').value !== c.producto ? { producto: $('#c-prod').value } : {}) } }); aviso('Próxima acción guardada'); refrescar(); } catch (e) { aviso(e.message); }
  };
  $('#c-add', caj).onclick = async () => { const t = $('#c-nota').value.trim(); if (!t) return; await api(`/contactos/${id}/actividades`, { method: 'POST', body: { detalle: t } }); refrescar(); };
  enlazarMensajes(caj, refrescar);
}

// ---------- Tabla de correos ----------
function tablaMensajes(filas) {
  if (!filas.length) return vacio('No hay registros con estos filtros.');
  return `<div class="tabla-env responsive"><table><thead><tr><th>Empresa</th><th>Persona</th><th>Cargo</th><th>Correo directo</th><th>Estado</th><th>Fuente</th><th>Asunto</th></tr></thead><tbody>
  ${filas.map((r) => `<tr class="${r.listo ? 'listo' : ''}">
    <td data-l="Empresa"><a href="#cuenta/${r.empresa_id}">${esc(r.empresa)}</a><div class="fila mt6">${prodChip(r.producto)}${r.listo ? '<span class="chip ok">Listo</span>' : ''}</div></td>
    <td data-l="Persona">${r.contacto_id ? `<button type="button" class="btn-link" data-contacto="${r.contacto_id}">${esc(r.persona || '—')}</button>` : '—'}${r.rol && r.rol !== 'principal' ? ` <span class="chip">${esc(r.rol === 'canalizacion' ? 'Canalización' : 'Referencia')}</span>` : ''}</td>
    <td data-l="Cargo">${esc(r.cargo || '—')}</td>
    <td data-l="Correo">${r.correo ? `${esc(r.correo)}<br>${chip(ETQ_EMAIL, r.email_estado)}` : '<span class="chip warn">Sin correo directo</span>'}</td>
    <td data-l="Estado">${chip(ETQ_MSG, r.estado)}${r.requiere_revision ? ' <span class="chip warn">Revisar</span>' : ''}</td>
    <td data-l="Fuente">${fuente(r)}</td>
    <td data-l="Asunto"><button type="button" class="btn-link" data-msg="${r.id}">${esc(r.asunto)}</button></td></tr>`).join('')}
  </tbody></table></div>`;
}

// ---------- Vistas ----------
const V = {};
const MIGAS = { inicio: 'Inicio', pipeline: 'Pipeline', correos: 'Correos y borradores', cuentas: 'Cuentas', cuenta: 'Cuenta', hallazgos: 'Hallazgos diarios', panel: 'Panel comercial', analisis: 'Análisis de contactos', agentes: 'Agentes e integraciones', importar: 'Importar', config: 'Configuración' };

V.inicio = async () => {
  const d = await api('/hoy');
  const h = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'America/Mexico_City' }));
  const saludo = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  const emb = Object.fromEntries(d.embudo.map((e) => [e.pipeline, e.n]));
  const contactados = ['enviado', 'respondio', 'seguimiento', 'reunion', 'ganado'].reduce((a, k) => a + (emb[k] || 0), 0);
  const metaLote = contactados + (emb.por_contactar || 0);
  const avance = metaLote ? Math.round((contactados / metaLote) * 100) : 0;
  const s = d.siguiente;
  const alertas = d.revision.length + d.decisiones.length;
  vista.innerHTML = `
  <div class="saludo"><div><h1>${saludo}, ALEJANDRO</h1><p>¿A quién le escribimos hoy? Empieza por la siguiente mejor acción.</p></div>
    <div class="fila"><a class="btn btn-pri" href="#pipeline">Abrir pipeline</a><a class="btn btn-sec" href="#hallazgos">Hallazgos de hoy</a></div></div>
  <section class="banner">
    <img class="logo-b" src="/logo-onecard-blanco.png" alt="">
    <div class="crece">
      <div class="eti">Siguiente mejor acción</div>
      <h3>${s ? `Escribir a ${esc(s.nombre)} · ${esc(s.empresa)}` : 'Sin contactos por escribir: revisa los hallazgos de hoy'}</h3>
      <div class="metricas">
        <div class="met"><div class="eti">Listos</div><b class="amarillo">${d.listos.length}</b></div>
        <div class="met"><div class="eti">Seguimientos hoy</div><b>${d.pendientes.length}</b></div>
        <div class="met"><div class="eti">Respuestas</div><b>${d.respuestas.length}</b></div>
        <div class="met"><div class="eti">Hallazgos ${d.hallazgos?.fecha ? esc(fCorta(d.hallazgos.fecha)) : ''}</div><b>${d.hallazgos?.n || 0}</b></div>
      </div>
      <div class="barra"><i data-ancho="${avance}"></i></div>
      <div class="eti mt8">Avance del lote: ${contactados} de ${metaLote} contactados (${avance}%)</div>
    </div>
    <div class="acciones-b">
      ${s?.mensaje_id ? `<button type="button" data-msg="${s.mensaje_id}">→ Abrir borrador</button>` : ''}
      ${s ? `<button type="button" data-contacto="${s.id}">◎ Ver ficha de ${esc(s.nombre.split(' ')[0])}</button>` : ''}
      <a class="btn" href="#correos?listos=1">✉ Correos listos</a>
      <a class="btn" href="#hallazgos">◉ Hallazgos del día</a>
    </div>
  </section>
  <p class="titulo-sec">Campañas</p>
  <div class="fila3">${d.campanas.map((c) => `<a class="tarjeta borde op-${esc(c.producto)}" href="#pipeline?producto=${esc(c.producto)}">
      <div class="fila">${prodChip(c.producto)}<span class="mut">${esc(PRODUCTOS[c.producto][2])}</span></div>
      <div class="fila mt8 campana"><div><div class="cifra">${c.listos}</div><div class="sub">listos</div></div><div><div class="cifra">${c.en_pipeline}</div><div class="sub">en pipeline</div></div><div><div class="cifra">${c.hallazgos_nuevos}</div><div class="sub">hallazgos nuevos</div></div></div>
      <div class="sub">${c.cuentas} cuenta${c.cuentas === 1 ? '' : 's'} · ${c.contactados} contactado${c.contactados === 1 ? '' : 's'}</div></a>`).join('')}</div>
  <div class="fila3">
    <a class="tarjeta borde" href="#pipeline"><p class="titulo-sec">Listos para escribir</p><div class="cifra">${d.listos.length}</div><div class="sub">${contactados} contactados de ${metaLote} en el lote</div><div class="progreso"><i data-ancho="${avance}"></i></div></a>
    <div class="tarjeta borde verde"><p class="titulo-sec">Próximo seguimiento</p>${d.pendientes[0] ? `<b>${esc(d.pendientes[0].nombre)}</b><div class="sub">${esc(d.pendientes[0].empresa)} · ${esc(fCorta(d.pendientes[0].siguiente_fecha))}</div><p>${esc(d.pendientes[0].siguiente_accion || '')}</p><button type="button" class="btn-chico btn-sec" data-contacto="${d.pendientes[0].id}">Abrir</button>` : '<p class="sub">Sin seguimientos vencidos. Al marcar un correo como enviado, el seguimiento se agenda solo a 3 días hábiles.</p>'}</div>
    <div class="tarjeta borde ${alertas ? 'ambar' : 'teal'}"><p class="titulo-sec">Alertas</p>${alertas ? `<div class="cifra">${alertas}</div><div class="sub">asuntos requieren tu decisión</div>` : '<p class="sub">Sin alertas pendientes</p>'}</div>
  </div>
  <div class="fila2">
    <div class="tarjeta"><p class="titulo-sec">Agenda de hoy</p><div class="lista">
      ${d.pendientes.map((c) => `<div class="item" data-contacto="${c.id}"><div class="cuerpo-i"><b>${esc(c.nombre)} · ${esc(c.empresa)}</b><span class="mut">${esc(c.siguiente_accion || 'Seguimiento')}</span></div><span class="der ${vencida(c.siguiente_fecha) ? 'vencida' : ''}">${esc(fCorta(c.siguiente_fecha))}</span></div>`).join('')}
      ${d.listos.map((l) => `<div class="item"><input type="checkbox" data-enviado="${l.contacto_id}" title="Marcar como enviado"><div class="cuerpo-i" data-contacto="${l.contacto_id}"><b>${prodChip(l.producto)} Escribir a ${esc(l.nombre)} · ${esc(l.empresa)}</b><button type="button" class="btn-link" data-msg="${l.mensaje_id}">${esc(l.asunto)}</button></div><span class="der">${chip(ETQ_EMAIL, l.email_estado)}</span></div>`).join('')}
      ${!d.pendientes.length && !d.listos.length ? vacio('Nada en la agenda de hoy.') : ''}
      <p class="mut">Marca la casilla cuando envíes el correo: pasa a «Correo enviado» y se agenda el seguimiento.</p>
    </div></div>
    <div>
      <div class="tarjeta"><p class="titulo-sec">Requieren tu decisión</p>
        ${d.revision.map((m) => `<a class="accion-rapida" href="#" data-msg="${m.id}"><div><b>${esc(m.empresa)}${m.persona ? ' · ' + esc(m.persona) : ''}</b><span>${esc(m.asunto)}</span></div>→</a>`).join('')}
        ${d.decisiones.map((e) => `<a class="accion-rapida" href="#cuenta/${e.id}"><div><b>${esc(e.empresa)}</b><span>${esc(e.siguiente_accion)}</span></div>→</a>`).join('')}
        ${!alertas ? vacio('Nada pendiente.') : ''}
      </div>
      <div class="tarjeta mt16"><p class="titulo-sec">Acciones rápidas</p>
        <a class="accion-rapida" href="#pipeline"><div><b>Pipeline de contactos</b><span>Mueve personas entre etapas</span></div>→</a>
        <a class="accion-rapida" href="#hallazgos"><div><b>Hallazgos diarios</b><span>Clientes nuevos y de la competencia</span></div>→</a>
        <a class="accion-rapida" href="#importar"><div><b>Importar de Apollo</b><span>CSV exportado del portal</span></div>→</a>
      </div>
    </div>
  </div>`;
  anchos();
  enlazarMensajes(vista, V.inicio); enlazarContactos(vista, V.inicio);
  $$('[data-enviado]').forEach((cb) => cb.onchange = async () => {
    try { await api(`/contactos/${cb.dataset.enviado}`, { method: 'PATCH', body: { pipeline: 'enviado' } }); aviso('Marcado como enviado; seguimiento agendado'); V.inicio(); } catch (e) { aviso(e.message); cb.checked = false; }
  });
};

V.pipeline = async (_, qs) => {
  const prod = new URLSearchParams(qs || '').get('producto') || '';
  const todasFilas = await api('/pipeline');
  const filas = todasFilas.filter((c) => !prod || c.producto === prod);
  vista.innerHTML = `<div class="saludo"><div><h1>Pipeline de contactos</h1><p>Arrastra una tarjeta a otra columna o ábrela para moverla, agendar la próxima acción y ver su historial. El semáforo de prioridad (alta, media, baja) ordena a quién escribir primero.</p></div></div>
  <div class="pestanas">${[['', 'Todos'], ...Object.entries(PRODUCTOS).map(([k, [t]]) => [k, t])].map(([k, t]) => `<button type="button" data-prod="${k}" class="${k === prod ? 'activo' : ''}">${k ? prodChip(k) : esc(t)} <span class="mut">${todasFilas.filter((c) => !k || c.producto === k).length}</span></button>`).join('')}</div>
  ${prod ? `<p class="mut">${esc(PRODUCTOS[prod][1])} · comprador: ${esc(PRODUCTOS[prod][2])}</p>` : ''}
  <div class="filtros"><input type="search" id="pq" placeholder="Filtrar por persona, empresa o cargo"><select id="peje"><option value="">Nuevos y competencia</option><option value="nuevo">Solo clientes nuevos</option><option value="competencia">Solo clientes de la competencia</option></select><label class="fila mut"><input type="checkbox" id="pcorreo"> Solo con correo directo</label><label class="fila mut"><input type="checkbox" id="pcerr"> Mostrar cerrados</label></div>
  <div class="kanban" id="kanban"></div>`;
  const pintar = () => {
    const q = $('#pq').value.toLowerCase(); const conCorreo = $('#pcorreo').checked; const cerr = $('#pcerr').checked;
    const eje = $('#peje').value;
    const ok = (c) => (!q || `${c.nombre} ${c.empresa} ${c.cargo}`.toLowerCase().includes(q)) && (!conCorreo || c.email) && (!eje || c.eje === eje);
    const cols = PIPE.filter(([k]) => !CERRADOS.includes(k)).map(([k, t]) => [k, t, filas.filter((c) => c.pipeline === k && ok(c))]);
    if (cerr) cols.push(['cerrados', 'Cerrados', filas.filter((c) => CERRADOS.includes(c.pipeline) && ok(c))]);
    $('#kanban').innerHTML = cols.map(([k, t, l]) => `<section class="columna c-${k}" data-col="${k}"><header><span>${esc(t)}</span><b>${l.length}</b></header><div class="tarjetas">
      ${l.map((c) => `<article class="kcard" draggable="true" data-contacto="${c.id}" data-id="${c.id}">
        <div class="t"><b>${esc(c.nombre)}</b>${prio(c.prioridad)}</div>
        <div class="emp">${esc(c.empresa)}</div><div class="mut">${esc(c.cargo || '')}</div>
        <div class="fila mt6">${prodChip(c.producto)}${ejeChip(c.eje, c.competidor)}${c.productos_empresa > 1 ? '<span class="eje cruzada" title="La empresa tiene oportunidades en varios productos">Venta cruzada</span>' : ''}</div>
        <div class="fila mt6">${chip(ETQ_EMAIL, c.email_estado)}${c.listo ? '<span class="chip ok">Listo</span>' : ''}${CERRADOS.includes(c.pipeline) ? `<span class="chip bad">${esc(PIPE_N[c.pipeline])}</span>` : ''}</div>
        ${c.siguiente_accion ? `<div class="acc">${esc(c.siguiente_accion)}${c.siguiente_fecha ? ` · <span class="${vencida(c.siguiente_fecha) ? 'vencida' : ''}">${esc(fCorta(c.siguiente_fecha))}</span>` : ''}</div>` : ''}
      </article>`).join('') || '<p class="mut p4">Vacío</p>'}</div></section>`).join('');
    enlazarContactos($('#kanban'), recargar);
    $$('.kcard').forEach((k) => {
      k.ondragstart = (e) => { e.dataTransfer.setData('text/plain', k.dataset.id); k.classList.add('arrastrando'); };
      k.ondragend = () => k.classList.remove('arrastrando');
    });
    $$('.columna').forEach((col) => {
      col.ondragover = (e) => { e.preventDefault(); col.classList.add('sobre'); };
      col.ondragleave = () => col.classList.remove('sobre');
      col.ondrop = async (e) => {
        e.preventDefault(); col.classList.remove('sobre');
        const id = Number(e.dataTransfer.getData('text/plain')); const destino = col.dataset.col === 'cerrados' ? 'descartado' : col.dataset.col;
        const c = filas.find((x) => x.id === id); if (!c || c.pipeline === destino) return;
        try { const nuevo = await api(`/contactos/${id}`, { method: 'PATCH', body: { pipeline: destino } }); Object.assign(c, nuevo); pintar(); aviso(`${c.nombre} → ${PIPE_N[destino]}`); } catch (x) { aviso(x.message); }
      };
    });
  };
  const recargar = async () => { const n = (await api('/pipeline')).filter((c) => !prod || c.producto === prod); filas.splice(0, filas.length, ...n); pintar(); };
  $$('[data-prod]').forEach((b) => b.onclick = () => { location.hash = b.dataset.prod ? `pipeline?producto=${b.dataset.prod}` : 'pipeline'; });
  $('#peje').onchange = pintar;
  $('#pq').oninput = pintar; $('#pcorreo').onchange = pintar; $('#pcerr').onchange = pintar;
  pintar();
};

V.correos = async (params) => {
  const p = new URLSearchParams(params);
  vista.innerHTML = `<div class="saludo"><div><h1>Correos y borradores</h1><p>Haz clic en el asunto para leer, editar, copiar o abrir el correo en tu buzón.</p></div></div>
  <div class="filtros">
    <input type="search" id="q" placeholder="Buscar empresa, persona, cargo, correo o asunto" value="${esc(p.get('q') || '')}">
    <select id="estado"><option value="">Todos los estados</option>${Object.entries(ETQ_MSG).map(([k, [t]]) => `<option value="${k}" ${p.get('estado') === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
    <select id="correo"><option value="">Con y sin correo</option><option value="con" ${p.get('correo') === 'con' ? 'selected' : ''}>Con correo directo</option><option value="sin" ${p.get('correo') === 'sin' ? 'selected' : ''}>Sin correo directo</option></select>
    <select id="producto"><option value="">Todos los productos</option>${Object.entries(PRODUCTOS).map(([k, [t]]) => `<option value="${k}" ${p.get('producto') === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
    <label class="fila mut"><input type="checkbox" id="listos" ${p.get('listos') === '1' ? 'checked' : ''}> Solo listos</label>
  </div><div id="res"><p class="cargando">Cargando…</p></div>`;
  const cargar = async () => {
    const qs = new URLSearchParams();
    for (const k of ['q', 'estado', 'correo', 'producto']) if ($(`#${k}`).value) qs.set(k, $(`#${k}`).value);
    if ($('#listos').checked) qs.set('listos', '1');
    history.replaceState(null, '', `#correos${qs.toString() ? '?' + qs : ''}`);
    const filas = await api(`/mensajes?${qs}`);
    $('#res').innerHTML = `<p class="mut">${filas.length} registros · ${filas.filter((r) => r.listo).length} listos para contactar</p>` + tablaMensajes(filas);
    enlazarMensajes($('#res'), cargar); enlazarContactos($('#res'), cargar);
  };
  let t; $('#q').oninput = () => { clearTimeout(t); t = setTimeout(cargar, 250); };
  ['estado', 'correo', 'listos', 'producto'].forEach((k) => $(`#${k}`).onchange = cargar);
  await cargar();
};

V.cuentas = async () => {
  const filas = await api('/empresas');
  vista.innerHTML = `<div class="saludo"><div><h1>Cuentas</h1><p>${filas.length} empresas. Abre una para ver plantas, contactos, evidencia e historial.</p></div></div>
  <div class="filtros"><input type="search" id="q" placeholder="Buscar cuenta, sector o lote">${selProducto('cprod', '', true)}<label class="fila mut"><input type="checkbox" id="ccruz"> Solo venta cruzada</label><select id="et"><option value="">Todas las etapas</option>${Object.entries(ETAPAS).map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join('')}</select></div>
  <div class="tabla-env responsive"><table><thead><tr><th>Empresa</th><th>Productos</th><th>Sector</th><th>Etapa</th><th>Contactos</th><th>Última interacción</th><th>Siguiente acción</th></tr></thead><tbody id="tb"></tbody></table></div>`;
  const pintar = () => {
    const q = $('#q').value.toLowerCase(); const et = $('#et').value; const pr = $('#cprod').value; const cz = $('#ccruz').checked;
    const ops = (e) => (e.productos || '').split(',').filter(Boolean).map((x) => x.split(':'));
    $('#tb').innerHTML = filas.filter((e) => (!q || `${e.nombre} ${e.sector} ${e.lote}`.toLowerCase().includes(q)) && (!et || e.etapa === et) && (!pr || ops(e).some(([p]) => p === pr)) && (!cz || ops(e).length > 1)).map((e) => `<tr class="${e.listos ? 'listo' : ''}">
      <td data-l="Empresa"><a href="#cuenta/${e.id}"><b>${esc(e.nombre)}</b></a><br><span class="mut">${esc(e.lote || '')}</span></td>
      <td data-l="Productos"><div class="fila">${ops(e).map(([p, ej]) => prodChip(p) + (ej === 'competencia' ? '<span class="eje comp">Comp.</span>' : '')).join('')}${ops(e).length > 1 ? '<span class="eje cruzada">Venta cruzada</span>' : ''}</div></td>
      <td data-l="Sector">${esc(e.sector || '—')}</td><td data-l="Etapa"><span class="chip pri">${esc(ETAPAS[e.etapa] || e.etapa)}</span></td>
      <td data-l="Contactos">${e.contactos}${e.listos ? ` · <span class="chip ok">${e.listos} listo${e.listos > 1 ? 's' : ''}</span>` : ''}</td>
      <td data-l="Última">${fecha(e.ultima_interaccion)}</td><td data-l="Acción">${esc(e.siguiente_accion || '—')}</td></tr>`).join('');
  };
  $('#q').oninput = pintar; $('#et').onchange = pintar; $('#cprod').onchange = pintar; $('#ccruz').onchange = pintar; pintar();
};

V.cuenta = async (id) => {
  const d = await api(`/empresas/${id}`); const e = d.empresa;
  $('#miga').textContent = e.nombre;
  vista.innerHTML = `<p><a href="#cuentas">← Cuentas</a></p>
  <div class="saludo"><div><h1>${esc(e.nombre)}</h1><p>${esc(e.sector || 'Sector sin confirmar')} · ${esc(e.lote || '')}</p></div><span class="chip pri">${esc(ETAPAS[e.etapa] || e.etapa)}</span></div>
  <div class="fila2">
    <div class="tarjeta borde">
      <p class="titulo-sec">Estado de la cuenta</p>
      <div class="fila"><label class="campo">Etapa<select id="etapa">${Object.entries(ETAPAS).map(([k, t]) => `<option value="${k}" ${k === e.etapa ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <label class="campo crece">Siguiente acción<input id="accion" value="${esc(e.siguiente_accion || '')}"></label><label class="campo">Fecha<input type="date" id="afecha" value="${esc((e.siguiente_fecha || '').slice(0, 10))}"></label></div>
      <p><b>Señal comercial:</b> ${esc(e.senal || '—')}</p>
      ${e.notas ? `<p class="mut">${esc(e.notas)}</p>` : ''}
      <div class="acciones"><button type="button" class="btn-pri" id="guardar-e">Guardar</button></div>
    </div>
    <div class="tarjeta borde teal"><p class="titulo-sec">Plantas y razones sociales</p>
      ${d.sedes.length ? `<div class="lista">${d.sedes.map((s) => `<div class="item"><div class="cuerpo-i"><b>${esc(s.nombre)}</b><span class="mut">${esc({ planta: 'Planta', razon_social: 'Razón social', oficina: 'Oficina', centro_distribucion: 'CEDIS' }[s.tipo])}${s.ciudad ? ' · ' + esc(s.ciudad) : ''}${s.notas ? ' · ' + esc(s.notas) : ''}</span></div></div>`).join('')}</div>` : vacio('Sin plantas registradas.')}
      ${d.competencia.length ? `<p class="titulo-sec mt14">Evidencia de competencia</p>${d.competencia.map((c) => `<p class="mut">${esc(c.hallazgo)} ${c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">fuente</a>` : ''}</p>`).join('')}` : ''}
    </div>
  </div>
  <h2 class="titulo-sec">Oportunidades por producto ${d.oportunidades.length > 1 ? '<span class="eje cruzada">Venta cruzada</span>' : ''}</h2>
  <div class="fila3">${d.oportunidades.map((o) => `<div class="tarjeta borde op-${esc(o.producto)}" data-op="${o.id}">
      <div class="fila">${prodChip(o.producto)}${ejeChip(o.eje, o.competidor)}<span class="mut crece">${o.contactos} contacto${o.contactos === 1 ? '' : 's'}${o.listos ? ` · ${o.listos} listo${o.listos > 1 ? 's' : ''}` : ''}</span></div>
      <div class="fila mt8"><label class="campo">Etapa<select data-f="etapa">${Object.entries(ETAPAS).map(([k, t]) => `<option value="${k}" ${k === o.etapa ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
        <label class="campo">Eje<select data-f="eje"><option value="nuevo" ${o.eje === 'nuevo' ? 'selected' : ''}>Cliente nuevo</option><option value="competencia" ${o.eje === 'competencia' ? 'selected' : ''}>De la competencia</option></select></label></div>
      <label class="campo">Competidor<input data-f="competidor" value="${esc(o.competidor || '')}" placeholder="Edenred, Sí Vale, Clara…"></label>
      <label class="campo">Siguiente acción<input data-f="siguiente_accion" value="${esc(o.siguiente_accion || '')}"></label>
      <div class="fila"><label class="campo crece">Fecha<input type="date" data-f="siguiente_fecha" value="${esc((o.siguiente_fecha || '').slice(0, 10))}"></label><button type="button" class="btn-pri btn-chico" data-guardar-op="${o.id}">Guardar</button></div>
      <a class="btn btn-chico btn-sec" href="#pipeline?producto=${esc(o.producto)}">Ver pipeline ${esc(PRODUCTOS[o.producto]?.[0] || '')}</a>
    </div>`).join('')}
    ${Object.keys(PRODUCTOS).some((k) => !d.oportunidades.find((o) => o.producto === k)) ? `<div class="tarjeta"><p class="titulo-sec">Agregar producto (venta cruzada)</p><div class="fila"><select id="nuevo-prod">${Object.entries(PRODUCTOS).filter(([k]) => !d.oportunidades.find((o) => o.producto === k)).map(([k, [t, n]]) => `<option value="${k}">${esc(t)} · ${esc(n)}</option>`).join('')}</select><button type="button" class="btn-sec" id="add-prod">Agregar</button></div><p class="mut">Crea una oportunidad para este producto, con su propia etapa y siguiente acción.</p></div>` : ''}
  </div>
  <h2 class="titulo-sec">Contactos</h2>
  ${d.contactos.length ? `<div class="tabla-env responsive"><table><thead><tr><th>Persona</th><th>Pipeline</th><th>Cargo</th><th>Relación con México</th><th>Correo</th><th>Fuente</th><th>Siguiente acción</th></tr></thead><tbody>
  ${d.contactos.map((c) => `<tr class="${c.listo ? 'listo' : ''}"><td data-l="Persona"><button type="button" class="btn-link" data-contacto="${c.id}">${esc(c.nombre || '—')}</button>${c.rol !== 'principal' ? ` <span class="chip">${esc(c.rol === 'canalizacion' ? 'Canalización' : 'Referencia')}</span>` : ''}${c.sede ? `<div class="mut">${esc(c.sede)}</div>` : ''}</td>
    <td data-l="Pipeline"><div class="fila">${prodChip(c.producto)}<span class="chip pri">${esc(PIPE_N[c.pipeline] || c.pipeline)}</span></div></td>
    <td data-l="Cargo">${esc(c.cargo || '—')}</td><td data-l="México">${esc(c.relacion_mexico || 'Sin confirmar')}</td>
    <td data-l="Correo">${c.email ? esc(c.email) + '<br>' : ''}${chip(ETQ_EMAIL, c.email_estado)}</td>
    <td data-l="Fuente">${fuente(c)}</td><td data-l="Acción">${esc(c.siguiente_accion || '—')}</td></tr>`).join('')}
  </tbody></table></div>` : vacio('Investigación pendiente: sin contactos.')}
  <h2 class="titulo-sec">Correos</h2>${tablaMensajes(d.mensajes)}
  <h2 class="titulo-sec">Historial</h2>
  <div class="tarjeta"><div class="fila"><input id="nota" class="crece" placeholder="Agregar nota o interacción manual"><button type="button" id="add-nota">Agregar</button></div>
  <ul class="hist">${d.actividades.map((a) => `<li><span class="mut">${fecha(a.fecha)} · ${esc(a.tipo)}${a.autor ? ' · ' + esc(a.autor) : ''}</span><br>${esc(a.detalle || '')}</li>`).join('') || '<li class="mut">Sin historial.</li>'}</ul></div>`;
  const re = () => V.cuenta(id);
  enlazarMensajes(vista, re); enlazarContactos(vista, re);
  $('#guardar-e').onclick = async () => { try { await api(`/empresas/${id}`, { method: 'PATCH', body: { etapa: $('#etapa').value, siguiente_accion: $('#accion').value, siguiente_fecha: $('#afecha').value } }); aviso('Cuenta actualizada'); re(); } catch (x) { aviso(x.message); } };
  $('#add-nota').onclick = async () => { const t = $('#nota').value.trim(); if (!t) return; await api(`/empresas/${id}/actividades`, { method: 'POST', body: { detalle: t } }); re(); };
  $$('[data-guardar-op]').forEach((b) => b.onclick = async () => {
    const card = b.closest('[data-op]'); const body = {};
    $$('[data-f]', card).forEach((el) => { body[el.dataset.f] = el.value; });
    try { await api(`/oportunidades/${b.dataset.guardarOp}`, { method: 'PATCH', body }); aviso('Oportunidad actualizada'); re(); } catch (x) { aviso(x.message); }
  });
  if ($('#add-prod')) $('#add-prod').onclick = async () => { try { await api(`/empresas/${id}/oportunidades`, { method: 'POST', body: { producto: $('#nuevo-prod').value } }); aviso('Producto agregado'); re(); } catch (x) { aviso(x.message); } };
};

V.hallazgos = async (params) => {
  const p = new URLSearchParams(params || '');
  const tipo = p.get('tipo') || 'cliente_nuevo';
  const prod = p.get('producto') || '';
  const pq = prod ? `&producto=${encodeURIComponent(prod)}` : '';
  const base = await api(`/hallazgos?x=1${pq}`);
  const dia = p.get('fecha') || base.dias[0]?.fecha || HOY();
  const d = await api(`/hallazgos?fecha=${encodeURIComponent(dia)}${pq}`);
  const ir = (cambios) => { const n = new URLSearchParams({ fecha: dia, tipo, ...(prod ? { producto: prod } : {}), ...cambios }); for (const [k, v] of [...n]) if (!v) n.delete(k); location.hash = `hallazgos?${n}`; };
  const total = d.filas.length; const nuevos = d.filas.filter((h) => h.tipo === 'cliente_nuevo').length; const comp = total - nuevos;
  const sinRev = d.filas.filter((h) => h.estado === 'nuevo').length; const conv = d.filas.filter((h) => h.estado === 'convertido').length;
  const maxC = Math.max(1, ...base.competidores.map((c) => c.n));
  vista.innerHTML = `<div class="saludo"><div><h1>Hallazgos diarios</h1><p>Lo que encontraron los agentes, con su fuente. Convierte un hallazgo en cuenta para empezar a prospectarla.</p></div>
    <div class="fila"><label class="campo">Producto${selProducto('hprod', prod, true)}</label><label class="campo">Día<select id="hdia">${base.dias.map((x) => `<option value="${esc(x.fecha)}" ${x.fecha === dia ? 'selected' : ''}>${esc(fCorta(x.fecha))} · ${x.clientes_nuevos + x.competencia} hallazgos</option>`).join('') || `<option>${esc(dia)}</option>`}</select></label></div></div>
  <div class="fila4">
    <div class="tarjeta borde"><p class="titulo-sec">Hallazgos del día</p><div class="cifra">${total}</div><div class="sub">${esc(fCorta(dia))}</div></div>
    <a class="tarjeta borde teal" href="#hallazgos?tipo=cliente_nuevo&fecha=${esc(dia)}${prod ? '&producto=' + esc(prod) : ''}"><p class="titulo-sec">Clientes nuevos</p><div class="cifra">${nuevos}</div><div class="sub">empresas con señal y contacto</div></a>
    <a class="tarjeta borde ambar" href="#hallazgos?tipo=competencia&fecha=${esc(dia)}${prod ? '&producto=' + esc(prod) : ''}"><p class="titulo-sec">Clientes de la competencia</p><div class="cifra">${comp}</div><div class="sub">usan Concur, Mendel, Clara…</div></a>
    <div class="tarjeta borde verde"><p class="titulo-sec">Por revisar</p><div class="cifra">${sinRev}</div><div class="sub">${conv} ya convertidos en cuenta</div></div>
  </div>
  <div class="fila2">
    <div class="tarjeta">
      <div class="pestanas"><button type="button" data-tipo="cliente_nuevo" class="${tipo === 'cliente_nuevo' ? 'activo' : ''}">Clientes nuevos (${nuevos})</button><button type="button" data-tipo="competencia" class="${tipo === 'competencia' ? 'activo' : ''}">Clientes de la competencia (${comp})</button><button type="button" data-tipo="todos" class="${tipo === 'todos' ? 'activo' : ''}">Todos</button></div>
      <div class="filtros"><input type="search" id="hq" placeholder="Filtrar por empresa, competidor o texto"><select id="hest"><option value="">Todos los estados</option><option value="nuevo">Por revisar</option><option value="revisado">Revisado</option><option value="convertido">Convertido</option><option value="descartado">Descartado</option></select></div>
      <div id="hlista"></div>
    </div>
    <div>
      <div class="tarjeta"><p class="titulo-sec">Competidores detectados (histórico)</p><div class="barras">${base.competidores.map((c) => `<div class="b"><b>${esc(c.competidor)}</b><span class="pista"><i data-ancho="${(c.n / maxC) * 100}"></i></span><em class="mut">${c.n}</em></div>`).join('') || vacio('Sin datos.')}</div></div>
      <div class="tarjeta mt16"><p class="titulo-sec">Últimos días</p><div class="lista">${base.dias.map((x) => `<a class="item" href="#hallazgos?fecha=${esc(x.fecha)}&tipo=${tipo}${prod ? '&producto=' + esc(prod) : ''}"><div class="cuerpo-i"><b>${esc(fCorta(x.fecha))}</b><span class="mut">${x.clientes_nuevos} clientes nuevos · ${x.competencia} de la competencia</span></div><span class="der">${x.sin_revisar ? `<span class="chip warn">${x.sin_revisar} por revisar</span>` : ''}</span></a>`).join('')}</div></div>
    </div>
  </div>`;
  anchos();
  $('#hdia').onchange = () => ir({ fecha: $('#hdia').value });
  $('#hprod').onchange = () => ir({ producto: $('#hprod').value, fecha: '' });
  $$('[data-tipo]').forEach((b) => b.onclick = () => ir({ tipo: b.dataset.tipo }));
  const pintar = () => {
    const q = $('#hq').value.toLowerCase(); const est = $('#hest').value;
    const l = d.filas.filter((h) => (tipo === 'todos' || h.tipo === tipo) && (!est || h.estado === est) && (!q || `${h.empresa} ${h.titulo} ${h.detalle} ${h.competidor}`.toLowerCase().includes(q)));
    $('#hlista').innerHTML = l.map((h) => `<div class="hallazgo ${h.tipo}"><div class="marca-t"></div><div class="cuerpo-h">
      <div class="fila"><h4 class="crece"><button type="button" class="btn-link" data-hallazgo="${h.id}">${esc(h.empresa)}</button></h4>${prodChip(h.producto)}${chip(EVID, h.evidencia)}${h.estado !== 'nuevo' ? `<span class="chip">${esc({ revisado: 'Revisado', convertido: 'En cuentas', descartado: 'Descartado' }[h.estado])}</span>` : '<span class="chip warn">Por revisar</span>'}</div>
      <div><b>${esc(h.titulo)}</b>${h.competidor ? ` · <span class="mut">${esc(h.competidor)}</span>` : ''}${h.sector ? ` · <span class="mut">${esc(h.sector)}</span>` : ''}</div>
      <p>${esc((h.detalle || '').slice(0, 220))}${(h.detalle || '').length > 220 ? '…' : ''}</p>
      <div class="fila">${h.fuente_url ? `<a class="btn btn-chico" href="${esc(h.fuente_url)}" target="_blank" rel="noopener noreferrer">Ver fuente</a>` : ''}
        ${h.empresa_id ? `<a class="btn btn-chico btn-sec" href="#cuenta/${h.empresa_id}">Abrir cuenta${h.contactos ? ` (${h.contactos} contactos)` : ''}</a>` : `<button type="button" class="btn-chico btn-pri" data-convertir="${h.id}">Convertir en cuenta</button>`}
        ${h.estado === 'nuevo' ? `<button type="button" class="btn-chico" data-hest="revisado" data-h="${h.id}">Revisado</button>` : ''}
        ${h.estado !== 'descartado' && h.estado !== 'convertido' ? `<button type="button" class="btn-chico" data-hest="descartado" data-h="${h.id}">Descartar</button>` : ''}</div>
    </div></div>`).join('') || vacio('Sin hallazgos con estos filtros.');
    $$('[data-hallazgo]').forEach((b) => b.onclick = () => detalleHallazgo(d.filas.find((h) => h.id === Number(b.dataset.hallazgo))));
    $$('[data-convertir]').forEach((b) => b.onclick = async () => { const r = await api(`/hallazgos/${b.dataset.convertir}/convertir`, { method: 'POST' }); aviso('Cuenta creada'); location.hash = `cuenta/${r.empresa_id}`; });
    $$('[data-hest]').forEach((b) => b.onclick = async () => { await api(`/hallazgos/${b.dataset.h}`, { method: 'PATCH', body: { estado: b.dataset.hest } }); const h = d.filas.find((x) => x.id === Number(b.dataset.h)); h.estado = b.dataset.hest; pintar(); });
  };
  $('#hq').oninput = pintar; $('#hest').onchange = pintar; pintar();
};
function detalleHallazgo(h) {
  abrirCajon(`<div class="cab"><div class="fila"><h3 class="crece">${esc(h.empresa)}</h3><button type="button" class="btn-chico" id="cerrar-h">Cerrar</button></div>
    <div class="fila">${prodChip(h.producto)}${chip(EVID, h.evidencia)}<span class="chip ${h.tipo === 'competencia' ? 'warn' : 'pri'}">${h.tipo === 'competencia' ? 'Cliente de la competencia' : 'Cliente nuevo'}</span><span class="mut">${esc(fCorta(h.fecha))} · agente ${esc(h.agente || '—')}</span></div></div>
    <div class="sec"><p class="titulo-sec">Hallazgo</p><p><b>${esc(h.titulo)}</b></p><p>${esc(h.detalle || '')}</p>${h.competidor ? `<p><b>Competidor:</b> ${esc(h.competidor)}</p>` : ''}${h.sector ? `<p><b>Sector:</b> ${esc(h.sector)}</p>` : ''}</div>
    <div class="sec"><p class="titulo-sec">Fuente</p>${h.fuente_url ? `<p><a href="${esc(h.fuente_url)}" target="_blank" rel="noopener noreferrer">${esc(h.fuente || h.fuente_url)}</a></p><p class="mut">${esc(h.fuente_url)}</p>` : vacio('Sin URL de fuente.')}</div>
    <div class="sec"><p class="titulo-sec">Siguiente paso</p>${h.empresa_id ? `<a class="btn btn-pri" href="#cuenta/${h.empresa_id}">Abrir cuenta</a>` : `<button type="button" class="btn-pri" id="h-conv">Convertir en cuenta</button>`}</div>`);
  $('#cerrar-h').onclick = cerrarCajon;
  if ($('#h-conv')) $('#h-conv').onclick = async () => { const r = await api(`/hallazgos/${h.id}/convertir`, { method: 'POST' }); cerrarCajon(); location.hash = `cuenta/${r.empresa_id}`; };
}

V.panel = async (metrica) => {
  if (metrica) {
    const d = await api(`/panel/${metrica}`);
    const cols = d.filas[0] ? Object.keys(d.filas[0]).filter((k) => !['cuerpo', 'id', 'empresa_id', 'contacto_id', 'mensaje_id', 'fuente_url'].includes(k)).slice(0, 7) : [];
    vista.innerHTML = `<p><a href="#panel">← Panel</a></p><div class="saludo"><div><h1>${esc(d.titulo)}</h1><p>${d.filas.length} ${esc(d.unidad)}</p></div></div>
    ${d.filas.length ? `<div class="tabla-env responsive"><table><thead><tr>${cols.map((c) => `<th>${esc(c.replace(/_/g, ' '))}</th>`).join('')}</tr></thead><tbody>${d.filas.map((f) => `<tr>${cols.map((c) => `<td data-l="${esc(c)}">${c === 'empresa' && f.empresa_id ? `<a href="#cuenta/${f.empresa_id}">${esc(f[c])}</a>` : esc(f[c] ?? '—')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : vacio('Sin registros. El total es cero.')}`;
    return;
  }
  const [d, h] = await Promise.all([api('/panel'), api('/hoy')]);
  const emb = Object.fromEntries(h.embudo.map((e) => [e.pipeline, e.n]));
  const maxE = Math.max(1, ...PIPE.map(([k]) => emb[k] || 0));
  const tarjeta = (k, color = '') => `<a class="tarjeta borde ${color}" href="#panel/${k}"><p class="titulo-sec">${esc(d[k].titulo)}</p><div class="cifra">${d[k].total}</div><div class="sub">${esc(d[k].unidad)}</div></a>`;
  vista.innerHTML = `<div class="saludo"><div><h1>Panel comercial</h1><p>Cada cifra abre la lista que la explica. Empresas, personas y mensajes se cuentan por separado.</p></div></div>
  <p class="titulo-sec">Empresas</p><div class="fila4">${tarjeta('empresas_contactadas')}</div>
  <p class="titulo-sec">Personas</p><div class="fila4">${tarjeta('personas_contactadas')}${tarjeta('contactos_listos', 'verde')}${tarjeta('rebotes', 'rojo')}${tarjeta('bajas', 'rojo')}</div>
  <p class="titulo-sec">Mensajes</p><div class="fila4">${tarjeta('mensajes_enviados', 'teal')}${tarjeta('respuestas_humanas', 'verde')}${tarjeta('respuestas_positivas', 'verde')}${tarjeta('reuniones', 'verde')}</div>
  <div class="fila4">${tarjeta('seguimientos_vencidos', 'ambar')}</div>
  <div class="tarjeta embudo"><p class="titulo-sec">Embudo de contactos</p><div class="barras">${PIPE.map(([k, t]) => `<div class="b"><b>${esc(t)}</b><span class="pista"><i data-ancho="${((emb[k] || 0) / maxE) * 100}"></i></span><em class="mut">${emb[k] || 0}</em></div>`).join('')}</div></div>`;
  anchos();
};

// ---------- Análisis: KPIs de calidad de contactos por campaña ----------
const ORIGENES = { apollo: ['Apollo', 'Revelado o importado desde Apollo'], agente: ['Agentes diarios', 'Encontrado por los agentes programados'], investigacion: ['Investigación', 'Investigación en hilos (BMV, sitios, prensa)'] };
const ETQ_ESTADO = { apollo_verificado: 'Verificado Apollo', publicado_empresa: 'Publicado por la empresa', sin_verificar: 'Sin verificar', rebote: 'Rebote', buzon_generico: 'Buzón genérico', formulario: 'Formulario', sin_correo: 'Sin correo' };
V.analisis = async (_, qs) => {
  const d = await api('/analisis');
  const prod = new URLSearchParams(qs || '').get('producto') || '';
  const k = prod ? d.productos[prod] : d.total;
  const barra = (t, n, max, tip = '') => `<div class="b" title="${esc(tip)}"><b>${esc(t)}</b><span class="pista"><i data-ancho="${max ? (n / max) * 100 : 0}"></i></span><em class="mut">${n}</em></div>`;
  const kpi = (t, v, sub, color = '') => `<div class="tarjeta borde ${color}"><p class="titulo-sec">${esc(t)}</p><div class="cifra">${esc(v)}</div><div class="sub">${sub}</div></div>`;
  const e = k.embudo; const b = k.bloqueos;
  const filasProd = Object.entries(d.productos).map(([p, r]) => `<tr><td data-l="Campaña">${prodChip(p)}</td><td data-l="Cuentas con persona">${r.cuentas_con_persona} de ${r.cuentas} <span class="mut">(${r.pct_cuentas_con_persona}%)</span></td><td data-l="Contactos">${r.contactos}</td><td data-l="Validados"><b>${r.validados}</b> <span class="mut">(${r.pct_validados}%)</span></td><td data-l="Apollo">${r.origen.apollo}</td><td data-l="Agentes">${r.origen.agente}</td><td data-l="Investigación">${r.origen.investigacion}</td><td data-l="Listos">${r.embudo.listos}</td><td data-l="Enviados">${r.embudo.enviados}</td></tr>`).join('');
  const dias = d.dias.filter((x) => !prod || x.producto === prod);
  const porDia = {};
  for (const x of dias) { const r = (porDia[x.dia] ||= { apollo: 0, agente: 0, investigacion: 0, validados: 0 }); r[x.origen] += x.n; r.validados += x.validados; }
  const color = k.pct_validados >= 60 ? 'verde' : k.pct_validados >= 30 ? 'ambar' : 'rojo';
  vista.innerHTML = `<div class="saludo"><div><h1>Análisis de contactos</h1><p>Calidad y origen de los contactos por campaña. Validado = correo verificado por Apollo o publicado por la propia empresa.</p></div></div>
  <div class="pestanas">${[['', 'Todas'], ...Object.entries(PRODUCTOS).map(([x, [t]]) => [x, t])].map(([x, t]) => `<button type="button" data-aprod="${x}" class="${x === prod ? 'activo' : ''}">${x ? prodChip(x) : esc(t)}</button>`).join('')}</div>
  <div class="fila4">
    ${kpi('Contactos validados', `${k.pct_validados}%`, `${k.validados} de ${k.contactos} personas`, color)}
    ${kpi('Orgánicos', `${k.pct_organicos}%`, `${k.origen.agente + k.origen.investigacion} orgánicos · ${k.origen.apollo} de Apollo`, 'teal')}
    ${kpi('Cuentas con persona', `${k.pct_cuentas_con_persona}%`, `${k.cuentas_con_persona} de ${k.cuentas} cuentas`)}
    ${kpi('Listos para escribir', e.listos, `${e.enviados} ya contactados · ${e.respondieron} respondieron`, 'verde')}
  </div>
  <div class="fila3">
    <div class="tarjeta"><p class="titulo-sec">Origen de los contactos</p><div class="barras">${Object.entries(ORIGENES).map(([o, [t, tip]]) => barra(t, k.origen[o], k.contactos, tip)).join('')}</div>
      <p class="sub mt8">Validados por origen: ${Object.entries(ORIGENES).map(([o, [t]]) => `${esc(t)} ${k.validados_por_origen[o]}/${k.origen[o]}`).join(' · ')}</p></div>
    <div class="tarjeta embudo"><p class="titulo-sec">Embudo</p><div class="barras">${[['Con persona', e.con_persona], ['Validados', e.validados], ['Con borrador', e.con_borrador], ['Listos', e.listos], ['Enviados', e.enviados], ['Respondieron', e.respondieron]].map(([t, n]) => barra(t, n, e.con_persona)).join('')}</div></div>
    <div class="tarjeta"><p class="titulo-sec">Qué frena los correos</p><div class="barras">${[['Sin correo', b.sin_correo, 'Persona con nombre pero sin correo: revelar en Apollo o buscar fuente pública'], ['Sin verificar', b.sin_verificar, 'Correo sin fuente confiable'], ['Rebote', b.rebote, 'El correo rebotó'], ['Sin borrador', b.validado_sin_borrador, 'Tiene correo validado pero aún no tiene borrador']].map(([t, n, tip]) => barra(t, n, k.contactos, tip)).join('')}</div>
      <p class="sub mt8">${b.canalizacion} contactos son de canalización; cuentan como listos si su correo está validado.</p></div>
  </div>
  ${prod ? '' : `<div class="tarjeta"><p class="titulo-sec">Por campaña</p><div class="tabla-env responsive"><table><thead><tr><th>Campaña</th><th>Cuentas con persona</th><th>Contactos</th><th>Validados</th><th>Apollo</th><th>Agentes</th><th>Investigación</th><th>Listos</th><th>Enviados</th></tr></thead><tbody>${filasProd}</tbody></table></div></div>`}
  <div class="fila2 sep-arriba">
    <div class="tarjeta"><p class="titulo-sec">Calidad del correo</p><div class="barras">${Object.entries(ETQ_ESTADO).filter(([s]) => k.estados[s]).map(([s, t]) => barra(t, k.estados[s], k.contactos)).join('') || vacio('Sin contactos.')}</div></div>
    <div class="tarjeta"><p class="titulo-sec">Contactos nuevos por día</p>${Object.keys(porDia).length ? `<div class="tabla-env"><table><thead><tr><th>Día</th><th>Apollo</th><th>Agentes</th><th>Investigación</th><th>Validados</th></tr></thead><tbody>${Object.entries(porDia).map(([dia, r]) => `<tr><td>${esc(fCorta(dia))}</td><td>${r.apollo}</td><td>${r.agente}</td><td>${r.investigacion}</td><td><b>${r.validados}</b></td></tr>`).join('')}</tbody></table></div>` : vacio('Sin contactos.')}</div>
  </div>
  <p class="mut mt8">Actualizado ${fecha(d.generado)} UTC. Sin IA: las cifras salen directo de la base.</p>`;
  $$('[data-aprod]').forEach((x) => { x.onclick = () => { location.hash = x.dataset.aprod ? `analisis?producto=${x.dataset.aprod}` : 'analisis'; }; });
  anchos();
};

const AVISO_GMAIL = { ok: 'Gmail conectado', cancelado: 'Conexión con Gmail cancelada', estado_invalido: 'La conexión expiró; inténtalo de nuevo', sin_token: 'Google no entregó acceso permanente; vuelve a conectar', cuenta_no_permitida: 'Solo se puede conectar agutierrez@onecard.mx' };
V.agentes = async (_, qs) => {
  const gq = new URLSearchParams(qs || '').get('gmail'); if (gq) { aviso(AVISO_GMAIL[gq] || `Gmail: ${gq}`); history.replaceState(null, '', '#agentes'); }
  const [d, g] = await Promise.all([api('/agentes'), api('/gmail/estado').catch(() => ({ configurado: false, conectado: false }))]);
  const NOM = { prospeccion_diaria: 'Prospección diaria Travex', radar_competencia: 'Radar de competencia Travex', apollo_check: 'Apollo', buzon_check: 'Buzón corporativo', importacion: 'Importación', importacion_apollo: 'Importación de Apollo' };
  const ag = {}; for (const e of d.ejecuciones) (ag[e.agente] ||= []).push(e);
  const prog = { prospeccion_diaria: 'Diaria 8:00 (hora centro), por conectar', radar_competencia: 'Diaria 9:00 (hora centro), por conectar' };
  vista.innerHTML = `<div class="saludo"><div><h1>Agentes e integraciones</h1><p>Datos reales de cada ejecución.</p></div><a class="btn" href="/api/exportar">Descargar respaldo (JSON)</a></div>
  <div class="fila3">
    <div class="tarjeta borde"><p class="titulo-sec">Apollo</p><b>${d.apollo_api_configurada ? 'API configurada' : 'Portal web / CSV'}</b><div class="sub">Últimos créditos conocidos: ${esc(d.ajustes.apollo_creditos_ultimo || '—')} (${esc(d.ajustes.apollo_creditos_fecha || '')})</div></div>
    <div class="tarjeta borde ${g.conectado ? 'verde' : 'teal'}"><p class="titulo-sec">Gmail</p>
      <b>${g.conectado ? esc(g.cuenta || 'Conectado') : g.configurado ? 'Sin conectar' : 'Pendiente de configurar'}</b>
      <div class="sub">${g.conectado ? `Conectado ${fecha(g.conectado_en)} · enviados hoy ${g.enviados_hoy ?? 0} de ${g.limite_diario ?? '—'}` : esc(d.ajustes.buzon || 'agutierrez@onecard.mx')}</div>
      <div class="fila mt8">${g.configurado && (!g.conectado || g.reconectar) ? `<a class="btn btn-pri btn-chico" href="/api/gmail/conectar">${g.reconectar ? 'Reconectar Gmail' : 'Conectar Gmail'}</a>` : ''}${g.conectado ? '<button type="button" class="btn-chico" id="gmail-off">Desconectar</button>' : ''}</div></div>
    <div class="tarjeta borde ${d.ingesta_configurada ? 'verde' : 'ambar'}"><p class="titulo-sec">Ingesta de agentes</p><b>${d.ingesta_configurada ? 'Token configurado' : 'Sin token'}</b><div class="sub">${d.ingesta_configurada ? 'Los agentes pueden escribir en la plataforma' : 'Los agentes aún no pueden escribir aquí'}</div></div>
  </div>
  ${Object.entries(ag).map(([k, l]) => { const ok = l.find((e) => e.estado === 'ok' || e.estado === 'parcial'); return `<h2 class="titulo-sec">${esc(NOM[k] || k)}</h2>
    <p class="mut">Última ejecución con resultados: ${ok ? fecha(ok.inicio) + ' · modo ' + esc(ok.modo) : 'ninguna'}${prog[k] ? ' · Próxima: ' + esc(prog[k]) : ''}</p>
    <div class="tabla-env responsive"><table><thead><tr><th>Inicio</th><th>Estado</th><th>Modo</th><th>Resultados</th><th>Resumen</th><th>Incidencias</th></tr></thead><tbody>
    ${l.map((e) => `<tr><td data-l="Inicio">${fecha(e.inicio)}</td><td data-l="Estado"><span class="chip ${e.estado === 'ok' ? 'ok' : e.estado === 'error' ? 'bad' : 'warn'}">${esc(e.estado)}</span></td><td data-l="Modo">${esc(e.modo || '—')}</td><td data-l="Resultados">${e.resultados ?? 0}</td><td data-l="Resumen">${esc(e.resumen || '')}</td><td data-l="Incidencias">${esc(e.incidencias || '—')}</td></tr>`).join('')}
    </tbody></table></div>`; }).join('')}`;
  if ($('#gmail-off')) $('#gmail-off').onclick = async () => {
    if (!dobleClic('desconectar Gmail')) return;
    try { const r = await api('/gmail/desconectar', { method: 'POST' }); aviso(r.mensaje || 'Gmail desconectado'); V.agentes(); } catch (e) { aviso(e.message); }
  };
};

V.importar = async () => {
  vista.innerHTML = `<div class="saludo"><div><h1>Importar de Apollo</h1><p>Elige la campaña, exporta personas desde el portal de Apollo como CSV y súbelo aquí. Una columna «Producto» en el CSV manda sobre la campaña elegida. Primero verás una vista previa; nada se guarda hasta que la apliques.</p></div></div>
  <div class="tarjeta"><div class="fila"><label class="campo">Campaña${selProducto('iprod', 'travex')}</label><input type="file" id="archivo" accept=".csv,text/csv"><button type="button" id="previa" class="btn-sec">Vista previa</button><button type="button" id="aplicar" class="btn-pri" disabled>Aplicar importación</button></div><div id="resultado" class="mt14"></div></div>`;
  let csv = ''; let nombre = '';
  $('#archivo').onchange = async () => { const f = $('#archivo').files[0]; csv = f ? await f.text() : ''; nombre = f?.name || ''; $('#aplicar').disabled = true; $('#resultado').innerHTML = f ? `<p class="mut">${esc(f.name)} · ${Math.max(0, csv.trim().split('\n').length - 1)} filas</p>` : ''; };
  const tabla = (t, filas, cols, clase = '') => filas?.length ? `<h2 class="titulo-sec">${esc(t)} (${filas.length})</h2><div class="tabla-env responsive ${clase}"><table><thead><tr>${cols.map(([, n]) => `<th>${esc(n)}</th>`).join('')}</tr></thead><tbody>${filas.map((f) => `<tr>${cols.map(([k, n]) => { const v = f[k]; return `<td data-l="${esc(n)}">${esc(Array.isArray(v) ? v.join(', ') : v && typeof v === 'object' ? JSON.stringify(v) : v ?? '—')}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>` : '';
  const pintar = (r) => {
    const s = r.resumen || {};
    const T = [['filas', 'Filas', ''], ['empresas_nuevas', 'Empresas nuevas', 'teal'], ['contactos_nuevos', 'Contactos nuevos', 'verde'], ['verificados_apollo', 'Verificados Apollo', 'verde'], ['contactos_actualizados', 'Actualizados', 'teal'], ['sin_cambios', 'Sin cambios', ''], ['duplicados_archivo', 'Duplicados en archivo', 'ambar'], ['conflictos', 'Conflictos', 'ambar'], ['errores', 'Errores', 'rojo']];
    return `<p class="${r.aplicado ? '' : 'mut'}"><b>${r.aplicado ? 'Importación aplicada.' : 'Vista previa: todavía no se guardó nada.'}</b></p>
      <div class="fila4">${T.map(([k, n, c]) => `<div class="tarjeta borde ${c}"><p class="titulo-sec">${esc(n)}</p><div class="cifra">${Number(s[k] ?? 0)}</div></div>`).join('')}</div>
      ${tabla('Contactos nuevos', r.contactos_nuevos, [['nombre', 'Nombre'], ['cargo', 'Cargo'], ['empresa_nombre', 'Empresa'], ['email', 'Correo'], ['email_estado', 'Estado del correo']])}
      ${tabla('Contactos completados', r.contactos_actualizados, [['persona', 'Persona'], ['campos', 'Campos']])}
      ${tabla('Conflictos (no se sobrescriben)', r.conflictos, [['persona', 'Persona'], ['campo', 'Campo'], ['actual', 'Actual'], ['apollo', 'Apollo']], 'conflictos')}
      ${tabla('Errores', r.errores, [['fila', 'Fila'], ['motivo', 'Motivo']])}`;
  };
  const enviar = async (aplicar) => {
    if (!csv) return aviso('Elige un archivo CSV');
    $('#resultado').innerHTML = '<p class="cargando">Procesando…</p>';
    try {
      const resp = await fetch('/api/importar/apollo', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ csv, archivo: nombre, aplicar, producto: $('#iprod').value }) });
      const r = await resp.json().catch(() => ({}));
      if (resp.status === 422) { $('#resultado').innerHTML = `<div class="tarjeta borde rojo"><p class="titulo-sec">Faltan columnas obligatorias</p><p>${(r.faltan || []).map((c) => `<span class="chip bad">${esc(c)}</span>`).join(' ')}</p>${r.encabezados ? `<p class="mut">Columnas del archivo: ${esc(r.encabezados.join(', '))}</p>` : ''}</div>`; $('#aplicar').disabled = true; return; }
      if (!resp.ok) throw new Error(r.error || `Error ${resp.status}`);
      $('#resultado').innerHTML = pintar(r); $('#aplicar').disabled = !!aplicar || !r.ok;
      if (aplicar) aviso('Importación aplicada');
    } catch (e) { $('#resultado').innerHTML = `<p class="vacio">${esc(e.message)}</p>`; $('#aplicar').disabled = true; }
  };
  $('#previa').onclick = () => enviar(false); $('#aplicar').onclick = () => enviar(true);
};

const DIAS = [['lun', 'L'], ['mar', 'M'], ['mie', 'Mi'], ['jue', 'J'], ['vie', 'V'], ['sab', 'S'], ['dom', 'D']];
const TIPO_AG = { prospeccion: 'Leads nuevos', radar: 'Radar de competencia', seguimiento: 'Seguimientos' };
const PASO_N = (p) => (Number(p) ? `Seguimiento día ${p}` : 'Primer correo');
const diasTxt = (d) => { const l = String(d || '').split(','); return l.join(',') === 'lun,mar,mie,jue,vie' ? 'Lunes a viernes' : l.length === 7 ? 'Todos los días' : DIAS.filter(([k]) => l.includes(k)).map(([, t]) => t).join(' '); };

V.config = async (arg) => {
  const pest = ['campanas', 'plantillas', 'agentes'].includes(arg) ? arg : 'plantillas';
  const d = await api('/config');
  vista.innerHTML = `<div class="saludo"><div><h1>Configuración</h1><p>Campañas, plantillas de correo y agentes. Lo que guardes aquí lo usan los agentes desde su siguiente corrida; nada se envía sin tu aprobación.</p></div></div>
  <div class="fila3">
    <div class="tarjeta borde verde"><p class="titulo-sec">Campañas</p><div class="cifra">${d.campanas.filter((c) => c.activa).length}</div><div class="sub">con sus reglas de lo que sí y no se dice</div></div>
    <div class="tarjeta borde"><p class="titulo-sec">Plantillas</p><div class="cifra">${d.plantillas.filter((p) => p.activa).length}</div><div class="sub">activas, con historial de versiones</div></div>
    <div class="tarjeta borde teal"><p class="titulo-sec">Agentes</p><div class="cifra">${d.agentes.filter((a) => a.activo).length}</div><div class="sub">activos · leen esta configuración en cada corrida</div></div></div>
  <div class="pestanas" id="cfg-tabs">${[['plantillas', 'Plantillas de correo'], ['campanas', 'Campañas'], ['agentes', 'Agentes']].map(([k, t]) => `<button type="button" data-t="${k}" class="${k === pest ? 'activo' : ''}">${t}</button>`).join('')}</div>
  <div id="cfg"></div>`;
  $$('#cfg-tabs button').forEach((b) => b.onclick = () => { history.replaceState(null, '', `#config/${b.dataset.t}`); V.config(b.dataset.t); });
  const cont = $('#cfg');
  const recargar = () => V.config(pest);

  if (pest === 'campanas') {
    cont.innerHTML = d.campanas.map((c) => `<div class="tarjeta borde op-${esc(c.producto)} mt14" data-camp="${esc(c.producto)}">
      <div class="fila"><h3 class="crece">${prodChip(c.producto)} ${esc(c.nombre)}</h3><span class="mut">Actualizada ${fecha(c.actualizado)}</span></div>
      <div class="fila2 par mt8">
        <label class="campo">Público<textarea class="corto" name="publico">${esc(c.publico || '')}</textarea></label>
        <label class="campo">Mensaje clave<textarea class="corto" name="mensaje_clave">${esc(c.mensaje_clave || '')}</textarea></label>
        <label class="campo">Lo que sí se puede afirmar<textarea class="corto" name="permitido">${esc(c.permitido || '')}</textarea></label>
        <label class="campo">Prohibido (los agentes lo respetan)<textarea class="corto" name="prohibido">${esc(c.prohibido || '')}</textarea></label>
        <label class="campo">Estilo de los correos<textarea class="corto" name="estilo">${esc(c.estilo || '')}</textarea></label>
        <label class="campo">Firma<textarea class="corto" name="firma">${esc(c.firma || '')}</textarea></label>
      </div>
      <div class="acciones"><button type="button" class="btn-pri" data-guardar-camp>Guardar campaña</button></div></div>`).join('');
    $$('[data-camp]', cont).forEach((t) => $('[data-guardar-camp]', t).onclick = async () => {
      const body = Object.fromEntries($$('textarea', t).map((x) => [x.name, x.value]));
      try { await api(`/config/campanas/${t.dataset.camp}`, { method: 'PUT', body }); aviso('Campaña guardada'); } catch (e) { aviso(e.message); }
    });
    return;
  }

  if (pest === 'plantillas') {
    const grupos = Object.keys(PRODUCTOS).map((prod) => {
      const ps = d.plantillas.filter((p) => p.producto === prod);
      return `<h2 class="titulo-sec">${prodChip(prod)} ${esc(PRODUCTOS[prod][1])}</h2>
      <div class="fila3">${ps.map((p) => `<div class="tarjeta borde op-${esc(prod)} clic" data-pl="${p.id}">
        <div class="fila"><b class="crece">${esc(PASO_N(p.paso))}</b>${ejeChip(p.eje)}${p.activa ? '' : '<span class="chip">Pausada</span>'}</div>
        <div class="mt8"><b>${esc(p.asunto)}</b></div><p class="sub recorte">${esc(p.cuerpo)}</p>
        <div class="mut">Versión ${p.version} · ${fecha(p.actualizado)}</div></div>`).join('')}
        <button type="button" class="tarjeta nueva" data-nueva="${prod}">+ Nueva plantilla</button></div>`;
    }).join('');
    cont.innerHTML = `<p class="mut">Marcadores disponibles: {nombre}, {empresa}, {senal}, {competidor}, {asunto}, {firma}. Los agentes los llenan con los datos de cada contacto.</p>${grupos}`;
    $$('[data-pl]', cont).forEach((t) => t.onclick = () => editarPlantilla(d.plantillas.find((p) => p.id === Number(t.dataset.pl)), d, recargar));
    $$('[data-nueva]', cont).forEach((b) => b.onclick = () => editarPlantilla({ producto: b.dataset.nueva, paso: 0, eje: 'nuevo', asunto: '', cuerpo: '', nombre: '' }, d, recargar));
    return;
  }

  cont.innerHTML = `<p class="mut">Cada agente lee su ficha, las reglas de su campaña y las plantillas activas al empezar su corrida, así que lo que cambies aquí aplica desde la siguiente. Para pausar uno, desactívalo.</p>
  <div class="fila3 mt14">${d.agentes.map((a) => `<div class="tarjeta borde op-${esc(a.producto)} clic" data-ag="${a.id}">
    <div class="fila"><b class="crece">${esc(a.nombre)}</b><span class="chip ${a.activo ? 'ok' : ''}">${a.activo ? 'Activo' : 'Pausado'}</span></div>
    <div class="fila mt8">${prodChip(a.producto)}<span class="mut">${esc(TIPO_AG[a.tipo] || a.tipo)}</span></div>
    <div class="mt8">${esc(diasTxt(a.dias))} · ${esc(a.hora)} (hora centro) · hasta ${a.max_contactos} contactos</div>
    <p class="sub recorte">${esc(a.busca || '')}</p>
    <div class="mut">Última corrida: ${a.ultima_corrida ? fecha(a.ultima_corrida) : 'sin registro'}</div></div>`).join('')}
    <button type="button" class="tarjeta nueva" id="ag-nuevo">+ Nuevo agente</button></div>`;
  $$('[data-ag]', cont).forEach((t) => t.onclick = () => editarAgente(d.agentes.find((a) => a.id === Number(t.dataset.ag)), d, recargar));
  $('#ag-nuevo').onclick = () => editarAgente(null, d, recargar);
};

function editarPlantilla(p, d, recargar) {
  const nueva = !p.id;
  const caj = abrirCajon(`<div class="cab"><div class="fila"><h3 class="crece">${nueva ? 'Nueva plantilla' : esc(PASO_N(p.paso))}</h3><button type="button" class="btn-chico" id="pl-cerrar">Cerrar</button></div>
      <div class="fila">${prodChip(p.producto)}${nueva ? '' : ejeChip(p.eje)}${nueva ? '' : `<span class="mut">Versión ${p.version}</span>`}</div></div>
    ${nueva ? `<div class="sec"><div class="fila"><label class="campo">Paso<select id="pl-paso">${[0, 3, 7, 14].map((x) => `<option value="${x}">${esc(PASO_N(x))}</option>`).join('')}</select></label>
      <label class="campo">Eje<select id="pl-eje"><option value="nuevo">Cliente nuevo</option><option value="competencia">Cliente de la competencia</option></select></label></div></div>` : ''}
    <div class="sec"><label class="campo">Asunto<input id="pl-asunto" value="${esc(p.asunto)}"></label>
      <label class="campo">Cuerpo<textarea id="pl-cuerpo">${esc(p.cuerpo)}</textarea></label>
      ${nueva ? '' : `<label class="campo">Nota del cambio (opcional)<input id="pl-nota" placeholder="Ej. más corto, abre con la señal"></label>
      <label class="fila mut"><input type="checkbox" id="pl-activa" ${p.activa ? 'checked' : ''}> Activa (los agentes la usan)</label>`}
      <div class="acciones mt8"><button type="button" class="btn-pri" id="pl-guardar">${nueva ? 'Crear plantilla' : 'Guardar nueva versión'}</button></div></div>
    ${nueva ? '' : `<div class="sec"><p class="titulo-sec">Historial de versiones</p><div id="pl-vers"><p class="cargando">Cargando…</p></div></div>`}`);
  $('#pl-cerrar', caj).onclick = cerrarCajon;
  $('#pl-guardar', caj).onclick = async () => {
    try {
      if (nueva) await api('/config/plantillas', { method: 'POST', body: { producto: p.producto, paso: Number($('#pl-paso', caj).value), eje: $('#pl-eje', caj).value, asunto: $('#pl-asunto', caj).value, cuerpo: $('#pl-cuerpo', caj).value } });
      else await api(`/config/plantillas/${p.id}`, { method: 'PUT', body: { asunto: $('#pl-asunto', caj).value, cuerpo: $('#pl-cuerpo', caj).value, nota: $('#pl-nota', caj).value, activa: $('#pl-activa', caj).checked } });
      aviso(nueva ? 'Plantilla creada' : 'Plantilla guardada'); cerrarCajon(); recargar();
    } catch (e) { aviso(e.message); }
  };
  if (nueva) return;
  api(`/config/plantillas/${p.id}/versiones`).then((vs) => {
    $('#pl-vers', caj).innerHTML = `<ul class="hist">${vs.map((v) => `<li><div class="fila"><span class="crece"><b>v${v.version}</b> <span class="mut">${fecha(v.creado)} · ${esc(v.autor || '')}</span></span>${v.version !== p.version ? `<button type="button" class="btn-chico" data-rest="${v.version}">Restaurar</button>` : '<span class="chip ok">Actual</span>'}</div>
      <div><b>${esc(v.asunto)}</b></div>${v.nota ? `<div class="mut">${esc(v.nota)}</div>` : ''}</li>`).join('')}</ul>`;
    $$('[data-rest]', caj).forEach((b) => b.onclick = async () => {
      if (!dobleClic(`restaurar la versión ${b.dataset.rest}`)) return;
      try { await api(`/config/plantillas/${p.id}/restaurar`, { method: 'POST', body: { version: Number(b.dataset.rest) } }); aviso('Versión restaurada'); cerrarCajon(); recargar(); } catch (e) { aviso(e.message); }
    });
  }).catch((e) => { $('#pl-vers', caj).innerHTML = vacio(e.message); });
}

function editarAgente(a, d, recargar) {
  const nuevo = !a; a = a || { nombre: '', producto: 'travex', tipo: 'prospeccion', dias: 'lun,mar,mie,jue,vie', hora: '08:00', busca: '', instrucciones: '', max_contactos: 5, activo: 1 };
  const dias = a.dias.split(',');
  const caj = abrirCajon(`<div class="cab"><div class="fila"><h3 class="crece">${nuevo ? 'Nuevo agente' : esc(a.nombre)}</h3><button type="button" class="btn-chico" id="ag-cerrar">Cerrar</button></div>
      ${nuevo ? '<div class="mut">Llena la ficha; o pídeme en el chat que la redacte y la cargo yo.</div>' : `<div class="mut">Clave: ${esc(a.clave)}</div>`}</div>
    <div class="sec">
      <label class="campo">Nombre<input id="ag-nombre" value="${esc(a.nombre)}"></label>
      <div class="fila"><label class="campo">Campaña${selProducto('ag-prod', a.producto)}</label>
        <label class="campo">Tipo<select id="ag-tipo">${Object.entries(TIPO_AG).map(([k, t]) => `<option value="${k}" ${k === a.tipo ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="campo">Hora (centro)<input type="time" id="ag-hora" value="${esc(a.hora)}"></label>
        <label class="campo">Contactos por corrida<input type="number" min="1" max="25" id="ag-max" value="${Number(a.max_contactos)}"></label></div>
      <div class="campo">Días<div class="fila dias">${DIAS.map(([k, t]) => `<label><input type="checkbox" value="${k}" ${dias.includes(k) ? 'checked' : ''}> ${t}</label>`).join('')}</div></div>
      <label class="campo">Qué busca<textarea id="ag-busca" class="corto">${esc(a.busca || '')}</textarea></label>
      <label class="campo">Instrucciones<textarea id="ag-ins">${esc(a.instrucciones || '')}</textarea></label>
      <label class="fila mut"><input type="checkbox" id="ag-activo" ${a.activo ? 'checked' : ''}> Activo</label>
      <div class="acciones mt8"><button type="button" class="btn-pri" id="ag-guardar">${nuevo ? 'Crear agente' : 'Guardar'}</button></div></div>`);
  $('#ag-cerrar', caj).onclick = cerrarCajon;
  $('#ag-guardar', caj).onclick = async () => {
    const body = { nombre: $('#ag-nombre', caj).value, producto: $('#ag-prod', caj).value, tipo: $('#ag-tipo', caj).value, hora: $('#ag-hora', caj).value, max_contactos: Number($('#ag-max', caj).value), dias: $$('.dias input:checked', caj).map((x) => x.value).join(','), busca: $('#ag-busca', caj).value, instrucciones: $('#ag-ins', caj).value, activo: $('#ag-activo', caj).checked };
    if (!body.dias) return aviso('Elige al menos un día');
    try { await api(nuevo ? '/config/agentes' : `/config/agentes/${a.id}`, { method: nuevo ? 'POST' : 'PUT', body }); aviso(nuevo ? 'Agente creado' : 'Agente guardado'); cerrarCajon(); recargar(); } catch (e) { aviso(e.message); }
  };
}

// ---------- Búsqueda global ----------
let tB;
$('#buscar').oninput = () => {
  clearTimeout(tB);
  tB = setTimeout(async () => {
    const q = $('#buscar').value.trim(); const r = $('#resultados');
    if (q.length < 2) { r.hidden = true; return; }
    const d = await api(`/buscar?q=${encodeURIComponent(q)}`);
    const g = (t, l, f) => l.length ? `<div class="grupo">${t}</div>${l.map(f).join('')}` : '';
    r.innerHTML = g('Cuentas', d.empresas, (e) => `<a href="#cuenta/${e.id}"><b>${esc(e.nombre)}</b> <span class="mut">${esc(e.sector || '')}</span></a>`)
      + g('Contactos', d.contactos, (c) => `<a href="#" data-bc="${c.id}"><b>${esc(c.nombre)}</b> ${prodChip(c.producto)} <span class="mut">${esc(c.empresa)} · ${esc(PIPE_N[c.pipeline] || '')}</span></a>`)
      + g('Correos', d.mensajes, (m) => `<a href="#" data-bm="${m.id}">${esc(m.asunto)} <span class="mut">${esc(m.empresa)}</span></a>`)
      + g('Hallazgos', d.hallazgos, (h) => `<a href="#hallazgos?fecha=${esc(h.fecha)}&tipo=${esc(h.tipo)}">${esc(h.empresa)} <span class="mut">${esc(h.titulo)}</span></a>`) || '<p class="mut p8">Sin resultados</p>';
    r.hidden = false;
    $$('[data-bc]', r).forEach((a) => a.onclick = (e) => { e.preventDefault(); r.hidden = true; abrirContacto(Number(a.dataset.bc)); });
    $$('[data-bm]', r).forEach((a) => a.onclick = (e) => { e.preventDefault(); r.hidden = true; abrirMensaje(Number(a.dataset.bm)); });
    $$('a[href^="#"]:not([data-bc]):not([data-bm])', r).forEach((a) => a.addEventListener('click', () => { r.hidden = true; }));
  }, 200);
};
document.addEventListener('click', (e) => { if (!e.target.closest('.buscador')) $('#resultados').hidden = true; });

// ---------- Router ----------
async function router() {
  let h = location.hash.slice(1);
  const qv = new URLSearchParams(location.search).get('vista');
  if (!h && qv) h = qv; // compatibilidad con ?vista=correos
  if (!h || h === 'hoy') h = 'inicio';
  const [ruta, qs] = h.split('?'); const [v, arg] = ruta.split('/');
  $$('#nav a').forEach((a) => a.classList.toggle('activo', a.dataset.v === (v === 'cuenta' ? 'cuentas' : v)));
  $('#miga').textContent = MIGAS[v] || 'Inicio';
  $('#lateral').classList.remove('abierta'); cerrarCajon();
  vista.innerHTML = '<p class="cargando">Cargando…</p>';
  try {
    if (v === 'correos') await V.correos(qs || '');
    else if (v === 'hallazgos') await V.hallazgos(qs || '');
    else if (v === 'cuenta') await V.cuenta(Number(arg));
    else if (v === 'agentes') await V.agentes(arg, qs);
    else if (v === 'pipeline') await V.pipeline(arg, qs);
    else if (v === 'config') await V.config(arg);
    else if (v === 'analisis') await V.analisis(arg, qs);
    else if (V[v]) await V[v](arg);
    else await V.inicio();
  } catch (e) { vista.innerHTML = `<p class="vacio">No se pudo cargar: ${esc(e.message)}</p>`; }
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', router);
api('/yo').then((u) => { $('#avatar').title = u.email + (u.dev ? ' (desarrollo)' : ''); $('#avatar').textContent = (u.email || 'A')[0].toUpperCase(); }).catch(() => {});
router();
