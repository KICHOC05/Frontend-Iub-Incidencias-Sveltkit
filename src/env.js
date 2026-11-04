import { defineEnvVars } from '@sveltejs/kit/env';

function publicOrigin(value, name, fallback = '') {
	const render = process.env.RENDER === 'true';
	if (!value && render) throw new Error(`Configura ${name} antes de compilar en Render.`);
	if (!value) return fallback;
	const url = new URL(value);
	if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== '/' || value.includes('*') || (render && url.protocol !== 'https:')) {
		throw new Error(`${name} debe ser un origen HTTP(S) sin credenciales ni rutas; HTTPS en Render.`);
	}
	return url.origin;
}

export const variables = defineEnvVars({
	PUBLIC_AUX_API_BASE_URL: {
		public: true, static: true,
		schema: (value) => publicOrigin(value, 'PUBLIC_AUX_API_BASE_URL')
	},
	PUBLIC_PORTAL_URL: {
		public: true, static: true,
		schema: (value) => publicOrigin(value, 'PUBLIC_PORTAL_URL')
	},
	PUBLIC_API_BASE_URL: {
		public: true,
		static: true,
		schema: (value) => publicOrigin(value, 'PUBLIC_API_BASE_URL', 'http://127.0.0.1:8000')
	}
});
