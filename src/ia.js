// IA del menú Configuración: reescribir correos y plantillas, y redactar instrucciones de agentes.
// Usa la API de Claude con la clave guardada como secreto del Worker (ANTHROPIC_API_KEY).
// La IA solo propone: nada se guarda ni se envía sin que Alex lo acepte en la pantalla.
import Anthropic from '@anthropic-ai/sdk';

export const MODELO_IA = 'claude-opus-5-5';

const SISTEMA = `Eres el redactor comercial de One Card / Travex en México. Escribes en español de México, con trato de usted, para directivos.
Respetas al pie de la letra las reglas de la campaña: lo que sí se puede afirmar, lo que está prohibido y el estilo.
Nunca inventas cifras, clientes, integraciones ni hechos sobre la empresa destinataria: si falta un dato, usa un marcador entre llaves como {senal}.
Conserva los marcadores entre llaves que ya existan ({nombre}, {empresa}, {senal}, {competidor}, {asunto}, {firma}).`;

const ESQ_CORREO = {
  type: 'object',
  additionalProperties: false,
  required: ['asunto', 'cuerpo', 'notas'],
  properties: {
    asunto: { type: 'string', description: 'Asunto propuesto' },
    cuerpo: { type: 'string', description: 'Cuerpo completo en texto plano' },
    notas: { type: 'string', description: 'Qué cambiaste y por qué, en una o dos frases' },
  },
};

const ESQ_AGENTE = {
  type: 'object',
  additionalProperties: false,
  required: ['nombre', 'busca', 'instrucciones', 'notas'],
  properties: {
    nombre: { type: 'string' },
    busca: { type: 'string', description: 'A quién y qué señales busca' },
    instrucciones: { type: 'string', description: 'Instrucciones operativas para el agente' },
    notas: { type: 'string' },
  },
};

const reglasCampana = (c) => c ? `Campaña: ${c.nombre}
Público: ${c.publico || '—'}
Mensaje clave: ${c.mensaje_clave || '—'}
Se puede afirmar: ${c.permitido || '—'}
Prohibido: ${c.prohibido || '—'}
Estilo: ${c.estilo || '—'}
Firma: ${c.firma || '—'}` : 'Sin reglas de campaña.';

export function iaConfigurada(env) { return !!env.ANTHROPIC_API_KEY; }

async function pedir(env, db, tipo, referencia, prompt, esquema) {
  if (!env.ANTHROPIC_API_KEY) { const e = new Error('Falta la clave de la API de Claude (ANTHROPIC_API_KEY)'); e.status = 503; throw e; }
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 90_000, ...(env.ANTHROPIC_BASE_URL ? { baseURL: env.ANTHROPIC_BASE_URL } : {}) });
  let r;
  try {
    r = await client.beta.messages.create({
      model: env.MODELO_IA || MODELO_IA,
      max_tokens: 8000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: esquema } },
      system: SISTEMA,
      messages: [{ role: 'user', content: prompt }],
    });
  } catch (err) {
    const e = new Error(err instanceof Anthropic.AuthenticationError ? 'La clave de la API de Claude no es válida' : err instanceof Anthropic.RateLimitError ? 'La IA está saturada; intenta en un minuto' : `La IA no respondió: ${err.message}`);
    e.status = 502; throw e;
  }
  await db.prepare(`INSERT INTO ia_uso (tipo, modelo, entrada, salida, referencia) VALUES (?,?,?,?,?)`)
    .bind(tipo, r.model, r.usage?.input_tokens ?? null, r.usage?.output_tokens ?? null, referencia).run();
  if (r.stop_reason === 'refusal') { const e = new Error('La IA no quiso redactar esto; cambia la instrucción'); e.status = 422; throw e; }
  if (r.stop_reason === 'max_tokens') { const e = new Error('La respuesta de la IA quedó incompleta; intenta de nuevo'); e.status = 502; throw e; }
  const texto = r.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  try { return JSON.parse(texto); } catch { const e = new Error('La IA devolvió un formato inesperado; intenta de nuevo'); e.status = 502; throw e; }
}

// Reescribe un correo (borrador concreto o plantilla) según la instrucción de Alex.
export function reescribirCorreo(env, db, { campana, asunto, cuerpo, instruccion, contexto, referencia }) {
  const prompt = `${reglasCampana(campana)}

${contexto ? `Contexto del destinatario:\n${contexto}\n\n` : ''}Correo actual:
Asunto: ${asunto}
---
${cuerpo}
---

Instrucción de Alejandro (manda sobre el estilo general, nunca sobre lo prohibido):
${instruccion || 'Mejóralo: más directo, con más punch, sin perder las reglas.'}

Devuelve la nueva versión completa.`;
  return pedir(env, db, 'reescribir_correo', referencia, prompt, ESQ_CORREO);
}

// Redacta o ajusta la ficha de un agente a partir de lo que Alex describe.
export function redactarAgente(env, db, { campana, descripcion, actual, referencia }) {
  const prompt = `${reglasCampana(campana)}

Los agentes son tareas programadas que buscan empresas y contactos en fuentes públicas (y en Apollo solo con presupuesto aprobado), redactan borradores con la plantilla de la campaña y los envían a la plataforma. Nunca envían correos.

${actual ? `Ficha actual:\nNombre: ${actual.nombre}\nBusca: ${actual.busca || '—'}\nInstrucciones: ${actual.instrucciones || '—'}\n\n` : ''}Lo que quiere Alejandro:
${descripcion}

Devuelve la ficha completa: nombre corto, a quién y qué señales busca, e instrucciones operativas claras (fuentes, criterios de calidad del contacto, cuántos por corrida, qué no hacer).`;
  return pedir(env, db, 'redactar_agente', referencia, prompt, ESQ_AGENTE);
}
