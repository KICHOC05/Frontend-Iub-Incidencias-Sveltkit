import { apiRequest } from './api.js';

function resource(path) {
	return {
		list: (query, signal) => apiRequest(path, { auth: true, query, signal }),
		get: (id) => apiRequest(`${path}/${encodeURIComponent(id)}`, { auth: true }),
		create: (data) => apiRequest(path, { method: 'POST', auth: true, data }),
		update: (id, data) => apiRequest(`${path}/${encodeURIComponent(id)}`, { method: 'PATCH', auth: true, data }),
		deactivate: (id) => apiRequest(`${path}/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true })
	};
}
export const edificiosApi = resource('/api/v1/edificios');
export const ubicacionesApi = resource('/api/v1/ubicaciones');
export const qrUbicacionApi = resource('/api/v1/qr-ubicacion');
export const rolesApi = resource('/api/v1/roles');
export const modulosApi = resource('/api/v1/modulos');
export const usuariosRolApi = resource('/api/v1/usuarios-rol');
export const moduloxrolApi = resource('/api/v1/moduloxrol');
export const categoriasIncidenciaApi = resource('/api/v1/categorias-incidencia');
export const prioridadesApi = resource('/api/v1/prioridades');
export const estadosIncidenciaApi = resource('/api/v1/estados-incidencia');
// Opciones activas de prioridad, tambien para el administrador.
export const listActivePriorities = (query, signal) => prioridadesApi.list({ ...query, estado: true }, signal);
export const usuariosCatalogApi = { list: (query, signal) => apiRequest('/api/v1/users', { auth: true, query, signal }) };
export const getQrContext = (id) => apiRequest(`/api/v1/qr/${encodeURIComponent(id)}/contexto`);

export async function allRecords(api) {
	let items = [], page = 1;
	while (true) {
		const result = await api.list({ page, page_size: 100 });
		items.push(...result.items);
		if (!result.items.length || items.length >= result.total) return items;
		page++;
	}
}
