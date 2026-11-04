import { PUBLIC_AUX_API_BASE_URL } from '$app/env/public';
import { getAccessToken } from '#lib/stores/session.js';

export const AUX_API_BASE_URL = PUBLIC_AUX_API_BASE_URL;
export class NotificationError extends Error {
    constructor(message, status = 0) { super(message); this.status = status; }
}

async function request(path, { method = 'GET', data, query, signal } = {}) {
    if (!AUX_API_BASE_URL) throw new NotificationError('El servicio de notificaciones no esta habilitado.');
    const token = getAccessToken();
    if (!token) throw new NotificationError('Inicia sesion para consultar tus notificaciones.', 401);
    const url = new URL(AUX_API_BASE_URL + '/api/v1/aux/notificaciones' + path);
    for (const [key, value] of Object.entries(query || {})) if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
    const controller = new AbortController();
    const abort = () => controller.abort();
    if (signal?.aborted) controller.abort();
    signal?.addEventListener('abort', abort, { once: true });
    const timeout = setTimeout(abort, 10000);
    try {
        const response = await fetch(url, { method, headers: { Accept: 'application/json', Authorization: `Bearer ${token}`, ...(data ? { 'Content-Type': 'application/json' } : {}) },
            body: data ? JSON.stringify(data) : undefined, credentials: 'omit', cache: 'no-store', redirect: 'error', signal: controller.signal });
        const result = await response.json().catch(() => null);
        if (!response.ok) throw new NotificationError(typeof result?.detail === 'string' ? result.detail : 'No fue posible consultar las notificaciones.', response.status);
        return result;
    } catch (error) {
        if (signal?.aborted || error instanceof NotificationError) throw error;
        throw new NotificationError('El servicio de notificaciones no está disponible. Puedes reintentarlo.');
    } finally { clearTimeout(timeout); signal?.removeEventListener('abort', abort); }
}

// Un 401 auxiliar nunca elimina la sesion de la API principal.
export const getNotificationSummary = (signal) => request('/resumen', { signal });
export const listNotifications = (query, signal) => request('', { query, signal });
export const getNotification = (id) => request('/' + encodeURIComponent(id));
export const markNotificationRead = (id, leida) => request(`/${encodeURIComponent(id)}/lectura`, { method: 'PATCH', data: { leida } });
export const archiveNotification = (id) => request(`/${encodeURIComponent(id)}/estado`, { method: 'PATCH', data: { estado: 0 } });
