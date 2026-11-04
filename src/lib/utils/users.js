/** roles es la fuente actual; rol se admite para respuestas anteriores. */
export function getUserRoles(user) {
	const values = Array.isArray(user?.roles) ? user.roles : user?.rol ? [user.rol] : [];
	return values.filter((role) => role && typeof role.codigo === 'string');
}

export function roleNames(user) {
	return getUserRoles(user).map((role) => role.nombre || role.codigo).join(', ') || 'Sin roles activos';
}

export function fullName(user) {
	return [user?.nombre ?? user?.nombres, user?.apellido ?? user?.apellidos].filter(Boolean).join(' ') || 'Usuario IUB';
}
