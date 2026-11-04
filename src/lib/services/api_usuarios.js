import { apiRequest, ApiError } from './api.js';

// Roles iniciales de los formularios de cuentas; las asignaciones personalizadas se gestionan en Usuarios y roles.
export const roles = [
	{ codigo: 'ESTUDIANTE', nombre: 'Estudiante', descripcion: 'Comunidad estudiantil' },
	{ codigo: 'DOCENTE', nombre: 'Docente', descripcion: 'Comunidad docente' },
	{ codigo: 'RESPONSABLE', nombre: 'Personal responsable', descripcion: 'Atención de incidencias' },
	{ codigo: 'ADMINISTRADOR', nombre: 'Administrador', descripcion: 'Administración institucional' }
];

export const listUsers = (query, signal) => apiRequest('/api/v1/users', { auth: true, query, signal });
export const updateUser = (publicId, changes) => apiRequest(`/api/v1/users/${encodeURIComponent(publicId)}`, { method: 'PATCH', auth: true, data: changes });
export const deactivateUser = (publicId) => apiRequest(`/api/v1/users/${encodeURIComponent(publicId)}`, { method: 'DELETE', auth: true });

export function createUser(data) {
	const codes = [...new Set((data.rol_codigos ?? (data.rol_codigo ? [data.rol_codigo] : []))
		.map((code) => code.trim().toUpperCase()).filter(Boolean))];
	if (!codes.length) throw new ApiError('Selecciona al menos un rol.', 422, { rol_codigos: 'Selecciona uno o más roles.' });
	return apiRequest('/api/v1/users', {
		method: 'POST', auth: true,
		data: {
			correo: data.correo.trim().toLowerCase(), nombre: data.nombre.trim(),
			apellido: data.apellido.trim(), password: data.password, rol_codigos: codes
		}
	});
}
