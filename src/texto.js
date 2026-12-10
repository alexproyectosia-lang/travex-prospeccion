// Utilidades de texto: garantizan UTF-8 limpio en toda la cadena (origen → base → interfaz → exportación).

// Repara secuencias que llegaron escapadas o sin la barra invertida
// (p. ej. «Viu00e1ticos» → «Viáticos») y mojibake latin-1 típico («ViÃ¡ticos»).
export function repararTexto(valor) {
  if (typeof valor !== 'string') return valor;
  let s = valor;
  // á literal (con barra) → carácter
  s = s.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
  // u00e1 sin barra pegado a una letra: solo rango latino 00c0–00ff, que nunca aparece en texto normal
  s = s.replace(/(?<=[A-Za-zÀ-ÿ\s]|^)u00([c-fC-F][0-9a-fA-F])/g, (_, h) => String.fromCharCode(parseInt('00' + h, 16)));
  // \n literal → salto de línea real
  s = s.replace(/\\r\\n|\\n/g, '\n');
  // Mojibake UTF-8 leído como latin-1
  if (/Ã[\u0080-¿]|Â[ -¿]/.test(s)) {
    try {
      const bytes = Uint8Array.from([...s].map((c) => c.charCodeAt(0) & 0xff));
      const dec = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      s = dec;
    } catch { /* no era mojibake puro; se deja igual */ }
  }
  return s.normalize('NFC');
}

// Detecta texto sospechoso para reportarlo como incidencia
export function textoSospechoso(valor) {
  return typeof valor === 'string' && /(\\u[0-9a-fA-F]{4}|[a-z]u00[c-f][0-9a-f]|Ã[\u0080-¿]|�)/.test(valor);
}

export function repararObjeto(obj) {
  if (Array.isArray(obj)) return obj.map(repararObjeto);
  if (obj && typeof obj === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(obj)) out[k] = repararObjeto(v);
    return out;
  }
  return repararTexto(obj);
}
