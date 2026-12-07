import { PUBLIC_API_BASE_URL } from '$app/env/public';
import { clearSession, getAccessToken } from '#lib/stores/session.js';

export const API_BASE_URL = PUBLIC_API_BASE_URL;

export class ApiError extends Error {
	constructor(message, status = 0, fields = {}) {
		super(message);
		this.name = 'ApiError';
		this.status = status;
		this.fields = fields;
	}
}

function attachmentName(response) {
	const header = response.headers.get('content-disposition') || '';
	const encoded = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(header);
	if (encoded) {
		const value = encoded[1].trim().replace(/^"|"$/g, '');
		try { return decodeURIComponent(value); } catch { return value; }
	}
	const plain = /filename\s*=\s*(?:"([^"]+)"|([^;]+))/i.exec(header);
	return (plain?.[1] || plain?.[2] || '').trim();
}

function responseError(payload, status) {
	const detail = payload?.detail;
	if (Array.isArray(detail)) {
		const fields = {};
		for (const item of detail) {
			const name = item.loc?.find((part) => typeof part === 'string' && !['body', 'query', 'path'].includes(part));
			const aliases = { nombres: 'nombre', apellidos: 'apellido', rol_codigo: 'rol_codigos' };
			const field = aliases[name] || name || 'form';
			fields[field] = item.type === 'string_too_short'
				? `Debe tener al menos ${item.ctx?.min_length || 8} caracteres.`
				: item.type === 'string_too_long'
					? `No puede superar ${item.ctx?.max_length} caracteres.`
					: (item.msg || 'Revisa este campo.').replace(/^Value error, /, '');
		}
		return new ApiError(fields.form || 'Revisa los datos del formulario e inténtalo nuevamente.', status, fields);
	}
	return new ApiError(
		typeof detail === 'string' ? detail : `El servicio no pudo completar la solicitud (${status}).`,
		status
	);
}

/** Todas las llamadas salen del navegador directamente a FastAPI mediante CORS. */
export async function apiRequest(path, { method = 'GET', data, body, auth = false, query, signal, responseType = 'json' } = {}) {
	const token = auth ? getAccessToken() : null;
	if (auth && !token) throw new ApiError('Inicia sesión para continuar.', 401);
	const url = new URL(`${API_BASE_URL}${path}`);
	for (const [key, value] of Object.entries(query || {})) {
		if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
	}
	const binary = responseType === 'blob';
	const headers = {
		Accept: binary
			? 'application/pdf, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/octet-stream'
			: 'application/json'
	};
	if (token) headers.Authorization = `Bearer ${token}`;
	if (data !== undefined) {
		headers['Content-Type'] = 'application/json';
		body = JSON.stringify(data);
	}
	const controller = new AbortController();
	const abort = () => controller.abort();
	if (signal?.aborted) controller.abort();
	signal?.addEventListener('abort', abort, { once: true });
	// El backend puede recuperar una conexión DNS antes de procesar la solicitud.
	const timeout = setTimeout(abort, 60000);
	try {
		const response = await fetch(url, {
			method, headers, body, signal: controller.signal, credentials: 'omit', cache: 'no-store'
		});
		let payload = null;
		if (!binary || !response.ok) {
			payload = response.status === 204 ? null : await response.json().catch(() => null);
		}
		if (!response.ok) {
			if (response.status === 401 && auth && getAccessToken() === token) {
				clearSession('Tu sesión ya no es válida. Inicia sesión nuevamente.');
			}
			throw responseError(payload, response.status);
		}
		if (binary) {
			return {
				blob: await response.blob(),
				fileName: attachmentName(response),
				totalRegistros: response.headers.get('X-Total-Registros')
			};
		}
		return payload;
	} catch (error) {
		if (error instanceof ApiError || signal?.aborted) throw error;
		if (controller.signal.aborted) throw new ApiError('El servicio tardó demasiado en responder. Inténtalo nuevamente.');
		throw new ApiError('No fue posible conectar con el servicio. Comprueba que la API esté disponible.');
	} finally {
		clearTimeout(timeout);
		signal?.removeEventListener('abort', abort);
	}
}
