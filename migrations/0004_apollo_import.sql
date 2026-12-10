-- Importación masiva desde CSV de Apollo (plan Free, exportación manual del portal).
-- Solo agrega columnas e índices: no reconstruye tablas ni borra datos.
ALTER TABLE empresas ADD COLUMN dominio TEXT;            -- p. ej. cat.com; llave de deduplicación
ALTER TABLE contactos ADD COLUMN apollo_id TEXT;         -- Apollo Contact Id del CSV
CREATE INDEX IF NOT EXISTS idx_empresas_dominio ON empresas(dominio);
CREATE INDEX IF NOT EXISTS idx_contactos_apollo ON contactos(apollo_id);
CREATE INDEX IF NOT EXISTS idx_contactos_email ON contactos(lower(email));
