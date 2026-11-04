import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	server: { port: 5173, strictPort: true },
	preview: { port: 5173, strictPort: true },
	plugins: [
		sveltekit({
			// SvelteKit 3 fija el origen de produccion durante la compilacion.
			paths: { origin: process.env.PUBLIC_PORTAL_URL || undefined },
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// Genera un servidor Node en build/ para el contenedor de producción.
			adapter: adapter()
		})
	]
});
