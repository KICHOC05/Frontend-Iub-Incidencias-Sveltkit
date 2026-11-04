const KEY = 'iub.incident-location';

export function saveIncidentLocation(context) {
	// Es contexto de prellenado, no una autorizacion para crear una incidencia.
	try { sessionStorage.setItem(KEY, JSON.stringify({ ...context, verifiedAt: Date.now() })); } catch { /* El UUID en la ruta permite recuperar el contexto. */ }
}

export function clearIncidentLocation() {
	try { sessionStorage.removeItem(KEY); } catch { /* Almacenamiento bloqueado. */ }
}
