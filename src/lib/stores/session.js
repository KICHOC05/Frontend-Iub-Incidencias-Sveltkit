import { get, writable } from 'svelte/store';

const STORAGE_KEY = 'iub.session';
const emptySession = { ready: false, token: null, expiresAt: 0, user: null, error: '' };

// Solo se modifica desde el navegador; ninguna credencial se comparte mediante SSR.
export const session = writable({ ...emptySession });

export function readSavedSession() {
	try {
		return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null');
	} catch {
		return null;
	}
}

export function saveSession(token, expiresAt, user = null) {
	try {
		sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ token, expiresAt }));
	} catch {
		// Si el navegador bloquea el almacenamiento, la sesión funciona en memoria.
	}
	session.set({ ready: true, token, expiresAt, user, error: '' });
}

export function clearSession(message = '') {
	if (typeof sessionStorage !== 'undefined') {
		try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* Almacenamiento bloqueado. */ }
	}
	session.set({ ...emptySession, ready: true, error: message });
}

export function expireSessionIfNeeded() {
	const current = get(session);
	if (current.token && current.expiresAt <= Date.now()) {
		clearSession('Tu sesión ha vencido. Inicia sesión nuevamente.');
	}
}

export function getAccessToken() {
	expireSessionIfNeeded();
	return get(session).token;
}
