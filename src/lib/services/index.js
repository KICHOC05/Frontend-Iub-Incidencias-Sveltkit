export { apiRequest, ApiError, API_BASE_URL } from './api.js';
export { initializeSession, login, logout, getProfile } from './api_auth.js';
export { listUsers, createUser, updateUser, deactivateUser, roles } from './api_usuarios.js';
export { getWelcome, getApiHealth, getDatabaseHealth } from './api_salud.js';
export { edificiosApi, ubicacionesApi, qrUbicacionApi, getQrContext, allRecords } from './api_catalogos.js';
export { rolesApi, modulosApi, usuariosRolApi, moduloxrolApi } from './api_catalogos.js';
export { categoriasIncidenciaApi, prioridadesApi, estadosIncidenciaApi, listActivePriorities } from './api_catalogos.js';
export { getIncidentOptions, createIncident, listIncidents, getIncident } from './api_incidencias.js';
export { obtenerIncidencias, obtenerOpciones, generarPDF, generarExcel, enviarCorreo, descargarArchivo } from './reportes.service.js';
