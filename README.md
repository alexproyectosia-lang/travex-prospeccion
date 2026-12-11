# Travex · plataforma privada de prospección

Herramienta diaria de Alejandro Gutiérrez (Onecard / Travex) para encontrar a quién escribir, preparar correos y dar seguimiento comercial. Proyecto independiente: no comparte código, base, credenciales ni despliegue con PreBorder ni con Adjudika.

## Stack
- **Cloudflare Workers** (API + interfaz estática, sin framework) · **D1** (SQLite) · **Cloudflare Access** (inicio de sesión).
- Interfaz en español, escritorio y móvil, con el estilo de PreBorder y la marca One Card: Inicio, Pipeline, Correos, Cuentas, Hallazgos, Panel, Agentes e Importar.

## Acceso
1. Cloudflare Access protege toda la URL: solo `agutierrez@onecard.mx` puede entrar (código de un solo uso por correo).
2. Además, el Worker valida en el servidor el JWT de Access (firma, audiencia, emisor, expiración) y que el correo sea exactamente `ALLOWED_EMAIL`. Si falta configuración, **niega** el acceso.
3. Los agentes programados solo pueden escribir en `POST /api/ingesta` con el secreto `INGEST_TOKEN` (32+ caracteres).
4. HTTPS siempre; cabeceras de seguridad (CSP, HSTS, no-frame) en todas las respuestas.

## Datos
- Esquema: `migrations/0001_schema.sql`. Carga inicial del 10 dic 2026: `migrations/0002_seed.sql`, generada con `node scripts/build-seed.mjs <dir-prospeccion> <dir-radar>`.
- Estados de correo del contacto: verificado por Apollo · publicado por la empresa · sin verificar · rebote · buzón genérico · solo formulario · sin correo.
- Estados de mensaje: borrador · enviado · respuesta humana · respuesta automática · rebote · reunión · baja. Respuesta, rebote y baja pasan a revisión y detienen seguimientos.
- **Listo para contactar** (vista `v_listos`): nombre y cargo, relación con México, correo verificado por Apollo o publicado por la empresa con fuente, borrador personalizado, próxima acción, sin rebote ni baja, aún no contactado.
- UTF-8 de punta a punta: la API repara `Viu00e1ticos`, `á`, `\n` literales y mojibake (`ViÃ¡ticos`) al recibir datos, y reporta el texto sospechoso como incidencia del agente. La exportación sale en JSON UTF-8 sin escapes.

## Pipeline y hallazgos
- `contactos.pipeline`: investigar → por contactar → correo enviado → respondió → seguimiento → reunión → ganado (más descartado, rebote y baja). Al mover a «enviado» el borrador pasa a enviado y se agenda seguimiento a 3 días hábiles; rebote y baja actualizan el contacto y detienen seguimientos. Cada movimiento queda en el historial.
- `hallazgos`: lo que encuentran los agentes cada día, separado en `cliente_nuevo` y `competencia`, con evidencia (alta, media, indicio, histórico) y fuente. Un hallazgo se convierte en cuenta con un clic. Los agentes los envían en `POST /api/ingesta` dentro de `"hallazgos": [{"tipo","empresa","titulo","detalle","sector","competidor","evidencia","fuente_url","fuente"}]`.
- Ganchos de correo (migración 0003): `mensajes.envio_estado`, `canal`, `direccion`, `gmail_message_id`, `gmail_thread_id`, `paso_secuencia`, `aprobado_en`, `aprobado_por`, `programado_para`, `error_envio` y la tabla `eventos_correo`.

## Campañas por producto (migración 0007)
- Productos: `travex` (gastos y viáticos; Finanzas, Tesorería, Contraloría), `despensa` (Onecard Despensa; RH y Compensaciones) y `combustible` (Onecard Combustible; Flotilla, Operaciones, Compras).
- `contactos.producto`, `mensajes.producto` y `hallazgos.producto` (por defecto `travex`). Tabla `oportunidades`: una por empresa y producto (`UNIQUE(empresa_id, producto)`) con etapa, eje (`nuevo` o `competencia`), competidor, señal y siguiente acción. Si una empresa tiene más de una, es venta cruzada.
- Agentes: en `POST /api/ingesta` manden `"producto"` a nivel raíz (aplica a todo) o en cada prospecto o hallazgo; también `"eje"` y `"competidor"` en prospectos. Ejemplo:
  ```json
  {"agente":"agente_despensa","producto":"despensa",
   "hallazgos":[{"tipo":"competencia","empresa":"…","titulo":"Vacante de RH menciona vales Edenred","competidor":"Edenred","evidencia":"media","fuente_url":"https://…","fuente":"OCC"}],
   "prospectos":[{"empresa":"…","persona":"…","cargo":"Gerente de Compensaciones","eje":"competencia","competidor":"Edenred","email":"…","email_estado":"publicado_empresa","fuente_url":"…"}]}
  ```
  Un producto desconocido se guarda como `travex` y queda como incidencia de la ejecución.
- Importador de Apollo: campo `producto` en el cuerpo o columna «Producto» en el CSV.

## Token de ingesta para agentes (INGEST_TOKEN)
- Cloudflare Access deja pasar **solo** `POST /api/ingesta` (aplicación de Access «bypass» para esa ruta). Ahí el Worker exige `Authorization: Bearer <INGEST_TOKEN>` y responde 401 sin él. El resto del sitio sigue exigiendo el inicio de sesión de Alex.
- El flujo «Desplegar» crea el token (64 caracteres hex) la primera vez, lo guarda como secreto del Worker y lo entrega una sola vez como artefacto privado `ingest-token` del run, con 1 día de retención. Nunca se imprime en los registros.
- Para conservarlo, Alex lo copia a: (1) GitHub → Settings → Secrets → Actions → `INGEST_TOKEN` (así los despliegues siguientes pueden volver a probar la ingesta) y (2) el entorno donde corren las tareas programadas (en Claude: Project settings → Cloud environment → variable o secreto `INGEST_TOKEN`). En ese entorno también hay que permitir el dominio `travex-prospeccion.agutierrez-438.workers.dev` en la red.
- Las tareas leen `$INGEST_TOKEN` del entorno y nunca lo escriben en su salida. La fuente de verdad es el secreto de GitHub `INGEST_TOKEN`: «Desplegar» con `sincronizar_token` lo pone en el Worker (limpio de espacios, comillas y prefijos). El Worker también tolera un «Bearer » o «INGEST_TOKEN=» pegado de más. Para rotarlo: cambiar el secreto de GitHub y del entorno de agentes, y lanzar «Desplegar» con `sincronizar_token`.
- La ingesta es idempotente: repetir el mismo lote no duplica contactos (mismo correo, o misma empresa y nombre), correos (misma empresa y asunto), hallazgos (mismo día, tipo, empresa, título y producto), fuentes ni competencia. Cada llamada queda registrada en `ejecuciones`.
- Prueba: Actions → Desplegar → `probar_ingesta` envía un lote dos veces a producción, verifica que no se duplique y borra los datos de prueba.

## Configuración con IA (migración 0009)
- Menú «Configuración» con tres pestañas: **Plantillas de correo** (por campaña, paso 0/3/7/14 y eje nuevo/competencia, con historial de versiones y restaurar), **Campañas** (público, mensaje clave, lo permitido, lo prohibido, estilo y firma) y **Agentes** (campaña, tipo, días, hora del centro, qué busca, instrucciones, contactos por corrida, activo/pausado).
- La IA (API de Claude, modelo `claude-opus-5-5`, con respaldo automático si rechaza) **solo propone**: reescribe una plantilla o un borrador concreto según la instrucción de Alex, o redacta la ficha de un agente. La propuesta aparece al lado; nada se guarda hasta pulsar «Usar esta versión» y luego Guardar. Nunca envía correos. Respeta las reglas de la campaña (lo prohibido manda).
- Clave: secreto de GitHub `ANTHROPIC_API_KEY`; «Desplegar» la pone en el Worker. Sin clave, todo se edita a mano y los botones de IA avisan que falta. El uso del mes (llamadas y costo estimado) se ve en Configuración (tabla `ia_uso`).
- Agentes programados: al empezar, leen su ficha con `GET /api/ingesta?config=<clave>` (mismo `Authorization: Bearer $INGEST_TOKEN`). Responde `{agente, campana, plantillas, ingesta}` o `{pausado:true}`. `?config=pendientes` devuelve los agentes activos cuya hora tocó en los últimos 60 min (`&ventana=` en minutos), para un único programador que corra cada hora; `?config=todos` devuelve todos los activos.

## Respaldos
- `GET /api/exportar` (botón en Agentes) descarga todo en JSON.
- `npm run backup` exporta la base remota a SQL (`backups/`).
- El flujo de despliegue respalda D1 antes de cada migración y guarda el archivo 90 días como artefacto de GitHub Actions.

## Procesos diarios
- La plataforma **no envía correos**: copia destinatario, asunto y cuerpo, y registra el estado a mano. El envío o la sincronización del buzón se conectan solo con autorización y después de una prueba con un destinatario aprobado.
- Agentes «Prospección diaria Travex» (8:00) y «Radar de competencia Travex» (9:00, hora del centro) escriben con `POST /api/ingesta`:
  ```json
  {"agente":"prospeccion_diaria","resumen":"…","incidencias":[],
   "prospectos":[{"empresa":"…","sector":"…","senal":"…","persona":"…","cargo":"…","relacion_mexico":"…",
     "email":"…","email_estado":"publicado_empresa","fuente_url":"…","fuente":"…","consultado":"2026-12-10",
     "siguiente_accion":"…","asunto":"…","cuerpo":"…"}],
   "competencia":[{"competidor":"Clara","hallazgo":"…","url":"…","relevancia":"media"}]}
  ```
  - `competencia[]` (radar): campos `competidor` y `hallazgo` obligatorios; `url`, `fecha`, `relevancia`, `producto` opcionales, y también `empresa`, `titulo`, `sector`, `evidencia` (alta, media, indicio, historico) y `fuente`. Cada elemento va a la lista del radar (Agentes) **y** al tablero Hallazgos como `tipo: competencia`. Si no viene `empresa`, se toma del texto antes de «:» en `hallazgo` («Grupo Elementia: usa…»); si no hay, queda en `incidencias`. La evidencia se deduce del texto si no viene.
  - `hallazgos[]`: `tipo` (`cliente_nuevo` o `competencia`), `empresa` y `titulo` obligatorios.
  - Respuesta: `{"ok":true,"contactos_nuevos":n,"hallazgos_nuevos":n,"competencia_nuevos":n,"duplicados":n,"incidencias":[…]}`. Reenviar el mismo lote es seguro: todo cae en `duplicados`.
  Cada llamada queda en `ejecuciones` y se ve en Agentes. Si la plataforma no responde, el agente guarda el mismo JSON como respaldo.

## Desarrollo local
```bash
npm install
printf 'DEV_BYPASS=1\nINGEST_TOKEN=dev-token-0123456789abcdef0123456789abcdef\n' > .dev.vars
npm run db:local && npm run dev     # http://127.0.0.1:8787
npm test && npm run e2e
```
`DEV_BYPASS` solo funciona en localhost y nunca se configura en producción.

## Despliegue (requiere autorización)
1. Cuenta de Cloudflare (plan gratuito) y equipo de Zero Trust.
2. `npx wrangler d1 create travex` → poner el `database_id` en `wrangler.jsonc`.
3. Activar Cloudflare Access en la URL `*.workers.dev` del Worker con política «Emails: agutierrez@onecard.mx»; copiar el dominio del equipo y el AUD a `ACCESS_TEAM_DOMAIN` y `ACCESS_AUD`.
4. `npx wrangler secret put INGEST_TOKEN`.
5. En GitHub: secretos `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID`, y lanzar Actions → Desplegar.
