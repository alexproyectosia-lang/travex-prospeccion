# Apollo manual → Travex (plan Free)

El plan Free de Apollo no permite búsqueda ni revelado de correos por API. El flujo es: buscar y revelar en el portal web, exportar a CSV y cargarlo en Travex con el importador.

## 1. Buscar en Apollo (portal web)
**Search → People**, con estos filtros:

| Filtro | Valor |
|---|---|
| Person Location | Mexico |
| Job Titles | CFO, Director de Finanzas, Tesorero, Gerente de Tesorería, Controller, Contralor, Gerente de Compras, Compras Indirectas, Travel Manager, Gerente de Viajes, Servicios Compartidos, Cuentas por Pagar |
| Management Level | C-Suite, VP, Director, Manager |
| # Employees (empresa) | 500+ |
| Email Status | Verified |
| Companies | opcional: pega los dominios de las cuentas objetivo (cat.com, lennox.com…) |

Guarda la búsqueda como «Travex – Finanzas y Viajes MX» para reutilizarla.

## 2. Revelar correos y guardar en lista
1. Marca a las personas que valen la pena (máximo lo que autorice el presupuesto de créditos).
2. **Access email** en cada una (1 crédito por correo revelado).
3. **Save → Add to list** «Travex Lote AAAA-MM-DD».

## 3. Exportar a CSV
Abre la lista → selecciona todo → **Export → CSV** (todas las columnas). Si el plan no deja exportar, copia las filas en la plantilla `plantillas/apollo-plantilla.csv` (mismas columnas).

Columnas que usa Travex (el resto se ignora):

| Obligatorias | Recomendadas |
|---|---|
| First Name, Last Name (o Name) | Email Status, Website, Person Linkedin Url |
| Company Name | Departments, City, State, Country |
| Title, Email | Work Direct Phone, Apollo Contact Id, Industry, # Employees |

**Producto:** en Importar eliges la campaña (Travex, Despensa o Combustible); aplica a todo el archivo. Si el CSV trae una columna «Producto», esa manda fila por fila. Cada empresa importada abre una oportunidad para ese producto (eje «nuevo»).

También acepta encabezados en español (Nombre, Apellido, Cargo, Empresa, Correo…) y CSV de Excel con punto y coma.

## 4. Cargar en Travex
**Importar → Apollo CSV** → elige el archivo → **Vista previa** → revisa → **Aplicar**.

Reglas del importador:
- **Empresas:** se deduplican por dominio (Website o dominio del correo) y luego por nombre sin «S.A. de C.V.», «México», etc.
- **Contactos:** se deduplican por correo, luego por Apollo Contact Id, luego por nombre dentro de la misma empresa. Las filas repetidas dentro del archivo se cuentan aparte.
- **Nunca sobrescribe:** solo rellena campos vacíos. No toca etapa, pipeline, notas, siguiente acción, baja ni un correo marcado como rebote.
- **Conflictos:** si Apollo trae otro correo u otro cargo para alguien que ya existe, se conserva el dato actual y el conflicto queda en la vista previa y en el historial del contacto.
- **Verificación:** `Email Status = Verified` → «apollo_verificado». Extrapolated, Guessed, Unavailable, etc. → «sin_verificar» (no cuentan como listos). Buzones como info@ o ventas@ → «buzon_generico».
- Los contactos nuevos entran al pipeline como «investigar», con fuente «Apollo CSV · archivo», y cada carga queda registrada en Agentes (importacion_apollo).
- Reimportar el mismo archivo no duplica nada.

## API
`POST /api/importar/apollo` con `{ "csv": "<texto>", "archivo": "lote.csv", "lote": "Apollo 2026-12-10", "producto": "travex", "aplicar": false }`. Con `aplicar: false` devuelve la vista previa sin escribir; con `true` aplica. Límite 8 MB por archivo.
