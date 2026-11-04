import { get } from 'svelte/store';
import { apiRequest } from './api.js';
import { clearSession, readSavedSession, saveSession, session } from '#lib/stores/session.js';

let initialization;
export const getProfile = () => apiRequest('/api/v1/auth/me', { auth: true });

export async function initializeSession(force = false) {
	if (initialization) return initialization;
	if (get(session).ready && !force) return;
	initialization = restoreSession();
	try { await initialization; } finally { initialization = null; }
}

async function restoreSession() {
	const saved = get(session).token ? get(session) : readSavedSession();
	if (!saved?.token || !Number.isFinite(saved.expiresAt) || saved.expiresAt <= Date.now()) {
		clearSession(saved?.token ? 'Tu sesión ha vencido. Inicia sesión nuevamente.' : '');
		return;
	}
	session.set({ ready: false, token: saved.token, expiresAt: saved.expiresAt, user: null, error: '' });
	try {
		const user = await getProfile();
		if (get(session).token === saved.token) saveSession(saved.token, saved.expiresAt, user);
	} catch (error) {
		if (get(session).token === saved.token) {
			session.update((value) => ({ ...value, ready: true, error: error.message }));
		}
	}
}

export async function login(correo, password) {
	const result = await apiRequest('/api/v1/auth/login', {
		method: 'POST',
		body: new URLSearchParams({ grant_type: 'password', username: correo.trim().toLowerCase(), password })
	});
	const expiresAt = Date.now() + result.expires_in * 1000;
	saveSession(result.access_token, expiresAt);
	try {
		const user = await getProfile();
		if (get(session).token === result.access_token) saveSession(result.access_token, expiresAt, user);
		return user;
	} catch (error) {
		// Un 503 es recuperable; el 401 ya elimina la sesión desde apiRequest.
		if (get(session).token === result.access_token) {
			session.update((value) => ({ ...value, ready: true, error: error.message }));
		}
		throw error;
	}
}

export function logout() { clearSession(); }
