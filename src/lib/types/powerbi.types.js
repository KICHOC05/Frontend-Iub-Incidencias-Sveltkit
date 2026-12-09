/**
 * Contrato del endpoint GET /api/v1/powerbi/embed-config del backend FastAPI.
 * Solo contiene configuración de lectura; no incluye tokens ni secretos.
 */

/**
 * @typedef {object} PowerBiEmbedConfig
 * @property {string} report_id
 * @property {string} workspace_id
 * @property {string} tenant_id
 * @property {string} embed_url URL Secure Embed validada por el backend.
 */

export {};
