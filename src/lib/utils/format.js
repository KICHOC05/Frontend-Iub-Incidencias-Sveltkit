export function formatDate(value) {
	if (!value) return 'No disponible';
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? 'No disponible' : new Intl.DateTimeFormat('es-CO', {
		dateStyle: 'medium', timeZone: 'America/Bogota'
	}).format(date);
}

export function initials(user) {
	return `${user?.nombre?.[0] || ''}${user?.apellido?.[0] || ''}`.toUpperCase() || 'IU';
}
