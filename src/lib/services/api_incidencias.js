import { apiRequest } from './api.js';

export const getIncidentOptions = () => apiRequest('/api/v1/incidencias/opciones', { auth: true });
export const createIncident = (data) => apiRequest('/api/v1/incidencias', { method: 'POST', auth: true, data });
export const listIncidents = (query, signal) => apiRequest('/api/v1/incidencias', { auth: true, query, signal });
export const getIncident = (id) => apiRequest(`/api/v1/incidencias/${encodeURIComponent(id)}`, { auth: true });

export function newIncidentRequestId() {
    if (globalThis.crypto.randomUUID) return globalThis.crypto.randomUUID();
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, (value) => value.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
